"""Shared local guidance speech; uses verified MMS files, never device voices."""
import hashlib
import io
import json
import os
import threading
from functools import lru_cache
from pathlib import Path

LOCK = threading.Lock()


@lru_cache(maxsize=4)
def load_voice(language):
    root = Path(os.environ.get('SAATI_TTS_MODELS', '.models/mms'))
    manifest = json.loads((root / 'manifest.json').read_text())
    folder = root / language
    for name in ('config.json', 'model.safetensors', 'special_tokens_map.json', 'tokenizer_config.json', 'vocab.json', 'README.md'):
        path = folder / name
        expected = manifest.get(language + '/' + name, {}).get('sha256')
        if not expected or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise RuntimeError('Speech model files need setup')
    from transformers import AutoTokenizer, VitsModel
    tokenizer = AutoTokenizer.from_pretrained(str(folder), local_files_only=True, trust_remote_code=False)
    model = VitsModel.from_pretrained(str(folder), local_files_only=True, trust_remote_code=False).eval()
    return tokenizer, model


@lru_cache(maxsize=64)
def synthesize(text, language):
    import unicodedata
    import torch
    import soundfile as sf
    if language not in ('en-IN', 'hi-IN', 'as-IN', 'te-IN'):
        raise ValueError('Guidance speech is not available in this language yet.')
    if not isinstance(text, str) or not text.strip() or len(text) > 500:
        raise ValueError('Use a short spoken sentence.')
    # Bound CPU work instead of accumulating parallel model jobs.
    if not LOCK.acquire(timeout=2):
        raise RuntimeError('Speech is busy. Please try again.')
    try:
        tokenizer, model = load_voice(language.split('-')[0])
        text = unicodedata.normalize('NFC', text)
        normalized = tokenizer.normalize_text(text)
        if any(unicodedata.category(c)[0] in 'LMN' and c not in tokenizer.encoder for c in normalized):
            raise ValueError('This voice needs the option names written in the selected language.')
        with torch.inference_mode(), torch.random.fork_rng():
            torch.manual_seed(0)
            waveform = model(**tokenizer(text, return_tensors='pt')).waveform[0].float().cpu().numpy()
        output = io.BytesIO()
        sf.write(output, waveform, model.config.sampling_rate, format='WAV', subtype='PCM_16')
        return output.getvalue()
    finally:
        LOCK.release()
