"""Shared natural command aliases. No fuzzy approval or paid intent classification."""
import json,re,unicodedata
from pathlib import Path
PACK=json.loads((Path(__file__).parent/'static/voice-actions.json').read_text())

def normalized(text):
    value=' '.join(unicodedata.normalize('NFKC',text).casefold().strip().rstrip('.!?।॥。').split())
    return re.sub(r'\s+please$','',re.sub(r'^(?:(?:please|saathi|can you please|could you please|can you|could you)\s+)+','',value))

def match(text):
    value=normalized(text)
    for action,locales in PACK['rules'].items():
        for patterns in locales.values():
            if any(re.fullmatch(pattern,value,re.I) for pattern in patterns):return action
    # A requested date filter needs dates in recorded sales; never substitute lifetime totals.
    if re.search(r'\b(?:earn|earned|earnings|sales|sell|sold|revenue|income)\b|कमाई|बिक्री|উপাৰ্জন|বিক্ৰী|ఆదాయం|అమ్మక',value) and re.search(r'\b(?:this|last) (?:week|month|year)|\btoday\b|\byesterday\b|इस महीने|पिछले महीने|आज|এই মাহ|আজি|ఈ నెల|ఈ రోజు',value):
        return 'period'
    return None

def words(s):return PACK['messages'].get(s.get('language'),PACK['messages']['en-IN'])

def price_change(text):
    """Return (explicit price-edit request, amount phrase). No amount guessing."""
    value=normalized(text)
    patterns=[r'(?:change|set|update|make)(?: my| the| its)? (?:selling |sale )?price(?: (?:to|at))?(?: (.+))?',
              r'(?:कीमत|दाम|बिक्री की कीमत)(?: को)? (.+?) (?:कर दो|कर दीजिए|रखो|रखिए|करो|बदल दो)',
              r'(?:कीमत|दाम)(?: बदलो| बदल दीजिए| बदल दो)',
              r'(?:price|keemat|daam)(?: ko)? (.+?) (?:kar do|karo|rakho)',
              r'(?:price|keemat|daam) (?:badlo|change karo)',
              r'(?:বিক্ৰী দাম|দাম) (.+?) (?:কৰক|ৰাখক)',r'দাম সলনি কৰক',
              r'(?:అమ్మకం ధర|ధర) (.+?)కి మార్చండి',r'(?:అమ్మకం ధర|ధర) మార్చండి']
    for pattern in patterns:
        result=re.fullmatch(pattern,value,re.I)
        if result:return True,result[1] if result.lastindex else None
    return False,None
