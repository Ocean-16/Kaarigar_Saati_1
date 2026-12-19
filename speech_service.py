"""Local speech with installed Mac voices and verified MMS fallback."""
import hashlib
import io
import json
import os
import re
import subprocess
import tempfile
import unicodedata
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
def synthesize(text, language, mac=False):
    if language not in (*MAC_VOICES, 'as-IN'):
        raise ValueError('Guidance speech is not available in this language yet.')
    if not isinstance(text, str) or not text.strip() or len(text) > 500:
        raise ValueError('Use a short spoken sentence.')
    # Bound CPU work instead of accumulating parallel model jobs.
    if not LOCK.acquire(timeout=2):
        raise RuntimeError('Speech is busy. Please try again.')
    try:
        if mac and language in MAC_VOICES:
            try:
                return mac_audio(text, language)
            except (OSError, subprocess.SubprocessError):
                pass
        import torch
        import soundfile as sf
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


MAC_VOICES = {
    'en-IN': ('Tara', 163, 'Kaarigar', 'Saathi', 'pin', 'rupees'),
    'hi-IN': ('Lekha', 172, 'कारीगर', 'साथी', 'पिन', 'रुपये'),
    'te-IN': ('Geeta', 162, 'కారిగర్', 'సాథీ', 'పిన్', 'రూపాయలు'),
    'kn-IN': ('Soumya', 162, 'ಕಾರಿಗರ್', 'ಸಾಥಿ', 'ಪಿನ್', 'ರೂಪಾಯಿ'),
}


def pronunciation(text, language):
    _, _, artisan, companion, pin, rupees = MAC_VOICES[language]
    # Only plain text reaches the synthesizer. Strip embedded speech commands.
    text = re.sub(r'[\[\]\x00-\x1f]', ' ', unicodedata.normalize('NFC', text))
    for pattern, spoken in [(r'\bkaa?rigaa?r\b', artisan), (r'\bsaa?thi\b|\bsaati\b', companion),
                            (r'\bPIN\b', pin)]:
        text = re.sub(pattern, spoken, text, flags=re.I)
    text = re.sub(r'(?:₹|\bINR\b|\bRs\.?)\s*(\d[\d,]*\d(?:\.\d+)?|\d(?:\.\d+)?)',
                  lambda m: m[1].replace(',', '') + ' ' + rupees, text)
    return ' '.join(text.split())


def mac_audio(text, language):
    voice, rate, *_ = MAC_VOICES[language]
    with tempfile.TemporaryDirectory(prefix='saathi-') as folder:
        path = Path(folder) / 'speech.wav'
        subprocess.run(['/usr/bin/say', '-v', voice, '-r', str(rate), '-o', str(path),
                        '--file-format=WAVE', '--data-format=LEI16@22050'],
                       input=pronunciation(text, language).encode('utf-8'),
                       check=True, timeout=12, stderr=subprocess.DEVNULL)
        data = path.read_bytes()
        if len(data) < 5000 or not data.startswith(b'RIFF'):
            raise OSError('Empty speech output')
        return data
