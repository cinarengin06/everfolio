"""Private, bounded media extraction. No external URLs or embedded scripts."""
import base64, io, json, subprocess, zipfile, re, os
from pathlib import Path
from functools import lru_cache
from defusedxml import ElementTree
from PIL import Image, ImageOps
import pillow_heif, pymupdf
pillow_heif.register_heif_opener()
Image.MAX_IMAGE_PIXELS=40_000_000
def command(argv,timeout=40):
    return subprocess.run(argv,capture_output=True,check=True,timeout=timeout).stdout
def picture(image):
    image=ImageOps.exif_transpose(image).convert('RGB')
    image.thumbnail((1120,1120))
    out=io.BytesIO()
    image.save(out,'JPEG',quality=83)
    return base64.b64encode(out.getvalue()).decode()
@lru_cache(maxsize=1)
def ocr_engine():
    from rapidocr_onnxruntime import RapidOCR
    return RapidOCR(intra_op_num_threads=2,inter_op_num_threads=1)
def ocr(jpg):
    rows,_=ocr_engine()(base64.b64decode(jpg))
    return ' '.join(x[1] for x in rows or [] if x[2]>.65)[:3500]
def office(p):
    with zipfile.ZipFile(p) as z:
        ppt='ppt/presentation.xml' in z.namelist()
        valid=lambda x: bool(re.fullmatch(r'ppt/slides/slide\d+\.xml',x)) if ppt else x=='word/document.xml'
        paths=sorted(filter(valid,z.namelist()),key=lambda s:(len(s),s))
        if not paths or '[Content_Types].xml' not in z.namelist() or sum(x.file_size for x in z.infolist())>65_000_000 or any(x.lower().endswith('vbaproject.bin') for x in z.namelist()): raise ValueError('office')
        return ('pptx' if ppt else 'docx'),[' '.join(e.text for e in ElementTree.fromstring(z.read(x)).iter() if e.tag.endswith('}t') and e.text)[:12000] for x in paths[:60]]
@lru_cache(maxsize=1)
def whisper():
    from faster_whisper import WhisperModel
    return WhisperModel(os.getenv("WHISPER_MODEL","tiny"),device="cpu",compute_type="int8",cpu_threads=3)
def sample(seconds):
    return sorted({round(seconds*x,2) for x in ([.04,.32,.63,.91] if seconds>15 else [.15,.65])})
def av(p):
    info=json.loads(command(['ffprobe','-v','error','-protocol_whitelist','file','-show_format','-show_streams','-of','json',str(p)]))
    dur=float(info['format'].get('duration',0))
    if not 0<dur<=14400:raise ValueError('duration')
    video=any(s['codec_type']=='video' and not s.get('disposition',{}).get('attached_pic') for s in info['streams'])
    args=['ffmpeg','-v','error','-nostdin','-protocol_whitelist','file','-threads','2']
    images=[]; text=[]
    if video:
        for t in sample(dur):
            raw=command(args+['-ss',str(t),'-i',str(p),'-frames:v','1','-vf','scale=640:-2','-f','image2pipe','-c:v','mjpeg','-'])
            if raw:images.append((str(t)+'s',picture(Image.open(io.BytesIO(raw)))))
    if any(s['codec_type']=='audio' for s in info['streams']):
        for start in ([0] if dur<=300 else [0,int(dur/2)-45,int(dur)-90]):
            raw=command(args+['-ss',str(start),'-i',str(p),'-t','300' if dur<=300 else '90','-ac','1','-ar','16000','-f','f32le','-'])
            import numpy as np
            if not raw:continue
            parts,_=whisper().transcribe(np.frombuffer(raw,dtype="<f4").copy(),beam_size=1,vad_filter=True)
            text.extend(f'{round(x.start+start,1)}s {x.text}' for x in parts)
    return ('video' if video else 'audio'),text,images,dur>300
def extract(p:Path):
    with p.open('rb') as f:head=f.read(32)
    images=[];partial=False
    if head.startswith(b'%PDF-'):
        kind='pdf'
        with pymupdf.open(p,filetype='pdf') as doc:
            partial=len(doc)>60
            pages=[]
            for i,page in enumerate(doc):
                if i>=60:break
                txt=page.get_text()[:6000]
                if len(txt.strip())<30 and len(images)<3:
                    scale=1100/max(page.rect.width,page.rect.height)
                    jpg=base64.b64encode(page.get_pixmap(matrix=pymupdf.Matrix(scale,scale)).tobytes('jpeg')).decode()
                    images.append((f'p{i+1}',jpg))
                    txt=ocr(jpg)
                elif not txt.strip():partial=True
                pages.append(txt)
    elif head.startswith(b'PK'):
        kind,pages=office(p)
    elif head.startswith((b'\xff\xd8',b'\x89PNG')) or head[8:12] in [b'heic',b'heix',b'mif1',b'WEBP']:
        kind='image'
        with Image.open(p) as img:jpg=picture(img)
        images=[('image',jpg)];pages=[ocr(jpg)]
    elif head[4:8]==b'ftyp' or head.startswith((b'RIFF',b'ID3',b'\xff\xfb',b'\xff\xf3',b'\xff\xf2',b'\x1aE\xdf\xa3',b'OggS',b'fLaC')):
        kind,pages,images,partial=av(p)
    else:raise ValueError("unsupported")
    limit=100_000_000 if kind in ('audio','video') else 20_000_000 if kind=='image' else 30_000_000
    if p.stat().st_size>limit:raise ValueError('size')
    if not images and not any(x.strip() for x in pages):raise ValueError('unreadable')
    return dict(kind=kind,pages=pages,images=images,partial=partial)
