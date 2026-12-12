import unittest, subprocess, tempfile, os, socket, time, base64, io, sys
from pathlib import Path
import requests
from PIL import Image, ImageDraw

class HTTPFlow(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp=tempfile.TemporaryDirectory()
        with socket.socket() as sock:
            sock.bind(('127.0.0.1',0)); port=sock.getsockname()[1]
        cls.base=f'http://127.0.0.1:{port}'
        env={**os.environ,'SAATI_DATA_DIR':cls.tmp.name,'PORT':str(port),'LYZR_API_KEY':'','LYZR_AGENT_ID':'','SERPER_API_KEY':'','MARKETPLACE_MODE':'demo'}
        cls.proc=subprocess.Popen([sys.executable,'app.py'],cwd=Path(__file__).resolve().parents[1],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for _ in range(100):
            try:
                if requests.get(cls.base,timeout=.2).ok:return
            except requests.RequestException:pass
            time.sleep(.05)
        cls.proc.terminate();cls.proc.wait();cls.tmp.cleanup();raise RuntimeError('Server did not start')
    @classmethod
    def tearDownClass(cls):cls.proc.terminate();cls.proc.wait(timeout=5);cls.tmp.cleanup()
    def test_listing_navigation_during_draft(self):
        with requests.Session() as client:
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
    def test_complete_listing(self):
        with requests.Session() as client:
            def post(path,body):
                r=client.post(self.base+path,json=body,timeout=10);r.raise_for_status();return r.json()
            self.assertEqual(client.get(self.base+'/api/state').json()['stage'],'chat')
            for t in ['sell a product','Bamboo basket','Bamboo','skip','200','3','Basket']:
                state=post('/api/chat',{'message':t})
            self.assertEqual(state['stage'],'photo')
            im=Image.new('RGB',(600,600),'white');draw=ImageDraw.Draw(im)
            for n in range(0,600,20):draw.line((0,n,600,n),fill='black',width=5);draw.line((n,0,n,600),fill='black',width=5)
            f=io.BytesIO();im.save(f,'PNG')
            state=post('/api/photo',{'image':base64.b64encode(f.getvalue()).decode()});self.assertEqual(state['stage'],'price')
            self.assertEqual(client.get(self.base+'/photo/'+state['product']['photo']).status_code,200)
            for t in ['300','yes']:
                state=post('/api/chat',{'message':t});self.assertEqual(client.get(self.base+'/api/history').json()['listings'],[])
            self.assertEqual(state['stage'],'final_confirm')
            state=post('/api/chat',{'message':'yes'});self.assertEqual(state['stage'],'chat')
            history=client.get(self.base+'/api/history').json();self.assertEqual(len(history['listings']),1);self.assertEqual(history['sales'],[])
            url=history['listings'][0]['url'];self.assertIn('Bamboo basket',client.get(self.base+url).text)
            self.assertEqual(requests.get(self.base+url).status_code,404)
            self.assertEqual(post('/api/chat',{'message':'Open the product listing'})['navigate'],url)
            self.assertIn(url,client.get(self.base+'/listings').text)
            self.assertNotIn(url,requests.get(self.base+'/listings').text)
            self.assertEqual(client.get(self.base+'/api/state').json()['stage'],'chat')
    def test_voice_two_separate_confirmations_and_stale_rejection(self):
        with requests.Session() as client:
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
        with requests.Session() as client:
            client.get(self.base+'/api/state')
            r=client.post(self.base+'/api/chat',json={'message':'yes','voice':True,'expected_stage':'chat'})
            self.assertEqual(r.status_code,409)
