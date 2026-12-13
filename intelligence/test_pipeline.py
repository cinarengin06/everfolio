from engine import *
from media import extract,sample,command
from server import app,identity
from fastapi.testclient import TestClient
from PIL import Image,ImageDraw
from zipfile import ZipFile
import pymupdf,pytest,os
def proposed(**kw):
    return Proposal(title="Robotik",description="Etkinlik",category="certificate",**kw)
def result(text,kind="pdf",**kw):
    return enrich(proposed(**kw),[dict(kind=kind,pages=[text])])
def test_participation():
    r=result("Katılım belgesi",award="Winner",ranking="Birinci")
    assert 'award' not in r and 'ranking' not in r and r['achievement']['value']=='Katılım'
def test_rank():
    assert result("First place",ranking="First place")['ranking']['origin']=='extracted'
def test_missing():
    assert 'date' not in result("Certificate",date='2025-08-05')
def test_school_photo():
    assert 'role' not in result("Team leader","image",role="Team leader")
def test_video(tmp_path):
    p=tmp_path/'clip.mp4'
    command(['ffmpeg','-v','error','-f','lavfi','-i','testsrc2=duration=3:size=240x160:rate=5','-c:v','mpeg4',str(p)])
    r=extract(p)
    assert r['kind']=='video' and len(r['images'])==2
def test_slides(tmp_path):
    p=tmp_path/'talk.pptx'
    with ZipFile(p,'w') as z:
        z.writestr('[Content_Types].xml','<types/>')
        z.writestr('ppt/presentation.xml','<page/>')
        for i in [2,1]:z.writestr(f'ppt/slides/slide{i}.xml',f'<t xmlns="example">Robot {i}</t>')
    assert extract(p)['pages']==['Robot 1','Robot 2']
def test_multipage(tmp_path):
    p=tmp_path/'test.pdf';doc=pymupdf.open()
    for _ in range(3):doc.new_page().insert_text((50,70),'Designing the robotics team prototype')
    doc.save(p)
    assert len(extract(p)['pages'])==3
def test_multiple():
    class Stub:
        def infer(self,text,images,language):
            assert "Slide" in text and "Robot" in text
            return proposed(),{}
    d=lambda name:dict(kind='pdf',pages=[name],partial=False,images=[])
    assert 'fields' in analyze([d('Slide'),d('Robot')],Stub())
def test_unreadable(tmp_path):
    p=tmp_path/'bad.pdf';p.write_bytes(b'no document')
    with pytest.raises(ValueError):extract(p)
def test_invalid_ai():
    with pytest.raises(ValueError):Proposal.model_validate({'category':'award'})
def test_long_video():
    assert len(sample(7200))==4
def test_auth():
    client=TestClient(app)
    assert client.get('/intelligence/k').status_code==401
    import server
    server.jobs['k']=dict(until=time.time()+60,uid='owner')
    app.dependency_overrides[identity]=lambda:'other'
    assert client.delete('/intelligence/k').status_code==404
    app.dependency_overrides[identity]=lambda:'owner'
    assert client.delete('/intelligence/k').status_code==200
    assert client.get('/intelligence/k').status_code==404
    app.dependency_overrides.clear()
@pytest.mark.skipif(not os.getenv('LLAMA_URL'),reason='local vision server required')
def test_vision(tmp_path):
    p=tmp_path/'certificate.png'
    im=Image.new('RGB',(850,460),'white')
    ImageDraw.Draw(im).multiline_text((30,75),'ROBOTICS CLUB\nCertificate of Participation\nDeniz\n2026-05-15',fill="black",font_size=38,spacing=16);im.save(p)
    r=analyze([extract(p)],Ollama())
    print(r)
    assert r['fields']['title'] and 'ranking' not in r['fields'] and 'award' not in r['fields']

def test_audio_pcm(tmp_path,monkeypatch):
    import media
    from types import SimpleNamespace
    class Recognizer:
        def transcribe(self,audio,**kwargs):
            assert audio.dtype.name=='float32' and len(audio)==16000
            return [SimpleNamespace(start=0.0,text='Robot')],None
    monkeypatch.setattr(media,'whisper',lambda:Recognizer())
    p=tmp_path/'talk.wav'
    command(['ffmpeg','-v','error','-f','lavfi','-i','sine=duration=1',str(p)])
    assert extract(p)['pages']==['0.0s Robot']
