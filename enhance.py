"""Local, non-generative product photo processing."""
from functools import lru_cache
import io
import logging
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter, ImageStat, ImageOps

MODEL=Path(__file__).resolve().parent/'data'/'vision'/'u2netp.onnx'

@lru_cache(maxsize=1)
def session():
    import onnxruntime as ort
    options=ort.SessionOptions()
    options.intra_op_num_threads=2
    options.log_severity_level=3
    return ort.InferenceSession(str(MODEL),options,providers=['CPUExecutionProvider'])

def foreground(image):
    import numpy as np
    net=session()
    pixels=np.asarray(image.resize((320,320),Image.Resampling.LANCZOS),dtype=np.float32)
    pixels/=max(float(pixels.max()),1)
    pixels=(pixels-[.485,.456,.406])/[.229,.224,.225]
    tensor=pixels.transpose(2,0,1)[None].astype(np.float32)
    mask=net.run([net.get_outputs()[0].name],{net.get_inputs()[0].name:tensor})[0][0,0]
    # Leave the background alone if the subject cannot be separated reliably.
    coverage=(mask>.5).mean()
    if not (.04<coverage<.94 and mask.max()>.85 and mask.min()<.15):
        return None
    alpha=np.clip((mask-.04)/.92,0,1)
    return Image.fromarray((alpha*255).astype('uint8')).resize(image.size,Image.Resampling.LANCZOS)

def busy_background(image,mask):
    # Consider detail away from the subject, so fabric motifs never drive this score.
    grey=image.convert('L').resize((256,256))
    background=ImageOps.invert(mask.resize(grey.size)).filter(ImageFilter.MinFilter(11))
    background=background.point(lambda v:255 if v>230 else 0)
    if background.histogram()[255]<grey.width*grey.height*.08:
        return False
    edges=grey.filter(ImageFilter.FIND_EDGES)
    return ImageStat.Stat(edges.crop((2,2,254,254)),background.crop((2,2,254,254))).mean[0]>9

def edit_settings(image,plan=None):
    mask=None
    if MODEL.is_file() and (not plan or plan['background']=='blur'):
        try:
            mask=foreground(image)
        except Exception as exc:
            logging.warning('Background segmentation unavailable: %s',type(exc).__name__)
    light=ImageStat.Stat(image.convert('L'),mask).mean[0]
    if plan:
        gain={'keep':1.0,'brighten':1.12,'dim':.93}[plan['exposure']]
    else:
        gain=min(1.15,max(.95,1+(145-light)/510))
    if mask is not None and plan is None and not busy_background(image,mask):
        mask=None
    if mask is not None:
        # Leave a slight margin around the subject to preserve fine edges.
        mask=mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
    return {'brightness':gain,'contrast':1.035,'sharpen':not plan or plan['detail']=='sharpen'},mask

def browser_settings(image,plan=None):
    import base64
    settings,mask=edit_settings(image,plan)
    if mask is not None:
        alpha=Image.new('LA',mask.size,(255,0))
        alpha.putalpha(mask)
        buffer=io.BytesIO()
        alpha.save(buffer,'PNG')
        settings['mask']=base64.b64encode(buffer.getvalue()).decode('ascii')
    return settings

def enhance(image,plan=None):
    settings,mask=edit_settings(image,plan)
    result=ImageEnhance.Brightness(image).enhance(settings['brightness'])
    result=ImageEnhance.Contrast(result).enhance(settings['contrast'])
    if settings['sharpen']:
        result=result.filter(ImageFilter.UnsharpMask(radius=1.3,percent=65,threshold=4))
    if mask is not None:
        radius=max(3,min(image.size)/65)
        result=Image.composite(result,result.filter(ImageFilter.GaussianBlur(radius)),mask)
    out=io.BytesIO()
    result.save(out,format='JPEG',quality=94,subsampling=0)
    return out.getvalue(),mask is not None
