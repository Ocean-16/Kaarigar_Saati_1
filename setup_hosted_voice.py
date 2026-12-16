"""Build Vercel's optional CPU voice sign-in runtime from public artifacts."""
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import shutil
import subprocess

from setup_vision import download
from setup_voice import FILES as CORE_MODELS

ROOT = Path(__file__).resolve().parent
BUNDLE = ROOT/'hosted_voice_bundle'
CTC = ('https://huggingface.co/parismitaglobalsolutions/indicconformer-sherpa-onnx/'
       'resolve/9721eb71eea141fae0982cfcdb9dd2e3d4953c4a/')


def install():
    if BUNDLE.exists():
        shutil.rmtree(BUNDLE)
    if os.getenv('SAATI_VERCEL_VOICE') != '1':
        return

    packages = BUNDLE/'packages'
    packages.mkdir(parents=True)
    subprocess.run([
        'uv', 'pip', 'install', '--target', str(packages),
        '-r', str(ROOT/'requirements-voice-vercel.txt'),
    ], check=True)

    models = BUNDLE/'models'
    manifest = {}
    downloads = []
    for name, (url, digest) in CORE_MODELS.items():
        if name.startswith('authenticity/'):
            downloads.append((url, models/name, digest))
            manifest[name.removeprefix('authenticity/')] = {'sha256': digest}

    checksums = json.loads((ROOT/'hosted_voice_checksums.json').read_text())
    downloads.extend((CTC+name, models/'ctc'/name, digest) for name, digest in checksums.items())
    with ThreadPoolExecutor(max_workers=3) as executor:
        for result in executor.map(lambda args: download(*args), downloads):
            pass

    (models/'authenticity'/'manifest.json').write_text(json.dumps(manifest))
    print('Voice bundle size (MiB):', sum(p.stat().st_size for p in BUNDLE.rglob('*') if p.is_file()) // 2**20)
    (BUNDLE/'ready').touch()
    print('Voice sign-in model bundle verified.')


if __name__ == '__main__':
    install()
