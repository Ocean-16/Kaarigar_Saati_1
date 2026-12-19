'use strict';
(() => {
 const copy={
  'en-IN': {
   product:['What are you packing?','Pottery & ceramics','Textiles & clothing','Baskets & bamboo','Wooden crafts','My current product','Something else'],
   answers:['Clay pot or pottery','Handloom textile','Bamboo basket','Wooden craft'],
   size:['How big is your product?','Small','Medium','Large'],
   fragile:['Can it break easily?','Yes, fragile','No, sturdy'],
   budget:['Packaging budget per item','Low budget','₹30','₹50','₹100'],
   result:['Packaging ideas for','Your budget','Choose an option that protects your craft.','Read the full advice','Start again'],
   options:[['Protective box','Sturdy carton with paper cushioning'],['Reuse a carton','Clean box and crumpled paper'],['Gift-ready box','Protective insert, twine and tag'],['Paper mailer','Tissue and moisture-resistant lining'],['Reusable pouch','Fabric bag inside protective outer packing'],['Kraft gift mailer','Folded textile, paper and a thank-you tag'],['Basket box','Cushion the rim and support the base'],['Strong shipping box','Reinforced cardboard and corner protection'],['Nearby packaging shops','Find boxes, paper, tape and cushioning']],
   supplier:'Find nearby suppliers', next:'Search local shops', other:'Type or say your product below.'
  },
  'hi-IN': {
   product:['आप क्या पैक करना चाहते हैं?','मिट्टी के बर्तन','कपड़े और साड़ी','टोकरी और बाँस','लकड़ी का सामान','मेरा मौजूदा सामान','कुछ और'],
   answers:['मिट्टी के बर्तन','कपड़े और साड़ी','बाँस की टोकरी','लकड़ी का सामान'],
   size:['सामान कितना बड़ा है?','छोटा','मध्यम','बड़ा'],fragile:['क्या आसानी से टूट सकता है?','हाँ, नाज़ुक','नहीं, मज़बूत'],
   budget:['हर सामान की पैकिंग का बजट','कम बजट','₹30','₹50','₹100'],
   result:['पैकिंग के सुझाव','आपका बजट','सामान की सुरक्षा के हिसाब से चुनें।','पूरा सुझाव पढ़ें','फिर शुरू करें'],
   options:[['सुरक्षित डिब्बा','मज़बूत गत्ता और कागज़ की गद्दी'],['पुराना डिब्बा','साफ़ डिब्बा और कटा कागज़'],['उपहार का डिब्बा','सुरक्षा, धागा और नाम का टैग'],['कागज़ का लिफाफा','टिशू और नमी से सुरक्षा'],['कपड़े की थैली','बाहर से सुरक्षित पैकिंग'],['उपहार का लिफाफा','कपड़ा, कागज़ और धन्यवाद कार्ड'],['टोकरी का डिब्बा','किनारों और नीचे की सुरक्षा'],['मज़बूत डिब्बा','मोटा गत्ता और कोनों की सुरक्षा'],['पास की दुकानें','डिब्बे, कागज़, टेप और गद्दी']],
   supplier:'पास की दुकानें खोजें',next:'दुकानें देखें',other:'नीचे अपना सामान लिखें या बोलें।'
  },
  'as-IN': {
   product:['আপুনি কি পেক কৰিব বিচাৰে?','মাটিৰ পাত্ৰ','কাপোৰ','বাঁহৰ পাচি','কাঠৰ সামগ্ৰী','মোৰ সামগ্ৰী','অন্য সামগ্ৰী'],
   answers:['মাটিৰ পাত্ৰ','কাপোৰ','বাঁহৰ পাচি','কাঠৰ সামগ্ৰী'],
   size:['সামগ্ৰীৰ আকাৰ কিমান?','সৰু','মজলীয়া','ডাঙৰ'],fragile:['সহজে ভাঙিব পাৰে নেকি?','হয়, ভংগুৰ','নহয়, মজবুত'],
   budget:['প্ৰতিটো সামগ্ৰীৰ পেকিং বাজেট','কম বাজেট','₹30','₹50','₹100'],
   result:['পেকিংৰ উপায়','আপোনাৰ বাজেট','সামগ্ৰীৰ সুৰক্ষা অনুযায়ী বাছক।','সম্পূৰ্ণ পৰামৰ্শ পঢ়ক','আকৌ আৰম্ভ কৰক'],
   options:[['সুৰক্ষিত বাকচ','মজবুত কাৰ্টন আৰু কাগজ'],['পুৰণি বাকচ','পৰিষ্কাৰ বাকচ আৰু কটা কাগজ'],['উপহাৰৰ বাকচ','সুৰক্ষা আৰু নামৰ লেবেল'],['কাগজৰ পেকেট','কাগজ আৰু সেমেকাৰ পৰা সুৰক্ষা'],['কাপোৰৰ মোনা','বাহিৰত সুৰক্ষিত পেকিং'],['উপহাৰৰ পেকেট','কাপোৰ, কাগজ আৰু ধন্যবাদ কাৰ্ড'],['পাচিৰ বাকচ','কাষ আৰু তলৰ সুৰক্ষা'],['মজবুত বাকচ','ডাঠ কাৰ্টন আৰু চুকৰ সুৰক্ষা'],['ওচৰৰ দোকান','বাকচ, কাগজ আৰু টেপ']],
   supplier:'ওচৰৰ দোকান বিচাৰক',next:'দোকান চাওক',other:'তলত সামগ্ৰীৰ নাম লিখক বা কওক।'
  },
  'te-IN': {
   product:['ఏ వస్తువును ప్యాక్ చేయాలి?','మట్టి పాత్రలు','బట్టలు, చీరలు','వెదురు బుట్టలు','చెక్క వస్తువులు','నా వస్తువు','ఇతర వస్తువు'],
   answers:['మట్టి పాత్రలు','చీర బట్ట','వెదురు బుట్ట','చెక్క వస్తువు'],
   size:['వస్తువు పరిమాణం ఎంత?','చిన్నది','మధ్యస్థం','పెద్దది'],fragile:['సులభంగా విరిగిపోతుందా?','అవును','కాదు'],
   budget:['ఒక్క వస్తువు ప్యాకింగ్ బడ్జెట్','తక్కువ బడ్జెట్','₹30','₹50','₹100'],
   result:['ప్యాకింగ్ సూచనలు','మీ బడ్జెట్','వస్తువుకు రక్షణ ఇచ్చే పద్ధతి ఎంచుకోండి.','పూర్తి సూచనలు చదవండి','మళ్లీ మొదలుపెట్టండి'],
   options:[['రక్షణ పెట్టె','బలమైన అట్ట పెట్టె, కాగితం కుషన్'],['పాత పెట్టె','శుభ్రమైన పెట్టె, కాగితం'],['బహుమతి పెట్టె','రక్షణ, దారం, పేరు ట్యాగ్'],['కాగితపు కవరు','తేమ నుండి రక్షణ'],['బట్ట సంచి','బయట రక్షణ ప్యాకింగ్'],['బహుమతి కవరు','బట్ట, కాగితం, కృతజ్ఞత కార్డు'],['బుట్ట పెట్టె','అంచులు, అడుగు భాగం రక్షణ'],['బలమైన పెట్టె','మందమైన అట్ట, మూలల రక్షణ'],['దగ్గరి దుకాణాలు','పెట్టెలు, కాగితం, టేపు']],
   supplier:'దగ్గరి దుకాణాలు వెతకండి',next:'దుకాణాలు చూడండి',other:'కింద వస్తువు పేరు టైప్ చేయండి లేదా చెప్పండి.'
  }
 };
 const detailedTips={
  'en-IN':[
   'Wrap each fragile item separately in honeycomb paper or cushioning. Put padding underneath and on every side. Fill gaps before closing the carton.',
   'Reuse a clean, dry, strong box for a low-cost option. Add plenty of crumpled paper inside, then seal every seam with tape.',
   'A gift box makes the product feel special. Use a fitted insert to hold it in place and put the gift box inside a strong shipping carton.',
   'Fold the textile neatly, cover it with tissue paper and place it in a moisture-resistant lined mailer. Seal the opening.',
   'A cloth drawstring pouch looks handmade and can be reused. Put the pouch inside a protective outer mailer or box for shipping.',
   'Line a flat kraft gift box with clean tissue. Fold the item, tie it with natural twine and add your thank-you card.',
   'Protect the rim and handles with paper. Put the basket in a carton with padding below and around it. Do not crush the weave.',
   'For a large or heavy item, use a strong double-wall carton with corner protectors. Support the base and tape the seams firmly.',
   'Tap the supplier card to open a nearby shop search. Ask for the right box dimensions and the cost of a small quantity before buying.'
  ],
  'hi-IN':[
   'हर नाज़ुक सामान को अलग से कुशन वाले कागज़ में लपेटें। नीचे और चारों तरफ गद्दी लगाएँ। डिब्बे की खाली जगह भरकर बंद करें।',
   'कम खर्च के लिए साफ़ और मज़बूत पुराना डिब्बा लें। अंदर मुड़ा हुआ कागज़ भरें और सभी जोड़ टेप से बंद करें।',
   'उपहार के डिब्बे में सामान को पकड़ने वाली गद्दी रखें। भेजने के लिए उसके बाहर मज़बूत गत्ते का डिब्बा भी लगाएँ।',
   'कपड़े को ठीक से मोड़ें और टिशू पेपर में लपेटें। नमी से बचाने वाले लिफाफे में रखकर बंद करें।',
   'कपड़े की थैली सुंदर दिखती है और दोबारा इस्तेमाल हो सकती है। भेजने के लिए बाहर सुरक्षात्मक लिफाफा या डिब्बा लगाएँ।',
   'चपटे क्राफ्ट डिब्बे में साफ़ कागज़ बिछाएँ। कपड़ा मोड़ें, धागा बाँधें और धन्यवाद कार्ड रखें।',
   'टोकरी के किनारों और हैंडल को कागज़ से बचाएँ। नीचे और चारों ओर गद्दी लगाकर डिब्बे में रखें। बुनाई दबने न दें।',
   'बड़े या भारी सामान के लिए दोहरी परत वाला मज़बूत गत्ता लें। कोनों और नीचे सहारा दें, सभी जोड़ टेप से बंद करें।',
   'पास की दुकान के कार्ड पर दबाएँ। खरीदने से पहले सही नाप और थोड़ी मात्रा का भाव पूछें।'
  ],
  'as-IN':[
   'ভংগুৰ সামগ্ৰী বেলেগকৈ কাগজ বা কুশ্বনেৰে মেৰিয়াওক। তলত আৰু চাৰিওফালে গাদী দি খালী ঠাই পূৰাওক।',
   'কম খৰচত পৰিষ্কাৰ শুকান মজবুত পুৰণি বাকচ লওক। ভিতৰত কাগজ ভৰাই টেপেৰে বন্ধ কৰক।',
   'উপহাৰৰ বাকচত সামগ্ৰীটো নলৰিবলৈ গাদী দিয়ক। পঠোৱাৰ বাবে বাহিৰত মজবুত কাৰ্টন লওক।',
   'কাপোৰ ভাঁজ কৰি পৰিষ্কাৰ কাগজেৰে মেৰিয়াওক। সেমেকাৰ পৰা সুৰক্ষিত পেকেটত ৰাখি বন্ধ কৰক।',
   'কাপোৰৰ মোনা পুনৰ ব্যৱহাৰ কৰিব পাৰি। পঠোৱাৰ বাবে বাহিৰত সুৰক্ষিত পেকেট বা বাকচ দিয়ক।',
   'চেপেটা কাগজৰ বাকচত পৰিষ্কাৰ কাগজ দিয়ক। কাপোৰ ভাঁজ কৰি সূতা বান্ধি ধন্যবাদ কাৰ্ড ৰাখক।',
   'পাচিৰ কাষ আৰু হাতল কাগজেৰে সুৰক্ষিত কৰক। তলত আৰু চাৰিওফালে গাদী দি বাকচত ৰাখক।',
   'ডাঙৰ বা গধুৰ সামগ্ৰীৰ বাবে মজবুত ডাঠ কাৰ্টন লওক। চুক আৰু তলত সুৰক্ষা দি টেপ লগাওক।',
   'ওচৰৰ দোকানৰ কাৰ্ড টিপক। কিনাৰ আগতে বাকচৰ জোখ আৰু কম পৰিমাণৰ দাম সোধক।'
  ],
  'te-IN':[
   'పగిలే వస్తువులను విడిగా కుషన్ కాగితంతో చుట్టండి. అడుగున, అన్ని వైపులా గద్దీ పెట్టి ఖాళీలు నింపి పెట్టె మూసివేయండి.',
   'తక్కువ ఖర్చుకు శుభ్రమైన పొడి బలమైన పాత పెట్టె వాడండి. లోపల కాగితం నింపి అన్ని అంచులకు టేపు పెట్టండి.',
   'బహుమతి పెట్టెలో వస్తువు కదలకుండా గద్దీ పెట్టండి. పంపేటప్పుడు బయట బలమైన అట్ట పెట్టె వాడండి.',
   'బట్టను మడిచి శుభ్రమైన టిష్యూ కాగితంతో చుట్టండి. తేమ నుండి రక్షించే కవరులో పెట్టి మూసివేయండి.',
   'బట్ట సంచి మళ్లీ ఉపయోగించవచ్చు. పంపేటప్పుడు దాని చుట్టూ రక్షణ కవరు లేదా పెట్టె పెట్టండి.',
   'చిన్న క్రాఫ్ట్ పెట్టెలో శుభ్రమైన కాగితం వేయండి. బట్ట మడిచి సహజమైన దారం కట్టి కృతజ్ఞత కార్డు పెట్టండి.',
   'బుట్ట అంచును, హ్యాండిల్ ని కాగితంతో రక్షించండి. అడుగున, చుట్టూ గద్దీ పెట్టి పెట్టెలో ఉంచండి.',
   'పెద్ద లేదా బరువైన వస్తువుకు మందమైన బలమైన అట్ట వాడండి. మూలలు, అడుగున రక్షణ పెట్టి టేపు వేయండి.',
   'దగ్గరి దుకాణం కార్డు నొక్కండి. కొనేముందు సరైన పెట్టె పరిమాణం, తక్కువ సంఖ్యలో కొంటే ధర ఎంత అని అడగండి.'
  ]
 };
 // Packaging materials shown here match the product's shape and handling needs.
 const extraOptions={
  'en-IN':[
   ['Rim-protected basket','Wrap the rim and handle, then cushion the base. Choose a snug carton with room for padding.'],
   ['Cotton-wrapped basket','Wrap a basket in reusable muslin cloth and tie gently with jute. Add cushioning inside a shipping carton.'],
   ['Nested basket set','Only nest baskets made to stack. Separate them with tissue, protect the rims, and use a padded outer carton.'],
   ['Fitted wooden craft box','Wrap the wood in soft tissue. Protect carved edges and corners with cardboard guards in a fitted carton.'],
   ['Kraft-wrapped wood','Wrap a small, sturdy wooden craft in corrugated paper and secure it inside a snug box.'],
   ['Wooden gift box','Place the carving in a fitted decorative box with paper inserts. Add a strong outer carton for shipping.'],
   ['Jewellery pouch and box','Secure each piece on a backing card or in a soft pouch. Keep pieces separate inside a small, rigid box.'],
   ['Flat art mailer','Keep art flat between acid-free paper and stiff boards. Protect it from moisture in a rigid mailer.'],
   ['Art shipping tube','Only roll flexible, unframed prints that can safely be rolled. Use protective paper and cap a sturdy tube.']
  ],
  'hi-IN':[
   ['टोकरी का सुरक्षित डिब्बा','किनारे और हैंडल कागज़ से लपेटें। नीचे गद्दी देकर सही नाप के डिब्बे में रखें।'],
   ['कपड़े में लिपटी टोकरी','सूती कपड़े में टोकरी लपेटें और जूट का धागा हल्का बाँधें। बाहर गद्दी वाला डिब्बा रखें।'],
   ['एक के अंदर एक टोकरियाँ','केवल साथ रखी जा सकने वाली टोकरियाँ रखें। बीच में टिशू और किनारों पर गद्दी दें।'],
   ['लकड़ी का सुरक्षित डिब्बा','लकड़ी को मुलायम कागज़ में लपेटें। नक्काशी और कोनों को गत्ते से बचाएँ।'],
   ['क्राफ्ट कागज़ में लकड़ी','छोटे मज़बूत लकड़ी के सामान को लहरदार गत्ते में लपेटें और सही नाप के डिब्बे में रखें।'],
   ['लकड़ी का उपहार बॉक्स','नक्काशी वाले सामान को गद्दी के साथ सजावटी डिब्बे में रखें। बाहर मज़बूत डिब्बा लगाएँ।'],
   ['गहनों की थैली और डिब्बा','हर गहने को कार्ड या मुलायम थैली में अलग रखें। छोटा मज़बूत डिब्बा इस्तेमाल करें।'],
   ['कला का चपटा लिफाफा','चित्र को दो मज़बूत बोर्ड के बीच साफ़ कागज़ में रखें। नमी से बचाएँ।'],
   ['चित्र की मज़बूत नली','केवल सुरक्षित रूप से मोड़े जा सकने वाले बिना फ्रेम के प्रिंट को नली में रखें। दोनों सिरों को बंद करें।']
  ],
  'as-IN':[
   ['পাচিৰ সুৰক্ষিত বাকচ','পাচিৰ কাষ আৰু হাতল কাগজেৰে মেৰিয়াওক। তলত গাদী দি জোখৰ বাকচত ৰাখক।'],
   ['কাপোৰেৰে মেৰিওৱা পাচি','কপাহী কাপোৰত পাচি মেৰিয়াই মৰাপাটৰ সূতা আলফুলকৈ বান্ধক। বাহিৰত গাদী দিয়া বাকচ লওক।'],
   ['এটাৰ ভিতৰত আনটো পাচি','একেলগে ৰাখিব পৰা পাচিহে ৰাখক। মাজত কোমল কাগজ আৰু কাষত গাদী দিয়ক।'],
   ['কাঠৰ সামগ্ৰীৰ বাকচ','কাঠৰ সামগ্ৰী কোমল কাগজেৰে মেৰিয়াওক। খোদাই আৰু চুক কাৰ্টনেৰে সুৰক্ষিত কৰক।'],
   ['ক্ৰাফ্ট কাগজত কাঠ','সৰু মজবুত কাঠৰ সামগ্ৰী কাৰ্টন কাগজেৰে মেৰিয়াই জোখৰ বাকচত ৰাখক।'],
   ['কাঠৰ উপহাৰ বাকচ','খোদাই কৰা সামগ্ৰী সুৰক্ষাসহ সজোৱা বাকচত ৰাখক। বাহিৰত মজবুত কাৰ্টন লওক।'],
   ['গহনাৰ মোনা আৰু বাকচ','প্ৰতিটো গহনা কাৰ্ড বা কোমল মোনাত বেলেগকৈ ৰাখক। সৰু মজবুত বাকচ লওক।'],
   ['চিত্ৰৰ চেপেটা পেকেট','চিত্ৰখন পৰিষ্কাৰ কাগজ আৰু মজবুত বৰ্ডৰ মাজত ৰাখক। সেমেকাৰ পৰা সুৰক্ষা দিয়ক।'],
   ['চিত্ৰৰ মজবুত নলী','কেৱল নিৰাপদে মেৰিয়াব পৰা ফ্ৰেম নথকা চিত্ৰ নলীত ৰাখক। দুয়ো মূৰ বন্ধ কৰক।']
  ],
  'te-IN':[
   ['బుట్టకు రక్షణ పెట్టె','అంచును, హ్యాండిల్‌ను కాగితంతో చుట్టండి. అడుగున గద్దీతో సరైన పెట్టెలో ఉంచండి.'],
   ['బట్టతో చుట్టిన బుట్ట','పత్తి బట్టతో బుట్టను చుట్టి జనపనార దారం మెల్లగా కట్టండి. బయట రక్షణ పెట్టె వాడండి.'],
   ['ఒకదానిలో మరొక బుట్ట','ఒకదానిలో మరొకటి పెట్టగల బుట్టలనే ఉంచండి. మధ్యలో కాగితం, అంచులకు రక్షణ పెట్టండి.'],
   ['చెక్క వస్తువుకు పెట్టె','చెక్కను మెత్తని కాగితంతో చుట్టండి. చెక్కిన అంచులను, మూలలను అట్టతో రక్షించండి.'],
   ['క్రాఫ్ట్ కాగితంతో చెక్క','చిన్న బలమైన చెక్క వస్తువును అట్ట కాగితంతో చుట్టి సరైన పెట్టెలో ఉంచండి.'],
   ['చెక్క బహుమతి పెట్టె','చెక్కిన వస్తువును గద్దీతో అలంకరణ పెట్టెలో ఉంచండి. బయట బలమైన పెట్టె వాడండి.'],
   ['ఆభరణాల సంచి, పెట్టె','ప్రతి ఆభరణాన్ని కార్డు లేదా మెత్తని సంచిలో విడిగా ఉంచండి. చిన్న బలమైన పెట్టె వాడండి.'],
   ['చిత్రానికి చదునైన కవరు','చిత్రాన్ని శుభ్రమైన కాగితం, గట్టి అట్టల మధ్య ఉంచండి. తేమ నుంచి రక్షించండి.'],
   ['చిత్రం పంపే గొట్టం','సురక్షితంగా చుట్టగల ఫ్రేమ్ లేని ప్రింట్లను మాత్రమే గొట్టంలో పెట్టండి. రెండు చివరలు మూసేయండి.']
  ]
 };
 const extraProducts={
  'en-IN':['Jewellery','Paintings & paper art','Handmade jewellery','Painting and paper art'],
  'hi-IN':['गहने','चित्र और कागज़ की कला','हाथ से बने गहने','चित्र और कागज़ की कला'],
  'as-IN':['গহনা','চিত্ৰ আৰু কাগজৰ শিল্প','হাতে বনোৱা গহনা','চিত্ৰ আৰু কাগজৰ শিল্প'],
  'te-IN':['ఆభరణాలు','చిత్రాలు, కాగితం కళ','చేతితో చేసిన నగలు','చిత్రం, కాగితం కళ']
 };
 for(const [locale,labels] of Object.entries(extraProducts)){
  copy[locale].product.splice(5,0,...labels.slice(0,2));
  copy[locale].answers.push(...labels.slice(2));
  copy[locale].options.push(...extraOptions[locale]);
  detailedTips[locale].push(...extraOptions[locale].map(option=>option[1]));
 }
 const tips=locale=>detailedTips[locale]||detailedTips['en-IN'];
 function craftFor(result){
  return result.craft||result.packaging_craft||(result.category==='fragile'?'pottery':result.category)||'other';
 }
 function choices(result){
  const low=typeof result.budget==='number'&&result.budget<=30;
  const craft=craftFor(result);
  let ids;
  if(result.category==='fragile'&&craft!=='pottery'){
   ids=({wood:[12,7],jewellery:[15,7],paper:[16,7],basket:[9,7],textile:[5,7]})[craft]||[0,7];
  }else if(craft==='pottery')ids=low?[0,1]:[0,7,2];
  else if(craft==='textile')ids=low?[3,5]:[3,4,5];
  else if(craft==='basket')ids=low?[9,6]:[9,10,result.quantity>1?11:6];
  else if(craft==='wood')ids=low?[12,13]:[12,13,14];
  else if(craft==='jewellery')ids=[15,7];
  else if(craft==='paper'){
   const flexible=/poster|unframed print|rolled print|पोस्टर|পোষ্টাৰ|పోస్టర్/i.test(result.product||'');
   ids=flexible?[16,17]:[16,7];
  }else ids=[7,1];
  if(result.size==='large')ids=[7,...ids.filter(id=>id!==7)];
  return [...new Set(ids)].slice(0,3);
 }
 // Two matching card and tag designs for each craft, with real text in the selected language.
 const themes={
  pottery:['clay','indigo'],textile:['weave','stitch'],basket:['bamboo','leaf'],wood:['carved','forest'],
  jewellery:['jewel','marigold'],paper:['folk','signature'],other:['leaf','kraft']
 };
 const themeCopy={
  'en-IN':{
   clay:['Terracotta stamp','Use a warm clay-coloured print and a cream paper card.'],indigo:['Indigo floral','Use a blue floral border with matching paper tag.'],
   weave:['Indigo handloom','Use a woven stripe border inspired by the textile and a matching tag.'],stitch:['Kantha stitches','Use red running stitches on cream paper and cotton thread.'],
   bamboo:['Bamboo lattice','Use honey-coloured paper with a woven border and a jute-tied tag.'],leaf:['Botanical kraft','Use a leaf motif on recycled kraft paper and a natural twine tag.'],
   carved:['Carved wood','Use a dark wood-coloured border like the carved surface.'],forest:['Forest green','Use light lettering on deep green card with a simple wood-inspired border.'],
   jewel:['Jewel tones','Use plum and gold-coloured ink on a small premium card.'],marigold:['Marigold gold','Use a golden floral motif on cream card with a narrow matching tag.'],
   folk:['Folk floral','Use a colourful folk-art-inspired border while keeping the message clear.'],signature:['Artist signature','Use a clean paper card with a brushstroke border and a handmade message.'],
   kraft:['Simple kraft','Use an inexpensive kraft card and a single-colour handmade tag.']
  },
  'hi-IN':{
   clay:['मिट्टी की छाप','मिट्टी जैसे रंग और क्रीम कागज़ का कार्ड चुनें।'],indigo:['नीले फूल','नीले फूलों की सीमा और उसी रंग का टैग लगाएँ।'],
   weave:['नीली बुनाई','कपड़े जैसी बुनी धारी और उसी रंग का टैग चुनें।'],stitch:['कांथा टाँके','क्रीम कागज़ पर लाल टाँके और सूती धागा रखें।'],
   bamboo:['बाँस की बुनाई','सुनहरे कागज़ पर बुनाई जैसा किनारा और जूट का टैग रखें।'],leaf:['पत्तियों वाला क्राफ्ट','पुनः इस्तेमाल वाले कागज़ पर पत्ती और प्राकृतिक धागे का टैग लगाएँ।'],
   carved:['लकड़ी की नक्काशी','गहरे लकड़ी के रंग का नक्काशी जैसा किनारा चुनें।'],forest:['हरा वन','गहरे हरे कार्ड पर हल्के रंग के अक्षर और सादा किनारा रखें।'],
   jewel:['गहनों के रंग','छोटे कार्ड पर बैंगनी और सुनहरी स्याही चुनें।'],marigold:['सुनहरा गेंदा','क्रीम कार्ड पर सुनहरा फूल और उसी रंग का टैग रखें।'],
   folk:['लोककला के फूल','रंगीन लोककला का किनारा रखें और संदेश साफ़ लिखें।'],signature:['कलाकार की छाप','सादे कार्ड पर रंग की धारी और हस्तनिर्मित संदेश रखें।'],
   kraft:['सादा क्राफ्ट','कम खर्च वाला क्राफ्ट कार्ड और एक रंग का हस्तनिर्मित टैग रखें।']
  },
  'as-IN':{
   clay:['মাটিৰ ছাপ','মাটিৰ ৰঙৰ ছাপ আৰু ক্ৰীম কাগজৰ কাৰ্ড লওক।'],indigo:['নীলা ফুল','নীলা ফুলৰ কাষ আৰু একে ৰঙৰ লেবেল লওক।'],
   weave:['নীলা তাঁতৰ বুননি','কাপোৰৰ দৰে বুটা আৰু একে ৰঙৰ লেবেল দিয়ক।'],stitch:['কান্থা চিলাই','ক্ৰীম কাগজত ৰঙা চিলাই আৰু কপাহী সূতা দিয়ক।'],
   bamboo:['বাঁহৰ বুননি','সোণালী কাগজত বুননিৰ কাষ আৰু মৰাপাটৰ সূতাৰ লেবেল দিয়ক।'],leaf:['পাতৰ ছাপ','পুনৰ ব্যৱহাৰযোগ্য কাগজত পাত আৰু প্ৰাকৃতিক সূতাৰ লেবেল দিয়ক।'],
   carved:['কাঠৰ খোদাই','কাঠৰ গাঢ় ৰঙত খোদাইৰ দৰে কাষ লওক।'],forest:['সেউজীয়া বন','গাঢ় সেউজীয়া কাৰ্ডত পাতল ৰঙৰ আখৰ আৰু সাধাৰণ কাষ দিয়ক।'],
   jewel:['গহনাৰ ৰং','সৰু কাৰ্ডত বেঙুনীয়া আৰু সোণালী চিয়াঁহী লওক।'],marigold:['সোণালী নাৰ্জী','ক্ৰীম কাৰ্ডত সোণালী ফুল আৰু একে ৰঙৰ লেবেল দিয়ক।'],
   folk:['লোককলাৰ ফুল','ৰঙীন লোককলাৰ কাষ আৰু স্পষ্ট বাৰ্তা লিখক।'],signature:['শিল্পীৰ ছাপ','সৰল কাৰ্ডত ৰঙৰ আঁচ আৰু হাতে বনোৱা বাৰ্তা দিয়ক।'],
   kraft:['সৰল ক্ৰাফ্ট','কম দামৰ কাগজৰ কাৰ্ড আৰু এটা ৰঙৰ হাতে বনোৱা লেবেল লওক।']
  },
  'te-IN':{
   clay:['మట్టి ముద్ర','మట్టి రంగు ముద్ర, క్రీమ్ కాగితపు కార్డు ఎంచుకోండి.'],indigo:['నీలి పువ్వులు','నీలి పూల అంచు, అదే రంగు ట్యాగు పెట్టండి.'],
   weave:['నీలి చేనేత','బట్ట నేసిన గీతల వంటి అంచు, అదే రంగు ట్యాగు పెట్టండి.'],stitch:['కాంతా కుట్లు','క్రీమ్ కాగితంపై ఎర్ర కుట్లు, పత్తి దారం పెట్టండి.'],
   bamboo:['వెదురు అల్లిక','బంగారు రంగు కాగితంపై అల్లిక అంచు, జనపనార దారపు ట్యాగు పెట్టండి.'],leaf:['ఆకుల ముద్ర','మళ్లీ వాడే కాగితంపై ఆకు ముద్ర, సహజ దారపు ట్యాగు పెట్టండి.'],
   carved:['చెక్కిన కళ','ముదురు చెక్క రంగుతో చెక్కినట్లు అంచు పెట్టండి.'],forest:['అడవి ఆకుపచ్చ','ముదురు ఆకుపచ్చ కార్డుపై లేత రంగు అక్షరాలు, సాధారణ అంచు పెట్టండి.'],
   jewel:['ఆభరణాల రంగులు','చిన్న కార్డుపై ఊదా, బంగారు రంగు సిరా వాడండి.'],marigold:['బంతి పువ్వు','క్రీమ్ కార్డుపై బంగారు పువ్వు, అదే రంగు ట్యాగు పెట్టండి.'],
   folk:['జానపద పువ్వులు','రంగురంగుల జానపద కళ అంచు వేసి సందేశం స్పష్టంగా రాయండి.'],signature:['కళాకారుడి ముద్ర','సాదా కార్డుపై రంగు గీత, చేతితో తయారు చేసిన సందేశం రాయండి.'],
   kraft:['సాధారణ క్రాఫ్ట్','తక్కువ ఖర్చు క్రాఫ్ట్ కార్డు, ఒక రంగు చేతితో చేసిన ట్యాగు వాడండి.']
  }
 };
 const cardCopy={
  'en-IN':{heading:'Thank-you cards & handmade tags',thanks:'Thank you',handmade:'Made by hand, with care',tag:'Handmade',pack:'Packaging options',intro:'Choose a matching card and tag to make your parcel feel personal.',care:['Handle gently','Follow fabric care instructions','Keep dry','Wipe with a dry cloth','Keep away from moisture','Keep flat and dry','Made with care']},
  'hi-IN':{heading:'धन्यवाद कार्ड और हस्तनिर्मित टैग',thanks:'धन्यवाद',handmade:'हाथों से, प्यार से बनाया',tag:'हस्तनिर्मित',pack:'पैकिंग के विकल्प',intro:'अपने सामान की पहचान के लिए मिलता-जुलता कार्ड और टैग चुनें।',care:['सावधानी से रखें','कपड़े की देखभाल के निर्देश मानें','सूखा रखें','सूखे कपड़े से पोंछें','नमी से बचाएँ','सीधा और सूखा रखें','प्यार से बनाया']},
  'as-IN':{heading:'ধন্যবাদ কাৰ্ড আৰু হাতে বনোৱা লেবেল',thanks:'ধন্যবাদ',handmade:'মৰমেৰে হাতেৰে বনোৱা',tag:'হাতে বনোৱা',pack:'পেকিংৰ বিকল্প',intro:'সামগ্ৰীৰ সৈতে মিল থকা কাৰ্ড আৰু নামৰ লেবেল বাছক।',care:['সাৱধানে ৰাখক','কাপোৰৰ যত্নৰ নিৰ্দেশ মানক','শুকানকৈ ৰাখক','শুকান কাপোৰেৰে মচক','সেমেকাৰ পৰা আঁতৰত ৰাখক','চেপেটা আৰু শুকানকৈ ৰাখক','মৰমেৰে বনোৱা']},
  'te-IN':{heading:'కృతజ్ఞత కార్డులు, చేతితో చేసిన ట్యాగులు',thanks:'ధన్యవాదాలు',handmade:'ప్రేమతో చేతితో తయారు చేశాం',tag:'చేతితో తయారీ',pack:'ప్యాకింగ్ ఎంపికలు',intro:'మీ వస్తువుకు సరిపోయే కార్డు, పేరు ట్యాగు ఎంచుకోండి.',care:['జాగ్రత్తగా ఉంచండి','బట్ట సంరక్షణ సూచనలు పాటించండి','పొడిగా ఉంచండి','పొడి బట్టతో తుడవండి','తేమ నుంచి దూరంగా ఉంచండి','చదునుగా, పొడిగా ఉంచండి','ప్రేమతో తయారీ']}
 };
 const careOrder=['pottery','textile','basket','wood','jewellery','paper','other'];
 const motifs={clay:'✿',indigo:'❁',weave:'◆',stitch:'✾',bamboo:'◇',leaf:'❧',carved:'❖',forest:'❧',jewel:'✧',marigold:'❋',folk:'✽',signature:'✎',kraft:'✿'};
 const products=['sample-vase.jpg','sample-stole.jpg','sample-basket.jpg','sample-box.jpg',15,16];
 const make=(tag,cls,content)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(content)node.textContent=content;return node};
 function picture(asset){
  if(typeof asset==='number'){
   const img=make('span','packing-picture packing-tile');
   const index=asset>=9?asset-9:asset;
   const positions=asset>=9?[0,50,100]:[2.2,50,97.8];
   if(asset>=9)img.className+=' packing-tile-extra';
   img.style.backgroundPosition=positions[index%3]+'% '+positions[Math.floor(index/3)]+'%';
   img.setAttribute('aria-hidden','true');
   return img;
  }
  const img=make('img','packing-picture');img.src='/assets/'+asset;img.alt='';return img;
 }
 function answerCard(grid,label,answer,asset){
  const button=make('button','packing-card packing-choice');
  button.type='button';
  if(asset!==undefined)button.append(picture(asset));
  button.append(make('strong','',label));
  button.onclick=()=>send(answer);
  grid.append(button);
 }
 function resultCard(grid,words,id,locale,prefix='packingIdea-'){
  const card=make('article','packing-card packing-result');
  card.id=prefix+id;
  card.append(picture(id),make('strong','',words.options[id][0]),make('small','',tips(locale)[id]));
  grid.append(card);
 }
 function cardDesigns(host,result,locale,prefix){
  const labels=cardCopy[locale]||cardCopy['en-IN'],names=themeCopy[locale]||themeCopy['en-IN'];
  const craft=craftFor(result),styles=themes[craft]||themes.other;
  const section=make('section','packing-brand-designs');
  section.id=prefix+'Brand';
  section.append(make('h3','packing-section-heading',labels.heading),make('p','packing-design-intro',labels.intro));
  const grid=make('div','packing-design-grid');
  const care=labels.care[careOrder.indexOf(craft)]||labels.care.at(-1);
  for(const style of styles){
   const design=make('article','packing-design');
   design.id=prefix+'Design-'+style;
   const preview=make('div','packing-stationery theme-'+style);
   const note=make('div','packing-note-card');
   const motif=make('span','packing-note-motif',motifs[style]);motif.setAttribute('aria-hidden','true');
   note.append(motif,make('strong','packing-note-title',labels.thanks),
    make('span','packing-note-message',labels.handmade));
   note.append(make('span','packing-note-care',care));
   const tag=make('div','packing-note-tag');
   const tagMotif=make('span','packing-tag-motif',motifs[style]);tagMotif.setAttribute('aria-hidden','true');
   tag.append(tagMotif,make('strong','',labels.tag),make('small','',care));
   preview.append(note,tag);
   design.append(preview,make('strong','packing-design-name',names[style][0]),make('small','packing-design-description',names[style][1]));
   grid.append(design);
  }
  section.append(grid);host.append(section);
  return [[labels.intro,section.id],...styles.map(style=>[names[style][0]+'. '+names[style][1],prefix+'Design-'+style])];
 }
 function render(state){
  if(state.active_task!=='packaging'||(!state.packaging_request&&!state.packaging_result))return false;
  const words=copy[selected()]||copy['en-IN'];
  const host=make('section','packing-guide');
  const grid=make('div','packing-grid');grid.id='packingOptions';
  const latest=(state.history||[]).filter(row=>row.role==='assistant').at(-1);
  const field=state.packaging_request?.awaiting;
  if(field){
   const labels=words[field];
   host.append(make('h2','',labels[0]));
   if(field==='product'){
    products.forEach((asset,i)=>answerCard(grid,labels[i+1],words.answers[i],asset));
    if(state.product?.name)answerCard(grid,labels[labels.length-2]+' · '+state.product.name,'my current product');
    const custom=make('button','packing-custom',labels.at(-1));
    custom.type='button';custom.onclick=()=>{
     const input=document.getElementById('message');
     input.placeholder=words.other;input.focus();
    };
    host.append(grid,custom);
   }else{
    const assets=field==='size'?[1,0,7]:field==='fragile'?['sample-vase.jpg','sample-basket.jpg']:[];
    labels.slice(1).forEach((label,i)=>answerCard(grid,label,field==='budget'?(i?label:words.budget[1]):label,assets[i]));
    host.append(grid);
   }
  }else{
   const result=state.packaging_result;
   if(result.product){
    host.append(make('h2','',words.result[0]+' '+result.product));
    const budget=result.budget?('₹'+Number(result.budget).toLocaleString('en-IN')):words.budget[1];
    host.append(make('p','packing-budget',words.result[1]+' · '+budget));
    const labels=cardCopy[selected()]||cardCopy['en-IN'];
    host.append(make('h3','packing-section-heading',labels.pack));
    choices(result).forEach(id=>resultCard(grid,words,id,selected()));
    host.append(grid);
    cardDesigns(host,result,selected(),'packing');
   }
   if(result.supplier_url){
    const link=make('a','packing-supplier');link.id='packingSupplier';
    link.href=result.supplier_url;link.target='_blank';link.rel='noopener noreferrer';
    const label=make('span','');label.append(make('strong','',words.options[8][0]),make('small','',words.options[8][1]),make('b','',words.next+' ↗'));
    link.append(picture(8),label);host.append(link);
   }
   if(latest){
    const details=make('details','packing-advice');
    details.append(make('summary','',words.result[3]),make('p','',latest.text.replace(/https:\/\/[^\s]+/g,'').trim()));
    host.append(details);
   }
   const restart=make('button','packing-custom',words.result[4]);
   restart.type='button';restart.onclick=()=>send('packaging help');host.append(restart);
  }
  const hear=make('button','packing-custom',({'hi-IN':'सुझाव सुनें','as-IN':'পৰামৰ্শ শুনক','te-IN':'సూచనలు వినండి'})[selected()]||'Hear advice');
  hear.type='button';hear.onclick=()=>window.saatiGuidanceActive?.()?window.saatiStopGuidance():explain(state);
  host.append(hear);
  document.getElementById('messages').append(host);
  return true;
 }
 async function explain(response,continueVoice=false){
  if(document.getElementById('conversation').hidden)return;
  const latest=response.reply||(response.history||[]).filter(row=>row.role==='assistant').at(-1)?.text;
  if(!latest)return;
  const paragraphs=latest.replace(/https:\/\/[^\s]+/g,'').trim().split(/\n\s*\n/);
  const targets=response.packaging_request?['packingOptions']:response.packaging_result?.product?['packingOptions','packingOptions','packingBrand','packingSupplier']:['packingSupplier'];
  let segments=paragraphs.filter(Boolean).map((text,i)=>[text,targets[i]||targets.at(-1)]);
  if(response.packaging_result?.product){
   const locale=response.speech_language||selected(),words=copy[locale]||copy['en-IN'];
   segments=choices(response.packaging_result).map(id=>[words.options[id][0]+'. '+tips(locale)[id],'packingIdea-'+id]);
   if(paragraphs[1])segments.push([paragraphs[1],'packingOptions']);
   const craft=craftFor(response.packaging_result),labels=cardCopy[locale]||cardCopy['en-IN'],names=themeCopy[locale]||themeCopy['en-IN'];
   segments.push([labels.intro,'packingBrand'],...(themes[craft]||themes.other).map(style=>[names[style][0]+'. '+names[style][1],'packingDesign-'+style]),[tips(locale)[8],'packingSupplier']);
  }
  pauseVoice();
  const finished=await window.saatiPackingGuide?.(segments,response.speech_language||selected());
  if(finished&&continueVoice&&mode==='voice'&&!document.getElementById('conversation').hidden&&state.revision===response.revision)resume();
  return finished;
 }
 function orderAdvice(order,host,locale){
  const words=copy[locale]||copy['en-IN'];
  const recordedCraft=({Pottery:'pottery',Basketry:'basket',Textiles:'textile',Woodwork:'wood'})[order.product.category];
  const result={category:order.packaging_type,craft:order.packaging_craft||recordedCraft,product:order.product.names?.[locale]||order.product.name,quantity:order.quantity};
  const labels=cardCopy[locale]||cardCopy['en-IN'];
  const ids=choices(result);
  const grid=make('div','packing-grid');grid.id='orderPackingOptions';
  host.append(make('h3','packing-section-heading',labels.pack));
  ids.forEach(id=>resultCard(grid,words,id,locale,'orderPackingIdea-'));host.append(grid);
  const designSegments=cardDesigns(host,result,locale,'orderPacking');
  const supplier=make('a','packing-supplier');supplier.id='orderPackingSupplier';
  const materials=({textile:'paper mailers tissue paper',fragile:'corrugated boxes protective cushioning',basket:'corrugated boxes jute twine',wood:'corrugated boxes corner guards',jewellery:'small jewellery boxes cotton pouches',paper:'rigid flat mailers archival paper'})[order.packaging_type]||'corrugated boxes kraft paper';
  supplier.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(materials+' suppliers near me');
  supplier.target='_blank';supplier.rel='noopener noreferrer';
  const supplierLabel=make('span','');
  supplierLabel.append(make('strong','',words.options[8][0]),make('small','',words.options[8][1]),make('b','',words.next+' ↗'));
  supplier.append(picture(8),supplierLabel);host.append(supplier);
  return [...ids.map(id=>[words.options[id][0]+'. '+tips(locale)[id],'orderPackingIdea-'+id]),...designSegments,[tips(locale)[8],'orderPackingSupplier']];
 }
 window.saatiPacking={render,explain,orderAdvice};
})();
