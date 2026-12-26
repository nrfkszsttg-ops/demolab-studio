"""One-time, opt-in installation of genuine on-device AI.
Official pinned open model and runtime, sizes and SHA-256 verified.
No package manager, admin privilege, account, API key, or paid service.
"""
import hashlib,json,os,platform,shutil,sys,tarfile,tempfile,urllib.request,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
DEST=ROOT/"local-ai"
RELEASE="b13718"
BASE="https://github.com/ggml-org/llama.cpp/releases/download/"+RELEASE+"/"
FILES={
 ("Windows","x86_64"):("llama-b13718-bin-win-cpu-x64.zip",27791604,"ca89c205048e38ec40f2408b8b9d1b5092db20c12e1ad4c71596c2c6f96a5c78"),
 ("Windows","arm64"):("llama-b13718-bin-win-cpu-arm64.zip",15610626,"6497a5d62c2417701ce5d7ec1080df771ca4f9cb6acee4f2d6c2785d67832ed9"),
 ("Linux","x86_64"):("llama-b13718-bin-ubuntu-x64.tar.gz",24831735,"0aeb71e7a2227da4e52ce64b9af50a5eb7d232730f846cd3d586392cbd50e0ff"),
 ("Darwin","arm64"):("llama-b13718-bin-macos-arm64.tar.gz",17924462,"51e7cdb802fd2cf885bee0ef85ae0af97c4d39527b25d0cc19825ac86fbfd852"),
}
MODEL="qwen2.5-1.5b-instruct-q4_k_m.gguf"
MODEL_URL="https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/91cad51170dc346986eccefdc2dd33a9da36ead9/"+MODEL+"?download=true"
MODEL_BYTES=1117320736
MODEL_HASH="6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e"
def sha(path):
 h=hashlib.sha256()
 with path.open('rb') as f:
  for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
 return h.hexdigest()
def download(url,dest,size,digest):
 if dest.is_file() and dest.stat().st_size==size and sha(dest)==digest:
  print("Fichier déjà vérifié :",dest.name);return
 tmp=dest.with_suffix(dest.suffix+".part")
 # Never trust a previous partial or an unverified binary.
 h=hashlib.sha256();received=0;last=0
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"DemoLab-Studio-Local/0.4"}),timeout=60) as response,tmp.open('wb') as out:
   while True:
    block=response.read(1024*1024)
    if not block:break
    received+=len(block)
    if received>size:raise ValueError("Taille inattendue.")
    h.update(block);out.write(block)
    pct=received*100//size
    if pct>=last+5:print(f"{dest.name}: {pct} %",flush=True);last=pct
  if received!=size or h.hexdigest()!=digest:raise ValueError("Intégrité incorrecte ; fichier non installé.")
  os.replace(tmp,dest);print("SHA-256 vérifié :",dest.name)
 except BaseException:
  tmp.unlink(missing_ok=True);raise
def check_path(root,name):
 p=(root/name).resolve()
 p.relative_to(root.resolve())
 return p
def extract(archive,dest):
 if archive.name.endswith(".zip"):
  with zipfile.ZipFile(archive) as z:
   total=0
   for info in z.infolist():
    check_path(dest,info.filename)
    if (info.external_attr>>16)&0o170000==0o120000:raise ValueError("Lien ZIP non autorisé.")
    total+=info.file_size
   if total>750_000_000:raise ValueError("Archive trop grande.")
   z.extractall(dest)
 else:
  with tarfile.open(archive,"r:gz") as t:
   total=0
   for m in t:
    check_path(dest,m.name)
    if not (m.isfile() or m.isdir() or m.issym() or m.islnk()):raise ValueError("Type d'archive non autorisé.")
    if m.issym():check_path(dest,str(Path(m.name).parent/m.linkname))
    if m.islnk():check_path(dest,m.linkname)
    total+=m.size
   if total>750_000_000:raise ValueError("Archive trop grande.")
   # The official verified archive may contain internal library symlinks.
   if sys.version_info>=(3,12):t.extractall(dest,filter="data")
   else:t.extractall(dest)
def main():
 arch=platform.machine().lower();arch="x86_64" if arch in ("amd64","x64","x86_64") else "arm64" if arch in ("aarch64","arm64") else arch
 key=(platform.system(),arch)
 if key not in FILES:raise SystemExit("Architecture non prise en charge automatiquement. Installez Ollama à partir de https://ollama.com/download puis lancez : ollama pull qwen2.5:1.5b")
 print("IA locale DemoLab · Qwen2.5 1.5B Instruct (Apache-2.0) + llama.cpp (MIT)")
 print("Téléchargement de 1,15 Go environ. Le modèle fonctionne ensuite sans Internet ; la connexion au compte nécessite Internet.")
 print("Aucun paiement. Les fichiers restent dans ce dossier.")
 if input("Continuer ? [o/N] ").strip().lower() not in ("o","oui","y","yes"):return
 DEST.mkdir(exist_ok=True)
 if shutil.disk_usage(DEST).free < 2_500_000_000:raise SystemExit("Libérez au moins 2,5 Go d'espace disque.")
 filename,sz,digest=FILES[key];archive=DEST/filename
 download(BASE+filename,archive,sz,digest)
 download(MODEL_URL,DEST/MODEL,MODEL_BYTES,MODEL_HASH)
 with tempfile.TemporaryDirectory(prefix="runtime-",dir=DEST) as d:
  staged=Path(d)/"runtime";staged.mkdir();extract(archive,staged)
  exe="llama-server.exe" if os.name=="nt" else "llama-server"
  if not any(staged.rglob(exe)):raise ValueError("Moteur absent de l'archive.")
  runtime=DEST/"runtime"
  if runtime.exists():
   old=DEST/("runtime-backup-"+str(__import__('time').time_ns()));runtime.rename(old)
  staged.rename(runtime)
 (DEST/"installed.json").write_text(json.dumps({"model":MODEL,"model_sha256":MODEL_HASH,"runtime":RELEASE,"runtime_archive_sha256":digest},indent=2))
 print("Installation vérifiée. Relancez DemoLab avec DEMARRER-WINDOWS.cmd (ou DEMARRER-MAC.command).")
if __name__=="__main__":
 try:main()
 except (OSError,ValueError,urllib.error.URLError,tarfile.TarError,zipfile.BadZipFile) as e:
  print("Installation interrompue :",e);sys.exit(1)
