import unittest, subprocess, tempfile, os, socket, time, base64, io, sys, secrets, sqlite3
from pathlib import Path
import requests
from PIL import Image, ImageDraw
from passkey_fixture import register_client,login_client,TestAuthenticator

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

    def test_dispatch_checkout_stock_privacy_and_status(self):
        with requests.Session() as seller, requests.Session() as customer, requests.Session() as another:
            for client in (seller,another):
                self.assertEqual(client.post(self.base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'}).status_code,200)
            share=seller.post(self.base+'/api/orders/share',json={'listing':'DEMO-VASE-001'})
            self.assertEqual(share.status_code,200)
            url=share.json()['url']
            self.assertEqual(customer.get(self.base+url).status_code,200)
            self.assertEqual(customer.get(self.base+url+'/photo').status_code,200)
            checkout=self.base+'/api/checkout/'+url.rsplit('/',1)[-1]
            data={'request_id':'a'*32,'customer':'Asha Sharma','address':'12 Lotus Lane, Jaipur','quantity':2,'payment':'paid'}
            receipt=customer.post(checkout,json=data)
            self.assertEqual(receipt.status_code,200)
            self.assertEqual(receipt.json(),customer.post(checkout,json=data).json())
            self.assertEqual(customer.post(checkout,json=dict(data,request_id='b'*32,quantity=100)).status_code,400)
            orders=seller.get(self.base+'/api/orders').json()['orders']
            self.assertEqual(len(orders),1)
            order=orders[0]
            self.assertEqual(order['status'],'New')
            self.assertEqual(order['quantity'],2)
            self.assertEqual(order['address'],data['address'])
            self.assertEqual(order['packaging_type'],'fragile')
            label=self.base+'/orders/'+order['id']+'/label'
            self.assertIn(data['customer'],seller.get(label).text)
            self.assertEqual(another.get(label).status_code,404)
            self.assertEqual(customer.get(label).status_code,401)
            self.assertEqual(another.get(self.base+'/api/orders').json()['orders'],[])
            endpoint=self.base+'/api/orders/status'
            self.assertEqual(another.post(endpoint,json={'id':order['id'],'status':'Packed'}).status_code,400)
            self.assertEqual(seller.post(endpoint,json={'id':order['id'],'status':'Delivered'}).status_code,400)
            for status in ('Packed','Dispatched','Delivered'):
                updated=seller.post(endpoint,json={'id':order['id'],'status':status})
                self.assertEqual(updated.status_code,200,updated.text)
                self.assertEqual(updated.json()['order']['status'],status)
            self.assertTrue(updated.json()['order']['tracking'].startswith('SIM-'))

    def test_practice_orders_are_private_and_separate(self):
        with requests.Session() as owner, requests.Session() as other:
            for client in (owner,other):
                self.assertEqual(client.post(self.base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'}).status_code,200)
            result=owner.get(self.base+'/api/orders').json()
            self.assertEqual(result['orders'],[])
            practice=result['examples']
            self.assertGreaterEqual(len(practice),4)
            self.assertEqual(set(o['status'] for o in practice),{'New','Packed','Dispatched','Delivered'})
            sample=next(o for o in practice if o['status']=='New')
            label=self.base+'/orders/'+sample['id']+'/label'
            self.assertEqual(owner.get(label).status_code,200)
            self.assertEqual(other.get(label).status_code,404)
            updated=owner.post(self.base+'/api/orders/status',json={'id':sample['id'],'status':'Packed'})
            self.assertEqual(updated.status_code,200,updated.text)
            result=owner.get(self.base+'/api/orders').json()
            self.assertEqual(result['orders'],[])
            self.assertEqual(next(o for o in result['examples'] if o['id']==sample['id'])['status'],'Packed')
            self.assertNotIn(sample['id'],[o['id'] for o in other.get(self.base+'/api/orders').json()['examples']])

    def test_daybook_is_private_idempotent_and_separate_from_drafts(self):
        self.assertEqual(requests.get(self.base+'/api/book').status_code,401)
        with requests.Session() as owner, requests.Session() as other:
            url=self.base+'/api/book'
            for client in (owner,other):
                signup=client.post(self.base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'})
                self.assertEqual(signup.status_code,200)
                self.assertEqual(client.get(url).json()['entries'],[])
            before=owner.get(self.base+'/api/state').json()
            today=owner.get(url).json()['today']
            sale=dict(day=today,id='a'*32,kind='sale',note='Three orders',paise=180000,orders=3)
            expense=dict(day=today,id='b'*32,kind='expense',note='Clay',paise=35050,orders=0)
            for invalid in [dict(sale,paise=True),dict(sale,paise=-5),dict(sale,orders=0),dict(sale,day='2099-01-01'),dict(expense,orders=1)]:
                self.assertEqual(owner.post(url,json=invalid).status_code,400)
            for row in [sale,sale,expense,dict(kind='target',day=today,paise=150000)]:
                self.assertEqual(owner.post(url,json=row).status_code,200)
            self.assertEqual(owner.post(url,json=dict(sale,paise=1)).status_code,400)
            self.assertEqual(owner.get(self.base+'/api/state').json(),before)
            removal=dict(kind='remove',id=sale['id'])
            other.post(url,json=removal)
            self.assertEqual(other.get(url).json()['entries'],[])
            self.assertEqual(other.get(url).json()['targets'],[])
            saved=owner.get(url).json()
            self.assertEqual(len(saved['entries']),2)
            self.assertEqual(saved['targets'],[dict(day=today,paise=150000)])
            self.assertEqual(owner.get(self.base+'/api/history').json()['sales'][0]['orders'],3)
            self.assertEqual(len(owner.post(url,json=removal).json()['entries']),1)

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
            self.assertEqual(owner.get(self.base+'/api/state').status_code,200)
            self.assertEqual(owner.get(self.base+'/api/account').json()['entry_path'],'pin')
            owner.post(self.base+'/api/chat',json={'message':'sell a product'})
            owner.post(self.base+'/api/chat',json={'message':'PIN owner basket'})
            saved=owner.get(self.base+'/api/state').json()['product']
            owner.post(self.base+'/api/account/logout',json={})
            self.assertEqual(owner.get(self.base+'/api/state').status_code,401)
        with requests.Session() as returning:
            result=returning.post(self.base+'/api/account/pin',json={'kind':'login','number':number,'pin':'0472'})
            self.assertEqual(result.status_code,200,result.text)
            self.assertEqual(returning.get(self.base+'/api/state').status_code,200)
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

    def test_public_design_assets_do_not_expose_private_product_routes(self):
        with requests.Session() as client:
            for path,kind in [('/companion.css','text/css'),('/companion.js','application/javascript'),('/atelier.css','text/css'),('/opening.js','application/javascript'),('/assets/potter.jpg','image/jpeg'),('/assets/namaste.wav','audio/wav'),('/design.css','text/css'),('/craft-ui.js','application/javascript'),('/craft-scenes.js','application/javascript'),('/assets/studio-potter.jpg','image/jpeg'),('/assets/feature-sell.jpg','image/jpeg'),('/assets/feature-track.jpg','image/jpeg'),('/assets/feature-ask.jpg','image/jpeg'),('/assets/craft-ribbon.png','image/png'),('/assets/fonts/dm-sans.woff2','font/woff2'),('/assets/fonts/fraunces.woff2','font/woff2')]:
                response=client.get(self.base+path)
                self.assertEqual(response.status_code,200,path)
                self.assertIn(kind,response.headers['Content-Type'])
                if path.startswith('/assets/'):
                    self.assertEqual(response.headers['Cache-Control'],'private, max-age=86400')
            self.assertEqual(client.get(self.base+'/api/state').status_code,401)
            self.assertEqual(client.get(self.base+'/photo/'+'a'*32+'.jpg').status_code,401)
            self.assertNotEqual(client.get(self.base+'/assets/fonts/.env').status_code,200)

    def test_page_navigation_preserves_access_but_signout_requires_new_code(self):
        with self.verified_client() as client:
            self.assertEqual(client.get(self.base+'/api/state').status_code,200)
            client.get(self.base+'/')
            self.assertEqual(client.get(self.base+'/api/state').status_code,200)
            self.assertTrue(client.post(self.base+'/api/access/start',json={}).json()['verified'])
            client.post(self.base+'/api/account/logout',json={})
            self.assertEqual(client.get(self.base+'/api/state').status_code,401)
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
            self.assertIn('id="photoUpload" type="file" accept="image/jpeg,image/png,image/webp"',page)
            self.assertIn('<section id="accountGate" hidden',page)
            self.assertIn('<section id="accessGate" hidden',page)
            self.assertNotIn('<body class="account-pending access-pending">',page)
            self.assertEqual(client.get(self.base+'/api/state').status_code,200,'listing navigation preserves the current access grant')
            self.assertTrue(client.post(self.base+'/api/access/start',json={}).json()['verified'])
            self.assertEqual(client.get(self.base+'/speech-end.js').status_code,200)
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

    def test_questions_pause_product_entry_and_preserve_draft(self):
        with self.verified_client() as client:
            def send(text,locale='hi-IN'):
                result=client.post(self.base+'/api/chat',json={'message':text,'language':locale},timeout=10)
                self.assertEqual(result.status_code,200,result.text)
                return result.json()
            send('sell a new product');send('other questions')
            for question in ['आप मेली क्या कर सकते हैं','मुझे नहीं बता','What is block printing?','Tell me a joke']:
                result=send(question)
                self.assertEqual(result['product'],{})
                self.assertEqual(result['stage'],'collect:name')
                self.assertEqual(result['conversation_mode'],'questions')
                self.assertEqual(result['speech_language'],'hi-IN')
                self.assertNotIn('आपके सामान का नाम',result['reply'])
            send('continue my product');result=send('Blue basket')
            self.assertEqual(result['product']['name'],'Blue basket')
            self.assertEqual(result['stage'],'collect:material')
            self.assertEqual(result['conversation_mode'],'product')
            self.assertEqual(client.get(self.base+'/api/history').json()['listings'],[])

    def test_public_demo_market_samples_search_filters_and_language(self):
        with requests.Session() as client:
            page=client.get(self.base+'/marketplace');self.assertEqual(page.status_code,200)
            self.assertIn('DEMO-VASE-001',page.text);self.assertIn('Not Amazon',page.text)
            self.assertEqual(page.headers['Cache-Control'],'no-store')
            for query in ['Jaipur Blue','DEMO-VASE-001']:
                result=client.get(self.base+'/marketplace',params={'q':query})
                self.assertEqual(result.status_code,200);self.assertIn('DEMO-VASE-001',result.text);self.assertNotIn('DEMO-BOX-006',result.text)
            empty=client.get(self.base+'/marketplace',params={'q':'unfindable xyz'});self.assertIn('No products found',empty.text)
            product=client.get(self.base+'/marketplace/product/DEMO-VASE-001');self.assertEqual(product.status_code,200);self.assertIn('Fictional catalogue item',product.text)
            for locale in ['en-IN','hi-IN','as-IN','te-IN']:
                self.assertEqual(client.get(self.base+'/marketplace',params={'lang':locale}).status_code,200)
            for asset in ['/marketplace.css','/marketplace.js','/assets/sample-vase.jpg']:
                self.assertEqual(client.get(self.base+asset).status_code,200)
            self.assertEqual(client.get(self.base+'/marketplace/product/'+'a'*32).status_code,404)
            many='&'.join('q=x' for _ in range(21));self.assertEqual(client.get(self.base+'/marketplace?'+many).status_code,400)

    def test_natural_controls_keep_draft_and_price_edit_requires_confirmation(self):
        with self.verified_client() as client:
            def send(text):
                result=client.post(self.base+'/api/chat',json={'message':text,'language':'en-IN'},timeout=10)
                self.assertEqual(result.status_code,200,result.text);return result.json()
            for text in ['sell a new product','Natural controls basket','Bamboo','skip','200','2','Basket']:
                state=send(text)
            before=state['product'].copy()
            state=send('Could you please repeat that?');self.assertEqual(state['product'],before);self.assertEqual(state['stage'],'photo')
            state=send('Tell me my earnings');self.assertEqual(state['product'],before);self.assertIn('Recorded revenue',state['reply'])
            state=send('Open the marketplace');self.assertTrue(state['navigate'].startswith('/marketplace'));self.assertEqual(state['product'],before)
            image=Image.new('RGB',(600,600),'white');draw=ImageDraw.Draw(image)
            for y in range(0,600,20):draw.line((0,y,600,y),fill='black',width=5)
            raw=io.BytesIO();image.save(raw,'PNG')
            result=client.post(self.base+'/api/photo',json={'image':base64.b64encode(raw.getvalue()).decode()},timeout=10)
            self.assertEqual(result.status_code,200);self.assertEqual(result.json()['stage'],'price')
            send('500');send('yes')
            state=send('Could you change the price to four hundred?')
            self.assertEqual(state['stage'],'price_confirm');self.assertEqual(state['product']['price'],400)
            self.assertIn('400',state['reply']);self.assertEqual(client.get(self.base+'/api/history').json()['listings'],[])
            state=send('change price to 300 or 600');self.assertEqual(state['product']['price'],400)
            state=send('yes');self.assertEqual(state['stage'],'final_confirm')
            self.assertEqual(client.get(self.base+'/api/history').json()['listings'],[])
            self.assertEqual(client.get(self.base+'/voice-actions.js').status_code,200)
            self.assertEqual(client.get(self.base+'/voice-actions.json').status_code,200)

    def test_pin_only_continuation_without_code_or_voice_profile(self):
        with requests.Session() as client:
            signed=client.post(self.base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'})
            self.assertEqual(signed.status_code,200);number=signed.json()['account_number']
            self.assertEqual(client.get(self.base+'/api/state').status_code,200)
            with sqlite3.connect(Path(self.tmp.name)/'saati.db') as db:
                before=db.execute('SELECT count(*) FROM access_attempts').fetchone()[0]
            result=client.post(self.base+'/api/access/continue',json={})
            self.assertEqual(result.status_code,200,result.text);self.assertTrue(result.json()['verified'])
            self.assertEqual(result.json()['access_method'],'pin_only')
            self.assertFalse(client.get(self.base+'/api/account').json()['voice_enrolled'])
            self.assertEqual(client.get(self.base+'/api/state').status_code,200)
            self.assertEqual(client.get(self.base+'/listings').status_code,200)
            self.assertEqual(client.post(self.base+'/api/chat',json={'message':'sell a new product'}).json()['stage'],'collect:name')
            for text in ['PIN only basket','Bamboo','skip','100','1','Basket']:
                state=client.post(self.base+'/api/chat',json={'message':text}).json()
            self.assertEqual(state['stage'],'photo')
            image=Image.new('RGB',(600,600),'white');draw=ImageDraw.Draw(image)
            for y in range(0,600,20):draw.line((0,y,600,y),fill='black',width=5)
            raw=io.BytesIO();image.save(raw,'PNG')
            result=client.post(self.base+'/api/photo',json={'image':base64.b64encode(raw.getvalue()).decode()},timeout=10)
            self.assertEqual(result.status_code,200)
            for text in ['200','yes','yes']:
                state=client.post(self.base+'/api/chat',json={'message':text}).json()
            self.assertEqual(state['stage'],'chat')
            published=client.get(self.base+'/api/history').json()['listings']
            self.assertEqual(len(published),1)
            store=client.get(self.base+'/marketplace',params={'q':published[0]['id']})
            self.assertIn('PIN only basket',store.text)

            with sqlite3.connect(Path(self.tmp.name)/'saati.db') as db:
                self.assertEqual(db.execute('SELECT count(*) FROM access_attempts').fetchone()[0],before)
            session=client.cookies.get('saati')
            with sqlite3.connect(Path(self.tmp.name)/'saati.db') as db:
                grant=db.execute('SELECT expires FROM access_login_grants WHERE session=?',(session,)).fetchone()[0]
                login=db.execute('SELECT expires FROM logins WHERE session=?',(session,)).fetchone()[0]
                self.assertEqual(grant,login,'PIN continuation must not extend login expiry')
            client.post(self.base+'/api/account/logout',json={})
            self.assertEqual(client.get(self.base+'/api/state').status_code,401)
            self.assertEqual(client.post(self.base+'/api/access/continue',json={}).status_code,401)
            with requests.Session() as returning:
                self.assertEqual(returning.post(self.base+'/api/account/pin',json={'kind':'login','number':number,'pin':'0472'}).status_code,200)
                self.assertTrue(returning.get(self.base+'/api/access').json()['verified'])
                self.assertEqual(returning.post(self.base+'/api/access/continue',json={}).status_code,200)

    def test_pin_only_requires_authenticated_session_and_respects_pin_lockout(self):
        with requests.Session() as client:
            for _ in range(2):self.assertEqual(client.post(self.base+'/api/access/continue',json={}).status_code,401)
            signup=client.post(self.base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'}).json()
            number=signup['account_number'];client.post(self.base+'/api/account/logout',json={})
            for trial in range(3):
                response=client.post(self.base+'/api/account/pin',json={'kind':'login','number':number,'pin':'9999'})
                self.assertEqual(response.status_code,429 if trial==2 else 401)
                self.assertEqual(client.post(self.base+'/api/access/continue',json={}).status_code,401)
            self.assertEqual(client.post(self.base+'/api/account/pin',json={'kind':'login','number':number,'pin':'0472'}).status_code,429)

    def test_optional_code_lockout_does_not_block_pin_only(self):
        with self.passkey_client() as client:
            challenge=client.post(self.base+'/api/access/start',json={}).json()
            wrong='0000' if challenge['code']!='0000' else '1111'
            for _ in range(3):
                result=client.post(self.base+'/api/access/verify',json={'challenge_id':challenge['challenge_id'],'transcript':wrong,'request_id':secrets.token_hex(16)}).json()
            self.assertTrue(result['locked']);self.assertEqual(client.get(self.base+'/api/state').status_code,403)
            continued=client.post(self.base+'/api/access/continue',json={}).json()
            self.assertTrue(continued['verified']);self.assertEqual(continued['access_method'],'pin_only')
            self.assertEqual(client.get(self.base+'/api/state').status_code,200)
            self.assertEqual(client.get(self.base+'/api/access').json()['attempts_remaining'],0,'optional voice attempt counter is retained')

    def test_pin_only_expiry_and_cross_site_requests_cannot_grant_access(self):
        with self.passkey_client() as client:
            denied=client.post(self.base+'/api/access/continue',json={},headers={'Origin':'https://example.invalid','Sec-Fetch-Site':'cross-site'})
            self.assertEqual(denied.status_code,403)
            self.assertFalse(client.get(self.base+'/api/access').json()['verified'])
            self.assertTrue(client.post(self.base+'/api/access/continue',json={}).json()['verified'])
            with sqlite3.connect(Path(self.tmp.name)/'saati.db') as db:
                db.execute('UPDATE logins SET expires=0 WHERE session=?',(client.cookies.get('saati'),))
            self.assertEqual(client.get(self.base+'/api/state').status_code,401)
            self.assertEqual(client.post(self.base+'/api/access/continue',json={}).status_code,401)

    def test_pin_and_device_voice_are_independent_paths_to_same_account(self):
        with requests.Session() as client:
            signup=client.post(self.base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'}).json()
            number=signup['account_number'];session=client.cookies.get('saati')
            self.assertEqual(client.get(self.base+'/api/state').status_code,200)
            client.post(self.base+'/api/chat',json={'message':'sell a new product'})
            original=client.post(self.base+'/api/chat',json={'message':'Linked basket'}).json()['product']
            options=client.post(self.base+'/api/account/options',json={'kind':'add'}).json()
            self.assertEqual(options['authenticatorSelection']['authenticatorAttachment'],'platform')
            device=TestAuthenticator()
            added=client.post(self.base+'/api/account/finish',json={'kind':'add','credential':device.register(options,self.base)})
            self.assertEqual(added.status_code,200,added.text)
            self.assertEqual(client.cookies.get('saati'),session,'passkey setup must preserve the current account session')
            self.assertFalse(added.json()['voice_signin_enabled'])
            self.assertEqual(client.get(self.base+'/api/state').json()['product'],original)
            client.post(self.base+'/api/account/logout',json={})
            # No application PIN is submitted on this sign-in path.
            options=client.post(self.base+'/api/account/options',json={'kind':'login'}).json()
            result=client.post(self.base+'/api/account/finish',json={'kind':'login','entry_path':'voice_device','credential':device.authenticate(options,self.base)})
            self.assertEqual(result.status_code,200,result.text);self.assertEqual(result.json()['account_number'],number)
            self.assertEqual(result.json()['entry_path'],'voice_device')
            self.assertEqual(client.get(self.base+'/api/state').status_code,403,'device voice path waits for spoken-code completion')
            challenge=client.post(self.base+'/api/access/start',json={}).json()
            done=client.post(self.base+'/api/access/verify',json={'challenge_id':challenge['challenge_id'],'transcript':challenge['code'],'request_id':secrets.token_hex(16)})
            self.assertTrue(done.json()['verified']);self.assertEqual(client.get(self.base+'/api/state').json()['product'],original)
            client.post(self.base+'/api/account/logout',json={})
            # PIN sign-in to the same account remains an independent alternative.
            result=client.post(self.base+'/api/account/pin',json={'kind':'login','number':number,'pin':'0472'})
            self.assertEqual(result.status_code,200);self.assertEqual(client.get(self.base+'/api/state').json()['product'],original)

    def test_voice_device_label_or_bad_passkey_cannot_authenticate(self):
        with requests.Session() as client:
            result=client.post(self.base+'/api/account/finish',json={'kind':'login','entry_path':'voice_device','credential':{}})
            self.assertEqual(result.status_code,400)
            self.assertEqual(client.get(self.base+'/api/state').status_code,401)
            self.assertEqual(client.post(self.base+'/api/access/verify',json={'transcript':'1234'}).status_code,401)
            self.assertEqual(client.post(self.base+'/api/account/options',json={'kind':'add'}).status_code,401)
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

    def test_journey_assets_are_public_but_completion_is_account_scoped(self):
        for asset in ['/journey.js','/journey.css']:
            response=requests.get(self.base+asset,timeout=5)
            self.assertEqual(response.status_code,200)
            self.assertNotIn('text/html',response.headers['Content-Type'])
        page=requests.get(self.base,timeout=5).text
        self.assertIn('id="productJourney"',page)
        self.assertNotIn('data-published-id=',page)
        self.assertEqual(requests.get(self.base+'/listing/'+'a'*32,timeout=5).status_code,401)

    def test_task_view_is_saved_separately_from_product_draft(self):
        with self.verified_client() as client:
            def send(text):
                r=client.post(self.base+'/api/chat',json={'message':text},timeout=10)
                self.assertEqual(r.status_code,200);return r.json()
            send('sell a new product');draft=send('Bamboo basket')['product']
            for message,task in [('other questions','questions'),('check product stats','records'),('raw material prices','materials')]:
                state=send(message);self.assertEqual(state['active_task'],task)
                restored=client.get(self.base+'/api/state').json()
                self.assertEqual(restored['active_task'],task);self.assertEqual(restored['product'],draft)
            state=send('continue my product');self.assertEqual(state['active_task'],'product');self.assertEqual(state['product'],draft)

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
            saved=state['product'].copy()
            state=post('/api/chat',{'message':'other questions'})
            state=post('/api/chat',{'message':'yes','voice':True,'expected_revision':state['revision'],'expected_stage':state['stage']})
            self.assertEqual(state['stage'],'final_confirm');self.assertEqual(state['product'],saved);self.assertFalse(state['approval_voice'])
            self.assertEqual(client.get(self.base+'/api/history').json()['listings'],[])
            state=post('/api/chat',{'message':'continue my product'});self.assertTrue(state['approval_voice'])
            state=post('/api/chat',{'message':'yes','artisan':'Asha'});self.assertEqual(state['stage'],'chat')
            history=client.get(self.base+'/api/history').json();self.assertEqual(len(history['listings']),1);self.assertEqual(history['sales'],[])
            url=history['listings'][0]['url'];self.assertIn('Bamboo basket',client.get(self.base+url).text)
            listing=history['listings'][0];self.assertIn('data-published-id="'+listing['id']+'"',client.get(self.base+url).text);store_url='/marketplace/product/'+listing['id']
            self.assertEqual(listing['marketplace_url'],store_url)
            for query in ['Bamboo basket',listing['id']]:
                market=client.get(self.base+'/marketplace',params={'q':query})
                self.assertEqual(market.status_code,200);self.assertIn(listing['id'],market.text);self.assertIn('Your published listing',market.text)
            product=client.get(self.base+store_url);self.assertEqual(product.status_code,200);self.assertIn('Bamboo basket',product.text)
            self.assertIn('/photo/'+listing['product']['photo'],product.text)
            with self.verified_client() as another:
                self.assertNotIn(listing['id'],another.get(self.base+'/marketplace').text)
                self.assertEqual(another.get(self.base+store_url).status_code,404)
            self.assertNotIn(listing['id'],requests.get(self.base+'/marketplace').text)
            self.assertEqual(requests.get(self.base+store_url).status_code,404)

            self.assertEqual(requests.get(self.base+url).status_code,401)
            self.assertEqual(state['navigate'],url)
            page=client.get(self.base+url).text
            for label in ['Test Amazon connection','Made by Asha','Sample not tested','Buy Now','Add to Cart','Product details']:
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
