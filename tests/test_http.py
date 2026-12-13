import unittest, subprocess, tempfile, os, socket, time, base64, io, sys, secrets, sqlite3
from pathlib import Path
import requests
from PIL import Image, ImageDraw
from passkey_fixture import register_client,login_client

class HTTPFlow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp=tempfile.TemporaryDirectory()
        with socket.socket() as sock:
            sock.bind(('127.0.0.1',0)); port=sock.getsockname()[1]
        cls.base=f'http://localhost:{port}'
        env={**os.environ,'SAATI_DATA_DIR':cls.tmp.name,'PORT':str(port),'SAATI_ORIGIN':cls.base,'SAATI_DISABLE_AMAZON':'1','GEMINI_API_KEY':'','TAVILY_API_KEY':'','LYZR_API_KEY':'','LYZR_AGENT_ID':'','SERPER_API_KEY':'','MARKETPLACE_MODE':'demo'}
        cls.proc=subprocess.Popen([sys.executable,'app.py'],cwd=Path(__file__).resolve().parents[1],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for _ in range(100):
            try:
                if requests.get(cls.base,timeout=.2).ok:return
            except requests.RequestException:pass
            time.sleep(.05)
        cls.proc.terminate();cls.proc.wait();cls.tmp.cleanup();raise RuntimeError('Server did not start')
    @classmethod
    def tearDownClass(cls):cls.proc.terminate();cls.proc.wait(timeout=5);cls.tmp.cleanup()
    def passkey_client(self):
        return register_client(requests.Session(),self.base)

    def verified_client(self):
        client=self.passkey_client()
        code=client.post(self.base+'/api/access/start',json={}).json()
        result=client.post(self.base+'/api/access/verify',json={
            'challenge_id':code['challenge_id'],'transcript':code['code'],
            'request_id':secrets.token_hex(16)}).json()
        self.assertTrue(result['verified'])
        return client

    def test_pin_signup_login_voice_stage_and_saved_record_ownership(self):
        with requests.Session() as owner:
            registered=owner.post(self.base+'/api/account/pin',json={'kind':'register','name':'PIN test','pin':'0472','confirmation':'0472'})
            self.assertEqual(registered.status_code,200,registered.text)
            number=registered.json()['account_number'];self.assertEqual(len(number),8)
            self.assertEqual(owner.get(self.base+'/api/state').status_code,403)
            code=owner.post(self.base+'/api/access/start',json={}).json()
            owner.post(self.base+'/api/access/verify',json={'challenge_id':code['challenge_id'],'transcript':code['code'],'request_id':secrets.token_hex(16)})
            owner.post(self.base+'/api/chat',json={'message':'sell a product'})
            owner.post(self.base+'/api/chat',json={'message':'PIN owner basket'})
            saved=owner.get(self.base+'/api/state').json()['product']
            owner.post(self.base+'/api/account/logout',json={})
            self.assertEqual(owner.get(self.base+'/api/state').status_code,401)
        with requests.Session() as returning:
            result=returning.post(self.base+'/api/account/pin',json={'kind':'login','number':number,'pin':'0472'})
            self.assertEqual(result.status_code,200,result.text)
            self.assertEqual(returning.get(self.base+'/api/state').status_code,403)
            code=returning.post(self.base+'/api/access/start',json={}).json()
            returning.post(self.base+'/api/access/verify',json={'challenge_id':code['challenge_id'],'transcript':code['code'],'request_id':secrets.token_hex(16)})
            self.assertEqual(returning.get(self.base+'/api/state').json()['product'],saved)

    def test_pin_lockout_survives_new_cookie_and_pin_never_returned(self):
        with requests.Session() as client:
            r=client.post(self.base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'})
            self.assertEqual(r.status_code,200,r.text)
            number=r.json()['account_number']
            self.assertNotIn('pin',r.json());self.assertNotIn('digest',r.json())
        for attempt in range(3):
            r=requests.post(self.base+'/api/account/pin',json={'kind':'login','number':number,'pin':'9999'})
            self.assertEqual(r.status_code,429 if attempt==2 else 401,r.text)
        r=requests.post(self.base+'/api/account/pin',json={'kind':'login','number':number,'pin':'0472'})
        self.assertEqual(r.status_code,429)

    def test_recorded_code_rejects_bad_audio_without_spending_attempt(self):
        with self.passkey_client() as client:
            challenge=client.post(self.base+'/api/access/start',json={}).json()
            result=client.post(self.base+'/api/access/recording',json={
                'challenge_id':challenge['challenge_id'],'request_id':secrets.token_hex(16),
                'recording':'not a valid audio recording','language':'hi-IN'})
            self.assertEqual(result.status_code,422,result.text)
            self.assertEqual(client.get(self.base+'/api/access').json()['attempts_remaining'],3)
            self.assertEqual(client.get(self.base+'/api/state').status_code,403)

    def test_recorded_code_expiry_is_reported_without_a_false_attempt(self):
        with self.passkey_client() as client:
            challenge=client.post(self.base+'/api/access/start',json={}).json()
            actor=base64.urlsafe_b64decode(client.authenticator.handle+'=').hex()
            with sqlite3.connect(Path(self.tmp.name)/'saati.db') as db:
                db.execute('UPDATE access_challenges SET expires=0 WHERE session=?',(actor,))
            result=client.post(self.base+'/api/access/recording',json={
                'challenge_id':challenge['challenge_id'],'request_id':secrets.token_hex(16),
                'recording':'not needed for an expired code','language':'hi-IN'})
            self.assertEqual(result.status_code,200,result.text)
            self.assertEqual(result.json()['reason'],'expired')
            self.assertEqual(result.json()['attempts_remaining'],3)

    def test_gate_blocks_all_product_routes_and_survives_refresh(self):
        with self.passkey_client() as client:
            for path in ['/home','/enhance','/api/state','/api/history','/listings','/listing/'+'a'*32,'/photo/'+'a'*32+'.jpg']:
                self.assertEqual(client.get(self.base+path).status_code,403,path)
            for path in ['/api/chat','/api/photo','/api/analyze','/api/enhance','/api/amazon-test']:
                self.assertEqual(client.post(self.base+path,json={'message':'hello'}).status_code,403)
            code=client.post(self.base+'/api/access/start',json={}).json()
            for i in range(3):
                result=client.post(self.base+'/api/access/verify',json={
                    'challenge_id':code['challenge_id'],'transcript':'unclear',
                    'request_id':secrets.token_hex(16)}).json()
                self.assertEqual(result['attempts_remaining'],2-i)
                client.get(self.base+'/')
                login_client(client,self.base,client.authenticator)
                current=client.post(self.base+'/api/access/start',json={}).json()
                self.assertEqual(current['attempts_remaining'],2-i)
                if 'code' in current: code=current
            self.assertTrue(current['locked'])
            self.assertEqual(client.post(self.base+'/api/chat',json={'message':'hello'}).status_code,403)
            self.assertNotIn('code',current)

    def test_new_visit_revokes_access_and_requires_new_code(self):
        with self.verified_client() as client:
            self.assertEqual(client.get(self.base+'/api/state').status_code,200)
            client.get(self.base+'/')
            self.assertEqual(client.get(self.base+'/api/state').status_code,401)
            self.assertEqual(client.post(self.base+'/api/access/start',json={}).status_code,401)
            login_client(client,self.base,client.authenticator)
            self.assertIn('code',client.post(self.base+'/api/access/start',json={}).json())

    def test_anonymous_code_cannot_bypass_passkey(self):
        with requests.Session() as client:
            for path in ['/home','/enhance','/api/state','/api/history','/listings']:
                self.assertEqual(client.get(self.base+path).status_code,401)
            for path in ['/api/access/start','/api/access/verify','/api/access/recording','/api/chat','/api/speaker/enroll','/api/speaker/check']:
                self.assertEqual(client.post(self.base+path,json={'consent':True}).status_code,401,path)

    def test_account_records_survive_a_new_login_and_are_isolated(self):
        with self.verified_client() as owner:
            owner.post(self.base+'/api/chat',json={'message':'sell a product'})
            owner.post(self.base+'/api/chat',json={'message':'My private basket'})
            original=owner.get(self.base+'/api/state').json()['product']
            owner.post(self.base+'/api/account/logout',json={})
            self.assertEqual(owner.get(self.base+'/api/state').status_code,401)
            with requests.Session() as other_browser:
                login_client(other_browser,self.base,owner.authenticator)
                code=other_browser.post(self.base+'/api/access/start',json={}).json()
                other_browser.post(self.base+'/api/access/verify',json={'challenge_id':code['challenge_id'],'transcript':code['code'],'request_id':secrets.token_hex(16)})
                self.assertEqual(other_browser.get(self.base+'/api/state').json()['product'],original)
            with self.verified_client() as stranger:
                self.assertNotEqual(stranger.get(self.base+'/api/state').json()['product'],original)

    def test_voice_enrollment_requires_consent_and_no_voice_can_authenticate(self):
        with self.passkey_client() as client:
            self.assertEqual(client.post(self.base+'/api/speaker/enroll',json={'recordings':[]}).status_code,400)
            self.assertEqual(client.post(self.base+'/api/speaker/revoke',json={}).status_code,200)
            self.assertEqual(client.get(self.base+'/api/state').status_code,403)

    def test_fresh_login_cannot_reuse_another_login_code_grant(self):
        with self.verified_client() as owner, requests.Session() as second:
            login_client(second,self.base,owner.authenticator)
            self.assertEqual(second.get(self.base+'/api/state').status_code,403)
            challenge=second.post(self.base+'/api/access/start',json={}).json()
            self.assertIn('code',challenge)
            second.post(self.base+'/api/access/verify',json={'challenge_id':challenge['challenge_id'],'transcript':challenge['code'],'request_id':secrets.token_hex(16)})
            self.assertEqual(second.get(self.base+'/api/state').status_code,200)
            self.assertEqual(owner.get(self.base+'/api/state').status_code,200)

    def test_listing_navigation_during_draft(self):
        with self.verified_client() as client:
            client.post(self.base+'/api/chat',json={'message':'sell a product'})
            state=client.post(self.base+'/api/chat',json={'message':'Show me my product listings'}).json()
            self.assertEqual(state['navigate'],'/listings')
            self.assertEqual(state['stage'],'collect:name')
            page=client.get(self.base+state['navigate']).text
            self.assertIn('no saved listings',page)
            self.assertIn('id="mic"',page)
            self.assertIn('id="message"',page)
            self.assertNotIn('type="file"',page)
            self.assertIsNone(client.post(self.base+'/api/chat',json={'message':'Basket'}).json()['navigate'])
    def test_post_auth_tasks_stats_materials_and_draft_preservation(self):
        with self.verified_client() as owner, self.verified_client() as other:
            def send(message,language='hi-IN'):
                result=owner.post(self.base+'/api/chat',json={'message':message,'language':language},timeout=10)
                self.assertEqual(result.status_code,200,result.text)
                return result.json()
            self.assertEqual(send('sell a new product')['stage'],'collect:name')
            saved=send('Handwoven basket')['product']
            stats=send('check product stats')
            self.assertEqual(stats['speech_language'],'hi-IN');self.assertIn('0',stats['reply'])
            self.assertEqual(stats['product'],saved)
            self.assertEqual(send('raw material prices')['material_request']['awaiting'],'material')
            self.assertEqual(send('bamboo')['material_request']['awaiting'],'unit')
            self.assertEqual(send('per bundle')['material_request']['awaiting'],'location')
            market=send('Bengaluru')
            self.assertEqual(market['material_market']['status'],'unconfigured')
            self.assertEqual(market['product'],saved);self.assertEqual(market['stage'],'collect:material')
            self.assertEqual(other.get(self.base+'/api/state').json()['product'],{})
            for language in ('en-IN','hi-IN','as-IN','te-IN'):
                reply=send('other questions',language)
                self.assertEqual(reply['speech_language'],language)
            self.assertTrue(owner.get(self.base+'/task-copy.json').ok)
            self.assertTrue(owner.get(self.base+'/tasks.js').ok)

    def test_reopen_after_retired_demo_limit(self):
        import json, sqlite3
        with self.verified_client() as client:
            draft=client.post(self.base+'/api/chat',json={'message':'sell a product'}).json()
            old_error={'role':'assistant','text':'I have reached the request limit set for this demo. Your saved details are unchanged.'}
            history=draft['history']+[{'role':'user','text':'Basket'},old_error,old_error]
            with sqlite3.connect(Path(self.tmp.name)/'saati.db') as db:
                db.execute("UPDATE sessions SET state=json_set(state,'$.history',json(?)) WHERE id=(SELECT account FROM logins WHERE session=?)",
                           (json.dumps(history),client.cookies['saati']))
            reopened=client.get(self.base+'/api/state').json()
            self.assertEqual(reopened['history'],history[:-2])
            self.assertEqual(reopened['stage'],draft['stage'])
            self.assertEqual(reopened['revision'],draft['revision'])
    @unittest.skipUnless(os.getenv('SAATI_TEST_IMAGES'),'Optional local product photos')
    def test_saree_camera_flow(self):
        samples=Path(os.environ['SAATI_TEST_IMAGES'])
        with self.verified_client() as client:
            for t in ['sell a product','Saree','Silk','skip','500','2','Textiles']:
                state=client.post(self.base+'/api/chat',json={'message':t}).json()
            self.assertEqual(state['stage'],'photo')
            def capture(name):
                image=base64.b64encode((samples/name).read_bytes()).decode()
                return client.post(self.base+'/api/photo',json={'image':image},timeout=20).json()
            for name,label in [('TeddyBear.jpg','a toy'),('toy-car.jpg','a toy'),('pot.jpg','a pot')]:
                state=capture(name)
                self.assertIn(label,state['reply'])
                self.assertEqual(state['stage'],'photo')
                self.assertNotIn('photo',state['product'])
                self.assertFalse(state['used_ai'])
                self.assertIsNone(state['market'])
            state=capture('Silk_saree.jpg')
            self.assertEqual(state['stage'],'price')
            self.assertFalse(state['used_ai'])
    def test_studio_and_listing_resume_without_new_login(self):
        with self.verified_client() as client:
            for path in ['/home','/enhance','/enhance.js','/listings']:
                self.assertEqual(client.get(self.base+path).status_code,200)
                self.assertTrue(client.get(self.base+'/api/account').json()['access_verified'])
            client.post(self.base+'/api/chat',json={'message':'raw material prices'})
            state=client.post(self.base+'/api/chat',json={'message':'my listings'}).json()
            self.assertEqual(state['navigate'],'/listings')
            self.assertIsNone(state['material_request'])

    def test_complete_listing(self):
        with self.verified_client() as client:
            def post(path,body):
                r=client.post(self.base+path,json=body,timeout=10)
                r.raise_for_status()
                state=r.json()
                self.assertFalse(state['lyzr'])
                self.assertFalse(state['used_ai'])
                return state
            self.assertEqual(client.get(self.base+'/api/state').json()['stage'],'chat')
            for t in ['sell a product','Bamboo basket','Bamboo','skip','200','3','Basket']:
                state=post('/api/chat',{'message':t})
            self.assertEqual(state['stage'],'photo')
            im=Image.new('RGB',(600,600),'white');draw=ImageDraw.Draw(im)
            for n in range(0,600,20):draw.line((0,n,600,n),fill='black',width=5);draw.line((n,0,n,600),fill='black',width=5)
            f=io.BytesIO();im.save(f,'PNG')
            image=base64.b64encode(f.getvalue()).decode()
            state=post('/api/photo',{'image':image})
            self.assertEqual(state['stage'],'price')
            self.assertEqual(client.get(self.base+'/photo/'+state['product']['photo']).status_code,200)
            for t in ['300','yes']:
                state=post('/api/chat',{'message':t});self.assertEqual(client.get(self.base+'/api/history').json()['listings'],[])
            self.assertEqual(state['stage'],'final_confirm')
            state=post('/api/chat',{'message':'yes','artisan':'Asha'});self.assertEqual(state['stage'],'chat')
            history=client.get(self.base+'/api/history').json();self.assertEqual(len(history['listings']),1);self.assertEqual(history['sales'],[])
            url=history['listings'][0]['url'];self.assertIn('Bamboo basket',client.get(self.base+url).text)
            self.assertEqual(requests.get(self.base+url).status_code,401)
            self.assertEqual(state['navigate'],url)
            page=client.get(self.base+url).text
            for label in ['Test Amazon connection','Made by Asha','Test unsuccessful','Buy Now','Add to Cart','Product details']:
                self.assertIn(label,page)
            self.assertNotIn('Sample accepted',page)
            self.assertEqual(requests.post(self.base+'/api/amazon-test',json={'id':url.split('/')[-1]}).status_code,401)
            self.assertEqual(post('/api/chat',{'message':'Open the product listing'})['navigate'],url)
            self.assertIn(url,client.get(self.base+'/listings').text)
            self.assertNotIn(url,requests.get(self.base+'/listings').text)
            self.assertEqual(client.get(self.base+'/api/state').json()['stage'],'chat')
    def test_voice_two_separate_confirmations_and_stale_rejection(self):
        with self.verified_client() as client:
            state=client.get(self.base+'/api/state').json()
            def post(path,body,expected=200):
                nonlocal state
                r=client.post(self.base+path,json=body,timeout=10)
                self.assertEqual(r.status_code,expected,r.text)
                if expected==200: state=r.json()
                return r
            def chat(text,language='hi-IN',**extra):
                return post('/api/chat',{'message':text,'voice':True,'language':language,'expected_revision':state['revision'],'expected_stage':state['stage'],**extra})
            for t in ['sell a product','Basket','Bamboo','skip','150','20','Basket']: chat(t)
            im=Image.new('RGB',(600,600),'white');draw=ImageDraw.Draw(im)
            for n in range(0,600,20): draw.line((0,n,600,n),fill='black',width=5);draw.line((n,0,n,600),fill='black',width=5)
            f=io.BytesIO();im.save(f,'PNG');post('/api/photo',{'image':base64.b64encode(f.getvalue()).decode(),'expected_revision':state['revision'],'language':'hi-IN'})
            chat('350');self.assertEqual(state['stage'],'price_confirm');self.assertTrue(state['approval_voice']);self.assertIn('350',state['reply']);self.assertIn('हाँ',state['reply'])
            chat('okay');self.assertEqual(state['stage'],'price_confirm')
            previous={'message':'हाँ','voice':True,'language':'hi-IN','expected_revision':state['revision'],'expected_stage':state['stage']}
            post('/api/chat',previous);self.assertEqual(state['stage'],'final_confirm');self.assertIn('350',state['reply']);self.assertIn('20',state['reply'])
            post('/api/chat',previous,409);self.assertEqual(client.get(self.base+'/api/history').json()['listings'],[])
            chat('हाँ शायद');self.assertEqual(state['stage'],'final_confirm');self.assertEqual(client.get(self.base+'/api/history').json()['listings'],[])
            chat('हाँ');self.assertEqual(state['stage'],'chat');self.assertEqual(len(client.get(self.base+'/api/history').json()['listings']),1);self.assertIn('/listing/',state['reply'])
    def test_voice_requires_revision(self):
        with self.verified_client() as client:
            client.get(self.base+'/api/state')
            r=client.post(self.base+'/api/chat',json={'message':'yes','voice':True,'expected_stage':'chat'})
            self.assertEqual(r.status_code,409)
