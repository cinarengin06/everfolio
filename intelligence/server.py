import hashlib, os, secrets, tempfile, time, threading, shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import httpx
from fastapi import FastAPI, Header, HTTPException, UploadFile, Depends
from fastapi.staticfiles import StaticFiles
from media import extract
from engine import analyze,Ollama
app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
pool=ThreadPoolExecutor(max_workers=1)
jobs={}; guard=threading.RLock()
def identity(authorization:str=Header(default='')):
    if not authorization.startswith('Bearer '):raise HTTPException(401)
    try:
        r=httpx.get(os.environ['EXPO_PUBLIC_SUPABASE_URL']+'/auth/v1/user',headers={'apikey':os.environ['EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'],'Authorization':authorization},timeout=10)
        r.raise_for_status()
        return r.json()['id']
    except Exception:raise HTTPException(401)
def cleanup():
    with guard:
        for k,v in list(jobs.items()):
            if v['until']<time.time():jobs.pop(k,None)
def work(k,root,paths,language):
    try:
        with guard: job=jobs[k]
        docs=[]
        for i,p in enumerate(paths):
            if k not in jobs:return
            job.update(status='analyzing',progress=10+int(55*i/len(paths)))
            docs.append(extract(p))
        if k not in jobs:return
        job.update(status='preparing',progress=70)
        result=analyze(docs,Ollama(),language)
        job.update(status='ready',progress=100,result=result)
        print("usage",result['usage'],flush=True)
    except Exception as e:
        print("analysis failed",type(e).__name__,flush=True)
        if k in jobs:jobs[k].update(status='failed')
    finally:shutil.rmtree(root,ignore_errors=True)
@app.post('/intelligence')
def submit(files:list[UploadFile],consent:bool=False,retry:bool=False,lang:str='tr',uid=Depends(identity)):
    if not consent:raise HTTPException(403)
    if not 1<=len(files)<=6 or sum(f.size or 0 for f in files)>160000000:raise HTTPException(413)
    cleanup()
    root=Path(tempfile.mkdtemp());paths=[];hashes=[]
    try:
        for f in files:
            if not f.size or f.size>100000000:raise HTTPException(413)
            path=root/str(len(paths))
            with path.open('wb') as stream:shutil.copyfileobj(f.file,stream)
            with path.open('rb') as stream:digest=hashlib.file_digest(stream,'sha256').hexdigest()
            if digest not in hashes:hashes.append(digest);paths.append(path)
        with guard:
            mine=[(k,j) for k,j in jobs.items() if j['uid']==uid]
            for k,j in mine:
                if not retry and j['hashes']==hashes and j['lang']==lang and j['status']!='failed':
                    shutil.rmtree(root);return {'id':k,'cached':True}
            if len(jobs)>=24 or len(mine)>=8:raise HTTPException(429)
            k=secrets.token_urlsafe(24)
            jobs[k]=dict(uid=uid,lang=lang,hashes=hashes,until=time.time()+1800,status='queued',progress=5)
            pool.submit(work,k,root,paths,{'tr':'Türkçe','de':'German','it':'Italian','es':'Spanish','ar':'Arabic','ru':'Russian'}.get(lang,'English'))
            timer=threading.Timer(1801,cleanup);timer.daemon=True;timer.start()
            return {'id':k}
    except Exception:
        shutil.rmtree(root,ignore_errors=True);raise
def owned(key,uid):
    cleanup()
    j=jobs.get(key)
    if not j or j['uid']!=uid:raise HTTPException(404)
    return j
@app.get('/intelligence/{key}')
def read(key:str,uid=Depends(identity)):
    return {k:v for k,v in owned(key,uid).items() if k in ('status','progress','result','hashes')}
@app.delete('/intelligence/{key}')
def remove(key:str,uid=Depends(identity)):
    owned(key,uid);jobs.pop(key,None);return {'removed':True}
if os.getenv('EVERFOLIO_WEB'):
    app.mount('/',StaticFiles(directory=os.environ['EVERFOLIO_WEB'],html=True))
