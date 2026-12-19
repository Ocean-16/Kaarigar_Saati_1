"""Install the optional Vercel sign-in runtime during the build."""
import json
import os
from pathlib import Path
import shutil
import subprocess

import setup_vision
from setup_voice import FILES as CORE_MODELS

ROOT = Path(__file__).resolve().parent
BUNDLE = ROOT/'hosted_voice_bundle'
REGIONAL = 'https://huggingface.co/ARTPARK-IISc/SraVaani-1.0/resolve/a7254684e699e464fb70d10ad301e28fa0330cad/'
WHISPER = 'https://openaipublic.azureedge.net/main/whisper/models/'


def install():
    if BUNDLE.exists():
        shutil.rmtree(BUNDLE)
    if os.getenv('SAATI_VERCEL_VOICE') != '1':
        return

    packages = BUNDLE/'packages'
    packages.mkdir(parents=True)
    subprocess.run([
        'uv', 'pip', 'install', '--no-cache', '--target', str(packages),
        '--index', 'https://download.pytorch.org/whl/cpu',
        '--index-strategy', 'unsafe-best-match',
        '-r', str(ROOT/'requirements-voice-vercel.txt'),
    ], check=True)

    models = BUNDLE/'models'
    # English uses base.en and Hindi/Telugu can fall back to small.
    # Skip the redundant base model on Vercel.
    for name, (url, checksum) in CORE_MODELS.items():
        if name.startswith('authenticity/'):
            setup_vision.download(url, models/name, checksum)
    manifest = {name.removeprefix('authenticity/'): {'sha256': digest}
                for name, (_, digest) in CORE_MODELS.items() if name.startswith('authenticity/')}
    (models/'authenticity'/'manifest.json').write_text(json.dumps(manifest))

    checksums = json.loads((ROOT/'hosted_voice_checksums.json').read_text())
    for name, checksum in checksums.items():
        filename = Path(name).name
        url = REGIONAL+filename if name.startswith('asr/') else f'{WHISPER}{checksum}/{filename}'
        setup_vision.download(url, models/name, checksum)

    (BUNDLE/'ready').touch()
    print('Voice sign-in model bundle verified.')


if __name__ == '__main__':
    install()
