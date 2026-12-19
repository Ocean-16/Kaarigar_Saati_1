"""Small, conservative intake rules; no model calls or inferred product facts."""
import re,unicodedata
from assistant_tasks import words,task_reply

def clean(text):return unicodedata.normalize('NFKC',text).strip().casefold().rstrip('.!?। ')

def generic_sell(text):
    value=clean(text)
    patterns=(
      r'(?:(?:please|i want to|i would like to|i need to)\s+)?(?:sell|list|post)\s+(?:a\s+|my\s+|some\s+)?(?:new\s+)?(?:product|item|products|items|something)',
      r'(?:(?:मुझे|हमें|मैं|मै)\s+)?(?:(?:अपना|अपने|नया|नए|नयी|एक|कुछ)\s+)*(?:सामान|सम्मान|समान|प्रोडक्ट|उत्पाद)\s+(?:बेचना|बेचने|बेचनी|बेच)\s*(?:है|हैं|हूँ|चाहता हूँ|चाहती हूँ|चाहिए)?',
      r'(?:(?:mujhe|mujhey|main|mai|hame)\s+)?(?:(?:apna|naya|naye|ek|kuch)\s+)*(?:samaan|saman|saaman|samman|product)\s+(?:bechna|bechni|bechane)\s*(?:hai|hain|chahta hu|chahti hu)?',
      r'নতুন সামগ্ৰী বিক্ৰী কৰিব বিচাৰোঁ',r'కొత్త వస్తువు అమ్మాలి',
      r'(?:నేను\s*)?(?:ఒక\s*)?వస్తువు(?:ను)?\s*అమ్మా(?:లి|లని అనుకుంటున్నాను|లనుకుంటున్నాను|లనుకుంటున్నా)',
      r'(?:ನಾನು\s+)?(?:(?:ಒಂದು|ಹೊಸ|ನನ್ನ)\s+)*(?:ಉತ್ಪನ್ನ|ವಸ್ತು)(?:ವನ್ನು)?\s+(?:(?:ಮಾರಾಟ\s+ಮಾಡಲು|ಮಾರಲು)\s+(?:ಬಯಸುತ್ತೇನೆ|ಇಚ್ಛಿಸುತ್ತೇನೆ)|ಮಾರಬೇಕು)',
      r'ಹೊಸ ಉತ್ಪನ್ನವನ್ನು ಮಾರಿ',
      r'(?:nenaka|nenu\s*(?:oka|oka\s+new)|nenoka)\s+vast(?:u|hu)(?:vu)?\s+am{1,2}a(?:l|li|lani)\s*(?:ana|anu)kunt(?:anna|unna|unnanu)')
    return any(re.fullmatch(pattern,value) for pattern in patterns)


def clean_name(text):
    value=text.strip().rstrip('.!?। ')
    if generic_sell(value):return None
    patterns=(r'^(?:it is|this is|my product is|my product name is|the product is|the item is|its name is|i have made|i made|i have|i want to sell|i would like to sell)\s+(?:a |an |the |my )?(.+)$',
              r'^(?:यह|ये|इसका नाम|मेरे सामान का नाम)\s+(?:एक\s+)?(.+?)(?:\s+है|\s+हैं)?$',
              r'^मैंने\s+(?:एक\s+)?(.+?)\s+(?:बनाया|बनाई)\s+है$',
              r'^(?:मुझे|हमें)\s+(?:एक\s+)?(.+?)\s+(?:बेचना|बेचनी)\s+है$')
    for pattern in patterns:
        match=re.fullmatch(pattern,value,re.I)
        if match:value=match[1].strip();break
    if not value or generic_sell(value) or len(value)>120:return None
    return value[0].upper()+value[1:]

_EN_SMALL=dict(zip('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(),range(20)))
_EN_TENS=dict(zip('twenty thirty forty fifty sixty seventy eighty ninety'.split(),range(20,100,10)))
_HI={'एक':1,'दो':2,'तीन':3,'चार':4,'पाँच':5,'पांच':5,'छह':6,'छः':6,'सात':7,'आठ':8,'नौ':9,'दस':10,'ग्यारह':11,'बारह':12,'तेरह':13,'चौदह':14,'पंद्रह':15,'पन्द्रह':15,'सोलह':16,'सत्रह':17,'अठारह':18,'उन्नीस':19,'बीस':20,'पच्चीस':25,'तीस':30,'चालीस':40,'पचास':50,'साठ':60,'सत्तर':70,'अस्सी':80,'नब्बे':90,'सौ':100,'हजार':1000,'हज़ार':1000}

def spoken_number(text,key,number):
    value=clean(text)
    value=''.join(str(unicodedata.digit(c)) if c.isdecimal() else c for c in value)
    result=number(value,key=='quantity')
    if result is not None:return result
    # Do not accept a number in an unrelated question, negation, range or correction.
    if re.search(r'\?|नहीं|नही|मत|\b(?:not|between|or|instead|maybe)\b|\d\s+to\s+\d|(?:^|\s)से(?:\s|$)|(?<!\w)-\s*\d',value):return None
    if key=='quantity' and re.search(r'rupees|rs\b|₹|रुप|कीमत|खर्च|cost|price',value):return None
    if key in ('cost','price') and re.search(r'\bitems?\b|\bpieces?\b|सामान|पीस',value) and not re.search(r'rupees|₹|रुप|cost|price|खर्च',value):return None
    value=re.sub(r'₹|,',' ',value)
    filler=r'\b(?:i|it|its|is|are|have|has|my|me|want|would|like|to|for|sell|selling|sale|at|each|per|item|items|piece|pieces|cost|costs|making|price|rupees|rupee|rs|inr|available|total|the|a|an|this)\b'
    value=re.sub(filler,' ',value)
    value=re.sub(r'(?:इसे|इसको|इन्हें|मुझे|मेरे|बनाने|लगते|लगता|लगे|बेचने|बेचना|के लिए|रुपये|रुपए|रुपया|कीमत|लागत|खर्च|सामान|कुल|पीस|पास|मैं|में|हैं|है|की|का)',' ',value)
    tokens=value.replace('-',' ').split()
    if not tokens or len(tokens)>6:return None
    if len(tokens)==1:
        token=tokens[0];v=_HI.get(token,_EN_SMALL.get(token,_EN_TENS.get(token)))
        return number(str(v),key=='quantity') if v is not None else number(token,key=='quantity')
    if len(tokens)==2 and tokens[0] in _EN_TENS and tokens[1] in _EN_SMALL and 0<_EN_SMALL[tokens[1]]<10:
        return number(str(_EN_TENS[tokens[0]]+_EN_SMALL[tokens[1]]),key=='quantity')
    multipliers={'hundred':100,'thousand':1000,'सौ':100,'हजार':1000,'हज़ार':1000}
    if len(tokens)==2 and tokens[1] in multipliers:
        first=_HI.get(tokens[0],_EN_SMALL.get(tokens[0]))
        if first is not None and 0<first<100:return number(str(first*multipliers[tokens[1]]),key=='quantity')
    if len(tokens)==3 and tokens[1] in ('hundred','सौ'):
        first=_HI.get(tokens[0],_EN_SMALL.get(tokens[0]));last=_HI.get(tokens[2],_EN_SMALL.get(tokens[2],_EN_TENS.get(tokens[2])))
        if first is not None and last is not None and 0<first<10 and 0<last<100:
            return number(str(first*100+last),key=='quantity')
    return None


def simple_intake(s,text,number,next_field):
    stage=s['stage'];w=words(s);value=clean(text)
    if generic_sell(text):
        if stage=='chat':s.update(stage='collect:name',product={},market=None,photo_notice=None)
        if s['stage']=='collect:name':return task_reply(s,w['fields'][0])
        return task_reply(s,w['draft_resume'])
    if not stage.startswith('collect:') and stage!='price':return None
    key=stage.split(':',1)[1] if stage.startswith('collect:') else 'price'
    if key in ('cost','quantity','price'):
        result=spoken_number(text,key,number)
        if result is None:return None
        if key=='price':return ('selling_price',result)
        s['product'][key]=result;return next_field(s)
    if key=='name':
        name=clean_name(text)
        # Only short noun-like answers or recognized wrappers bypass the agent.
        wrapped=bool(re.match(r'it is|this is|my product|the product is|its name is|i have|i made|i want to sell|i would like to sell|यह |ये |इसका नाम|मैंने |मुझे ',text,re.I))
        multiple=bool(re.search(r'\b(?:cost|rupees|quantity|price)\b|रुप|खर्च|कीमत',text,re.I))
        if name and not multiple and (wrapped or (len(name.split())<=6 and not re.search(r'\?|\b(?:how|why|what|cost|actually|change|instead|want|sell)\b|क्या|क्यों|कहाँ|बेच',text,re.I))):
            s['product']['name']=name;return next_field(s)
    if key=='material':
        if re.search(r'(?:और(?: कुछ)?|and(?: some)?)\s*$',value):return task_reply(s,{'hi-IN':'बात पूरी सुनाई नहीं दी। बनाने में लगी पूरी सामग्री फिर बताइए।','en-IN':'That sounded unfinished. Please tell me the complete materials list.'}.get(s.get('language'),w['fields'][1]))
        for pattern in (r'^(?:it is |this is |it was )?made (?:from|of|with)\s+(.+)$',r'^इसे बनाने में\s+(.+?)\s+(?:लगा|लगी|लगे|इस्तेमाल).*$',r'^इसमें\s+(.+?)\s+(?:लगा|लगी|लगे).*'):
            match=re.fullmatch(pattern,text.strip(),re.I)
            if match:s['product']['material']=match[1].strip();return next_field(s)
    if key=='category':
        match=re.fullmatch(r'(?:in a |in |a )?(bottle)(?: me| mein)?',value)
        if match:s['product']['category']='Bottle';return next_field(s)
    return None
