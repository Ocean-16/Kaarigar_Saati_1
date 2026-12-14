"""Explicit, pinned download of the optional free photo-description model."""
import argparse,json,os
from pathlib import Path
from image_models import digest
REPO='Salesforce/blip-image-captioning-base'
REVISION='6113b5d47c9c19df3a8ea1f8cb2befc835a60a52'
FILES=('config.json','model.safetensors','preprocessor_config.json','special_tokens_map.json','tokenizer.json','tokenizer_config.json','vocab.txt','README.md')
def root():return Path(os.getenv('SAATI_CAPTION_MODELS',str(Path(__file__).parent/'.models'/'caption')))
def checked(folder):
    folder=Path(folder)
    try:
        manifest=json.loads((folder/'manifest.json').read_text())
        if manifest['revision']!=REVISION:raise ValueError('revision')
        for name in FILES:
            if digest(folder/name)!=manifest['files'][name]:raise ValueError('checksum')
        return folder
    except (OSError,KeyError,ValueError):raise RuntimeError('Set up the optional image caption model with python caption_models.py --download.') from None

def setup():
    from huggingface_hub import snapshot_download
    folder=root();folder.mkdir(parents=True,exist_ok=True)
    snapshot_download(REPO,revision=REVISION,allow_patterns=list(FILES),local_dir=folder)
    (folder/'manifest.json').write_text(json.dumps({'repository':REPO,'revision':REVISION,'files':{name:digest(folder/name) for name in FILES}},indent=2)+'\n')
    checked(folder);print('Free caption model downloaded and verified; no inference API credits.',flush=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--download',required=True,action='store_true');parser.parse_args();setup()
