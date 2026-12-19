"""Local speech recognition for code recordings; no hosted speech API."""
import os
import threading
from functools import lru_cache
from pathlib import Path

LOCK=threading.Lock()


def root():
    return Path(os.environ.get('SAATI_VOICE_MODELS','.models'))


@lru_cache(maxsize=2)
def whisper_model(name):
    import whisper
    path=root()/'whisper'/(name+'.pt')
    if not path.is_file(): raise RuntimeError('Local recognition model is missing.')
    return whisper.load_model(str(path),device='cpu')


@lru_cache(maxsize=1)
def regional_model():
    from transformers import AutoModel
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
    vocabulary='Digits: zero one two three four five six seven eight nine.' if code=='en' else 'मेरा कोड है। अंक: शून्य जीरो एक दो तीन चार पाँच छह सात आठ नौ।'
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
    if code in ('hi','as','te'):
        try:
            primary=indic_transcript(samples,max_chars=4000)
            if primary or code!='hi':return primary
        except Exception:
            if code!='hi':raise
    model=whisper_model('base.en' if code=='en' else 'small')
    result=model.transcribe(samples,language=code,task='transcribe',fp16=False,
        temperature=0,condition_on_previous_text=False,beam_size=1 if code=='en' else 5,verbose=None)
    return result.get('text','').strip()[:4000]


def transcribe(encoded,language,*,purpose='code'):
    import numpy as np
    import torch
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
        torch.set_num_threads(4)
        code=language.split('-')[0]
        if purpose=='message':return message_transcript(samples,code)
        if code=='as' or (code=='te' and (root()/'asr'/'model-asr.fp16.ts').is_file()):
            return indic_transcript(samples)
        if code=='hi':return hindi_transcript(samples)
        # The actual expected code is never given to the recognizer.
        return whisper_transcript(samples,code)
    finally:LOCK.release()


def transcribe_message(encoded,language):
    return transcribe(encoded,language,purpose='message')


def language_name(text):
    """Accept one unambiguous language name, never return a transcript."""
    import re
    names = {
        'en-IN': {'english', 'angrezi', 'angreji', 'inglish'},
        'hi-IN': {'hindi', 'hindee'},
        'as-IN': {'assamese', 'asamese', 'assam', 'axomiya', 'asomiya', 'ahomiya', 'oxomiya'},
        'te-IN': {'telugu', 'telegu', 'telgu', 'telagoo'},
        'bn-IN': {'bengali','bangla'}, 'brx-IN': {'bodo','boro'}, 'doi-IN': {'dogri'},
        'gu-IN': {'gujarati'}, 'kn-IN': {'kannada'}, 'ks-IN': {'kashmiri'},
        'kok-IN': {'konkani'}, 'mai-IN': {'maithili'}, 'ml-IN': {'malayalam'},
        'mni-IN': {'manipuri','meitei'}, 'mr-IN': {'marathi'}, 'ne-IN': {'nepali'},
        'or-IN': {'odia','oriya'}, 'pa-IN': {'punjabi','panjabi'}, 'sa-IN': {'sanskrit'},
        'sat-IN': {'santali','santhali'}, 'sd-IN': {'sindhi'}, 'ta-IN': {'tamil'}, 'ur-IN': {'urdu'},

    }
    words = set(re.findall('[a-z]+', text.lower()))
    found = [code for code, aliases in names.items() if words & aliases]
    if len(found) == 1 and not words.intersection({'not','no','never','instead'}):
        return found[0]
    return None


def spoken_language(encoded):
    """One short, local language choice, independent of account and chat state."""
    import numpy as np
    import torch
    from speaker_service import decode
    from voice_research.audio import resample_audio
    from voice_research.authenticity.models import SileroVAD
    if not LOCK.acquire(blocking=False):
        raise RuntimeError('Recognizer busy')
    try:
        samples, rate = decode(encoded, min_seconds=.2)
        if len(samples) > 8 * rate or np.max(np.abs(samples)) < .003:
            return None
        samples = resample_audio(samples, rate, 16000)
        if (SileroVAD().analyze(samples,16000).speech_duration_seconds or 0) < .16:
            return None
        torch.set_num_threads(4)
        result = whisper_model('base.en').transcribe(
            samples, language='en', fp16=False, temperature=0,
            initial_prompt='English, Hindi, Assamese, Telugu, Bengali, Bodo, Dogri, Gujarati, Kannada, Kashmiri, Konkani, Maithili, Malayalam, Manipuri, Marathi, Nepali, Odia, Punjabi, Sanskrit, Santali, Sindhi, Tamil, Urdu.',
            condition_on_previous_text=False, verbose=None)
        return language_name(result.get('text', ''))
    finally:
        LOCK.release()
