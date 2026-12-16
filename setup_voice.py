"""Install pinned local voice models for the demo. Run after requirements-speaker.txt."""
import hashlib
import json
import os
from pathlib import Path
import shutil
from tempfile import NamedTemporaryFile


ROOT = Path(os.getenv('SAATI_VOICE_MODELS', '.models'))
BASE_HASH = 'ed3a0b6b1c0edf879ad9b11b1af5a0e6ab5db9205f891f668f8b0e6c6326e34e'
ENGLISH_HASH = '25a8566e1d0c1e2231d1c762132cd20e0f96a85d16145c3a00adf5d1ac670ead'
WHISPER = 'https://openaipublic.azureedge.net/main/whisper/models/'
FILES = {
    'authenticity/vad/model.onnx': (
        'https://raw.githubusercontent.com/snakers4/silero-vad/446da2ad/src/silero_vad/data/silero_vad.onnx',
        'f6f4407b41e05e277e7f5cfd9b9ae957b1dfe763c6076a934734c0b448e09b31'),
    'authenticity/speaker/model.onnx': (
        'https://huggingface.co/Wespeaker/wespeaker-voxceleb-resnet34-LM/resolve/f0c48c298fd835726c27956a5d617bad7115627e/voxceleb_resnet34_LM.onnx',
        '7bb2f06e9df17cdf1ef14ee8a15ab08ed28e8d0ef5054ee135741560df2ec068'),
    'whisper/base.pt': (f'{WHISPER}{BASE_HASH}/base.pt', BASE_HASH),
    'whisper/base.en.pt': (f'{WHISPER}{ENGLISH_HASH}/base.en.pt', ENGLISH_HASH),
}


def matches(path, digest):
    if not path.is_file():
        return False
    sha = hashlib.sha256()
    with path.open('rb') as src:
        for chunk in iter(lambda: src.read(1024*1024), b''):
            sha.update(chunk)
    return sha.hexdigest() == digest


def install(name, url, digest):
    import requests

    dest = ROOT / name
    if dest.exists():
        if matches(dest, digest):
            print(f'Verified {name}', flush=True)
            return
        raise ValueError(f'Unexpected file at {dest}. Choose a separate SAATI_VOICE_MODELS directory.')
    dest.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=dest.parent, delete=False) as out:
        temp = Path(out.name)
    try:
        cache = Path.home()/'.cache'/name
        print(f'Installing {name}', flush=True)
        if name.startswith('whisper/') and matches(cache, digest):
            shutil.copyfile(cache, temp)
        else:
            with requests.get(url, stream=True, timeout=(10, 90)) as response, temp.open('wb') as out:
                response.raise_for_status()
                for chunk in response.iter_content(1024*1024):
                    out.write(chunk)
        if not matches(temp, digest):
            raise ValueError(f'Checksum mismatch for {name}')
        temp.replace(dest)
    finally:
        temp.unlink(missing_ok=True)


if __name__ == '__main__':
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parent/'.env')
    ROOT = Path(os.getenv('SAATI_VOICE_MODELS', '.models'))
    manifest = ROOT/'authenticity'/'manifest.json'
    data = json.loads(manifest.read_text()) if manifest.exists() else {}
    for name, (url, digest) in FILES.items():
        install(name, url, digest)
        if name.startswith('authenticity/'):
            data[name.split('/', 1)[1]] = {'sha256': digest}
    manifest.write_text(json.dumps(data, indent=2))
    print('Local speech and speaker models verified.')
