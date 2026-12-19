"""Local packaging advice, tailored to an item's handling needs."""
import re
from urllib.parse import urlencode

START = re.compile(r'\b(?:packaging|how to pack|how (?:do|can|should) i pack|packing advice)\b|पैकेजिंग|पैकिंग|पैक कैसे|পেকেজিং|পেকিং|ప్యాకింగ్|ప్యాకేజింగ్', re.I)
SUPPLIERS = re.compile(r'(?:packaging|packing).*(?:suppliers?|shops?|wholesalers?)|(?:suppliers?|shops?).*(?:packaging|packing)|पैकिंग.*(?:दुकान|सप्लायर)|পেকিং.*দোকান|ప్యాకింగ్.*దుకాణ', re.I)
TEXTILE = re.compile(r'cloth|textile|saree|sari|shawl|stole|scarf|embroid|fabric|garment|handloom|कपड़|साड़ी|शॉल|कढ़ाई|বস্ত্ৰ|কাপোৰ|শাৰী|వస్త్ర|చీర|బట్ట', re.I)
BREAKABLE = re.compile(r'pottery|ceramic|terracotta|clay pot|vase|planter|diya|glass|porcelain|मिट्टी के बर्तन|मटका|काँच|कांच|चीनी मिट्टी|মাটিৰ পাত্ৰ|কাঁচ|మట్టి పాత్ర|గాజు', re.I)

WORDS = {
    'en-IN': dict(
        product='What are you packing? For example, a clay pot, scarf or basket. You can say “my current product” to use your saved draft.',
        size='What size is it? Small, medium or large?',
        fragile='Is it fragile or easy to break? Say yes or no.',
        budget='What is your packaging budget per item, in rupees? You can also say low budget.',
        cancel='Packaging help closed.',
        local='Find nearby packaging suppliers',
        fragile_tip='Wrap the item separately in corrugated paper or cushioning. Use a sturdy cardboard box, pad all sides, and fill empty gaps so it cannot move.',
        textile_tip='Fold neatly, wrap in clean tissue paper, and use a moisture-resistant paper-lined pouch or mailer.',
        other_tip='Wrap with kraft paper and use a snug corrugated box. Protect corners or handles and fill empty space with crumpled paper.',
        small='Choose a small box or pouch that fits the packed item closely.',
        medium='Measure after wrapping and choose a correctly sized box.',
        large='For a large item, choose strong corrugated cardboard with reinforced seams and support the base.',
        low='For a tight budget, reuse clean, strong boxes and shredded paper where safe. Buy in small quantities first.',
        regular='Compare plain boxes, cushioning and tape in bulk. Ask for a per-item quote within your budget.',
        brand='Add a handwritten thank-you card and a simple kraft label with your name. Choose recyclable paper and avoid excess plastic when protection allows.',
        supplier_tip='Use the link to find nearby packaging shops. Ask about box sizes, minimum orders and delivery.'),
    'hi-IN': dict(
        product='आप किस सामान की पैकिंग करना चाहते हैं? जैसे मिट्टी का बर्तन, साड़ी या टोकरी। अपनी मौजूदा वस्तु के लिए कहें, मेरा सामान।',
        size='सामान का आकार क्या है? छोटा, मध्यम या बड़ा?',
        fragile='क्या सामान नाज़ुक है, यानी आसानी से टूट सकता है? हाँ या नहीं बताइए।',
        budget='हर सामान की पैकिंग पर कितने रुपये खर्च कर सकते हैं? आप कम बजट भी कह सकते हैं।',
        cancel='पैकिंग सहायता बंद कर दी है।', local='पास की पैकिंग सामग्री की दुकानें',
        fragile_tip='सामान को अलग से गत्ते या कुशन वाली सामग्री में लपेटें। मज़बूत डिब्बे में चारों तरफ गद्दी लगाएँ और खाली जगह भरें ताकि सामान हिले नहीं।',
        textile_tip='कपड़ा अच्छे से मोड़ें, साफ़ टिशू पेपर में लपेटें और नमी से बचाने वाले पेपर वाले लिफाफे में रखें।',
        other_tip='क्राफ्ट पेपर में लपेटकर सही आकार के गत्ते के डिब्बे में रखें। कोनों और हैंडल को बचाएँ और खाली जगह कागज़ से भरें।',
        small='पैक किए हुए सामान के नाप का छोटा डिब्बा या लिफाफा लें।', medium='लपेटने के बाद नाप लें और सही आकार का डिब्बा चुनें।',
        large='बड़े सामान के लिए मोटा गत्ता लें, जोड़ मज़बूत करें और नीचे सहारा दें।',
        low='कम बजट में साफ़, मज़बूत पुराने डिब्बे और कटा कागज़ इस्तेमाल करें, अगर सुरक्षा बनी रहे। पहले थोड़ी मात्रा खरीदें।',
        regular='सादे डिब्बे, गद्दी और टेप के थोक भाव की तुलना करें। अपने बजट में प्रति सामान कीमत पूछें।',
        brand='अपने नाम का क्राफ्ट पेपर लेबल और हाथ से लिखा धन्यवाद कार्ड लगाएँ। सुरक्षा बनी रहे तो दोबारा इस्तेमाल होने वाला कागज़ चुनें और प्लास्टिक कम करें।',
        supplier_tip='पास की पैकिंग सामग्री की दुकानें दिए गए लिंक से देखें। नाप, कम से कम ऑर्डर और डिलीवरी का खर्च पूछें।'),
    'as-IN': dict(
        product='আপুনি কি সামগ্ৰী পেক কৰিব বিচাৰে? যেনে মাটিৰ পাত্ৰ, কাপোৰ বা পাচি। বৰ্তমানৰ সামগ্ৰীৰ বাবে মোৰ সামগ্ৰী বুলি কওক।',
        size='সামগ্ৰীৰ আকাৰ কেনেকুৱা? সৰু, মজলীয়া নে ডাঙৰ?',
        fragile='সামগ্ৰীটো সহজে ভাঙিব পাৰে নেকি? হয় বা নহয় বুলি কওক।',
        budget='প্ৰতিটো সামগ্ৰীৰ পেকিংৰ বাবে কিমান টকা খৰচ কৰিব পাৰে? কম বাজেট বুলিও কব পাৰে।',
        cancel='পেকিং সহায় বন্ধ কৰা হল।', local='ওচৰৰ পেকিং সামগ্ৰীৰ দোকান',
        fragile_tip='সামগ্ৰীটো বেলেগকৈ কাগজ বা কুশ্বনেৰে মেৰিয়াওক। মজবুত কাৰ্টনত চাৰিওফালে সুৰক্ষা দি খালী ঠাই পূৰাওক।',
        textile_tip='কাপোৰ ভাঁজ কৰি পৰিষ্কাৰ কাগজেৰে মেৰিয়াওক। সেমেকাৰ পৰা সুৰক্ষিত পেকেট ব্যৱহাৰ কৰক।',
        other_tip='ক্ৰাফ্ট কাগজেৰে মেৰিয়াই সঠিক আকাৰৰ কাৰ্টনত ৰাখক। চুক আৰু হাতল সুৰক্ষিত কৰক আৰু খালী ঠাই কাগজেৰে পূৰাওক।',
        small='সামগ্ৰীৰ জোখৰ সৰু বাকচ বা পেকেট লওক।', medium='মেৰিওৱাৰ পাছত জোখ লৈ সঠিক বাকচ লওক।',
        large='ডাঙৰ সামগ্ৰীৰ বাবে মজবুত কাৰ্টন লওক আৰু তলত সুৰক্ষা দিয়ক।',
        low='কম বাজেটত সুৰক্ষা থাকিলে পৰিষ্কাৰ পুৰণি মজবুত বাকচ আৰু কটা কাগজ ব্যৱহাৰ কৰক। প্ৰথমে কমকৈ কিনক।',
        regular='সাধাৰণ বাকচ, কুশ্বন আৰু টেপৰ দাম তুলনা কৰক। বাজেটৰ ভিতৰত প্ৰতিটোৰ দাম সোধক।',
        brand='নিজৰ নামৰ কাগজৰ লেবেল আৰু হাতে লিখা ধন্যবাদ কাৰ্ড দিয়ক। সুৰক্ষা থাকিলে পুনৰ ব্যৱহাৰযোগ্য কাগজ লওক।',
        supplier_tip='লিংকৰ সহায়ত ওচৰৰ পেকিং দোকান বিচাৰক। বাকচৰ জোখ, কমেও কিমান কিনিব লাগিব আৰু ডেলিভাৰীৰ দাম সোধক।'),
    'te-IN': dict(
        product='మీరు ఏ వస్తువును ప్యాక్ చేయాలనుకుంటున్నారు? ఉదాహరణకు మట్టి పాత్ర, చీర లేదా బుట్ట. ప్రస్తుతం ఉన్న వస్తువు కోసం నా వస్తువు అని చెప్పండి.',
        size='వస్తువు పరిమాణం ఎంత? చిన్నది, మధ్యస్థం లేదా పెద్దది?',
        fragile='వస్తువు సులభంగా విరిగిపోతుందా? అవును లేదా కాదు అని చెప్పండి.',
        budget='ఒక్క వస్తువు ప్యాకింగ్ కోసం ఎన్ని రూపాయలు ఖర్చు చేయగలరు? తక్కువ బడ్జెట్ అని కూడా చెప్పవచ్చు.',
        cancel='ప్యాకింగ్ సహాయం ఆపాము.', local='దగ్గరలో ప్యాకింగ్ వస్తువుల దుకాణాలు',
        fragile_tip='వస్తువును విడిగా కాగితం లేదా కుషన్ తో చుట్టండి. బలమైన అట్ట పెట్టెలో అన్ని వైపులా రక్షణ పెట్టి ఖాళీలను నింపండి.',
        textile_tip='బట్టను మడిచి శుభ్రమైన కాగితంతో చుట్టండి. తేమ నుండి రక్షించే కవరులో ఉంచండి.',
        other_tip='క్రాఫ్ట్ కాగితంతో చుట్టి సరైన పరిమాణపు అట్ట పెట్టెలో పెట్టండి. మూలలు, హ్యాండిల్స్ రక్షించి ఖాళీలను కాగితంతో నింపండి.',
        small='వస్తువుకు సరిపోయే చిన్న పెట్టె లేదా కవరు ఎంచుకోండి.', medium='చుట్టిన తర్వాత కొలిచి సరైన పెట్టె ఎంచుకోండి.',
        large='పెద్ద వస్తువుకు బలమైన అట్ట పెట్టె వాడి అడుగు భాగాన్ని బలపరచండి.',
        low='తక్కువ బడ్జెట్ లో సురక్షితమైతే శుభ్రమైన బలమైన పాత పెట్టెలు, కాగితం వాడండి. మొదట కొద్దిగా కొనండి.',
        regular='సాధారణ పెట్టెలు, కుషన్, టేపు ధరలను పోల్చండి. మీ బడ్జెట్ లో ఒక్కొక్కటి ధర అడగండి.',
        brand='మీ పేరు ఉన్న కాగితపు లేబుల్, చేతితో రాసిన కృతజ్ఞత కార్డు పెట్టండి. రక్షణ తగ్గకుండా తిరిగి వాడగల కాగితం ఎంచుకోండి.',
        supplier_tip='లింక్ ద్వారా దగ్గరలోని ప్యాకింగ్ దుకాణాలను చూడండి. పెట్టె పరిమాణం, కనీస ఆర్డర్, డెలివరీ ఖర్చు అడగండి.')
}

SIZE = {
    'small': r'\bsmall\b|छोट|সৰু|చిన్న',
    'medium': r'\bmedium\b|मध्यम|मीडियम|মজলীয়া|మధ్యస్థ',
    'large': r'\blarge\b|\bbig\b|बड़ा|बड़ी|बड़े|ডাঙৰ|పెద్ద',
}
NO = re.compile(r'\bno\b|\bnot fragile\b|नहीं|नही|নহয়|নহয়|కాదు|లేదు', re.I)
YES = re.compile(r'\byes\b|\bfragile\b|हाँ|हां|হয়|হয়|అవును', re.I)
LOW = re.compile(r'\blow\b|\bcheap\b|कम बजट|কম বাজেট|తక్కువ', re.I)


def supplier_link(query):
    return 'https://www.google.com/maps/search/?' + urlencode({'api': '1', 'query': query})


CRAFT_PATTERNS = {
    'jewellery': re.compile(r'jewel|earring|pendant|necklace|bangle|bracelet|आभूषण|झुमक|हार|चूड़ी|গহনা|অলংকাৰ|నగలు|చెవిపోగు', re.I),
    'paper': re.compile(r'madhubani|painting|paper art|paper craft|printmaking|art print|poster|चित्र|पेंटिंग|कागज़ की कला|চিত্ৰ|কাগজৰ শিল্প|చిత్రం|కాగితం కళ', re.I),
    'basket': re.compile(r'basket|bamboo|cane|rattan|टोकरी|बाँस|बांस|পাচি|বাঁহ|బుట్ట|వెదురు', re.I),
    'wood': re.compile(r'wood|carved box|लकड़ी|কাঠ|చెక్క', re.I),
    'textile': TEXTILE,
    'pottery': BREAKABLE,
}


def craft_type(product, category=''):
    """The craft determines presentation; fragility separately determines protection."""
    known = {'Pottery':'pottery','Basketry':'basket','Textiles':'textile','Woodwork':'wood'}
    if category in known:
        return known[category]
    return next((craft for craft, pattern in CRAFT_PATTERNS.items() if pattern.search(product)), 'other')


def package_type(request):
    craft = craft_type(request['product'], request.get('category', ''))
    if request['fragile'] or BREAKABLE.search(request['product']) or craft == 'pottery':
        return 'fragile'
    return craft

SPECIAL_TIPS = {
    'en-IN': {
        'basket':'Pad the base, rim and handles, and choose a box that will not press on the weave.',
        'wood':'Wrap carved edges in soft paper and protect corners with cardboard guards. Use a fitted box.',
        'jewellery':'Keep each piece separate on a backing card or in a soft pouch. Place the pieces inside a small rigid box.',
        'paper':'Protect the artwork from moisture and bending with clean paper and rigid boards or a suitable art mailer.',
    },
    'hi-IN': {
        'basket':'टोकरी के नीचे, किनारों और हैंडल पर गद्दी लगाएँ। ऐसा डिब्बा लें जो बुनाई को दबाए नहीं।',
        'wood':'नक्काशी और कोनों को मुलायम कागज़ और गत्ते से बचाएँ। सही नाप का डिब्बा लें।',
        'jewellery':'हर गहने को कार्ड या मुलायम थैली में अलग रखें। छोटे मज़बूत डिब्बे में पैक करें।',
        'paper':'चित्र को नमी और मुड़ने से बचाने के लिए साफ़ कागज़ और मज़बूत बोर्ड का उपयोग करें।',
    },
    'as-IN': {
        'basket':'পাচিৰ তল, কাষ আৰু হাতলত গাদী দিয়ক। বুননিত হেঁচা নপৰা বাকচ লওক।',
        'wood':'খোদাই আৰু চুক কোমল কাগজ আৰু কাৰ্টনেৰে সুৰক্ষিত কৰক। সঠিক জোখৰ বাকচ লওক।',
        'jewellery':'প্ৰতিটো গহনা কাৰ্ড বা কোমল মোনাত বেলেগকৈ ৰাখি সৰু মজবুত বাকচত পেক কৰক।',
        'paper':'চিত্ৰখন সেমেকা আৰু ভাঁজৰ পৰা বচাবলৈ পৰিষ্কাৰ কাগজ আৰু মজবুত বৰ্ড লওক।',
    },
    'te-IN': {
        'basket':'బుట్ట అడుగు, అంచు, హ్యాండిల్‌కు గద్దీ పెట్టండి. అల్లిక నలగని పెట్టె ఎంచుకోండి.',
        'wood':'చెక్కిన అంచులను, మూలలను మెత్తని కాగితం, అట్టతో రక్షించండి. సరైన పెట్టె వాడండి.',
        'jewellery':'ప్రతి ఆభరణాన్ని కార్డు లేదా మెత్తని సంచిలో విడిగా ఉంచి చిన్న బలమైన పెట్టెలో పెట్టండి.',
        'paper':'చిత్రం తేమకు గురికాకుండా, మడవకుండా శుభ్రమైన కాగితం, గట్టి అట్టలతో రక్షించండి.',
    }
}


def advice(request, words, locale='en-IN'):
    category = package_type(request)
    craft = craft_type(request['product'], request.get('category',''))
    queries = {
        'fragile':'corrugated boxes and protective packaging',
        'textile':'paper mailers tissue paper packaging',
        'basket':'basket shipping cartons kraft paper',
        'wood':'corrugated boxes corner guards',
        'jewellery':'small jewellery boxes cotton pouches packaging',
        'paper':'rigid flat mailers archival paper packaging',
    }
    tip = words['fragile_tip'] if category == 'fragile' else words['textile_tip'] if category == 'textile' else words['other_tip']
    special = SPECIAL_TIPS.get(locale, SPECIAL_TIPS['en-IN']).get(craft)
    if special:
        tip = tip + ' ' + special if category == 'fragile' else special
    query = queries.get(category,'kraft paper corrugated box')+' suppliers near me'
    budget = 'low' if request['budget'] <= 30 else 'regular'
    link = supplier_link(query)
    reply = '\n\n'.join([tip+' '+words[request['size']], words[budget],
                       words['brand'], words['supplier_tip']+'\n'+link])
    return reply, {'category':category, 'craft':craft, 'product':request['product'], 'size':request['size'], 'budget':request['budget'], 'supplier_url':link}


def flow(state, text, begin=False):
    from assistant_tasks import task_reply
    from intake import spoken_number
    from engine import number
    words = WORDS.get(state.get('language'), WORDS['en-IN'])
    state['active_task'] = 'packaging'
    state['conversation_mode'] = 'questions'
    state.pop('material_request', None)
    request = {} if begin else state.get('packaging_request', {})
    state.pop('packaging_result', None)
    if SUPPLIERS.search(text):
        location = re.search(r'\b(?:in|near)\s+([\w .-]{2,60})$', text, re.I)
        query = 'packaging material suppliers '+(location.group(1) if location else 'near me')
        state.pop('packaging_request', None)
        link=supplier_link(query)
        state['packaging_result']={'supplier_url':link}
        return task_reply(state, words['supplier_tip']+'\n'+link)
    field = request.get('awaiting')
    value = text.strip().rstrip('.!?।')
    if field == 'product':
        if re.search(r'my (?:current )?product|मेरा सामान|মোৰ সামগ্ৰী|నా వస్తువు', value, re.I):
            saved = state.get('product', {})
            value = saved.get('name', '')
            request['category'] = saved.get('category','')
        if value and len(value) <= 120:
            request['product'] = value
    elif field == 'size':
        size = next((size for size, pattern in SIZE.items() if re.search(pattern, value, re.I)), None)
        if size:
            request['size'] = size
    elif field == 'fragile':
        if NO.search(value):
            request['fragile'] = False
        elif YES.search(value):
            request['fragile'] = True
    elif field == 'budget':
        amount = spoken_number(re.sub(r'টকা|ৰূপী|রুপি|రూపాయలు|రూపాయి', '', value), 'cost', number)
        if LOW.search(value):
            request['budget'] = 0
        elif amount is not None:
            request['budget'] = amount
    for field in ('product', 'size', 'fragile', 'budget'):
        if field not in request:
            request['awaiting'] = field
            state['packaging_request'] = request
            return task_reply(state, words[field])
    state.pop('packaging_request', None)
    reply,result=advice(request, words, state.get('language','en-IN'))
    state['packaging_result']=result
    return task_reply(state, reply)
