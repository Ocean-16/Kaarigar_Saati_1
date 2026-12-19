"""Serper shopping results: capped, cached, no AI-generated competitor data."""
from contextlib import closing
import os, re, sqlite3, json, time, statistics
from pathlib import Path
from urllib.parse import urlparse
import requests


def comparable_text(text):
    text=re.sub(r'\b(silk|cotton|linen|handloom|handwoven)\s*(?:saris?|sarees?)\b',r'\1 sari',text.casefold())
    return re.sub(r'\b(?:saris?|sarees?)\b','sari',text,flags=re.I)


def research(product):
    key=os.getenv('SERPER_API_KEY','').strip()
    if not key:
        return {'status':'unconfigured','items':[]}
    root=Path(os.getenv('SAATI_DATA_DIR',str(Path(__file__).resolve().parent/'data')))
    root.mkdir(parents=True,exist_ok=True)
    try:
        limit=max(0,min(2500,int(os.getenv('SERPER_MAX_REQUESTS','100'))))
    except ValueError:
        limit=0
    name=str(product.get('name') or '').strip()
    category=comparable_text(str(product.get('category') or '').strip())
    product_terms=[] if category and name.casefold()=='sorry' else [name]
    if not any(category.casefold() in term.casefold() for term in product_terms) and category.casefold()!='other':
        product_terms.append(category)
    detailed=' '.join(str(product.get(k) or '') for k in ('name','material','category','dimensions','use'))
    query=' '.join(detailed.split())[:350].strip()+' handmade India'
    broad=' '.join((' '.join(product_terms)+' India').split())
    words=set(re.findall(r'\w+',comparable_text(f'{name} {category}').lower()))-{'a','the','handmade','product','hand','made','item','other','sorry'}
    with closing(sqlite3.connect(root/'market.db',timeout=15)) as db:
        db.executescript('CREATE TABLE IF NOT EXISTS cache (query TEXT PRIMARY KEY, ts REAL, result TEXT); CREATE TABLE IF NOT EXISTS usage (id INTEGER PRIMARY KEY CHECK(id=1), count INTEGER NOT NULL); INSERT OR IGNORE INTO usage VALUES(1,0);')
        result=search(db,key,query,words,limit)
        if result['status']=='no_prices' and words and broad.casefold()!=query.casefold():
            fallback=search(db,key,broad,words,limit)
            if fallback['status']=='ok':
                return fallback
        return result


def search(db,key,query,words,limit):
    cache_key=' '.join(query.lower().split())
    now=time.time()
    db.execute('BEGIN IMMEDIATE')
    row=db.execute('SELECT ts,result FROM cache WHERE query=?',(cache_key,)).fetchone()
    if row and now-row[0]<86400:
        db.commit()
        return {**json.loads(row[1]),'cached':True}
    n=db.execute('SELECT count FROM usage WHERE id=1').fetchone()[0]
    if n>=limit:
        db.commit()
        return {'status':'limit','items':[]}
    db.execute('UPDATE usage SET count=count+1 WHERE id=1')
    db.commit()
    try:
        response=requests.post('https://google.serper.dev/shopping',headers={'X-API-KEY':key,'Content-Type':'application/json'},json={'q':query,'gl':'in','hl':'en'},timeout=(5,15),allow_redirects=False)
        if response.status_code!=200:
            return {'status':'unavailable','items':[]}
        rows=response.json().get('shopping',[])
    except (requests.RequestException,ValueError,AttributeError):
        return {'status':'unavailable','items':[]}
    items=price_matches(rows,words)
    result={'status':'ok' if items else 'no_prices','items':items,'retrieved_at':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(now)),'query':query}
    if items:
        prices=[item['price'] for item in items]
        result.update(low=min(prices),high=max(prices),median=statistics.median(prices))
    db.execute('INSERT OR REPLACE INTO cache VALUES(?,?,?)',(cache_key,now,json.dumps(result)))
    db.commit()
    return result


def price_matches(rows,words):
    items=[];seen=set()
    product_words={word.rstrip('s') for word in words}
    for row in rows if isinstance(rows,list) else []:
        if not isinstance(row,dict):
            continue
        title=row.get('title');url=row.get('link');raw=row.get('price')
        if not all(isinstance(value,str) for value in (title,url,raw)):
            continue
        try:
            parsed=urlparse(url)
            if parsed.scheme!='https' or not parsed.hostname or parsed.username or url in seen:
                continue
        except ValueError:
            continue
        match=re.fullmatch(r'\s*(?:₹|INR\s*|Rs\.?\s*)\s*([0-9,]+(?:\.[0-9]{1,2})?)\s*',raw,re.I)
        if not match:
            continue
        try:
            price=float(match[1].replace(',',''))
        except ValueError:
            continue
        if not 0<price<=10000000:
            continue
        # Require a shared name or category word for a possible comparison.
        title_words={word.rstrip('s') for word in re.findall(r'\w+',comparable_text(title).lower())}
        if product_words and product_words.isdisjoint(title_words):
            continue
        seen.add(url)
        items.append({'name':title[:220],'price':price,'url':url,'source':str(row.get('source',''))[:100]})
        if len(items)==5:
            break
    return items


def suggested_price(market, cost):
    starting_price = round(cost * 1.25, 2)
    if market.get('items'):
        return max(starting_price, round(market['median'], 2))
    return starting_price


def report(m,cost):
    items=m.get('items',[])
    suggestion=suggested_price(m,cost)
    if not items:
        reason=('I couldn’t find similar items with clear prices.' if m.get('status')=='no_prices'
                else 'I couldn’t check other sellers’ prices right now.')
        return (f'{reason} Your making cost is ₹{cost:g} per item. '
                f'Adding 25% gives ₹{suggestion:g} as a starting point. '
                'Allow for packaging, shipping and fees before you decide.')
    count=len(items)
    prices=(f'One possible match is listed for ₹{m["low"]:g}.' if count==1 else
            f'I found {count} possible matches priced from ₹{m["low"]:g} to ₹{m["high"]:g}. '
            f'The middle price is ₹{m["median"]:g}.')
    examples='\n'.join(f'• {x["name"]}'+(f' at {x["source"]}' if x.get('source') else '')+
                       f' — ₹{x["price"]:g}' for x in sorted(items,key=lambda x:x['price'])[:3])
    return (f'{prices} These are asking prices from {m["retrieved_at"][:10]}. Actual sales may differ.\n'
            f'{examples}\n\nYou spend ₹{cost:g} to make one. Consider ₹{suggestion:g} per item, '
            f'leaving ₹{round(suggestion-cost,2):g} before packaging, shipping and fees. '
            'I used the higher of the middle price and your cost plus 25%.')
