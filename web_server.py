"""Hosted WSGI preview of DemoLab. Run behind managed HTTPS only.
One threaded worker; sessions are opaque, memory-only and expire on restart.
Cloud Qwen intentionally off unless a suitably provisioned host explicitly enables it.
"""
import json, mimetypes, os, re, urllib.parse, urllib.request, urllib.error
from http.cookies import SimpleCookie
from http import HTTPStatus
from pathlib import Path
import server as core

ORIGIN = os.environ.get("DEMOLAB_PUBLIC_ORIGIN") or os.environ.get("RENDER_EXTERNAL_URL","")
u=urllib.parse.urlsplit(ORIGIN)
if u.scheme!="https" or not u.hostname or u.username or u.password or u.path not in ("","/") or u.query or u.fragment:
    raise RuntimeError("Set DEMOLAB_PUBLIC_ORIGIN to the exact HTTPS public origin.")
ORIGIN=ORIGIN.rstrip("/")
HOST=u.netloc
COOKIE="__Host-demolab_sid"
AI_ENABLED=os.getenv("DEMOLAB_ENABLE_SERVER_AI")=="1"
PUBLIC=core.PUBLIC
MAX_BODY=16000

def respond(start_response,status,body=None,content_type="application/json; charset=utf-8",extra=(),head=False):
    if body is None: data=b""
    elif isinstance(body,bytes):data=body
    else:data=json.dumps(body,ensure_ascii=False).encode()
    csp=f"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' {core.SUPABASE} wss://{urllib.parse.urlparse(core.SUPABASE).hostname}; font-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; worker-src 'self' blob:"
    headers=[("Content-Type",content_type),("Content-Length",str(len(data))),("Cache-Control","no-store"),("X-Content-Type-Options","nosniff"),("X-Frame-Options","DENY"),("Referrer-Policy","no-referrer"),("Permissions-Policy","camera=(), microphone=(), geolocation=()"),("Content-Security-Policy",csp),("Strict-Transport-Security","max-age=31536000")]
    start_response(f"{status} {HTTPStatus(status).phrase}",headers+list(extra))
    return [] if head else [data]

def sid(environ):
    try:
        c=SimpleCookie();c.load(environ.get("HTTP_COOKIE",""));v=c.get(COOKIE)
        return v.value if v and re.fullmatch(r"[A-Za-z0-9_-]{43}",v.value) else None
    except Exception:return None

def cookie(value="",age=0):
    return ("Set-Cookie",f"{COOKIE}={value}; Path=/; Max-Age={age}; Secure; HttpOnly; SameSite=Strict")

def read_json(env):
    if env.get("CONTENT_TYPE","").split(";")[0]!="application/json":raise ValueError()
    n=int(env.get("CONTENT_LENGTH") or "0")
    if n<1 or n>MAX_BODY:raise ValueError()
    payload=json.loads(env["wsgi.input"].read(n))
    if not isinstance(payload,dict):raise ValueError()
    return payload

def edge_request(token,data):
    if data.get("action") not in {"status","reserveAsset","deleteAsset"}:return 403,{"error":"Action indisponible sur le studio hébergé."}
    req=urllib.request.Request(core.SUPABASE+"/functions/v1/"+core.CONFIG["edge"],headers={"apikey":core.PUBLIC_KEY,"Authorization":"Bearer "+token,"Content-Type":"application/json","Accept":"application/json"},data=json.dumps(data).encode(),method="POST")
    try:
        with urllib.request.urlopen(req,timeout=18) as res:
            return res.status,json.loads(res.read(256001))
    except urllib.error.HTTPError as ex:
        try:return ex.code,json.loads(ex.read(256001))
        except Exception:return 503,{"error":"Service cloud indisponible."}
    except Exception:return 503,{"error":"Service cloud indisponible."}

def application(env,start_response):
    path=env.get("PATH_INFO","/");method=env.get("REQUEST_METHOD","GET");head=method=="HEAD"
    def out(code,body=None,**kw):return respond(start_response,code,body,head=head,**kw)
    def redir(target):return out(302,extra=[("Location",target)])
    if path=="/healthz" and method in ("GET","HEAD"):return out(200,{"ok":True})
    if env.get("HTTP_HOST")!=HOST:return out(400,{"error":"Hôte non autorisé."})
    if "\\" in path or "\x00" in path or any(p in (".","..") for p in path.split("/")):return out(400,{"error":"Chemin invalide."})
    if method not in ("GET","HEAD","POST"):return out(405,{"error":"Méthode refusée."})
    session_id=sid(env);session=core.get_session(session_id)
    def verified():return core.verify_token(session["token"]) if session else None
    if method=="POST":
        if env.get("HTTP_ORIGIN")!=ORIGIN or env.get("HTTP_SEC_FETCH_SITE","same-origin")!="same-origin":return out(403,{"error":"Origine refusée."})
        if path=="/api/logout":
            with core.lock:core.sessions.pop(session_id,None)
            return out(204,extra=[cookie()])
        if path=="/api/session":
            if not core.rate("host-auth:"+env.get("REMOTE_ADDR","unknown"),50,60):return out(429,{"error":"Trop de tentatives."})
            try:
                payload=read_json(env);new_id,new=core.new_session(payload.get("access_token"),session_id)
            except (ValueError,TypeError,KeyError):return out(400,{"error":"Session invalide."})
            if not new_id:return out(401,{"error":"Compte non vérifié."},extra=[cookie()])
            return out(204,extra=[cookie(new_id,max(1,int(new["expires"]-core.now())))])
        if path not in ("/api/cloud","/api/ai"):return out(404,{"error":"Inconnu."})
        claimant=verified()
        if not claimant or claimant["uid"]!=session["uid"]:return out(401,{"error":"Connexion vérifiée requise."})
        try:payload=read_json(env)
        except (ValueError,TypeError,KeyError):return out(400,{"error":"Requête invalide."})
        if path=="/api/cloud":
            if not core.rate("host-cloud:"+claimant["uid"],30,60):return out(429,{"error":"Trop de requêtes."})
            code,result=edge_request(session["token"],payload)
            if not core.get_session(session_id):return out(401,{"error":"Session terminée."})
            return out(code if code in HTTPStatus._value2member_map_ else 503,result)
        if not AI_ENABLED:return out(503,{"error":"Le modèle Qwen n’est pas installé sur cet hébergement. Utilisez le studio local."})
        rights=core.capabilities(claimant)
        task=payload.get("task");brief=payload.get("brief");lang=payload.get("lang","fr")
        if task not in rights["tasks"]:return out(403,{"error":"Accès refusé."})
        if not isinstance(brief,str) or not 6<=len(brief.strip())<=2200 or lang not in ("fr","en"):return out(400,{"error":"Description invalide."})
        if not core.rate("host-ai:"+claimant["uid"],8,300):return out(429,{"error":"Patientez avant une nouvelle génération."})
        try:
            result=core.ai.generate(task,brief.strip(),lang)
            if not core.get_session(session_id) or not verified():return out(401,{"error":"Session terminée."})
            if task in core.BETA_TASKS and not core.capabilities(verified())["beta"]:return out(403,{"error":"Accès développeur non vérifié."})
            return out(200,result)
        except Exception:return out(503,{"error":"Moteur IA indisponible."})
    if path=="/":return redir("/dashboard.html" if session else "/login.html")
    if path in ("/api/ai/status","/api/capabilities"):
        claimant=verified()
        if not claimant:return out(401,{"error":"Connexion requise."})
        if path=="/api/capabilities":return out(200,{**core.capabilities(claimant),"hosted":True})
        if AI_ENABLED:return out(200,core.ai.status())
        return out(200,{"available":False,"model":"Qwen2.5 1.5B (version locale)","reason":"Le serveur hébergé n’exécute pas Qwen. L’IA locale reste disponible dans la version Windows/Mac ; aucun service payant n’est actif."})
    if path.startswith("/api/"):return out(404,{"error":"Inconnu."})
    if path not in PUBLIC and not session:return redir("/login.html") if path.endswith(".html") or "." not in path else out(401,{"error":"Connexion requise."})
    if path in core.DEV_ASSETS:
        claimant=verified()
        if not claimant:return out(401,{"error":"Connexion requise."})
        if not core.capabilities(claimant)["beta"]:return out(403,{"error":"Accès développeur requis."})
    try:
        p=(core.DIST/path.lstrip("/")).resolve();p.relative_to(core.DIST.resolve())
        if not p.is_file():return out(404,{"error":"Inconnu."})
        typ=mimetypes.guess_type(p.name)[0] or "application/octet-stream"
        if p.suffix in (".js",".css",".html"):typ=("application/javascript" if p.suffix==".js" else typ)+"; charset=utf-8"
        return out(200,p.read_bytes(),content_type=typ)
    except (OSError,ValueError):return out(404,{"error":"Inconnu."})
