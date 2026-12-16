"""Local speech recognition for code recordings; no hosted speech API."""
import os
import threading
import re
from functools import lru_cache
from pathlib import Path

LOCK=threading.Lock()


def root():
    return Path(os.environ.get('SAATI_VOICE_MODELS','.models'))


@lru_cache(maxsize=1 if os.getenv('VERCEL')=='1' else 2)
def whisper_model(name):
    import whisper
    path=root()/'whisper'/(name+'.pt')
    # setup_voice.py installs the multilingual base model. Prefer a
    # language-specific upgrade when present, otherwise use the installed model.
    if not path.is_file():
        path=root()/'whisper'/'base.pt'
    if not path.is_file(): raise RuntimeError('Local recognition model is missing.')
    if os.getenv('VERCEL')=='1':
        regional_model.cache_clear()
    return whisper.load_model(str(path),device='cpu')


@lru_cache(maxsize=1)
def regional_model():
    from transformers import AutoModel
    if os.getenv('VERCEL')=='1':
        whisper_model.cache_clear()
    folder=root()/'asr'
    if not (folder/'model-asr.fp16.ts').is_file(): raise RuntimeError('Local regional recognition model is missing.')
    # Reuse the previously downloaded/pinned local SraVaani wrapper and assets.
    return AutoModel.from_pretrained(str(folder),trust_remote_code=True,local_files_only=True).to('cpu').eval()


def indic_transcript(samples,max_chars=200):
    import torch
    with torch.inference_mode():
        result=regional_model().transcribe([samples],batch_size=1)
    return result[0].strip()[:max_chars] if result else ''


def whisper_transcript(samples,code):
    model=whisper_model('base.en' if code=='en' else 'small')
    from access import DIGIT_WORDS
    locale=code+'-IN'
    label={'en':'Digits','hi':'अंक','te':'అంకెలు'}[code]
    vocabulary=label+': '+', '.join(DIGIT_WORDS[locale])+'.'
    result=model.transcribe(samples,language=code,task='transcribe',fp16=False,
        temperature=0,condition_on_previous_text=False,beam_size=1 if code=='en' else 5,
        initial_prompt=vocabulary,verbose=None)
    return result.get('text','').strip()[:200]


def hindi_transcript(samples):
    from access import normalize_digits
    try:
        primary=indic_transcript(samples)
    except Exception:
        # Existing Whisper remains usable if the optional Indic model is missing.
        primary=''
    if normalize_digits(primary) is not None:return primary
    fallback=whisper_transcript(samples,'hi')
    if normalize_digits(fallback) is not None:return fallback
    return primary or fallback


def message_transcript(samples,code):
    """Ordinary speech: no digit prompt, code parser or challenge input."""
    if code in ('hi','as','te') and (code!='te' or (root()/'asr'/'model-asr.fp16.ts').is_file()):
        try:
            primary=indic_transcript(samples,max_chars=4000)
            if primary or code!='hi':return primary
        except Exception:
            if code!='hi':raise
    model=whisper_model('base.en' if code=='en' else 'small')
    options=dict(task='transcribe',fp16=False,temperature=0,condition_on_previous_text=False,
                 beam_size=1 if code=='en' else 5,verbose=None)
    if code=='hi':
        options['initial_prompt']='नमस्ते, मैं साथी हूँ। आप किस भाषा में बात करना चाहते हैं? हिंदी, तेलुगु, असमिया या अंग्रेज़ी?'
    result=model.transcribe(samples,language=code,**options)
    text=result.get('text','').strip()[:4000]
    if code=='hi' and re.fullmatch(r'(?:मिरे|मेरे|मेरी|मेरा) .{1,35}दि[खक].{0,8}',text):
        # A short possessive request ending with "show" can be garbled by base.
        # Never use this retry to fill a field or confirm an operation.
        from voice_actions import match
        if not match(text):
            retry=model.transcribe(samples,language='hi',**{**options,'beam_size':3,
                'initial_prompt':'नमस्ते, साथी! हिंदी, तेलुगु, अंग्रेज़ी और असमिया में बात करो। मेरे उत्पाद दिखाओ।'})
            candidate=retry.get('text','').strip()
            if match(candidate)=='listings':
                return candidate
    if code=='te' and text:
        # The small multilingual model can emit unrelated scripts for Telugu.
        # Only accept a second decoding for an explicit language command.
        if re.search(r'[\u0600-\u06ff\u0b80-\u0bff]',text) or re.search(r'(.{2,12})\1{4,}',text):
            from voice_actions import requested_language
            retry=model.transcribe(samples,language='en',task='transcribe',fp16=False,
                  temperature=0,beam_size=3,condition_on_previous_text=False,sample_len=40,
                  initial_prompt='Telugulo, Hindilo, Englishlo. Meeru ye bhashalo matladali anukuntunnaru?')
            candidate=retry.get('text','').strip()
            return candidate if requested_language(candidate) else ''
    return text


def transcribe(encoded,language,*,purpose='code'):
    import numpy as np
    from speaker_service import decode
    from voice_research.audio import resample_audio
    from voice_research.authenticity.models import SileroVAD
    if language not in ('en-IN','hi-IN','as-IN','te-IN'): raise ValueError('Choose a supported language.')
    if purpose not in ('code','message'):raise ValueError('Invalid speech task.')
    if not LOCK.acquire(blocking=False): raise RuntimeError('Speech recognition is busy. Please try again.')
    try:
        samples,rate=decode(encoded,min_seconds=.25) if purpose=='message' else decode(encoded)
        if float(np.sqrt(np.mean(samples.astype('float64')**2)))<0.0001:return ''
        samples=resample_audio(samples,rate,16000)
        if (SileroVAD().analyze(samples,16000).speech_duration_seconds or 0)<0.25:return ''
        code=language.split('-')[0]
        if purpose=='code' and os.getenv('SAATI_HOSTED_VOICE_RUNTIME')=='1':
            from hosted_recognition import transcript
            return transcript(samples,root(),code)
        import torch
        torch.set_num_threads(4)
        if purpose=='message':return message_transcript(samples,code)
        if code=='as' or (code=='te' and (root()/'asr'/'model-asr.fp16.ts').is_file()):
            return indic_transcript(samples)
        if code=='hi':
            from access import normalize_digits
            text=hindi_transcript(samples)
            if normalize_digits(text) is not None:
                return text
            # Try a single translated read only when the native transcript
            # could not parse as four digits. Neither pass gets the challenge.
            result=whisper_model('small').transcribe(samples,language='hi',task='translate',
                fp16=False,temperature=0,condition_on_previous_text=False,beam_size=5,
                sample_len=24,verbose=None)
            translated=result.get('text','').strip()
            return translated if normalize_digits(translated) is not None else text
        # The actual expected code is never given to the recognizer.
        return whisper_transcript(samples,code)
    finally:LOCK.release()


def transcribe_message(encoded,language):
    return transcribe(encoded,language,purpose='message')
