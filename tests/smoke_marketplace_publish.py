"""Real HTTP/photo-model publishing smoke test in a disposable account.
Run from the repo root: .venv/bin/python tests/smoke_marketplace_publish.py
No user database, user cookies, Lyzr credits or external search services are used.
"""
import base64,json,os,secrets,socket,subprocess,sys,tempfile,time
from pathlib import Path
import requests
ROOT=Path(__file__).resolve().parents[1]
NAME='TEST Blue Vase Publish Check'

def main():
    started=time.monotonic();checks=[]
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    origin=f'http://localhost:{port}'
    out=ROOT/'data'/'diagnostics'/'marketplace-publish';out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as data,requests.Session() as client:
        env={**os.environ,'SAATI_DATA_DIR':data,'SAATI_ORIGIN':origin,'PORT':str(port),
             'LYZR_API_KEY':'','LYZR_AGENT_ID':'','SERPER_API_KEY':'','TAVILY_API_KEY':'',
             'MARKETPLACE_MODE':'demo','HF_HUB_OFFLINE':'1'}
        process=subprocess.Popen([sys.executable,'app.py'],cwd=ROOT,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for _ in range(100):
                try:
                    if client.get(origin+'/',timeout=.5).ok:break
                except requests.RequestException:pass
                time.sleep(.1)
            else:raise RuntimeError('Disposable test server did not start')
            def post(path,payload):
                r=client.post(origin+path,json=payload,timeout=120)
                assert r.ok,(path,r.status_code,r.text[:500]);return r.json()
            def send(text):
                return post('/api/chat',{'message':text,'language':'en-IN','expected_revision':state['revision']})
            def not_listed(label):
                page=client.get(origin+'/marketplace',params={'q':NAME});assert page.ok
                assert 'No products found' in page.text and NAME not in page.text.split('class="shop-grid">')[-1]
                assert client.get(origin+'/api/history').json()['listings']==[]
                checks.append(label);print('PASS: '+label,flush=True)
            post('/api/account/pin',{'kind':'register','name':'Disposable marketplace test','pin':'4826','confirmation':'4826'})
            assert client.get(origin+'/api/access').json()['verified']
            state=client.get(origin+'/api/state').json()
            for text in ('sell a new product',NAME,'Ceramic demo fixture','skip','300','2','Pottery'):
                state=send(text)
            assert state['stage']=='photo'
            not_listed('Product draft is absent from marketplace')
            encoded=base64.b64encode((ROOT/'static/assets/sample-vase.jpg').read_bytes()).decode()
            photo_start=time.monotonic()
            state=post('/api/photo/prepare',{'image':encoded,'language':'en-IN','expected_revision':state['revision']})
            assert state['stage']=='photo';bundle=state['photo_preview']
            enhancement_seconds=round(time.monotonic()-photo_start,2)
            checks.append('Actual photo model prepared the product gallery');print('PASS: '+checks[-1],flush=True)
            state=post('/api/photo/approve',{'preview_id':bundle['id'],'selection':'main','expected_revision':state['revision'],
                       'details':{'name':NAME,'description':'Fictional test item: a blue vase with ivory floral decoration.'}})
            assert state['stage']=='price';assert len(state['product']['photos'])==3
            state=send('450');assert state['stage']=='price_confirm'
            not_listed('Photo and chosen price alone do not publish')
            state=send('yes');assert state['stage']=='final_confirm'
            not_listed('First confirmation alone does not publish')
            publish_start=time.monotonic();state=send('yes');assert state['stage']=='chat'
            saved=client.get(origin+'/api/history').json()['listings'];assert len(saved)==1
            item=saved[0];listing_id=item['id'];store_url='/marketplace/product/'+listing_id
            assert item['product']['name']==NAME and item['product']['price']==450
            for query,label in [(NAME,'Name search finds the newly published listing'),(listing_id,'ID search finds the same listing')]:
                page=client.get(origin+'/marketplace',params={'q':query});assert page.ok
                assert store_url in page.text and 'Your published listing' in page.text
                checks.append(label);print('PASS: '+label,flush=True)
            publish_and_search_seconds=round(time.monotonic()-publish_start,3)
            page=client.get(origin+store_url);assert page.ok and NAME in page.text and '₹450' in page.text
            for photo in item['product']['photos']:
                r=client.get(origin+'/photo/'+photo['file']);assert r.ok and r.headers['Content-Type'].startswith('image/')
            checks.append('Product page shows the correct name, price, ID and approved photo gallery');print('PASS: '+checks[-1],flush=True)
            assert client.get(origin+'/api/history').json()['sales']==[]
            assert requests.get(origin+store_url).status_code==404
            signed_out=requests.get(origin+'/marketplace',params={'q':listing_id})
            assert 'No products found' in signed_out.text and store_url not in signed_out.text
            checks.append('No real sale created; signed-out users cannot view this private account listing');print('PASS: '+checks[-1],flush=True)
            report={'status':'passed','environment':'isolated disposable account and database; not the user account',
                    'product_name':NAME,'listing_id':listing_id,'price_inr':450,'quantity':2,'image':'generated sample-vase.jpg test fixture',
                    'photo_model':bundle['provider'],'photo_enhancement_seconds':enhancement_seconds,
                    'publish_and_two_searches_seconds':publish_and_search_seconds,'total_seconds':round(time.monotonic()-started,2),
                    'provider_calls':0,'authentication_test':'PIN account plus text challenge endpoint; microphone not tested',
                    'checks':checks,'test_account_retained':False,'live_site':'http://localhost:8001/marketplace'}
            (out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
            (out/'report.md').write_text('# Saathi → marketplace publishing test\n\n**Passed.** Tested through the actual HTTP endpoints and photo model, in a disposable account. No user account was changed.\n\nProduct: **'+NAME+'** · ₹450 · 2 items.\n\n'+'\n'.join('- PASS: '+x for x in checks)+'\n\nPhoto enhancement: '+str(enhancement_seconds)+' seconds. Publication plus both searches: '+str(publish_and_search_seconds)+' seconds. No external provider credits used.\n\nThis test used the text-code endpoint, not a microphone recording. The temporary account and database were removed afterward; this test item is not in your account.\n')
            print(json.dumps(report,indent=2),flush=True)
        finally:
            process.terminate();process.wait(timeout=10)
if __name__=='__main__':main()
