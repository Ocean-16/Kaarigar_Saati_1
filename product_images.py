"""Product-photo edits from observed pixels only. No Lyzr or generative image calls."""
import base64
import io
from functools import lru_cache
from pathlib import Path
import threading
import uuid
from PIL import Image,ImageEnhance,ImageFilter,ImageOps,ImageStat,UnidentifiedImageError
from image_models import model_root,checked_model

LOCK=threading.Lock()

class PhotoQualityError(ValueError):
    def __init__(self,message,reason='unclear'):
        self.reason=reason;super().__init__(message)


@lru_cache(maxsize=1)
def cutout_session(root):
    path=checked_model(root)  # Refuse inference-time downloads and unverified weights.
    import onnxruntime as ort
    ort.disable_telemetry_events()
    options=ort.SessionOptions();options.intra_op_num_threads=4;options.inter_op_num_threads=1
    return ort.InferenceSession(str(path),sess_options=options,providers=['CPUExecutionProvider'])


def background_mask(image):
    if not (model_root()/'manifest.json').is_file():
        from enhance import foreground
        mask=foreground(image)
        if mask is None:
            raise PhotoQualityError('Place the item on a plain background.','background')
        return mask
    # IS-Net's RGB/max-value, mean=.5, 1024-square inference contract follows
    # rembg's DisSession/BaseSession (MIT; see THIRD_PARTY_NOTICES.md).
    # Direct ONNX inference avoids importing unused matting/JIT dependencies.
    import numpy as np
    session=cutout_session(str(model_root()))
    pixels=np.asarray(image.convert('RGB').resize((1024,1024),Image.Resampling.LANCZOS))
    levels=np.arange(256,dtype=np.float64)/max(float(pixels.max()),1e-6)
    lookup=(levels-.5).astype(np.float32)
    tensor=np.transpose(lookup[pixels],(2,0,1))[None,...].copy()
    prediction=session.run(None,{session.get_inputs()[0].name:tensor})[0][0,0]
    if not np.isfinite(prediction).all():raise RuntimeError('Invalid foreground mask.')
    low=float(prediction.min());span=float(prediction.max())-low
    if span<1e-6:return Image.new('L',image.size,0)
    mask=Image.fromarray(np.clip((prediction-low)/span*255,0,255).astype(np.uint8))
    return mask.resize(image.size,Image.Resampling.LANCZOS)


def read_photo(encoded):
    if not isinstance(encoded,str) or len(encoded)>12*1024*1024:raise PhotoQualityError('Use a photo under 8 MB.')
    try:
        raw=base64.b64decode(encoded,validate=True)
        if not raw or len(raw)>8*1024*1024:raise ValueError('size')
        with Image.open(io.BytesIO(raw)) as opened:
            if opened.format not in ('JPEG','PNG','WEBP') or opened.width*opened.height>20_000_000:raise ValueError('format')
            source=ImageOps.exif_transpose(opened).convert('RGBA')
    except (ValueError,OSError,Image.DecompressionBombError,UnidentifiedImageError) as error:
        raise PhotoQualityError('Please choose a valid JPEG, PNG or WebP photo under 8 MB.') from error
    if min(source.size)<300 or max(source.size)<480:
        raise PhotoQualityError('This photo is too small. Move closer and take a sharper, larger photo of the whole product.','small')
    source.thumbnail((2048,2048),Image.Resampling.LANCZOS)
    grey=source.convert('L');small=grey.copy();small.thumbnail((600,600))
    spread=ImageStat.Stat(small).stddev[0];mean=ImageStat.Stat(small).mean[0]
    edges=small.filter(ImageFilter.FIND_EDGES)
    if min(edges.size)>12:edges=edges.crop((5,5,edges.width-5,edges.height-5))
    edge_variance=ImageStat.Stat(edges).var[0]
    if edge_variance<12 or (mean<12 and spread<18) or (mean>248 and spread<4):
        raise PhotoQualityError('The product is not clear enough. Retake it in good light, keep the camera still and show the whole product.')
    return source


def fit_on_canvas(cutout,background=(255,255,255),shadow=False):
    layer=cutout.copy();layer.thumbnail((1700,1700),Image.Resampling.LANCZOS)
    # Resampling changes presentation size, never adds unseen product detail.
    if max(layer.size)<1700:
        ratio=1700/max(layer.size);layer=layer.resize((round(layer.width*ratio),round(layer.height*ratio)),Image.Resampling.LANCZOS)
    position=((2000-layer.width)//2,(2000-layer.height)//2)
    canvas=Image.new('RGBA',(2000,2000),background+(255,))
    if shadow:
        mask=Image.new('L',canvas.size,0);mask.paste(layer.getchannel('A'),(position[0]+16,position[1]+24))
        mask=mask.filter(ImageFilter.GaussianBlur(22)).point(lambda value:round(value*.13))
        shade=Image.new('RGBA',canvas.size,(0,0,0,0));shade.putalpha(mask);canvas=Image.alpha_composite(canvas,shade)
    canvas.alpha_composite(layer,position)
    return canvas.convert('RGB')


def image_files(bundle):return list(bundle.get('files',{}).values())

def discard(bundle,folder):
    import re
    for name in image_files(bundle):
        if re.fullmatch(r'[a-f0-9]{32}\.(?:jpg|png)',name): (Path(folder)/name).unlink(missing_ok=True)


def needs_framing_review(mask):
    """Substantial border contact is a review hint, not proof of truncation.

    Shadows, support surfaces and uncertain background pixels can all reach an
    edge. Ignore faint pixels and isolated specks; never reject from a mask alone.
    """
    import numpy as np
    pixels=np.asarray(mask.convert('L'))
    edges=(pixels[0],pixels[-1],pixels[:,0],pixels[:,-1])
    for edge in edges:
        # A continuous span prevents scattered mask noise from looking cropped.
        active=edge>=48
        changes=np.diff(np.r_[False,active,False].astype(np.int8))
        lengths=np.flatnonzero(changes==-1)-np.flatnonzero(changes==1)
        if lengths.size and lengths.max()>=max(12,round(len(edge)*.04)):return True
    return False


def prepare(encoded,folder,mask_function=None):
    if not LOCK.acquire(blocking=False):raise RuntimeError('Another photo is being enhanced. Please try again in a moment.')
    files={};folder=Path(folder);folder.mkdir(parents=True,exist_ok=True)
    try:
        source=read_photo(encoded);rgb=source.convert('RGB');warnings=[]
        alpha=source.getchannel('A')
        provider='isnet-server'
        if alpha.getextrema()[0]<250:
            mask=alpha
        elif mask_function:
            mask=mask_function(rgb)
        else:
            mask=background_mask(rgb)
            if not (model_root()/'manifest.json').is_file():provider='u2netp-server'
        if mask.size!=source.size:mask=mask.resize(source.size,Image.Resampling.LANCZOS)
        mask=mask.convert('L');solid=mask.point(lambda value:255 if value>=128 else 0);box=solid.getbbox()
        coverage=ImageStat.Stat(solid).mean[0]/255
        if not box or not .008<coverage<.93 or min(box[2]-box[0],box[3]-box[1])<100:
            raise PhotoQualityError('I could not separate the whole product clearly. Place it against a plain, contrasting background and take another photo.','background')
        # Preserve soft product boundaries without treating uncertain mask pixels
        # at the frame as evidence that part of the product is missing.
        softbox=mask.point(lambda value:255 if value>=10 else 0).getbbox() or box
        if needs_framing_review(mask):warnings.append('check_framing')
        # Retain the full soft boundary, rather than cutting it to the hard mask.
        foreground=rgb.copy();mean=ImageStat.Stat(foreground.convert('L'),mask=solid).mean[0]
        brightness=max(.98,min(1.10,130/max(mean,1)))
        foreground=ImageEnhance.Brightness(foreground).enhance(brightness)
        foreground=foreground.filter(ImageFilter.UnsharpMask(radius=.8,percent=45,threshold=4))
        cutout=foreground.convert('RGBA');cutout.putalpha(mask);cutout=cutout.crop(softbox)
        if max(box[2]-box[0],box[3]-box[1])<1200:warnings.append('limited_detail')
        original=Image.new('RGBA',source.size,(255,255,255,255));original.alpha_composite(source)
        tilted=cutout.rotate(-6,resample=Image.Resampling.BICUBIC,expand=True)
        width,height=cutout.size
        detail_box=(int(width*.18),int(height*.18),max(int(width*.82),1),max(int(height*.82),1))
        variants={'original':original.convert('RGB'),'main':fit_on_canvas(cutout),
                  'presentation':fit_on_canvas(tilted,(248,246,241),True),
                  'detail':fit_on_canvas(cutout.crop(detail_box)),'cutout':cutout}
        for kind,image in variants.items():
            extension='png' if kind=='cutout' else 'jpg';name=uuid.uuid4().hex+'.'+extension
            files[kind]=name
            if extension=='jpg':image.save(folder/name,'JPEG',quality=95,subsampling=0,exif=b'',icc_profile=None)
            else:image.save(folder/name,'PNG',exif=b'',icc_profile=None)
        return {'id':uuid.uuid4().hex,'files':files,'warnings':warnings,'width':2000,'height':2000,
                'source_width':source.width,'source_height':source.height,'brightness_factor':round(brightness,3),
                'provider':provider,'views':['main','presentation','detail'],
                'new_angle_generated':False,'product_details_generated':False}
    except Exception:
        discard({'files':files},folder);raise
    finally:LOCK.release()
