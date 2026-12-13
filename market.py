"""Serper shopping results: capped, cached, no AI-generated competitor data."""
import os, re, sqlite3, json, time, statistics
from pathlib import Path
from urllib.parse import urlparse
import requests


def research(product):
    key=os.getenv('SERPER_API_KEY','').strip()
    if not key: return {'status':'unconfigured','items':[]}
    root=Path(os.getenv('SAATI_DATA_DIR',str(Path(__file__).resolve().parent/'data')))
    root.mkdir(parents=True,exist_ok=True)
    query=' '.join(str(product.get(k,'')) for k in ('name','material','category','dimensions','use'))[:350].strip()+' handmade India'
    cache_key=' '.join(query.lower().split())
    now=time.time()
    with sqlite3.connect(root/'market.db',timeout=15) as db:
        db.executescript('CREATE TABLE IF NOT EXISTS cache (query TEXT PRIMARY KEY, ts REAL, result TEXT); CREATE TABLE IF NOT EXISTS usage (id INTEGER PRIMARY KEY CHECK(id=1), count INTEGER NOT NULL); INSERT OR IGNORE INTO usage VALUES(1,0);')
        row=db.execute('SELECT ts,result FROM cache WHERE query=?',(cache_key,)).fetchone()
        if row and now-row[0]<86400: return {**json.loads(row[1]),'cached':True}
        try: limit=max(0,min(2500,int(os.getenv('SERPER_MAX_REQUESTS','100'))))
        except ValueError: limit=0
        db.execute('BEGIN IMMEDIATE')
        n=db.execute('SELECT count FROM usage WHERE id=1').fetchone()[0]
        if n>=limit: return {'status':'limit','items':[]}
        db.execute('UPDATE usage SET count=count+1 WHERE id=1'); db.commit()
        try:
            r=requests.post('https://google.serper.dev/shopping',headers={'X-API-KEY':key,'Content-Type':'application/json'},json={'q':query,'gl':'in','hl':'en'},timeout=(5,15),allow_redirects=False)
            if r.status_code!=200: return {'status':'unavailable','items':[]}
            rows=r.json().get('shopping',[])
        except (requests.RequestException,ValueError,AttributeError): return {'status':'unavailable','items':[]}
        items=[]; seen=set()
        for x in rows if isinstance(rows,list) else []:
            if not isinstance(x,dict): continue
            title=x.get('title'); url=x.get('link'); raw=x.get('price'); source=x.get('source','')
            if not all(isinstance(v,str) for v in (title,url,raw)): continue
            u=urlparse(url)
            if u.scheme!='https' or not u.hostname or u.username or url in seen: continue
            match=re.fullmatch(r'\s*(?:₹|INR\s*|Rs\.?\s*)\s*([0-9,]+(?:\.[0-9]{1,2})?)\s*',raw,re.I)
            if not match: continue
            try: price=float(match[1].replace(',',''))
            except ValueError: continue
            if not 0<price<=10000000: continue
            # Search candidates, not verified identical products. Require a product name/category token.
            words=set(re.findall(r'\w+',str(product.get('name','')).lower()+' '+str(product.get('category','')).lower()))-{'a','the','handmade','product','hand','made','item','other'}
            titlewords=set(re.findall(r'\w+',title.lower()))
            if words and not any(w.rstrip('s')==v.rstrip('s') for w in words for v in titlewords): continue
            seen.add(url); items.append({'name':title[:220],'price':price,'url':url,'source':str(source)[:100]})
            if len(items)==5: break
        result={'status':'ok' if items else 'no_prices','items':items,'retrieved_at':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(now)),'query':query}
        if items:
            prices=[x['price'] for x in items]; result.update(low=min(prices),high=max(prices),median=statistics.median(prices))
        db.execute('INSERT OR REPLACE INTO cache VALUES(?,?,?)',(cache_key,now,json.dumps(result))); db.commit()
        return result


def report(m,cost):
    items=m.get('items',[])
    if not items:
        reason=('I couldn’t find similar items with clear prices.' if m.get('status')=='no_prices'
                else 'I couldn’t check other sellers’ prices right now.')
        suggestion=round(cost*1.25,2)
        return (f'{reason} Your making cost is ₹{cost:g} per item. '
                f'Adding 25% gives ₹{suggestion:g} as a starting point. '
                'Allow for packaging, shipping and fees before you decide.')
    count=len(items)
    prices=(f'One possible match is listed for ₹{m["low"]:g}.' if count==1 else
            f'I found {count} possible matches priced from ₹{m["low"]:g} to ₹{m["high"]:g}. '
            f'The middle price is ₹{m["median"]:g}.')
    examples='\n'.join(f'• {x["name"]}'+(f' at {x["source"]}' if x.get('source') else '')+
                       f' — ₹{x["price"]:g}' for x in sorted(items,key=lambda x:x['price'])[:3])
    suggestion=max(round(cost*1.25,2),round(m['median'],2))
    return (f'{prices} These are asking prices from {m["retrieved_at"][:10]}. Actual sales may differ.\n'
            f'{examples}\n\nYou spend ₹{cost:g} to make one. Consider ₹{suggestion:g} per item, '
            f'leaving ₹{round(suggestion-cost,2):g} before packaging, shipping and fees. '
            'I used the higher of the middle price and your cost plus 25%.')
