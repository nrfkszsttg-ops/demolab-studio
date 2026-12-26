import os,sys,unittest,io,json,time
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
os.environ["DEMOLAB_PUBLIC_ORIGIN"]="https://demolab.test"
os.environ.pop("DEMOLAB_ENABLE_SERVER_AI",None)
import web_server as web
import server as core

class TestHosted(unittest.TestCase):
 def setUp(self):
  self.verify=patch.object(core,"verify_token",side_effect=lambda t:{"uid":"u","expires":time.time()+900,"token":t,"role":"developer" if t=="dev" else "member"} if t in ("dev","member") else None)
  self.verify.start();core.sessions.clear();core.limits.clear()
 def tearDown(self):
  self.verify.stop();core.sessions.clear()
 def request(self,path,method="GET",body=None,cookie="",origin=None):
  raw=json.dumps(body).encode() if body is not None else b""
  env={"PATH_INFO":path,"REQUEST_METHOD":method,"HTTP_HOST":"demolab.test","REMOTE_ADDR":"test","HTTP_ORIGIN":origin or "https://demolab.test","HTTP_COOKIE":cookie,"CONTENT_TYPE":"application/json","CONTENT_LENGTH":str(len(raw)),"wsgi.input":io.BytesIO(raw)}
  response={}
  def start(status,headers):response.update(status=int(status.split()[0]),headers=dict(headers))
  data=b"".join(web.application(env,start));return response["status"],response["headers"],data
 def auth(self,t):
  code,headers,_=self.request("/api/session","POST",{"access_token":t});self.assertEqual(code,204)
  cookie=headers["Set-Cookie"];self.assertIn("Secure",cookie);self.assertIn("HttpOnly",cookie);self.assertIn("SameSite=Strict",cookie)
  return cookie.split(";",1)[0]
 def test_gates(self):
  self.assertEqual(self.request("/editor.html")[0],302)
  self.assertEqual(self.request("/app.js")[0],401)
  self.assertEqual(self.request("/login.html")[0],200)
  self.assertEqual(self.request("/api/session","POST",{"access_token":"fake"})[0],401)
  member=self.auth("member")
  self.assertEqual(self.request("/editor.html",cookie=member)[0],200)
  self.assertEqual(self.request("/developer.html",cookie=member)[0],403)
  self.assertEqual(self.request("/api/ai","POST",{"task":"copy","brief":"real content"},member)[0],503)
  dev=self.auth("dev")
  self.assertEqual(self.request("/developer.html",cookie=dev)[0],200)
  self.assertEqual(json.loads(self.request("/api/capabilities",cookie=dev)[2])["role"],"developer")
  self.assertEqual(self.request("/api/logout","POST",{},dev,origin="https://attacker.test")[0],403)
  self.assertEqual(self.request("/api/logout","POST",{},dev)[0],204)
  self.assertEqual(self.request("/developer.html",cookie=dev)[0],302)
 def test_cloud_proxy(self):
  s=self.auth("member")
  with patch.object(web,"edge_request",return_value=(200,{"payments_enabled":False})) as edge:
   self.assertEqual(self.request("/api/cloud","POST",{"action":"status"},s)[0],200)
   edge.assert_called_once_with("member",{"action":"status"})
  self.assertEqual(web.edge_request("member",{"action":"ai"})[0],403)
if __name__=="__main__":unittest.main()
