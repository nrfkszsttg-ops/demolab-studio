"""DemoLab local app gateway. Python standard library only.
Bound to 127.0.0.1; do not expose this development server to the Internet.
"""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import base64, json, mimetypes, os, re, secrets, sys, threading, time, urllib.error, urllib.parse, urllib.request, webbrowser
from pathlib import Path
from http.cookies import SimpleCookie
from collections import defaultdict,deque
from local_ai import LocalAI

ROOT=Path(__file__).resolve().parent
DIST=ROOT/"dist"
CONFIG=json.loads(re.search(r'Object\.freeze\((\{.*\})\)',(DIST/"cloud-config.js").read_text()).group(1))
SUPABASE=CONFIG["url"]
PUBLIC_KEY=CONFIG["publishableKey"]
HOST="127.0.0.1"; PREVIEW="--preview" in sys.argv; PORT=(int(sys.argv[sys.argv.index("--port")+1]) if "--port" in sys.argv else int(os.environ.get("PORT","3000"))) if PREVIEW else 8765; ORIGIN=f"http://{HOST}:{4173 if PREVIEW else PORT}"; COOKIE="demolab_sid_v4"
SESSION_TTL=15*60; sessions={}; lock=threading.RLock()
limits=defaultdict(deque)
ai=LocalAI()
BETA_TASKS=("campaign","voiceover")
BASE_TASKS=("storyboard","copy")
DEV_ASSETS={"/developer.html","/developer.js","/developer.css"}
PUBLIC={"/login.html","/signup.html","/account.html","/account.css","/account.js","/cloud-config.js","/supabase-client.js","/cloud.js","/landing-assets/logo.svg","/landing-assets/atlas.svg"}
def now():return time.time()
def rate(key,count,window):
    with lock:
        q=limits[key];t=now()
        while q and q[0]<=t-window:q.popleft()
        if len(q)>=count:return False
        q.append(t)
        if len(limits)>1000:
            expired=[k for k,v in limits.items() if not v or v[-1]<t-900]
            for k in expired:limits.pop(k,None)
        return True
def verify_token(token):
    if not isinstance(token,str) or len(token)>7000 or not re.fullmatch(r'[A-Za-z0-9_.-]+',token):return None
    try:
        # Validate through Supabase Auth, not the user object or unverified JWT.
        r=urllib.request.Request(SUPABASE+"/auth/v1/user",headers={"apikey":PUBLIC_KEY,"Authorization":"Bearer "+token,"Accept":"application/json"})
        with urllib.request.urlopen(r,timeout=12) as res:
            user=json.loads(res.read(256_001))
        if not isinstance(user,dict) or not user.get("id") or not user.get("email_confirmed_at") or user.get("is_anonymous"):return None
        parts=token.split(".")
        if len(parts)!=3:return None
        payload=json.loads(base64.urlsafe_b64decode(parts[1]+"="*(-len(parts[1])%4)))
        expires=float(payload["exp"])
        if payload.get("sub")!=user["id"] or payload.get("role")!="authenticated" or expires<=now() or payload.get("iss")!=SUPABASE+"/auth/v1":return None
        metadata=user.get("app_metadata")
        developer=isinstance(metadata,dict) and metadata.get("demolab_role")=="developer"
        return {"uid":user["id"],"expires":min(expires,now()+SESSION_TTL),"token":token,"role":"developer" if developer else "member"}
    except (ValueError,KeyError,TypeError,urllib.error.URLError,TimeoutError,OSError):return None
def capabilities(verified):
    role="developer" if verified.get("role")=="developer" else "member"
    return {"role":role,"beta":role=="developer","tasks":list(BASE_TASKS+(BETA_TASKS if role=="developer" else ())),"version":"0.5","paid_ai":False,"payments":False}
def purge():
    t=now()
    for sid,s in list(sessions.items()):
        if s["expires"]<=t:sessions.pop(sid,None)
def new_session(token,old=None):
    s=verify_token(token)
    if s is None:return None,None
    sid=secrets.token_urlsafe(32)
    with lock:
        purge()
        if old:sessions.pop(old,None)
        if len(sessions)>=200:
            sessions.pop(min(sessions,key=lambda k:sessions[k]["expires"]),None)
        sessions[sid]=s
    return sid,s
def get_session(sid):
    with lock:
        purge()
        return sessions.get(sid) if sid else None
class Handler(BaseHTTPRequestHandler):
    server_version="DemoLab"
    sys_version=""
    def log_message(self,*args):pass # no URLs, tokens, prompts or user data in logs
    def headers_common(self, content_type=None, length=None):
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("X-Frame-Options","DENY")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Permissions-Policy","camera=(), microphone=(), geolocation=()")
        self.send_header("Content-Security-Policy",f"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' {SUPABASE} wss://{urllib.parse.urlparse(SUPABASE).hostname}; font-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; worker-src 'self' blob:")
        if content_type:self.send_header("Content-Type",content_type)
        if length is not None:self.send_header("Content-Length",str(length))
    def reply(self,status,data=None,extra=None):
        body=b"" if data is None else json.dumps(data,ensure_ascii=False).encode()
        self.send_response(status);self.headers_common("application/json; charset=utf-8",len(body))
        for k,v in (extra or {}).items():self.send_header(k,v)
        self.end_headers()
        if self.command!="HEAD" and body:
            try:self.wfile.write(body)
            except (BrokenPipeError,ConnectionResetError):pass
    def redirect(self,path):
        self.reply(302,None,{"Location":path})
    def origin_ok(self):
        return self.headers.get("Host") in ({f"{HOST}:{PORT}",f"{HOST}:4173"} if PREVIEW else {f"{HOST}:{PORT}"})
    def same_origin(self):
        return self.origin_ok() and self.headers.get("Origin")==ORIGIN and self.headers.get("Sec-Fetch-Site","same-origin")=="same-origin"
    def sid(self):
        try:
            c=SimpleCookie();c.load(self.headers.get("Cookie",""));s=c.get(COOKIE)
            return s.value if s and len(s.value)<=64 else None
        except Exception:return None
    def session(self):
        return get_session(self.sid())
    def cookie(self,sid,age):
        # Loopback HTTP only. Hosted HTTPS requires Secure plus production session architecture.
        return f"{COOKIE}={sid}; Path=/; Max-Age={age}; HttpOnly; SameSite=Strict"
    def read_json(self,limit):
        if self.headers.get("Transfer-Encoding") or self.headers.get_content_type()!="application/json":raise ValueError("Format non autorisé.")
        n=int(self.headers.get("Content-Length","0"))
        if not 0<n<=limit:raise ValueError("Requête trop volumineuse.")
        self.connection.settimeout(15)
        data=json.loads(self.rfile.read(n))
        if not isinstance(data,dict):raise ValueError("Requête invalide.")
        return data
    def get_path(self):
        path=urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if "\\" in path or "\x00" in path or any(part in (".","..") for part in path.split("/")):raise ValueError("Chemin invalide.")
        return path
    def do_HEAD(self):self.do_GET()
    def do_GET(self):
        if not self.origin_ok():return self.reply(400,{"error":"Origine refusée."})
        try:path=self.get_path()
        except ValueError:return self.reply(400,{"error":"Chemin invalide."})
        if path=="/":
            return self.redirect("/dashboard.html" if self.session() else "/login.html")
        if path=="/api/capabilities":
            session=self.session()
            verified=verify_token(session["token"]) if session else None
            if not verified:return self.reply(401,{"error":"Connexion vérifiée requise."})
            return self.reply(200,capabilities(verified))
        if path=="/api/ai/status":
            if not self.session():return self.reply(401,{"error":"Connexion requise."})
            return self.reply(200,ai.status())
        if path.startswith("/api/"):return self.reply(404,{"error":"Inconnu."})
        # Bootstrap, account shell and authenticated app assets are separate.
        # Missing or expired session always fails closed for protected routes.
        if path not in PUBLIC and not self.session():
            return self.redirect("/login.html") if path.endswith(".html") or "." not in path else self.reply(401,{"error":"Connexion requise."})
        if path in DEV_ASSETS:
            session=self.session()
            verified=verify_token(session["token"]) if session else None
            if not verified:return self.reply(401,{"error":"Connexion vérifiée requise."})
            if not capabilities(verified)["beta"]:return self.reply(403,{"error":"Espace réservé au compte développeur."})
        try:p=(DIST/path.lstrip("/")).resolve();p.relative_to(DIST.resolve())
        except Exception:return self.reply(404,{"error":"Inconnu."})
        if not p.is_file():return self.reply(404,{"error":"Inconnu."})
        try:
            body=p.read_bytes()
            mime=mimetypes.guess_type(p.name)[0] or "application/octet-stream"
            if p.suffix==".js":mime="application/javascript; charset=utf-8"
            if p.suffix in (".html",".css"):mime+="; charset=utf-8"
            self.send_response(200);self.headers_common(mime,len(body));self.end_headers()
            if self.command!="HEAD":self.wfile.write(body)
        except (BrokenPipeError,ConnectionResetError):pass
        except OSError:self.reply(500,{"error":"Lecture impossible."})
    def do_POST(self):
        if not self.same_origin():return self.reply(403,{"error":"Origine refusée."})
        try:path=self.get_path()
        except ValueError:return self.reply(400,{"error":"Chemin invalide."})
        if path=="/api/logout":
            with lock:sessions.pop(self.sid(),None)
            return self.reply(204,None,{"Set-Cookie":self.cookie("",0)})
        if path=="/api/session":
            if not rate("auth:"+self.client_address[0],50,60):return self.reply(429,{"error":"Trop de tentatives de connexion."})
            try:
                payload=self.read_json(9000)
                sid,s=new_session(payload.get("access_token"),self.sid())
            except (ValueError,TimeoutError,OSError):return self.reply(400,{"error":"Requête de session invalide."})
            if not sid:return self.reply(401,{"error":"Session non vérifiée."},{"Set-Cookie":self.cookie("",0)})
            return self.reply(204,None,{"Set-Cookie":self.cookie(sid,max(1,int(s["expires"]-now())))})
        if path=="/api/ai":
            session=self.session()
            if not session:return self.reply(401,{"error":"Connexion requise."})
            verified=verify_token(session["token"])
            if not verified:return self.reply(401,{"error":"Session expirée ou non vérifiée."})
            try:
                p=self.read_json(15000)
                task=p.get("task");brief=p.get("brief");lang=p.get("lang","fr")
                if task not in BASE_TASKS+BETA_TASKS or lang not in ("fr","en") or not isinstance(brief,str) or not 6<=len(brief.strip())<=2200:raise ValueError("Description invalide (6 à 2200 caractères).")
                rights=capabilities(verified)
                if task not in rights["tasks"]:return self.reply(403,{"error":"Fonction réservée au compte développeur."})
                if not rate("ai:"+session["uid"],24 if rights["beta"] else 8,300):return self.reply(429,{"error":"Patientez avant une nouvelle génération."})
                result=ai.generate(task,brief.strip(),lang)
                # If sign-out or renewal happened meanwhile, do not release result to invalid session.
                if not self.session():return self.reply(401,{"error":"Session terminée."})
                if task in BETA_TASKS:
                    latest=verify_token(session["token"])
                    if not latest or not capabilities(latest)["beta"]:return self.reply(403,{"error":"Accès développeur non vérifié."})
                return self.reply(200,result)
            except RuntimeError as err:return self.reply(503,{"error":str(err)})
            except (ValueError,TypeError,KeyError,json.JSONDecodeError):return self.reply(422,{"error":"Résultat ou requête invalide. Réessayez avec une description plus courte."})
            except (urllib.error.URLError,TimeoutError,OSError):return self.reply(503,{"error":"IA locale indisponible ou délai dépassé."})
        return self.reply(404,{"error":"Inconnu."})
def main():
    server=ThreadingHTTPServer((HOST,PORT),Handler)
    print(f"DemoLab Studio : {ORIGIN}/ (compte obligatoire)")
    print("Ne fermez pas cette fenêtre pendant votre travail. Ctrl+C pour arrêter.")
    # UI only. AI startup is lazy and never downloads a model.
    if not PREVIEW:threading.Timer(.5,lambda:webbrowser.open(ORIGIN+"/")).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close();ai.close()
if __name__=="__main__":main()
