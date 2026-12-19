"""Exercise the photo and listing handlers without starting a server."""
import base64
import io
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from PIL import Image,ImageDraw
import app
from enhance import enhance,MODEL


class PhotoChoices(unittest.TestCase):
    def setUp(self):
        work=TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root=Path(work.name)
        for override in (patch.object(app,'DB',self.root/'test.db'),
                         patch.object(app,'UPLOADS',self.root),
                         patch.object(app.accounts,'account',return_value={'id':'a'*64}),
                         patch.object(app.Handler,'has_access',return_value=True),
                         patch.dict(os.environ,{'SAATI_DATA_DIR':str(self.root),'LYZR_MAX_REQUESTS_PER_DAY':'20','SERPER_API_KEY':'','GEMINI_API_KEY':'','LYZR_API_KEY':'','SAATI_DISABLE_AMAZON':'1','MARKETPLACE_MODE':'demo'}),
                         patch('engine.check_photo',return_value=('match','a pot'))):
            override.start()
            self.addCleanup(override.stop)
        app.init_db()
        self.sid='a'*64
        state=app.initial()
        state.update(stage='photo',product=dict(name='Pot',material='Clay',category='Pottery',quantity=2,cost=60,story=''))
        with app.connect() as db:
            app.store(db,self.sid,state)
        self.image=Image.new('RGB',(640,480),'#abcae8')
        ImageDraw.Draw(self.image).ellipse((175,70,465,420),fill='#984333')
        buf=io.BytesIO()
        self.image.save(buf,'PNG')
        self.raw=base64.b64encode(buf.getvalue()).decode()

    def post(self,endpoint,code=200,**body):
        data=json.dumps(body).encode()
        h=app.Handler.__new__(app.Handler)
        h.path='/api/'+endpoint
        h.headers={'Host':app.urlparse(app.accounts.origin()).netloc,'Cookie':'saati='+self.sid,'Content-Length':str(len(data))}
        h.rfile=io.BytesIO(data)
        result=[]
        h.send=lambda status,payload:result.append((status,payload))
        h.do_POST()
        status,reply=result[0]
        self.assertEqual(status,code)
        return reply

    def test_approved_preview_is_listing_photo(self):
        preview=self.post('enhance',image=self.raw,expected_revision=0)
        self.assertFalse(list(self.root.glob('*.jpg')))
        self.assertFalse(preview['blurred'])
        self.post('photo',400,image=self.raw,enhanced_digest='wrong')
        state=self.post('photo',image=self.raw,enhanced_digest=preview['digest'],expected_revision=0)
        self.assertEqual(state['stage'],'price')
        self.assertFalse(state['used_ai'])
        name=state['product']['photo']
        self.assertEqual((self.root/name).read_bytes(),base64.b64decode(preview['enhanced']))
        self.post('enhance',400,image=self.raw)
        for text in ['120','yes','yes']:
            state=self.post('chat',message=text)
        with app.connect() as db:
            listings,_=app.records(db,self.sid)
        self.assertEqual(listings[0]['url'],state['navigate'])
        self.assertIn('/photo/'+name,app.preview(listings[0]))

    def test_original_and_no_model(self):
        with patch('enhance.MODEL',self.root/'missing'):
            _,white=enhance(self.image)
            self.assertFalse(white)
        result=self.post('photo',image=self.raw)
        with Image.open(self.root/result['product']['photo']) as im:
            self.assertLess(im.getpixel((0,0))[0],200)

    def test_enhanced_mismatch_does_not_store_photo(self):
        preview=self.post('enhance',image=self.raw)
        with patch('engine.check_photo',return_value=('mismatch','a toy')):
            result=self.post('photo',image=self.raw,enhanced_digest=preview['digest'])
        self.assertEqual(result['stage'],'photo')
        self.assertIsNone(result['market'])
        self.assertFalse(list(self.root.glob('*.jpg')))

    def test_bad_lighting_stops_before_enhancement_and_market(self):
        buf=io.BytesIO()
        Image.new('RGB',(600,400),'white').save(buf,'JPEG')
        raw=base64.b64encode(buf.getvalue()).decode()
        with patch('app.enhance') as edits,patch('engine.research') as market,patch('engine.check_photo') as match:
            preview=self.post('enhance',image=raw)
            self.assertTrue(preview['retake'])
            self.assertIn('too bright',preview['tip'])
            response=self.post('photo',image=raw)
            self.assertEqual(response['stage'],'photo')
            self.assertEqual(response['reply'],preview['tip'])
            edits.assert_not_called()
            market.assert_not_called()
            match.assert_not_called()
        self.assertFalse(list(self.root.glob('*.jpg')))

    def test_clear_uncertain_saree_is_enhanced(self):
        with app.connect() as db:
            state=app.get_state(db,self.sid)
            state['product'].update(name='Saree',category='Textile',material='Silk')
            app.store(db,self.sid,state)
        with patch('engine.check_photo',return_value=('uncertain',None)):
            preview=self.post('enhance',image=self.raw)
            self.assertTrue(preview['enhanced'])
            self.assertNotIn('verify_photo',preview)
            selected=self.post('photo',image=self.raw,enhanced_digest=preview['digest'])
            self.assertEqual(selected['stage'],'price')

    @patch.dict(os.environ,{'GEMINI_API_KEY':'fake'})
    @patch('vision_api.requests.post')
    def test_one_remote_analysis_uses_photo_and_reuses_edit(self,post):
        # setUp isolates all credentials, including when testing the paid path.
        plan={'background':'blur','subject':'consistent','detail':'sharpen','exposure':'keep','observation':'A red pot against a blue background.'}
        post.return_value.status_code=200
        post.return_value.json.return_value={'candidates':[{'content':{'parts':[{'text':json.dumps(plan)}]}}]}
        mask=Image.new('L',self.image.size)
        ImageDraw.Draw(mask).ellipse((175,70,465,420),fill=255)
        with patch('enhance.foreground',return_value=mask),patch('enhance.MODEL') as model:
            model.is_file.return_value=True
            result=self.post('enhance',image=self.raw,analyze_photo=True)
            self.assertEqual(result['analysis'],'gemini')
            self.assertTrue(result['blurred'])
            approved=self.post('photo',image=self.raw,enhanced_digest=result['digest'])
            self.assertIn(plan['observation'],approved['reply'])
        post.assert_called_once()
        payload=post.call_args.kwargs['json']['contents'][0]['parts']
        self.assertIn('Pot',payload[0]['text'])
        self.assertTrue(payload[1]['inlineData']['data'])
        self.assertNotIn('fake',post.call_args.args[0])

    @patch.dict(os.environ,{'GEMINI_API_KEY':'fake'})
    @patch('vision_api.requests.post')
    def test_local_choice_and_failure(self,post):
        result=self.post('enhance',image=self.raw,analyze_photo=False)
        post.assert_not_called()
        self.assertEqual(result['analysis'],'local')
        post.return_value.status_code=429
        result=self.post('enhance',image=self.raw,analyze_photo=True)
        self.assertEqual(result['analysis'],'fallback')
        self.assertTrue(result['enhanced'])

    def test_chat_is_automatic_and_contextual(self):
        with patch.dict(os.environ,{'LYZR_API_KEY':'fake','LYZR_AGENT_ID':'test'}),patch('lyzr.requests.post') as post:
            post.return_value.json.return_value={'response':{'intent':'chat','reply':'Pack the pot in a double box.'}}
            for question in ('How should I display my pot?', 'What about marketing?'):
                result=self.post('chat',message=question)
                self.assertTrue(result['used_ai'])
                self.assertEqual(result['stage'],'photo')
                self.assertEqual(result['reply'],'Pack the pot in a double box.')
            self.assertEqual(post.call_count,2)
            self.assertIn('How should I display my pot?',post.call_args.kwargs['json']['message'])

    def test_standalone_enhancer_is_independent_of_draft(self):
        with app.connect() as db:
            state=app.initial()
            app.store(db,self.sid,state)
        result=self.post('analyze',image=self.raw,canvas=True)
        self.assertEqual(result['analysis'],'local')
        self.assertGreater(result['brightness'],0)
        fallback=self.post('analyze',image=self.raw,canvas=False)
        with Image.open(io.BytesIO(base64.b64decode(fallback['enhanced']))) as image:
            self.assertEqual(image.size,self.image.size)
            self.assertEqual(image.format,'JPEG')
        with app.connect() as db:
            self.assertEqual(app.get_state(db,self.sid),state)
        self.assertFalse(list(self.root.glob('*.jpg')))
        self.post('analyze',400,image='bad')

    @patch.dict(os.environ,{'GEMINI_API_KEY':'fake'})
    @patch('vision_api.requests.post')
    def test_studio_returns_mask_for_distracting_background(self,post):
        post.return_value.status_code=200
        plan={'background':'blur','detail':'sharpen','exposure':'brighten','subject':'uncertain'}
        post.return_value.json.return_value={'candidates':[{'content':{'parts':[{'text':json.dumps(plan)}]}}]}
        mask=Image.new('L',self.image.size,0)
        ImageDraw.Draw(mask).ellipse((175,70,465,420),fill=255)
        with patch('enhance.foreground',return_value=mask),patch('enhance.MODEL') as model:
            model.is_file.return_value=True
            data=self.post('analyze',image=self.raw,canvas=True,analyze_photo=True)
        self.assertEqual(data['analysis'],'gemini')
        self.assertEqual(data['brightness'],1.12)
        with Image.open(io.BytesIO(base64.b64decode(data['mask']))) as image:
            self.assertEqual(image.getpixel((300,200))[1],255)
            self.assertEqual(image.getpixel((10,10))[1],0)
        post.assert_called_once()
