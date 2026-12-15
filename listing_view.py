"""Escaped product-detail and catalog markup; no fabricated marketplace claims."""
import html,re
from intake import generic_sell,clean_name
from photo_workflow import words as photo_words

COPY={
'en-IN':dict(all='My listings',back='All listings',demo='Demo listing',preview='Local preview only — no Amazon order or payment is created.',price='Listing price',quantity='Items listed',about='About this item',details='Product details',description='Product description',story='The artisan’s story',material='Materials',category='Category',colour='Colour',dimensions='Dimensions',weight='Weight',use='Use',method='Craft method',shop='View in demo marketplace',ask='Ask Saathi',download='Download main image',missing='Product name needs confirmation',empty='You have no saved listings yet.',count='saved listings',view='View product',no_description='A product description has not been confirmed yet.',confirm_material='Materials need confirmation',no_material='Not provided',gallery='Product photos'),
'hi-IN':dict(all='मेरी लिस्टिंग',back='सभी लिस्टिंग',demo='डेमो लिस्टिंग',preview='केवल स्थानीय डेमो है। अमेज़न पर ऑर्डर या भुगतान नहीं होगा।',price='बिक्री की कीमत',quantity='दर्ज संख्या',about='इस सामान के बारे में',details='सामान की जानकारी',description='सामान का विवरण',story='कारीगर की कहानी',material='सामग्री',category='श्रेणी',colour='रंग',dimensions='माप',weight='वज़न',use='उपयोग',method='बनाने की विधि',shop='डेमो बाज़ार में देखें',ask='साथी से पूछें',download='मुख्य तस्वीर डाउनलोड करें',missing='सामान का नाम पक्का करना बाकी है',empty='अभी कोई लिस्टिंग सुरक्षित नहीं है।',count='सुरक्षित लिस्टिंग',view='सामान देखें',no_description='सामान का विवरण अभी पक्का नहीं हुआ है।',confirm_material='सामग्री पक्की करना बाकी है',no_material='नहीं बताया',gallery='सामान की तस्वीरें'),
'as-IN':dict(all='মোৰ তালিকা',back='সকলো তালিকা',demo='নমুনা তালিকা',preview='কেৱল স্থানীয় নমুনা। আমাজনত অৰ্ডাৰ বা ধন পৰিশোধ নহয়।',price='বিক্ৰীৰ দাম',quantity='তালিকাভুক্ত সংখ্যা',about='সামগ্ৰীৰ বিষয়ে',details='সামগ্ৰীৰ তথ্য',description='সামগ্ৰীৰ বিৱৰণ',story='কাৰিকৰৰ কাহিনী',material='সামগ্ৰী',category='শ্ৰেণী',colour='ৰং',dimensions='জোখ',weight='ওজন',use='ব্যৱহাৰ',method='নিৰ্মাণ পদ্ধতি',shop='নমুনা বজাৰত চাওক',ask='সাথীক সোধক',download='মূল ছবি ডাউনলোড কৰক',missing='সামগ্ৰীৰ নাম নিশ্চিত কৰা বাকী',empty='এতিয়া কোনো সংৰক্ষিত তালিকা নাই।',count='সংৰক্ষিত তালিকা',view='সামগ্ৰী চাওক',no_description='সামগ্ৰীৰ বিৱৰণ নিশ্চিত কৰা হোৱা নাই।',confirm_material='সামগ্ৰী নিশ্চিত কৰা বাকী',no_material='দিয়া নাই',gallery='সামগ্ৰীৰ ছবি'),
'te-IN':dict(all='నా జాబితాలు',back='అన్ని జాబితాలు',demo='నమూనా జాబితా',preview='స్థానిక నమూనా మాత్రమే. అమెజాన్ ఆర్డర్ లేదా చెల్లింపు జరగదు.',price='అమ్మకపు ధర',quantity='జాబితాలో సంఖ్య',about='ఈ వస్తువు గురించి',details='వస్తువు వివరాలు',description='వస్తువు వివరణ',story='కళాకారుడి కథ',material='ముడి పదార్థాలు',category='వర్గం',colour='రంగు',dimensions='కొలతలు',weight='బరువు',use='ఉపయోగం',method='తయారీ పద్ధతి',shop='నమూనా మార్కెట్లో చూడండి',ask='సాథీని అడగండి',download='ప్రధాన చిత్రం డౌన్‌లోడ్ చేయండి',missing='వస్తువు పేరు నిర్ధారించాలి',empty='సేవ్ చేసిన జాబితాలు లేవు.',count='సేవ్ చేసిన జాబితాలు',view='వస్తువు చూడండి',no_description='వస్తువు వివరణ ఇంకా నిర్ధారించలేదు.',confirm_material='పదార్థాలు నిర్ధారించాలి',no_material='ఇవ్వలేదు',gallery='వస్తువు చిత్రాలు')}
esc=lambda value:html.escape(str(value),quote=True)
def words(language):return COPY.get(language,COPY['en-IN'])
def title(p,w):return w['missing'] if generic_sell(p.get('name','')) else clean_name(p.get('name','')) or w['missing']
def price(p):return '₹'+f"{float(p.get('price',0)):,.2f}".rstrip('0').rstrip('.')
def photos(p):
    items=[];seen=set()
    for item in [{'file':p.get('photo'),'kind':'main'},*p.get('photos',[])]:
        name=item.get('file')
        if isinstance(name,str) and re.fullmatch(r'[a-f0-9]{32}\.(?:jpg|png)',name) and name not in seen:
            entry={'file':name,'kind':item.get('kind','main')}
            cutout=(p.get('photo_bundle') or {}).get('files',{}).get('cutout')
            # Show the approved foreground at its natural aspect ratio. The
            # square marketplace download otherwise makes tall items tiny.
            if entry['kind']=='main' and isinstance(cutout,str) and re.fullmatch(r'[a-f0-9]{32}\.png',cutout):entry['display_file']=cutout
            items.append(entry);seen.add(name)
    return items

def commerce_panel(item):
    """Keep the teammate's shopping and Amazon sandbox tools as explicit demo actions."""
    p=item['product'];approval=item.get('sandbox_approval')
    sample=approval or item.get('sandbox') or {}
    sandbox_button='' if approval else f'<button id="testAmazon" type="button" data-listing-id="{esc(item["id"])}">Test Amazon connection</button>'
    sandbox_message=('Amazon accepted the test sample. This listing is posted in the virtual marketplace.'
                     if approval else sample.get('message','No Amazon test has been run for this listing.'))
    status='Sample accepted' if sample.get('ok') else ('Test unsuccessful' if sample else 'Sample not tested')
    artisan=f'<p>Made by {esc(item["artisan"])}</p>' if item.get('artisan') else ''
    return f'''<section class="product-section demo-shopping" data-listing-id="{esc(item['id'])}">
{artisan}<h2>Shopping simulation</h2><p>No real order, payment, shipment or stock change.</p>
<label>Quantity <input id="units" type="number" min="1" max="{int(p.get('quantity',1))}" step="1" value="1" required></label>
<p>Subtotal <strong id="total" data-paise="{round(float(p['price'])*100)}">{price(p)}</strong></p>
<div class="photo-actions"><button id="cart" type="button">Add to Cart</button><button id="buy" type="button">Buy Now</button><button id="viewCart" type="button" hidden>Review demo cart</button></div><p id="cartResult" role="status"></p>
<dialog id="orderModal"><h2>Review demo order</h2><p id="orderDetails"></p><p>Simulation only. No payment or delivery.</p><form method="dialog"><button value="cancel">Cancel</button><button id="clearCart" hidden>Clear cart</button><button id="finishOrder" value="confirm">Simulate order</button></form></dialog>
</section><section id="sandboxDetails" class="product-section sandbox"><div><h2 id="amazonStatus">{esc(status)}</h2><p id="amazonResult" role="status">{esc(sandbox_message)}</p><small id="reference">{esc(sample.get('submission_id',''))}</small><p>Amazon receives only a fixed sandbox sample, not your product or photo. This cannot create a live Amazon listing.</p></div>{sandbox_button}</section>'''

def detail(item,language='en-IN'):
    p=item['product'];w=words(language);labels=photo_words(language);name=title(p,w);images=photos(p)
    description=p.get('description','').strip()
    # Photo presentation captions belong to the gallery, never the description.
    if re.search(r'\b(?:same photo|tilted presentation|detail crop|side view|camera angle)\b',description,re.I):description=''
    description=description or w['no_description']
    thumbs='';hero=''
    for index,image in enumerate(images):
        label=labels.get(image['kind'],labels['main']);url='/photo/'+image.get('display_file',image['file'])
        thumbs+=f'<button type="button" class="product-thumb{" selected" if index==0 else ""}" data-gallery-src="{esc(url)}" data-gallery-label="{esc(label)}" aria-label="{esc(label)}" aria-pressed="{"true" if index==0 else "false"}"><img src="{esc(url)}" alt="{esc(label)}" loading="lazy"></button>'
        if index==0:hero=f'<img id="listingHero" src="{esc(url)}" alt="{esc(name)}"><figcaption id="listingPhotoLabel">{esc(label)}</figcaption>'
    rows=[]
    for key in ('material','category','colour','dimensions','weight','use','method'):
        value=p.get(key)
        if key=='material' and p.get('material_needs_confirmation'):value=w['confirm_material']
        if value:rows.append(f'<div><dt>{esc(w[key])}</dt><dd>{esc(value)}</dd></div>')
    story=f'<section class="product-section"><h2>{esc(w["story"])}</h2><p>{esc(p["story"])}</p></section>' if p.get('story') else ''
    main_url='/photo/'+images[0]['file'] if images else ''
    download=f'<a class="product-download" href="{esc(main_url)}" download="saathi-product.jpg">↓ {esc(w["download"])}</a>' if main_url else ''
    shop_url='/marketplace/product/'+item['id']+'?lang='+language
    return f'''<nav class="product-breadcrumb"><a href="/listings">← {esc(w['back'])}</a><span>/</span><span>{esc(p.get('category') or name)}</span></nav>
<div class="product-grid">
<section class="product-gallery" aria-label="{esc(w['gallery'])}"><div class="product-thumbnails">{thumbs}</div><figure class="product-hero">{hero}</figure><p class="product-gallery-note">{esc(labels['note'])}</p></section>
<section class="product-information"><span class="product-demo-badge">{esc(w['demo'])}</span><h1>{esc(name)}</h1><p class="product-category">{esc(p.get('category',''))}</p><div class="product-price-line"><span>{esc(w['price'])}</span><strong>{price(p)}</strong></div><section><h2>{esc(w['about'])}</h2><p class="product-summary">{esc(description)}</p></section><h2>{esc(w['details'])}</h2><dl class="product-specs">{''.join(rows)}</dl></section>
<aside class="product-price-card"><span>{esc(w['price'])}</span><strong>{price(p)}</strong><div class="product-quantity"><span>{esc(w['quantity'])}</span><b>{esc(p.get('quantity',0))}</b></div><a class="marketplace-open-link" href="{esc(shop_url)}">{esc(w['shop'])} →</a><p class="listing-id-note">ID: <bdi>{esc(item['id'])}</bdi></p><button id="listingAsk" type="button">{esc(w['ask'])} →</button>{download}<p class="product-demo-note">{esc(w['preview'])}</p></aside>
</div><section class="product-section product-description"><h2>{esc(w['description'])}</h2><p>{esc(description)}</p></section>{story}{commerce_panel(item)}'''

def catalog(items,language='en-IN',summary=''):
    w=words(language);cards=[]
    for item in items:
        p=item['product'];name=title(p,w);image=photos(p);src='/photo/'+image[0]['file'] if image else ''
        cards.append(f'<a class="catalog-card" href="{esc(item["url"])}"><div class="catalog-image"><img src="{esc(src)}" alt="{esc(name)}" loading="lazy"></div><span class="product-demo-badge">{esc(w["demo"])}</span><h2>{esc(name)}</h2><strong>{price(p)}</strong><span class="catalog-open">{esc(w["view"])} →</span></a>')
    summary_html=f'<p class="sales-summary">{esc(summary)}</p>' if summary else ''
    empty=f'<p>{esc(w["empty"])}</p>'
    return f'<div class="catalog-heading"><div><p class="eyebrow">KAARIGAR SAATHI</p><h1>{esc(w["all"])}</h1></div><span>{len(items)} {esc(w["count"])}</span></div>{summary_html}<a class="marketplace-catalog-link" href="/marketplace?lang={esc(language)}">{esc(w['shop'])} →</a><div class="catalog-grid">{"".join(cards)}</div>'+(empty if not items else '')
