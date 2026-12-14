"""Explicit setup for the free IS-Net cutout model; never downloads on a photo request."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile

MODEL='isnet-general-use'
URL='https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx'
UPSTREAM_MD5='fc16ebd8b0c10d971d3513d564d01e29'


def model_root():return Path(os.getenv('SAATI_IMAGE_MODELS',str(Path(__file__).parent/'.models'/'images')))


def digest(path,algorithm='sha256'):
    result=hashlib.new(algorithm)
    with path.open('rb') as file:
        for chunk in iter(lambda:file.read(2*1024*1024),b''):result.update(chunk)
    return result.hexdigest()


def checked_model(root):
    root=Path(root);path=root/(MODEL+'.onnx')
    try:
        expected=json.loads((root/'manifest.json').read_text())[MODEL]['sha256']
        if path.is_file() and digest(path)==expected:return path
    except (OSError,ValueError,KeyError):pass
    raise RuntimeError('Run python image_models.py --download to set up the free image model.')


def setup():
    import requests
    root=model_root();root.mkdir(parents=True,exist_ok=True);path=root/(MODEL+'.onnx')
    if not path.is_file():
        print('Downloading the free IS-Net background-removal model…',flush=True)
        with tempfile.NamedTemporaryFile(dir=root,delete=False,suffix='.part') as output:
            temporary=Path(output.name)
            try:
                with requests.get(URL,stream=True,timeout=(10,60)) as response:
                    response.raise_for_status();size=0
                    for chunk in response.iter_content(2*1024*1024):
                        size+=len(chunk)
                        if size>250*1024*1024:raise RuntimeError('Unexpected image model size.')
                        output.write(chunk)
                output.flush()
                if digest(temporary,'md5')!=UPSTREAM_MD5:raise RuntimeError('Image model checksum mismatch.')
                temporary.replace(path)
            finally:temporary.unlink(missing_ok=True)
    if digest(path,'md5')!=UPSTREAM_MD5:raise RuntimeError('Image model checksum mismatch.')
    (root/'manifest.json').write_text(json.dumps({MODEL:{'sha256':digest(path),'source':URL}},indent=2)+'\n')
    print('Image model verified. No API key or inference credits required.',flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--download',action='store_true',required=True)
    parser.parse_args();setup()
