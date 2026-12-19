"""Conservative, literal approval matching. A model cannot authorize a write."""
import re, unicodedata, logging, string

# Exact affirmative/negative utterances only. Uncertain or compound sentences do not count.
# English is available as an explicit fallback in every locale. Regional phrases are
# best-effort and must be tested with native speakers before deployment.
PHRASES={
'en-IN':('yes|yes confirm|i confirm|i approve|confirm|approve','no|no change|reject|not yet'),
'hi-IN':('हाँ|हां|हा|जी हाँ|जी हां|haan|han|haँ','नहीं|नही|नहीं बदलें|nahi|nahin'),
'kn-IN':('ಹೌದು|ಹೂದು|haudu|howdu','ಇಲ್ಲ|illa'),
 'te-IN':('అవును|avunu','కాదు|లేదు|kaadu|ledu'),
 'ta-IN':('ஆம்|ஆமாம்|aam|aamaam','இல்லை|illai'),
 'ml-IN':('അതെ|അതേ|athe','ഇല്ല|illa'),
 'mr-IN':('हो|होय|hoy','नाही|nahi'),
 'gu-IN':('હા|haa','ના|ના નહીં|naa'),
 'bn-IN':('হ্যাঁ|হাঁ|hyan','না|na'),
 'pa-IN':('ਹਾਂ|ਹਾਂ ਜੀ|haan ji','ਨਹੀਂ|nahin'),
 'ur-IN':('ہاں|جی ہاں|haan','نہیں|nahin'),
 'or-IN':('ହଁ','ନା|ନାହିଁ'),
 'as-IN':('হয়|হয়','নহয়|নহয়'),
 'ne-IN':('हो|हो नि','होइन|छैन'),
 'kok-IN':('हय','ना'),
 'mai-IN':('हँ|हँ जी','नहि|नइ'),
 'doi-IN':('हां|हां जी','नेईं'),
 'sa-IN':('आम्','न'),
 'sd-IN':('ها','نه'),
 'ks-IN':('آ','نہ'),
 'mni-IN':('ꯍꯣꯏ','ꯅꯠꯇꯦ'),
 'sat-IN':('ᱦᱮᱸ','ᱵᱟᱝ'),
 'brx-IN':('नंगौ','नङा'),
}

def normalize(text):
    text=unicodedata.normalize('NFKC',text).casefold().strip()
    return re.sub(r'\s+',' ',text).rstrip(' .!?।॥؟،')

def decision(text,language):
    value=normalize(text)
    for lang in dict.fromkeys((language,'en-IN')):
        yes,no=PHRASES.get(lang,('',''))
        if value and value in map(normalize,yes.split('|')): return 'yes'
        if value and value in map(normalize,no.split('|')): return 'no'
    return None

# Important readbacks are built with exact saved values, rather than letting an AI
# regenerate a price or approval summary. English fallback for other languages.
# (price, final review, demo success, price change, review change)
TEMPLATES={
'en-IN':('Your selling price is ₹{price} per item. {warning} Do you confirm this price? Say yes or no.', 'Please listen to and review all the details. {details}. Do you approve publishing this local demo listing, not on Amazon? Say yes or no.', 'Your local demo listing is published, not on Amazon. The link is on your screen.', 'What selling price would you prefer?', 'Which detail would you like to change?'),
'hi-IN':('एक सामान की बिक्री की कीमत {price} रुपये है। {warning} क्या यह कीमत पक्की है? हाँ या नहीं कहें।','सारी जानकारी सुन लीजिए। {details}। यह केवल डेमो है, अमेज़न पर नहीं। क्या इसे प्रकाशित कर दूँ? हाँ या नहीं कहें।','आपकी डेमो लिस्टिंग बन गई है, अमेज़न पर नहीं। लिंक स्क्रीन पर है।','आप कितने रुपये में बेचना चाहेंगे?','आप कौन सी जानकारी बदलना चाहते हैं?'),
'kn-IN':('ಒಂದು ವಸ್ತುವಿನ ಮಾರಾಟದ ಬೆಲೆ {price} ರೂಪಾಯಿ. {warning} ಈ ಬೆಲೆ ಖಚಿತವೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.','ಎಲ್ಲ ವಿವರಗಳನ್ನು ಕೇಳಿ. {details}. ಇದು ಅಮೆಜಾನ್‌ನಲ್ಲಿ ಅಲ್ಲ, ಸ್ಥಳೀಯ ಡೆಮೋ ಮಾತ್ರ. ಪ್ರಕಟಿಸಬೇಕೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.','ನಿಮ್ಮ ಡೆಮೋ ಪಟ್ಟಿ ಪ್ರಕಟವಾಗಿದೆ. ಅಮೆಜಾನ್‌ನಲ್ಲಿ ಅಲ್ಲ. ಲಿಂಕ್ ಪರದೆಯಲ್ಲಿದೆ.','ನೀವು ಯಾವ ಬೆಲೆಗೆ ಮಾರಲು ಬಯಸುತ್ತೀರಿ?','ಯಾವ ವಿವರವನ್ನು ಬದಲಿಸಬೇಕು?'),
 'te-IN':('ఒక్క వస్తువు అమ్మకం ధర {price} రూపాయలు. {warning} ఈ ధరను ఖరారు చేస్తారా? అవును లేదా కాదు అని చెప్పండి.','అన్ని వివరాలు వినండి. {details}. ఇది స్థానిక డెమో మాత్రమే, అమెజాన్‌లో కాదు. ప్రచురించమంటారా? అవును లేదా కాదు అని చెప్పండి.','మీ డెమో లిస్టింగ్ ప్రచురించబడింది. అమెజాన్‌లో కాదు. లింక్ తెరపై ఉంది.','ఎంత ధరకు అమ్మాలనుకుంటున్నారు?','ఏ వివరాన్ని మార్చాలనుకుంటున్నారు?'),
 'ta-IN':('ஒரு பொருளின் விற்பனை விலை {price} ரூபாய். {warning} இந்த விலை உறுதியா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.','எல்லா விவரங்களையும் கேளுங்கள். {details}. இது உள்ளூர் டெமோ மட்டுமே, அமேசானில் அல்ல. வெளியிடலாமா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.','உங்கள் டெமோ பட்டியல் வெளியிடப்பட்டது. அமேசானில் அல்ல. இணைப்பு திரையில் உள்ளது.','என்ன விலைக்கு விற்க விரும்புகிறீர்கள்?','எந்த விவரத்தை மாற்ற விரும்புகிறீர்கள்?'),
 'ml-IN':('ഒരു ഉൽപ്പന്നത്തിന്റെ വിൽപ്പന വില {price} രൂപയാണ്. {warning} ഈ വില ഉറപ്പാണോ? അതെ അല്ലെങ്കിൽ ഇല്ല എന്ന് പറയൂ.','എല്ലാ വിവരങ്ങളും കേൾക്കൂ. {details}. ഇത് പ്രാദേശിക ഡെമോ മാത്രമാണ്, ആമസോണിലല്ല. പ്രസിദ്ധീകരിക്കട്ടേ? അതെ അല്ലെങ്കിൽ ഇല്ല എന്ന് പറയൂ.','നിങ്ങളുടെ ഡെമോ ലിസ്റ്റിംഗ് പ്രസിദ്ധീകരിച്ചു. ആമസോണിലല്ല. ലിങ്ക് സ്ക്രീനിലുണ്ട്.','എത്ര രൂപയ്ക്ക് വിൽക്കണം?','ഏത് വിവരം മാറ്റണം?'),
 'mr-IN':('एका वस्तूची विक्री किंमत {price} रुपये आहे. {warning} ही किंमत पक्की आहे का? हो किंवा नाही म्हणा.','सर्व माहिती ऐका. {details}. ही स्थानिक डेमो नोंद आहे, ॲमेझॉनवर नाही. प्रकाशित करू का? हो किंवा नाही म्हणा.','तुमची डेमो नोंद प्रकाशित झाली आहे, ॲमेझॉनवर नाही. लिंक स्क्रीनवर आहे.','तुम्हाला कोणत्या किमतीला विकायचे आहे?','कोणती माहिती बदलायची आहे?'),
 'gu-IN':('એક વસ્તુની વેચાણ કિંમત {price} રૂપિયા છે. {warning} આ કિંમત પાકી છે? હા અથવા ના કહો.','બધી વિગતો સાંભળો. {details}. આ સ્થાનિક ડેમો છે, એમેઝોન પર નહીં. પ્રકાશિત કરું? હા અથવા ના કહો.','તમારી ડેમો લિસ્ટિંગ પ્રકાશિત થઈ છે, એમેઝોન પર નહીં. લિંક સ્ક્રીન પર છે.','તમે કેટલી કિંમતે વેચવા માંગો છો?','કઈ વિગત બદલવી છે?'),
 'bn-IN':('একটি পণ্যের বিক্রয় মূল্য {price} টাকা (ভারতীয় রুপি)। {warning} এই দাম ঠিক করবেন? হ্যাঁ বা না বলুন।','সব বিবরণ শুনুন। {details}। এটি স্থানীয় ডেমো, অ্যামাজনে নয়। প্রকাশ করব? হ্যাঁ বা না বলুন।','আপনার ডেমো তালিকা প্রকাশিত হয়েছে, অ্যামাজনে নয়। লিংক স্ক্রিনে আছে।','কত দামে বিক্রি করতে চান?','কোন তথ্যটি বদলাতে চান?'),
 'pa-IN':('ਇੱਕ ਚੀਜ਼ ਦੀ ਵੇਚਣ ਦੀ ਕੀਮਤ {price} ਰੁਪਏ ਹੈ। {warning} ਕੀ ਇਹ ਕੀਮਤ ਪੱਕੀ ਹੈ? ਹਾਂ ਜਾਂ ਨਹੀਂ ਕਹੋ।','ਸਾਰੇ ਵੇਰਵੇ ਸੁਣੋ। {details}। ਇਹ ਸਥਾਨਕ ਡੈਮੋ ਹੈ, ਐਮਾਜ਼ਾਨ ਉੱਤੇ ਨਹੀਂ। ਪ੍ਰਕਾਸ਼ਿਤ ਕਰਾਂ? ਹਾਂ ਜਾਂ ਨਹੀਂ ਕਹੋ।','ਤੁਹਾਡੀ ਡੈਮੋ ਲਿਸਟਿੰਗ ਪ੍ਰਕਾਸ਼ਿਤ ਹੋ ਗਈ ਹੈ, ਐਮਾਜ਼ਾਨ ਉੱਤੇ ਨਹੀਂ। ਲਿੰਕ ਸਕਰੀਨ ਉੱਤੇ ਹੈ।','ਕਿੰਨੇ ਰੁਪਏ ਵਿੱਚ ਵੇਚਣਾ ਚਾਹੁੰਦੇ ਹੋ?','ਕਿਹੜਾ ਵੇਰਵਾ ਬਦਲਣਾ ਹੈ?'),
 'ur-IN':('ایک چیز کی فروخت کی قیمت {price} روپے ہے۔ {warning} کیا یہ قیمت پکی ہے؟ ہاں یا نہیں کہیں۔','ساری تفصیل سنیں۔ {details}۔ یہ مقامی ڈیمو ہے، ایمیزون پر نہیں۔ شائع کر دوں؟ ہاں یا نہیں کہیں۔','آپ کی ڈیمو لسٹنگ شائع ہو گئی ہے، ایمیزون پر نہیں۔ لنک اسکرین پر ہے۔','آپ کتنے روپے میں بیچنا چاہتے ہیں؟','کون سی تفصیل بدلنی ہے؟'),
}
# Labels for required fields. Optional attributes are read out without modification.
LABELS={
'en-IN':('Product','Materials','Story','Making cost in rupees','Quantity','Category','Selling price in rupees','Photo attached','No story provided','This is below your making cost.'),
'hi-IN':('सामान','सामग्री','कहानी','बनाने का खर्च रुपये','संख्या','प्रकार','बिक्री की कीमत रुपये','फोटो जुड़ी है','कहानी नहीं बताई','यह बनाने के खर्च से कम है।'),
'kn-IN':('ಉತ್ಪನ್ನ','ವಸ್ತುಗಳು','ಕಥೆ','ತಯಾರಿಕೆ ವೆಚ್ಚ ರೂಪಾಯಿ','ಸಂಖ್ಯೆ','ವರ್ಗ','ಮಾರಾಟ ಬೆಲೆ ರೂಪಾಯಿ','ಫೋಟೋ ಸೇರಿಸಲಾಗಿದೆ','ಕಥೆ ನೀಡಿಲ್ಲ','ಇದು ತಯಾರಿಕೆ ವೆಚ್ಚಕ್ಕಿಂತ ಕಡಿಮೆ.'),
 'te-IN':('వస్తువు','ముడి పదార్థాలు','కథ','తయారీ ఖర్చు రూపాయలు','సంఖ్య','రకం','అమ్మకం ధర రూపాయలు','ఫోటో జోడించబడింది','కథ ఇవ్వలేదు','ఇది తయారీ ఖర్చు కంటే తక్కువ.'),
 'ta-IN':('பொருள்','மூலப்பொருட்கள்','கதை','தயாரிப்புச் செலவு ரூபாய்','எண்ணிக்கை','வகை','விற்பனை விலை ரூபாய்','படம் இணைக்கப்பட்டது','கதை இல்லை','இது தயாரிப்புச் செலவை விடக் குறைவு.'),
 'ml-IN':('ഉൽപ്പന്നം','അസംസ്കൃത വസ്തുക്കൾ','കഥ','നിർമാണച്ചെലവ് രൂപ','എണ്ണം','വിഭാഗം','വിൽപ്പന വില രൂപ','ഫോട്ടോ ചേർത്തു','കഥ നൽകിയിട്ടില്ല','ഇത് നിർമാണച്ചെലവിനേക്കാൾ കുറവാണ്.'),
 'mr-IN':('वस्तू','साहित्य','गोष्ट','बनवण्याचा खर्च रुपये','संख्या','प्रकार','विक्री किंमत रुपये','फोटो जोडला आहे','गोष्ट दिलेली नाही','ही किंमत बनवण्याच्या खर्चापेक्षा कमी आहे.'),
 'gu-IN':('વસ્તુ','સામગ્રી','વાર્તા','બનાવવાનો ખર્ચ રૂપિયા','સંખ્યા','પ્રકાર','વેચાણ કિંમત રૂપિયા','ફોટો જોડાયેલો છે','વાર્તા આપી નથી','આ કિંમત બનાવવાના ખર્ચથી ઓછી છે.'),
 'bn-IN':('পণ্য','উপকরণ','গল্প','তৈরির খরচ রুপি','সংখ্যা','ধরন','বিক্রয় মূল্য রুপি','ছবি যোগ হয়েছে','গল্প দেওয়া হয়নি','এই দাম তৈরির খরচের চেয়ে কম।'),
 'pa-IN':('ਚੀਜ਼','ਸਮੱਗਰੀ','ਕਹਾਣੀ','ਬਣਾਉਣ ਦਾ ਖਰਚ ਰੁਪਏ','ਗਿਣਤੀ','ਕਿਸਮ','ਵੇਚਣ ਦੀ ਕੀਮਤ ਰੁਪਏ','ਫੋਟੋ ਜੋੜੀ ਗਈ ਹੈ','ਕਹਾਣੀ ਨਹੀਂ ਦਿੱਤੀ','ਇਹ ਬਣਾਉਣ ਦੇ ਖਰਚ ਤੋਂ ਘੱਟ ਹੈ।'),
 'ur-IN':('چیز','مواد','کہانی','بنانے کا خرچ روپے','تعداد','قسم','فروخت کی قیمت روپے','تصویر شامل ہے','کہانی نہیں دی گئی','یہ بنانے کے خرچ سے کم ہے۔'),
}

def readback(stage,p,language):
    if language not in TEMPLATES: return None
    t=TEMPLATES[language]; l=LABELS[language]
    if stage=='price_confirm':
        cost=f"{l[3]} {p['cost']:g}. "
        return cost+t[0].format(price=f"{p['price']:g}",warning=l[9] if p['price']<p['cost'] else '')
    if stage=='final_confirm':
        vals=[p['name'],p['material'],p['story'] or l[8],f"{p['cost']:g}",p['quantity'],p['category'],f"{p['price']:g}"]
        details='; '.join(f'{label}: {value}' for label,value in zip(l,vals))
        details+='; '+l[7]
        for k in ('description','method','dimensions','weight','colour','use'):
            if k in p: details+=f'; {k}: {p[k]}'
        return t[1].format(details=details)
    return None

def dynamic_readback(s,stage,ai,sid):
    """For additional languages, translate the *template*, not the stored facts.
    A missing/invalid template fails closed; only explicit recognized words approve.
    Translation quality still requires native-speaker testing before real deployment.
    """
    lang=s.get('language','en-IN'); p=s['product']
    if not ai.ready or lang not in PHRASES: return None
    yes,no=(x.split('|')[0] for x in PHRASES[lang])
    if stage=='price_confirm':
        fields={'price':f"{p['price']:g}",'cost':f"{p['cost']:g}"}
        base='The selling price per item is {price} Indian rupees. The making cost per item is {cost} Indian rupees. Do you confirm the selling price?'
        if p['price']<p['cost']: base+=' The selling price is below the making cost.'
    else:
        fields={k:str(p[k]) for k in ('name','material','story','cost','quantity','category','price')}
        fields['story']=fields['story'] or '—'
        optional=[k for k in ('description','method','dimensions','weight','colour','use') if k in p]
        fields.update({k:str(p[k]) for k in optional})
        base='Review all details: Product {name}; Materials {material}; Story {story}; Making cost in rupees {cost}; Quantity {quantity}; Category {category}; Selling price in rupees {price}; '
        base+='; '.join(k+': {'+k+'}' for k in optional)
        base+='; Photo attached. This is a local demo listing, not on Amazon. Do you approve publishing this demo listing?'
    # Templates contain no artisan data. Cache by language, approval stage and exact field set.
    key=lang+'|'+base
    cache=s.setdefault('readback_templates',{})
    try:
        template=cache.get(key)
        if template is None:
            import json
            prompt=('Translate this exact approval template into '+lang+'. Keep every brace placeholder exactly once; do not translate, remove, or add placeholders. Preserve the meaning, including Indian rupees, local demo and not on Amazon if present. '
                    'Do not add new facts, change the approval question, or answer it yourself. Add a simple instruction to say '+yes+' for yes or '+no+' for no. '
                    'Return ONLY JSON {"template":"translated text"}. Template: '+json.dumps(base,ensure_ascii=False))
            template=ai.structured(sid+'-readback',prompt).get('template')
        if not isinstance(template,str) or len(template)>3000: return None
        parsed=list(string.Formatter().parse(template))
        keys=[k for _,k,_,_ in parsed if k is not None]
        if sorted(keys)!=sorted(fields) or any(spec or conv for _,k,spec,conv in parsed if k is not None): return None
        if yes not in template or no not in template: return None
        if re.search(r'https?://|[0-9]',template): return None
        rendered=template.format(**fields)
        if len(cache)<50: cache[key]=template
        return rendered
    except Exception:
        logging.warning('Localized review unavailable'); return None

def numeric_evidence(reply,canonical):
    # A lightweight guard against newly fabricated numeric prices/quantities.
    # Does not prove semantic correctness or validate numbers spelled as words.
    from decimal import Decimal, InvalidOperation
    def nums(text):
        values=set()
        for m in re.findall(r'\d[\d,]*(?:\.\d+)?',text):
            try: values.add(Decimal(m.replace(',','').rstrip(',')))
            except InvalidOperation: pass
        return values
    return nums(reply)<=nums(canonical)

def present(s,old_stage,canonical,ai,sid,event='chat',direct=False):
    """Return visible/voice reply and separate canonical evidence where useful.
    AI can phrase facts, never decide approval, price or publication."""
    lang=s.get('language','en-IN'); stage=s['stage']; p=s['product']
    if event=='language_switch' and stage not in {'price_confirm','final_confirm'}:
        return canonical,None,lang,False
    if event=='sandbox_rejected':
        return canonical,None,'en-IN',False
    if event=='sandbox_published':
        return canonical,None,'en-IN',False
    if event in {'assistant_task','market_prices'}:
        # Localized task results already contain exact account facts or source evidence.
        # A comparison can preserve an existing readback, but never grants one.
        approval=event=='market_prices' and stage==old_stage and stage in {'price_confirm','final_confirm'} and bool(s.get('approval_voice')) and s.get('approval_language')==lang
        return canonical,s.pop('_task_evidence',None),s.pop('_task_language','en-IN'),approval
    critical=stage in {'price_confirm','final_confirm'}
    if critical and event=='question' and stage==old_stage:
        # Answer the interruption without replaying the entire review.
        # This answer cannot grant a new approval or switch its language.
        allowed=bool(s.get('approval_voice') and s.get('approval_language')==lang)
        return canonical,None,lang,allowed
    if critical:
        # If a publication failed, do not replace its error with another review.
        if canonical.startswith('I could not publish'): critical=False
        else:
            local=readback(stage,p,lang) or dynamic_readback(s,stage,ai,sid)
            if local:
                reply=(canonical+'\n\n'+local) if stage==old_stage and not direct else local
                return reply,canonical if local!=canonical and reply==local else None,lang,True
            # If a translated template is unavailable/invalid, read exact English facts;
            # do not allow hands-free approval in the unsupported locale.
            english=readback(stage,p,'en-IN')
            return english,canonical if canonical!=english else None,'en-IN',False
    if canonical.startswith('Your demo listing is published!') and lang in TEMPLATES:
        return TEMPLATES[lang][2]+' '+canonical.rsplit(' ',1)[-1],canonical,lang,False
    if direct and old_stage=='price_confirm' and stage=='price' and lang in TEMPLATES:
        return TEMPLATES[lang][3],canonical,lang,False
    if direct and old_stage=='final_confirm' and stage=='edit' and lang in TEMPLATES:
        return TEMPLATES[lang][4],canonical,lang,False
    # Rephrase authoritative tool events using the SAME Saati agent. Do not spend
    # a second call on ordinary model-generated replies. Always retain raw evidence.
    if event in {'photo','records','operation'} and lang!='en-IN' and ai.ready:
        try:
            import json
            prompt=('You are Saati speaking aloud to the artisan. Explain the following backend result in '+lang+' in simple natural language. '
                    'Use only these facts. Do not add prices, demand, claims, links or outcomes. Do not imply an Amazon listing or a sale. '
                    'If market search failed say so; if results exist say they are asking prices, not verified sales; preserve price range, suggestion and caveats, ask what price the artisan wants. '
                    'Do not read URLs aloud; evidence and links appear on screen. Return plain text only, not JSON. No action or approval is requested from you. Backend result: '+json.dumps(canonical,ensure_ascii=False))
            response=ai.chat(sid+'-narration',prompt)
            if isinstance(response,str) and response.strip() and len(response)<6000 and not response.lstrip().startswith(('{','```')) and numeric_evidence(response,canonical):
                if canonical.startswith('Your demo listing is published!'): response=response.strip()+' '+canonical.rsplit(' ',1)[-1]
                return response.strip(),canonical,lang,False
        except Exception: logging.warning('Saati narration unavailable')
    # Offline / failed tool replies are English, not mislabeled as another voice.
    if event in {'photo','records','operation'} or not ai.ready:
        return canonical,None,'en-IN',False
    return canonical,None,lang,False
