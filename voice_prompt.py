"""Assemble the current spoken challenge from prerecorded prompts and digits."""
from io import BytesIO
from pathlib import Path
from wave import open as wav_open
from zipfile import ZipFile

from access import DIGIT_WORDS

PROMPTS = Path(__file__).resolve().parent/'static'/'voice-prompts'
RATE = 16000


def challenge_prompt(code, locale):
    if locale not in DIGIT_WORDS or len(code) != 4 or not code.isascii() or not code.isdecimal():
        raise ValueError('Invalid spoken challenge.')
    output = BytesIO()
    with ZipFile(PROMPTS/(locale+'.zip')) as clips, wav_open(output, 'wb') as combined:
        combined.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        for i, key in enumerate(('intro', *code)):
            with wav_open(BytesIO(clips.read(key+'.wav')), 'rb') as audio:
                if (audio.getnchannels(), audio.getsampwidth(), audio.getframerate()) != (1, 2, RATE):
                    raise RuntimeError('Invalid prompt audio.')
                if i:
                    millis = 250 if i > 1 else 400
                    combined.writeframesraw(bytes(RATE * millis // 1000 * 2))
                combined.writeframesraw(audio.readframes(audio.getnframes()))
    return output.getvalue()
