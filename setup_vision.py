"""One-time model download. No shop data is needed or sent."""
import hashlib
from pathlib import Path
import requests

MODEL_DIR=Path(__file__).resolve().parent/'data'/'clip'
REV='6b7c523703ae26e39be4b03774966f8571c7f523'
BASE=f'https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/{REV}/'
FILES={'onnx/model_quantized.onnx':'0898a3facfdb27f0a041e57649b4989cfd094e4a0040d6ae75ed69917dfc7328',
       'tokenizer.json':'f7f3b7af117d467b58374797691a6438d3e6b9e9cef800dfd5dced7f697a90cd'}

def install():
    downloads=[(BASE+name,MODEL_DIR/Path(name).name,digest) for name,digest in FILES.items()]
    downloads.append(('https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx',
                      MODEL_DIR.parent/'vision'/'u2netp.onnx',
                      '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8'))
    for url,target,digest in downloads:
        name=target.name
        target.parent.mkdir(parents=True,exist_ok=True)
        if target.exists():
            with target.open('rb') as source:
                existing=hashlib.sha256()
                for chunk in iter(lambda:source.read(1024*1024),b''):
                    existing.update(chunk)
                if existing.hexdigest()==digest:
                    continue
        tmp=target.with_suffix('.part')
        sha=hashlib.sha256()
        with requests.get(url,stream=True,timeout=(15,90)) as response:
            response.raise_for_status()
            with tmp.open('wb') as out:
                for chunk in response.iter_content(1024*1024):
                    out.write(chunk)
                    sha.update(chunk)
        if digest and sha.hexdigest()!=digest:
            raise ValueError('Unexpected file checksum for '+name)
        tmp.replace(target)
        print(name,sha.hexdigest())

if __name__=='__main__':
    install()
