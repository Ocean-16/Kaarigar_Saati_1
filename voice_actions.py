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

# A language request changes only the conversation locale. Match the entire
# request so product names and translation questions are never treated as commands.
LANGUAGE_CHOICES = {
    'en-IN': ('English|అంగ్లం|ఇంగ్లీష్|अंग्रेजी|अंग्रेज़ी|ইংৰাজী', "Yes, we can speak in English. How can I help?"),
    'te-IN': ('Telugu|Telgu|Telegu|తెలుగు|तेलुगु|तेलुगू|তেলুগু', 'అవును, మనం తెలుగులో మాట్లాడుకుందాం. మీకు ఎలా సహాయం చేయగలను?'),
    'hi-IN': ('Hindi|हिंदी|हिन्दी|హిందీ|হিন্দী', 'हाँ, हम हिंदी में बात कर सकते हैं। मैं आपकी क्या मदद करूँ?'),
    'as-IN': ('Assamese|Asamiya|অসমীয়া|অসমীয়া|असमिया', 'হয়, আমি অসমীয়াত কথা পাতিব পাৰোঁ। আপোনাক কেনেকৈ সহায় কৰোঁ?'),
    'bn-IN': ('Bengali|Bangla|বাংলা','হ্যাঁ, আমরা বাংলায় কথা বলতে পারি।'),
    'brx-IN': ('Bodo|Boro|बड़ो','जों बड़ो रावजों रायज्लायनो हायो।'),
    'doi-IN': ('Dogri|डोगरी','अस डोगरी च गल्ल करी सकने आं।'),
    'gu-IN': ('Gujarati|ગુજરાતી','હા, આપણે ગુજરાતીમાં વાત કરી શકીએ છીએ.'),
    'kn-IN': ('Kannada|ಕನ್ನಡ|కన్నడ','ಹೌದು, ನಾವು ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಬಹುದು.'),
    'ks-IN': ('Kashmiri|کٲشُر','آ، أسۍ ہیکو کٲشِر پٲٹھۍ کتھ کٔرِتھ۔'),
    'kok-IN': ('Konkani|कोंकणी','हय, आमी कोंकणींत उलयूं येता.'),
    'mai-IN': ('Maithili|मैथिली','हँ, हमसभ मैथिलीमे गप्प कऽ सकैत छी।'),
    'ml-IN': ('Malayalam|മലയാളം','അതെ, നമുക്ക് മലയാളത്തിൽ സംസാരിക്കാം.'),
    'mni-IN': ('Manipuri|Meitei|মণিপুরী','হোয়, ঐখোয় মণিপুরী লোন্দা ৱারি শান্নবা য়াই।'),
    'mr-IN': ('Marathi|मराठी','हो, आपण मराठीत बोलू शकतो.'),
    'ne-IN': ('Nepali|नेपाली','हो, हामी नेपालीमा कुरा गर्न सक्छौँ।'),
    'or-IN': ('Odia|Oriya|ଓଡ଼ିଆ','ହଁ, ଆମେ ଓଡ଼ିଆରେ କଥା ହୋଇପାରିବା।'),
    'pa-IN': ('Punjabi|ਪੰਜਾਬੀ','ਹਾਂ, ਅਸੀਂ ਪੰਜਾਬੀ ਵਿੱਚ ਗੱਲ ਕਰ ਸਕਦੇ ਹਾਂ।'),
    'sa-IN': ('Sanskrit|संस्कृतम्|संस्कृत','आम्, आवां संस्कृते सम्भाषणं कर्तुं शक्नुवः।'),
    'sat-IN': ('Santali|Santhali|ᱥᱟᱱᱛᱟᱲᱤ','ᱦᱚᱭ, ᱟᱵᱚ ᱥᱟᱱᱛᱟᱲᱤ ᱛᱮ ᱨᱚᱲ ᱫᱟᱲᱮᱭᱟᱜᱼᱟᱵᱚ᱾'),
    'sd-IN': ('Sindhi|سنڌي','ها، اسان سنڌيءَ ۾ ڳالهائي سگهون ٿا.'),
    'ta-IN': ('Tamil|தமிழ்|తమిళం','ஆம், நாம் தமிழில் பேசலாம்.'),
    'ur-IN': ('Urdu|اردو','جی ہاں، ہم اردو میں بات کر سکتے ہیں۔'),
}
LANGUAGE_NAMES={unicodedata.normalize('NFKC',alias).casefold():locale
                for locale,(aliases,_) in LANGUAGE_CHOICES.items() for alias in aliases.split('|')}
LANGUAGE_PATTERNS=(
    r"(?:(?:(?:can|could|may|shall|would) (?:i|we|you)|let['’]?s|i (?:want|would like) to|i['’]d like to) )?(?:please )?(?:talk|speak|chat|converse|communicate|answer|reply|respond|continue|help me)(?: (?:to|with) (?:you|me))? (?:in )?(.+?)",
    r"(?:switch|change|set)(?: (?:your|our|the|my))?(?: (?:chat |conversation )?language)? (?:back )?to (.+?)",
    r"(?:use|in) (.+?)",
    r"(?:क्या )?(?:हम|मैं|आप)(?: आपसे| मुझसे)? (.+?) में (?:बात कर|बोल) (?:सकते|सकती|सकता) (?:हो|हैं|हूँ|हूं)",
    r"(?:कृपया |मुझसे )?(.+?) (?:में|मे|mein|me) (?:बात |baat )?(?:करो|करें|कीजिए|बोलो|बोलिए|बोलें|बात करें|karo|kijiye|bolo|boliye)",
    r"(?:(?:నేను|మనం|నాతో|మీరు|మీతో) )?(.+?)\s*లో\s*(?:మాట్లాడు|మాట్లాడండి|మాట్లాడుకుందాం|మాట్లాడవచ్చా|మాట్లాడగలవా|చెప్పండి)",
    r"(.+?)\s*lo (?:matladu|matladandi|matladacha|matladudam)",
    r"(?:মোৰ লগত )?(.+?)ত (?:কথা পাতক|কথা কোৱা|কথা পাতোঁ|কওক)",
    r"(.+?)য় (?:কথা বলুন|বলুন|কথা বলো)",
    r"(.+?)त (?:बोला|बोलूया|बोल)",
    r"(.+?)ದಲ್ಲಿ (?:ಮಾತನಾಡಿ|ಮಾತನಾಡೋಣ)",
    r"(.+?)માં (?:બોલો|વાત કરો)",
    r"(.+?) ਵਿੱਚ (?:ਗੱਲ ਕਰੋ|ਬੋਲੋ)",
    r"(.+?) میں (?:بات کریں|بات کرو)",
    r"(.+?)मा (?:बोल्नुहोस्|कुरा गरौँ)",

)


def requested_language(text):
    value=normalized(re.sub(r'[,，]+',' ',text))
    value=re.sub(r'^(?:hey )?(?:saati|saathi|sathi|sati) +','',value)
    value=re.sub(r' (?:from now on|please)$','',value)
    native_requests={
        'தமிழில் பேசுங்கள்':'ta-IN','தமிழில் பேசலாம்':'ta-IN',
        'മലയാളത്തിൽ സംസാരിക്കൂ':'ml-IN','മലയാളത്തിൽ സംസാരിക്കാം':'ml-IN',
        'বাংলায় কথা বলুন':'bn-IN','বাংলায় কথা বলুন':'bn-IN',
    }
    if value in native_requests:return native_requests[value]
    for pattern in LANGUAGE_PATTERNS:
        found=re.fullmatch(pattern,value)
        if found:
            locale=LANGUAGE_NAMES.get(found[1].removesuffix(' language'))
            if locale:return locale
    return None
