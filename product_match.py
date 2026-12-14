"""Compare a captured item with the draft using local CLIP embeddings."""
from functools import lru_cache
import logging
import re
from PIL import Image, ImageOps
from setup_vision import MODEL_DIR

# Give common crafts an English visual description, including local synonyms.
CRAFTS={
    'a toy':('toy|toys|doll|teddy|plush|खिलौना|ಬೊಂಬೆ','a toy for children'),
    'a saree':('saree|sari|sarees|saris|साड़ी|साडी|புடவை|చీర|ಸೀರೆ','a traditional Indian sari with a woven border'),
    'a pot':('pot|pots|vase|matka|ghada|kalash|मटका|घड़ा|ಕೋಡ|குடம்|కుండ','a round earthenware clay pot or vase'),
    'a basket':('basket|baskets|tokri|टोकरी|ಬುಟ್ಟಿ|கூடை|బుట్ట','a woven wicker basket'),
    'a scarf':('scarf|dupatta|shawl','a scarf or shawl'),
    'a bag':('bag|bags|purse|handbag|tote','a handbag or tote bag'),
    'a rug':('carpet|rug|mat','a woven floor rug'),
    'jewellery':('jewellery|jewelry|necklace|earrings|bangles|bracelet','jewelry, a necklace or earrings'),
    'a cup':('cup|mug|cups|mugs','a ceramic cup or mug'),
    'a bowl or plate':('bowl|plate|plates|bowls','a bowl or a plate'),
    'a lamp':('lamp|diya|lantern','a decorative lamp'),
    'a painting':('painting|artwork|paintings','a framed painting'),
    'a figurine':('statue|figurine|idol|sculpture','a sculpted statue or figurine'),
    'a shirt':('shirt|kurta|blouse','a shirt or tunic'),
    'footwear':('sandals|shoes|footwear|slippers','shoes or sandals'),
}
OTHER=['a mobile phone','a computer keyboard','a chair','a bottle','a book','a clock']
UNCLEAR=['an empty room','a close up of a texture or pattern','a blank wall','a face','an outdoor landscape']

def expected_type(product):
    for field in ('name','category'):
        text=product.get(field,'').casefold()
        for label,(aliases,_) in CRAFTS.items():
            if re.search(r'(?<!\w)(?:'+aliases+r')(?!\w)',text):
                return label
    return None

@lru_cache(maxsize=1)
def model():
    import onnxruntime as ort
    from tokenizers import Tokenizer
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=3
    opts.log_severity_level=3
    session=ort.InferenceSession(str(MODEL_DIR/'model_quantized.onnx'),opts,providers=['CPUExecutionProvider'])
    tokenizer=Tokenizer.from_file(str(MODEL_DIR/'tokenizer.json'))
    tokenizer.enable_truncation(max_length=77)
    tokenizer.enable_padding(pad_id=49407,pad_token='<|endoftext|>')
    return session,tokenizer

def scores(path,product):
    import numpy as np
    session,tokenizer=model()
    expected=expected_type(product)
    descriptions={key:value[1] for key,value in CRAFTS.items()}
    descriptions.update({x:x for x in OTHER+UNCLEAR})
    target=expected or 'requested item'
    name=product['name'][:90]
    prompts=[(key,'a photo of '+value) for key,value in descriptions.items()]
    for toy in ('a stuffed teddy bear','a miniature toy car','a toy doll','a wooden toy','a plush stuffed animal'):
        prompts.append(('a toy','a photo of '+toy))
    prompts.append((target,'a product photo of '+name+' made of '+product.get('material','')[:50]))
    if expected:
        prompts.append((target,'a photo of '+expected))
    batch=tokenizer.encode_batch([text for _,text in prompts])
    with Image.open(path) as image:
        crop=ImageOps.fit(image.convert('RGB'),(224,224),method=Image.Resampling.BICUBIC)
        pixels=np.asarray(crop,dtype=np.float32)/255
    pixels=(pixels-[.48145466,.4578275,.40821073])/[.26862954,.26130258,.27577711]
    feeds={'input_ids':np.array([x.ids for x in batch],dtype=np.int64),
           'attention_mask':np.array([x.attention_mask for x in batch],dtype=np.int64),
           'pixel_values':pixels.transpose(2,0,1)[None].astype(np.float32)}
    logits=session.run(['logits_per_image'],feeds)[0][0]
    results={}
    for (key,_),score in zip(prompts,logits):
        results[key]=max(results.get(key,float('-inf')),float(score))
    return target,results

def check_photo(path,product):
    try:
        target,values=scores(path,product)
        own=values.pop(target)
        other=max(values,key=values.get)
        gap=values[other]-own
        # Relative scores are not probabilities. Defer close calls to the artisan.
        if gap>=3 and values[other]>=21 and other not in UNCLEAR and target in CRAFTS:
            return 'mismatch',other
        if gap<=-1.5 and own>=21:
            return 'match',target
        return 'uncertain',None
    except Exception as exc:
        logging.warning('Local product check unavailable: %s',type(exc).__name__)
        return 'uncertain',None
