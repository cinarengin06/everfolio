from media import extract
from engine import analyze,Ollama
import pymupdf,json
from pathlib import Path
p=Path('/tmp/ever-example.pdf')
d=pymupdf.open()
d.new_page().insert_text((50,100),'ROBOTICS WORKSHOP\nCertificate of Participation\nDeniz\n2026-05-15\nSTEM Club')
d.save(p)
print(json.dumps(analyze([extract(p)],Ollama()),ensure_ascii=False))
