"""Actual model + HTTP + saved gallery in a disposable account. No provider calls.

Run from the repository root: python tests/smoke_product_images.py [--photo path]
The default input is an explicit synthetic software-test fixture, not an artisan photo.
"""
import argparse,base64,io,json,os,secrets,socket,subprocess,sys,tempfile,time
from pathlib import Path
import requests
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from test_product_images import fixture


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--photo',type=Path);parser.add_argument('--name',default='Woven basket');args=parser.parse_args()
    encoded=base64.b64encode(args.photo.read_bytes()).decode() if args.photo else fixture()[0]
    with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    origin=f'http://localhost:{port}';out=ROOT/'data'/'diagnostics'/'product-images-http';out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as data,requests.Session() as client:
        env={**os.environ,'SAATI_DATA_DIR':data,'SAATI_ORIGIN':origin,'PORT':str(port),
             'LYZR_API_KEY':'','LYZR_AGENT_ID':'','SERPER_API_KEY':'','TAVILY_API_KEY':'','MARKETPLACE_MODE':'demo'}
        process=subprocess.Popen([sys.executable,'app.py'],cwd=ROOT,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for _ in range(100):
                try:
                    if client.get(origin+'/').status_code==200:break
                except requests.RequestException:pass
                time.sleep(.1)
            else:raise RuntimeError('Temporary test server did not start')
            def post(path,payload):
                response=client.post(origin+path,json=payload,timeout=90)
                response.raise_for_status();return response.json()
            post('/api/account/pin',{'kind':'register','name':'Disposable image test','pin':'4826','confirmation':'4826'})
            result=client.get(origin+'/api/access').json()
            assert result['verified']
            for message in ('sell a product',args.name,'Test fixture material','skip','100','2','Test category'):
                state=post('/api/chat',{'message':message})
            assert state['stage']=='photo'
            start=time.monotonic()
            state=post('/api/photo/prepare',{'image':encoded,'expected_revision':state['revision'],'language':'en-IN'})
            elapsed=time.monotonic()-start;bundle=state['photo_preview']
            assert state['stage']=='photo' and not bundle['new_angle_generated']
            for kind,name in bundle['files'].items():
                response=client.get(origin+'/photo/'+name);response.raise_for_status()
                (out/(kind+Path(name).suffix)).write_bytes(response.content)
                with Image.open(io.BytesIO(response.content)) as image:
                    if kind in ('main','presentation','detail'):assert image.size==(2000,2000)
            caption=bundle.get('visual_description',{})
            reviewed=caption.get('text','')
            state=post('/api/photo/approve',{'preview_id':bundle['id'],'selection':'main','expected_revision':state['revision'],'details':{'name':args.name,'description':reviewed}})
            assert state['stage']=='price' and len(state['product']['photos'])==3
            if reviewed:assert state['product']['description']==reviewed
            for message in ('150','yes','yes'):
                state=post('/api/chat',{'message':message,'expected_revision':state['revision']})
            assert state['stage']=='chat'
            listings=client.get(origin+'/api/history').json()
            # Listing response shape is kept compatible with the existing app.
            items=listings if isinstance(listings,list) else listings['listings']
            saved=items[0];page=client.get(origin+saved['url'])
            assert page.status_code==200 and 'Same photo, tilted presentation' in page.text and 'Detail crop from the same photo' in page.text
            report={'input':'provided photo' if args.photo else 'synthetic test fixture','real_model':bundle['provider'],
                    'enhancement_seconds':round(elapsed,2),'output_size':[2000,2000],'views':bundle['views'],
                    'unseen_details_generated':bundle['product_details_generated'],'gallery_saved':True,
                    'caption':caption,'description_saved':bool(reviewed),'external_provider_calls':0,'api_keys_disabled':True}
            (out/'report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
        finally:
            process.terminate();process.wait(timeout=10)

if __name__=='__main__':main()
