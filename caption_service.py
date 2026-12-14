"""Optional free server-side photo captioning, never a conversational agent."""
from functools import lru_cache
import threading,re
from PIL import Image
from caption_models import root,checked
LOCK=threading.Lock()

@lru_cache(maxsize=1)
def session(folder):
    checked(folder)
    import torch
    from transformers import BlipProcessor,BlipForConditionalGeneration
    torch.set_num_threads(4)
    processor=BlipProcessor.from_pretrained(folder,local_files_only=True,trust_remote_code=False,use_fast=False)
    model=BlipForConditionalGeneration.from_pretrained(folder,local_files_only=True,trust_remote_code=False,use_safetensors=True).eval()
    return processor,model


def describe(path):
    if not (root()/'manifest.json').is_file():return {'status':'unavailable','text':'','needs_review':True,'language':'en-IN'}
    if not LOCK.acquire(blocking=False):return {'status':'busy','text':'','needs_review':True,'language':'en-IN'}
    try:
        import torch
        processor,model=session(str(root()))
        with Image.open(path) as opened:image=opened.convert('RGB')
        inputs=processor(images=image,return_tensors='pt')
        with torch.inference_mode():
            tokens=model.generate(**inputs,max_new_tokens=36,num_beams=3,do_sample=False,no_repeat_ngram_size=3)
        text=processor.decode(tokens[0],skip_special_tokens=True).strip()
        # Background staging is not a feature of the product being sold.
        text=re.split(r'\s+(?:sitting|standing|placed|positioned|resting)\s+(?:on|in|at)\b',text,maxsplit=1,flags=re.I)[0].strip(' ,.')
        text=re.sub(r'\s+(?:on|against|with)\s+(?:a\s+|the\s+)?(?:(?:plain|white|black|neutral|gray|grey)\s+)*(?:background|backdrop)\b.*$','',text,flags=re.I).strip(' ,.')
        # Do not turn an appearance prediction into material/performance claims.
        unsupported=r'\b(?:stainless|steel|plastic|glass|wooden|ceramic|insulated|leakproof|waterproof|bpa|litres?|liters?|ml|milliliters?|dishwasher|handmade|handcrafted|organic|guaranteed)\b|\d'
        if not text or len(text)>500 or re.search(unsupported,text,re.I):
            return {'status':'needs_description','text':'','needs_review':True,'language':'en-IN'}
        text=text[0].upper()+text[1:]
        if not text.endswith('.'):text+='.'
        return {'status':'suggested','text':text,'needs_review':True,'language':'en-IN','provider':'blip-image-captioning-base'}
    except Exception:
        return {'status':'unavailable','text':'','needs_review':True,'language':'en-IN'}
    finally:LOCK.release()
