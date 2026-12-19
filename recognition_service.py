"""Local speech recognition for code recordings; no hosted speech API."""
import os
import threading
import re
from functools import lru_cache
from pathlib import Path

LOCK=threading.Lock()
CODE_LANGUAGES=('en-IN','hi-IN','as-IN','te-IN')
MESSAGE_LANGUAGES=(*CODE_LANGUAGES,'kn-IN')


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


@lru_cache(maxsize=1)
def kannada_model():
    from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor

    folder=root()/'whisper-kn'
    if not (folder/'pytorch_model.bin').is_file():
        raise RuntimeError('Local Kannada recognition model is missing.')
    processor=AutoProcessor.from_pretrained(str(folder),local_files_only=True,trust_remote_code=False)
    model=AutoModelForSpeechSeq2Seq.from_pretrained(
        str(folder),local_files_only=True,trust_remote_code=False,weights_only=True).eval()
    return processor,model


def message_transcript(samples,code):
    """Ordinary speech: no digit prompt, code parser or challenge input."""
    if code=='kn':
        import torch

        processor,model=kannada_model()
        inputs=processor(samples,sampling_rate=16000,return_tensors='pt',return_attention_mask=True)
        prompt=processor.get_decoder_prompt_ids(language='kn',task='transcribe')
        decoder_input_ids=torch.tensor([[model.config.decoder_start_token_id,*(token for _,token in prompt)]])
        with torch.inference_mode():
            tokens=model.generate(**inputs,decoder_input_ids=decoder_input_ids,max_new_tokens=200)
        return processor.batch_decode(tokens,skip_special_tokens=True)[0].strip()[:4000]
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
    if purpose not in ('code','message'):raise ValueError('Invalid speech task.')
    if language not in (MESSAGE_LANGUAGES if purpose=='message' else CODE_LANGUAGES):
        raise ValueError('Choose a supported language.')
    import numpy as np
    import torch
    from speaker_service import decode
    from voice_research.audio import resample_audio
    from voice_research.authenticity.models import SileroVAD
    if not LOCK.acquire(blocking=False): raise RuntimeError('Speech recognition is busy. Please try again.')
    try:
        samples,rate=decode(encoded,min_seconds=.25) if purpose=='message' else decode(encoded)
        if float(np.sqrt(np.mean(samples.astype('float64')**2)))<0.0001:return ''
        samples=resample_audio(samples,rate,16000)
        if (SileroVAD().analyze(samples,16000).speech_duration_seconds or 0)<0.25:return ''
        torch.set_num_threads(1 if os.getenv('VERCEL')=='1' else 4)
        code=language.split('-')[0]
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
