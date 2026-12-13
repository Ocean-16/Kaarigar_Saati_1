"""Capped Tavily basic search. Preserve supplier quotes; do not infer a base price."""
import json
from contextlib import closing
import os
import re
import sqlite3
import time
from pathlib import Path
from urllib.parse import urlparse
import requests

PRICE=re.compile(r'(?:₹|\bINR\s*|\bRs\.?\s*)\s*[0-9][0-9,]*(?:\.[0-9]+)?', re.I)

def configured(): return bool(os.getenv('TAVILY_API_KEY','').strip())

def research(request):
    key=os.getenv('TAVILY_API_KEY','').strip()
    if not key: return {'status':'unconfigured','items':[]}
    query=' '.join(str(request[k])[:120] for k in ('material','unit','location'))+' raw material supplier price INR India'
    cache_key=' '.join(query.casefold().split())
    root=Path(os.getenv('SAATI_DATA_DIR',str(Path(__file__).parent/'data')))
    root.mkdir(parents=True,exist_ok=True)
    now=time.time(); month=time.strftime('%Y-%m',time.gmtime(now))
    with closing(sqlite3.connect(root/'material-market.db',timeout=15)) as db, db:
        db.executescript('CREATE TABLE IF NOT EXISTS cache(query TEXT PRIMARY KEY,ts REAL,result TEXT); CREATE TABLE IF NOT EXISTS usage(month TEXT PRIMARY KEY,count INTEGER NOT NULL);')
        db.execute('BEGIN IMMEDIATE')
        row=db.execute('SELECT ts,result FROM cache WHERE query=?',(cache_key,)).fetchone()
        if row and now-row[0]<21600: return {**json.loads(row[1]),'cached':True}
        try: limit=max(0,min(100,int(os.getenv('TAVILY_MAX_REQUESTS','50'))))
        except ValueError: limit=0
        db.execute('INSERT OR IGNORE INTO usage VALUES(?,0)',(month,))
        if db.execute('SELECT count FROM usage WHERE month=?',(month,)).fetchone()[0]>=limit:
            return {'status':'limit','items':[]}
        db.execute('UPDATE usage SET count=count+1 WHERE month=?',(month,)); db.commit()
        try:
            response=requests.post('https://api.tavily.com/search',headers={'Authorization':'Bearer '+key},
                json={'query':query,'search_depth':'basic','max_results':5,'include_answer':False,'include_raw_content':False,'auto_parameters':False},
                timeout=(5,15),allow_redirects=False)
            if response.status_code!=200:
                return {'status':'limit' if response.status_code in (402,429,432) else 'unavailable','items':[]}
            payload=response.json(); rows=payload.get('results',[]) if isinstance(payload,dict) else []
        except (requests.RequestException,ValueError): return {'status':'unavailable','items':[]}
        items=[]; seen=set()
        for row in rows if isinstance(rows,list) else []:
            if not isinstance(row,dict): continue
            url=row.get('url'); title=row.get('title'); content=row.get('content')
            if not all(isinstance(x,str) for x in (url,title,content)): continue
            parsed=urlparse(url)
            if parsed.scheme!='https' or not parsed.hostname or parsed.username or parsed.password or url in seen: continue
            # Keep the price and its surrounding units/conditions together, never aggregate incompatible units.
            content=' '.join(content.split())
            match=PRICE.search(content)
            offset=max(0,match.start()-70) if match else 0
            quote=content[offset:offset+300]
            seen.add(url);items.append({'title':title[:180],'url':url,'quote':quote,'price_quoted':bool(match)})
        result={'status':'ok' if items else 'no_prices','items':items,'query':query,'retrieved_at':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(now))}
        db.execute('INSERT OR REPLACE INTO cache VALUES(?,?,?)',(cache_key,now,json.dumps(result)));db.commit()
        return result


def report(result,request,w):
    items=result.get('items',[])
    if not items:
        key={'unconfigured':'search_unconfigured','limit':'search_limit','no_prices':'search_empty'}.get(result.get('status'),'search_unavailable')
        return w[key],None
    reply=w['search_ok'].format(count=len(items)) if any(x['price_quoted'] for x in items) else w['search_no_prices']
    lines=[f"Search: {request['material']} · {request['unit']} · {request['location']}",f"Retrieved: {result['retrieved_at']} (search retrieval time; source quotes may be older)."]
    for item in items:
        lines.extend([item['title'],'Supplier search excerpt: '+item['quote'],item['url']])
    lines.append('Search matches may differ in grade, unit or location. Do not treat them as comparable or as a verified current base price. Verify the supplier quote, minimum order, GST and shipping.')
    return reply,'\n'.join(lines)
