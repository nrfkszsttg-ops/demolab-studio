"""Local gateway integration tests using fake auth verifier solely in test process.
The actual Supabase + Qwen flow was additionally exercised manually in-browser.
"""
import base64,json,sys,threading,unittest,urllib.request,urllib.error,time
from unittest.mock import patch
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
class Gateway(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.original=server.verify_token
  server.verify_token=lambda token: {"uid":"test-user","expires":time.time()+900,"token":token,"role":"developer" if token=="qa-dev" else "member"} if token in ("qa-token","qa-dev") else None
  cls.http=server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
  cls.port=cls.http.server_port
  server.PREVIEW=False;server.PORT=cls.port;server.ORIGIN=f"http://127.0.0.1:{cls.port}"
  cls.url=server.ORIGIN
  cls.thread=threading.Thread(target=cls.http.serve_forever,daemon=True);cls.thread.start()
  cls.opener=urllib.request.build_opener(NoRedirect(),urllib.request.ProxyHandler({}))
 @classmethod
 def tearDownClass(cls):
  cls.http.shutdown();cls.http.server_close();server.verify_token=cls.original;server.sessions.clear()
 def req(self,path,body=None,cookie=None,origin=None):
  hdr={}
  if cookie:hdr["Cookie"]=cookie
  if body is not None:hdr.update({"Origin":origin or self.url,"Content-Type":"application/json"})
  q=urllib.request.Request(self.url+path,data=None if body is None else json.dumps(body).encode(),headers=hdr)
  try:
   with self.opener.open(q,timeout=10) as r:return r.status,r.headers,r.read()
  except urllib.error.HTTPError as e:return e.code,e.headers,e.read()
 def test_protected(self):
  for p in ("/","/index.html","/dashboard.html","/editor.html","/pricing.html","/templates.html"):
   status,heads,_=self.req(p);self.assertEqual(status,302);self.assertEqual(heads["Location"],"/login.html")
  for p in ("/app.js","/project-pack.js","/api/ai/status"):self.assertEqual(self.req(p)[0],401)
  self.assertEqual(self.req("/login.html")[0],200)
 def test_cookie_and_logout(self):
  status,heads,_=self.req("/api/session",{"access_token":"qa-token"})
  self.assertEqual(status,204);cookie=heads["Set-Cookie"];self.assertIn("HttpOnly",cookie);self.assertIn("SameSite=Strict",cookie)
  sid=cookie.split(";")[0]
  self.assertEqual(self.req("/editor.html",cookie=sid)[0],200)
  self.assertEqual(self.req("/api/logout",{},sid)[0],204)
  self.assertEqual(self.req("/editor.html",cookie=sid)[0],302)
 def test_invalid_and_csrf(self):
  self.assertEqual(self.req("/api/session",{"access_token":"forged"})[0],401)
  self.assertEqual(self.req("/api/session",{"access_token":"qa-token"},origin="https://example.invalid")[0],403)
  self.assertEqual(self.req("/api/ai",{"task":"copy","brief":"Test content"})[0],401)
 def test_developer_roles(self):
  for token,expected in (("qa-token",False),("qa-dev",True)):
   status,heads,_=self.req("/api/session",{"access_token":token})
   self.assertEqual(status,204);cookie=heads["Set-Cookie"].split(";")[0]
   status,_,body=self.req("/api/capabilities",cookie=cookie)
   self.assertEqual(status,200); rights=json.loads(body);self.assertEqual(rights["beta"],expected)
   self.assertEqual("campaign" in rights["tasks"],expected)
   self.assertEqual(self.req("/developer.html",cookie=cookie)[0],200 if expected else 403)
   self.assertEqual(self.req("/developer.js",cookie=cookie)[0],200 if expected else 403)
   original=server.ai.generate
   try:
    server.ai.generate=lambda *args:{"result":{"test":"beta"}}
    self.assertEqual(self.req("/api/ai",{"task":"campaign","brief":"A product for notes"},cookie=cookie)[0],200 if expected else 403)
   finally: server.ai.generate=original
   self.req("/api/logout",{},cookie)
  self.assertEqual(self.req("/api/capabilities")[0],401)
 def test_expired(self):
  s,heads,_=self.req("/api/session",{"access_token":"qa-token"})
  c=heads["Set-Cookie"].split(";")[0];sid=c.split("=",1)[1]
  server.sessions[sid]["expires"]=0
  self.assertEqual(self.req("/dashboard.html",cookie=c)[0],302)
class RoleClaims(unittest.TestCase):
 def test_only_admin_metadata_grants_beta(self):
  uid="12345678-1234-1234-1234-123456789012"
  payload={"sub":uid,"role":"authenticated","exp":time.time()+300,"iss":server.SUPABASE+"/auth/v1"}
  part=base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
  user={"id":uid,"email_confirmed_at":"2026-12-26","user_metadata":{"demolab_role":"developer"},"app_metadata":{}}
  class Response:
   def __enter__(self):return self
   def __exit__(self,*args):pass
   def read(self,*args):return json.dumps(user).encode()
  with patch("server.urllib.request.urlopen",return_value=Response()):
   self.assertEqual(server.verify_token("x."+part+".z")["role"],"member")
   user["app_metadata"]["demolab_role"]="developer"
   self.assertEqual(server.verify_token("x."+part+".z")["role"],"developer")
   user["email_confirmed_at"]=None
   self.assertIsNone(server.verify_token("x."+part+".z"))

if __name__=="__main__":unittest.main()
