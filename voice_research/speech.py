from pathlib import Path
import os

def _models_dir():
    return Path(os.environ.get("SAATI_VOICE_MODELS", ".models"))
