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
    if not m.get('items'):
        return 'Current competitor prices are unavailable. No prices have been invented. A cost-only example is ₹%g (25%% above making cost, before other expenses).' % round(cost*1.25,2)
    lines=['Possible comparable products from search results (not independently verified):']
    for x in m['items']: lines.append(f"{x['name']} — ₹{x['price']:g} — {x['url']}")
    lines.append(f"Retrieved: {m['retrieved_at']}. Search price range ₹{m['low']:g}–₹{m['high']:g}; median ₹{m['median']:g}. These are asking prices, not sales or demand data.")
    lines.append(f"A starting price to consider is ₹{max(cost,m['median']):g}, before accounting for fees, shipping, packaging and profit. Check comparability first.")
    return '\n'.join(lines)
