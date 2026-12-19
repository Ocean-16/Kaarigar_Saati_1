"""Prototype customer checkouts and private artisan fulfilment records."""
import html
import hashlib
import json
import re
import secrets
from datetime import datetime, timezone
from decimal import Decimal

from packing_advice import craft_type, package_type

STAGES = ('New','Packed','Dispatched','Delivered')
esc = lambda value: html.escape(str(value), quote=True)


def initialize(db):
    db.executescript('''
        CREATE TABLE IF NOT EXISTS checkout_links (
            token TEXT PRIMARY KEY, owner TEXT NOT NULL, listing TEXT NOT NULL, snapshot TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS dispatch_orders (
            id TEXT PRIMARY KEY, owner TEXT NOT NULL, listing TEXT NOT NULL, token TEXT NOT NULL,
            request_id TEXT NOT NULL, snapshot TEXT NOT NULL, customer TEXT NOT NULL, address TEXT NOT NULL,
            quantity INTEGER NOT NULL, payment TEXT NOT NULL, status TEXT NOT NULL, created TEXT NOT NULL,
            UNIQUE(token,request_id));
        CREATE INDEX IF NOT EXISTS dispatch_owner ON dispatch_orders(owner,status);
        CREATE TABLE IF NOT EXISTS dispatch_practice (
            owner TEXT NOT NULL, id TEXT NOT NULL, status TEXT NOT NULL, PRIMARY KEY(owner,id));
    ''')


def share(db, owner, item):
    product = item['product']
    snapshot = {
        'name':product['name'], 'image':item['image'], 'category':product.get('category','Other'),
        'material':product.get('material',''), 'dimensions':product.get('dimensions',''),
        'price_paise':int(Decimal(str(product['price']))*100),
        'stock':int(product.get('quantity',20)),
        'names':item.get('names',{}), 'sample':item['kind']=='sample'
    }
    token=secrets.token_hex(24)
    db.execute('INSERT INTO checkout_links(token,owner,listing,snapshot) VALUES (?,?,?,?)',(token,owner,item['id'],json.dumps(snapshot,ensure_ascii=False)))
    return '/marketplace/checkout/'+token


def checkout(db, token):
    row=db.execute('SELECT token,owner,listing,snapshot FROM checkout_links WHERE token=?',(token,)).fetchone()
    if not row:return None
    result=dict(row); result['snapshot']=json.loads(result['snapshot'])
    used=db.execute('SELECT COALESCE(SUM(quantity),0) AS units FROM dispatch_orders WHERE owner=? AND listing=?',(result['owner'],result['listing'])).fetchone()['units']
    result['available']=max(0,result['snapshot']['stock']-used)
    return result


def place(db, link, body):
    key=body.get('request_id')
    if not isinstance(key,str) or not re.fullmatch('[a-f0-9]{32}',key):raise ValueError('Missing checkout reference.')
    customer=body.get('customer'); address=body.get('address')
    if not isinstance(customer,str) or not 1<=len(customer.strip())<=100:raise ValueError('Enter the customer name.')
    if not isinstance(address,str) or not 5<=len(address.strip())<=400:raise ValueError('Enter a complete delivery address.')
    quantity=body.get('quantity'); payment=body.get('payment')
    if type(quantity) is not int or quantity<1 or payment not in ('paid','cod'):raise ValueError('Check quantity and payment option.')
    previous=db.execute('SELECT id,customer,address,quantity,payment FROM dispatch_orders WHERE token=? AND request_id=?',(link['token'],key)).fetchone()
    if previous:
        if (previous['customer'],previous['address'],previous['quantity'],previous['payment'])!=(customer.strip(),address.strip(),quantity,payment):raise ValueError('This checkout was already submitted.')
        return previous['id']
    if quantity>link['available']:raise ValueError('There is not enough stock for this order.')
    order_id=secrets.token_hex(16)
    db.execute('INSERT INTO dispatch_orders VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',(order_id,link['owner'],link['listing'],link['token'],key,json.dumps(link['snapshot'],ensure_ascii=False),customer.strip(),address.strip(),quantity,payment,'New',datetime.now(timezone.utc).isoformat()))
    return order_id


def order_view(row):
    result={k:row[k] for k in ('id','customer','address','quantity','payment','status','created')}
    product=json.loads(row['snapshot']); result['product']=product
    result['code']='KS-'+result['id'][:8].upper()
    result['tracking']='SIM-'+result['id'][:12].upper() if result['status'] in ('Dispatched','Delivered') else ''
    description=' '.join(str(product.get(k,'')) for k in ('name','material','category'))
    category=product.get('category','')
    result['packaging_type']=package_type({'product':description, 'category':category, 'fragile':category=='Pottery'})
    result['packaging_craft']=craft_type(description,category)
    return result


def read(db,owner):
    return [order_view(row) for row in db.execute('SELECT * FROM dispatch_orders WHERE owner=? ORDER BY created DESC,id DESC',(owner,))]


def practice_orders(db,owner):
    """Illustrative orders per studio, kept outside incoming customer records."""
    from demo_market import catalogue
    samples={item['id']:item for item in catalogue([])}
    fixtures=[
        ('DEMO-VASE-001','Asha Sharma','24 Gulmohar Lane, Jaipur, Rajasthan 302001',2,'paid','New'),
        ('DEMO-BASKET-002','Ritu Das','8 Lotus Park, Guwahati, Assam 781001',1,'cod','New'),
        ('DEMO-PLANTER-003','Kavya Iyer','16 Jasmine Road, Bengaluru, Karnataka 560001',3,'paid','Packed'),
        ('DEMO-STOLE-004','Ananya Rao','11 Marigold Avenue, Hyderabad, Telangana 500001',2,'paid','Dispatched'),
        ('DEMO-BOX-006','Neha Verma','6 Banyan Lane, Lucknow, Uttar Pradesh 226001',1,'paid','Delivered'),
    ]
    # Resolve by category if a catalogue ID was changed.
    categories=('Pottery','Basketry','Pottery','Textiles','Woodwork')
    overrides={row['id']:row['status'] for row in db.execute('SELECT id,status FROM dispatch_practice WHERE owner=?',(owner,))}
    result=[]
    for i,(listing,customer,address,qty,payment,status) in enumerate(fixtures):
        item=samples.get(listing) or next((x for x in samples.values() if x['product']['category']==categories[i]),None)
        if not item:continue
        product=item['product']
        snapshot={'name':product['name'],'image':item['image'],'category':product.get('category','Other'),
                  'material':product.get('material',''),'dimensions':product.get('dimensions',''),
                  'price_paise':int(Decimal(str(product['price']))*100),'names':item.get('names',{}),'sample':True}
        key=hashlib.sha256((owner+':practice:'+str(i)).encode()).hexdigest()[:32]
        view=order_view(dict(id=key,customer=customer,address=address,quantity=qty,payment=payment,
                             status=overrides.get(key,status),created='',snapshot=json.dumps(snapshot)))
        view['practice']=True
        result.append(view)
    return result



def find(db,owner,order_id):
    row=db.execute('SELECT * FROM dispatch_orders WHERE owner=? AND id=?',(owner,order_id)).fetchone()
    return order_view(row) if row else next((order for order in practice_orders(db,owner) if order['id']==order_id),None)


def advance(db,owner,order_id,status):
    order=find(db,owner,order_id)
    if not order:raise ValueError('Order not found.')
    if status not in STAGES:raise ValueError('Choose a valid dispatch status.')
    if status==order['status']:return order
    if STAGES.index(status)!=STAGES.index(order['status'])+1:raise ValueError('Complete the previous step first.')
    if order.get('practice'):
        db.execute('INSERT INTO dispatch_practice(owner,id,status) VALUES (?,?,?) ON CONFLICT(owner,id) DO UPDATE SET status=excluded.status',(owner,order_id,status))
        return find(db,owner,order_id)
    changed=db.execute('UPDATE dispatch_orders SET status=? WHERE owner=? AND id=? AND status=?',(status,owner,order_id,order['status']))
    if changed.rowcount!=1:raise ValueError('Order changed. Refresh and try again.')
    return find(db,owner,order_id)


def label(order):
    product=order['product']
    payment='Paid (simulated)' if order['payment']=='paid' else 'Cash on delivery (simulated)'
    tracking=order['tracking'] or 'SIM-'+order['id'][:12].upper()
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Shipping label {esc(order['code'])}</title><link rel="stylesheet" href="/orders.css"></head><body class="label-page"><main class="shipping-label"><h1>Kaarigar Saathi</h1><p>SIMULATED SHIPPING LABEL</p><h2>DELIVER TO</h2><strong>{esc(order['customer'])}</strong><address>{esc(order['address'])}</address><hr><h2>{esc(product['name'])} × {order['quantity']}</h2><p>Order {esc(order['code'])}</p><p>{esc(payment)}</p><p>Tracking {esc(tracking)}</p><p>Prototype only · No carrier shipment</p></main><button id="printLabel" type="button">Print / Save PDF</button><script src="/checkout.js"></script></body></html>'''


def checkout_page(link, lang='en-IN'):
    p=link['snapshot']; available=link['available']; token=link['token']
    title=p.get('names',{}).get(lang) or p['name']
    image=f'<img src="/marketplace/checkout/{token}/photo" alt="{esc(title)}">' if p.get('image') else ''
    labels={
        'en-IN':['Customer checkout','Customer name','Delivery address','Quantity','Payment','Paid (simulated)','Cash on delivery','Place demo order','This is a prototype checkout. No money is collected or shipment booked.','Order placed','Back to marketplace'],
        'hi-IN':['ग्राहक ऑर्डर','ग्राहक का नाम','डिलीवरी का पता','मात्रा','भुगतान','भुगतान हुआ (नमूना)','डिलीवरी पर भुगतान','डेमो ऑर्डर करें','यह अभ्यास ऑर्डर है। कोई असली भुगतान या शिपिंग नहीं होगी।','ऑर्डर दर्ज हो गया','बाज़ार पर वापस'],
        'as-IN':['গ্ৰাহকৰ অৰ্ডাৰ','গ্ৰাহকৰ নাম','ডেলিভাৰীৰ ঠিকনা','পৰিমাণ','ধন পৰিশোধ','পৰিশোধ কৰা হৈছে (নমুনা)','ডেলিভাৰীৰ সময়ত পৰিশোধ','নমুনা অৰ্ডাৰ কৰক','এয়া অনুশীলনৰ অৰ্ডাৰ। প্ৰকৃত ধন পৰিশোধ বা প্ৰেৰণ নহয়।','অৰ্ডাৰ দিয়া হল','বজাৰলৈ উভতি যাওক'],
        'te-IN':['కస్టమర్ ఆర్డర్','కస్టమర్ పేరు','డెలివరీ చిరునామా','పరిమాణం','చెల్లింపు','చెల్లించారు (ప్రోటోటైప్)','డెలివరీ సమయంలో చెల్లింపు','డెమో ఆర్డర్ చేయండి','ఇది నమూనా ఆర్డర్. నిజమైన చెల్లింపు లేదా షిప్పింగ్ జరగదు.','ఆర్డర్ నమోదైంది','మార్కెట్ కు తిరిగి']
    }.get(lang)
    if not labels:return checkout_page(link)
    a,b,c,d,e,f,g,h,i,j,k=map(esc,labels)
    return f'''<!doctype html><html lang="{esc(lang.split('-')[0])}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{a} · Kaarigar Saathi</title><link rel="stylesheet" href="/marketplace.css"><link rel="stylesheet" href="/companion.css"><link rel="stylesheet" href="/orders.css"></head><body class="checkout-page"><main class="checkout-card"><a href="/marketplace?lang={esc(lang)}">← {k}</a><h1>{a}</h1><div class="checkout-product">{image}<div><h2>{esc(title)}</h2><strong>₹{p['price_paise']/100:,.2f}</strong><p>{d}: {available}</p></div></div><form id="checkoutForm" data-token="{token}" data-success="{j}"><label>{b}<input id="customer" required maxlength="100" autocomplete="name"></label><label>{c}<textarea id="address" required minlength="5" maxlength="400" autocomplete="street-address" rows="3"></textarea></label><label>{d}<input id="quantity" type="number" min="1" max="{available}" step="1" value="1" required></label><label>{e}<select id="payment"><option value="paid">{f}</option><option value="cod">{g}</option></select></label><button id="placeOrder" {"disabled" if available<1 else ""}>{h}</button><p>{i}</p></form><p id="checkoutStatus" role="status" aria-live="polite"></p></main><script src="/checkout.js"></script></body></html>'''
