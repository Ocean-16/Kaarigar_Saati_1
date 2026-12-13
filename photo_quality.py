"""Camera diagnostics on the original frame before enhancement or product matching."""
import numpy as np
from PIL import Image

SMALL='This picture is too small to show the details. Use a higher camera resolution and retake it.'
DARK='This photo is too dark to see the details. Face the product toward a window or add soft light in front.'
BRIGHT='The photo is too bright. Move away from direct light and lower the exposure so the details show.'
GLARE='A bright patch near the centre is hiding detail. Tilt the product slightly or move the light to one side to reduce glare.'
HAZY='The details look washed out and the colours blend together. Wipe the lens and try soft light from the side.'
BLUR='The picture looks blurry. Hold the product still, let the camera focus, then use the 3-second timer.'
FLAT='There’s very little visible detail in the frame. Centre the whole item against a contrasting background and retake it.'


def quality_issue(image):
    if min(image.size)<300:
        return SMALL
    grey=image.convert('L')
    grey.thumbnail((640,640),Image.Resampling.LANCZOS)
    pixels=np.asarray(grey,dtype=np.float32)
    h,w=pixels.shape
    # Weight the middle so a white backdrop or black corners don't dominate.
    centre=pixels[h//5:h-h//5,w//5:w-w//5]
    low,median,high=np.percentile(centre,[5,50,95])
    if high<47 or (median<20 and high<100):
        return DARK
    if low>222 or (median>243 and low>160):
        return BRIGHT
    # A blown highlight surrounded by darker material, away from backdrop edges.
    core=pixels[h//3:h-h//3,w//3:w-w//3]
    if (core>=250).mean()>.16 and (centre>=250).mean()<.44 and median<200:
        return GLARE
    spread=np.percentile(pixels,98)-np.percentile(pixels,2)
    if spread<9:
        return FLAT
    if spread<48 and median>95:
        return HAZY
    # Compare fine edge energy with the larger gradients that survive defocus.
    # Ignore the outside rim where phone borders can look artificially sharp.
    p=pixels[h//12:h-h//12,w//12:w-w//12]
    # Suppress sensor noise and quantisation steps before measuring fine edges.
    p=(p[:-1,:-1]+p[1:,:-1]+p[:-1,1:]+p[1:,1:])/4
    mid=p[1:-1,1:-1]
    dx=p[1:-1,2:]-p[1:-1,:-2]
    dy=p[2:,1:-1]-p[:-2,1:-1]
    lap=p[2:,1:-1]+p[:-2,1:-1]+p[1:-1,2:]+p[1:-1,:-2]-4*mid
    energy=float(np.mean(dx*dx+dy*dy))
    if energy<1.5:
        return FLAT
    if float(np.mean(lap*lap))/energy<.055:
        return BLUR
    return None
