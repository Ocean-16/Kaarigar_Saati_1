"""Real HTTP/session/attempt handling with a stubbed recognizer (no model calls)."""
from contextlib import ExitStack
import importlib
import os
import secrets
import tempfile
import threading
import unittest
from unittest.mock import patch
from http.server import ThreadingHTTPServer
import requests
from passkey_fixture import register_client,login_client

class RecordedCodeHTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.stack=ExitStack();cls.folder=cls.stack.enter_context(tempfile.TemporaryDirectory())
        cls.stack.enter_context(patch.dict(os.environ,{'SAATI_DATA_DIR':cls.folder,'LYZR_API_KEY':'','LYZR_AGENT_ID':'','SERPER_API_KEY':'','TAVILY_API_KEY':''}))
        cls.stack.enter_context(patch('caption_service.describe',return_value={'status':'unavailable','text':'','needs_review':True,'language':'en-IN'}))
        cls.app=importlib.import_module('app')
        from pathlib import Path
        cls.stack.enter_context(patch.object(cls.app,'DB',Path(cls.folder)/'test.db'))
        cls.app.init_db()
        cls.server=ThreadingHTTPServer(('127.0.0.1',0),cls.app.Handler)
        cls.base='http://localhost:'+str(cls.server.server_port)
        cls.stack.enter_context(patch.dict(os.environ,{'SAATI_ORIGIN':cls.base}))
        cls.stack.enter_context(patch.object(cls.app.Handler,'log_message'))
        cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True);cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown();cls.server.server_close();cls.thread.join(timeout=5);cls.stack.close()

    def client(self):
        client=requests.Session();self.addCleanup(client.close)
        register_client(client,self.base)
        challenge=client.post(self.base+'/api/access/start',json={}).json()
        return client,challenge

    def submit(self,client,challenge,request_id=None,locale='en-IN'):
        return client.post(self.base+'/api/access/recording',json={
            'challenge_id':challenge['challenge_id'],'request_id':request_id or secrets.token_hex(16),
            'recording':'fixture-recognizer-input','language':locale},timeout=10)

    def test_success_on_each_trial_all_languages_and_no_early_access(self):
        for locale in ('en-IN','hi-IN','as-IN','te-IN'):
            for success_at in (1,2,3):
                with self.subTest(locale=locale,success_at=success_at):
                    client,challenge=self.client();correct=challenge['code'];wrong='9999' if correct!='9999' else '0000'
                    with patch('recognition_service.transcribe',side_effect=[wrong]*(success_at-1)+[correct]) as recognizer:
                        for trial in range(1,success_at+1):
                            response=self.submit(client,challenge,locale=locale)
                            self.assertEqual(response.status_code,200,response.text);result=response.json()
                            self.assertEqual(result['verified'],trial==success_at)
                            self.assertEqual(client.get(self.base+'/api/state').status_code,200 if trial==success_at else 403)
                            if trial<success_at:
                                self.assertEqual(result['attempts_remaining'],3-trial)
                                self.assertEqual(client.post(self.base+'/api/access/start',json={}).json()['attempts_remaining'],3-trial)
                        self.assertEqual(recognizer.call_count,success_at)

    def test_three_failures_lock_out_fourth_attempt_and_new_login(self):
        client,challenge=self.client();wrong='9999' if challenge['code']!='9999' else '0000'
        with patch('recognition_service.transcribe',return_value=wrong) as recognizer:
            for trial in range(1,4):
                result=self.submit(client,challenge).json()
                self.assertEqual(result['attempts_remaining'],3-trial)
                self.assertEqual(result['locked'],trial==3)
            fourth=self.submit(client,challenge).json()
            self.assertTrue(fourth['locked']);self.assertFalse(fourth['verified'])
            self.assertEqual(recognizer.call_count,3,'locked account must not run recognition')
        with requests.Session() as second:
            login_client(second,self.base,client.authenticator)
            self.assertTrue(second.post(self.base+'/api/access/start',json={}).json()['locked'])
            self.assertEqual(second.get(self.base+'/api/state').status_code,403)

    def test_rejected_clip_and_service_error_preserve_all_trials(self):
        client,challenge=self.client()
        for error,status in [(ValueError('Invalid fixture audio'),422),(RuntimeError('Model busy'),503)]:
            with patch('recognition_service.transcribe',side_effect=error):
                self.assertEqual(self.submit(client,challenge).status_code,status)
            self.assertEqual(client.get(self.base+'/api/access').json()['attempts_remaining'],3)
        with patch('recognition_service.transcribe',return_value=challenge['code']):
            self.assertTrue(self.submit(client,challenge).json()['verified'])

    def test_empty_recognition_never_locks_out_or_grants_access(self):
        client,challenge=self.client()
        with patch('recognition_service.transcribe',return_value=''):
            for _ in range(3):
                response=self.submit(client,challenge,locale='hi-IN')
                self.assertEqual(response.status_code,422)
                self.assertEqual(response.json()['reason'],'no_speech')
                self.assertEqual(client.get(self.base+'/api/access').json()['attempts_remaining'],3)
                self.assertEqual(client.get(self.base+'/api/state').status_code,403)
        with patch('recognition_service.transcribe',return_value=challenge['code']):
            self.assertTrue(self.submit(client,challenge,locale='hi-IN').json()['verified'])

    def test_duplicate_recorded_submission_does_not_repeat_recognition_or_trial(self):
        client,challenge=self.client();request_id=secrets.token_hex(16)
        wrong='9999' if challenge['code']!='9999' else '0000'
        with patch('recognition_service.transcribe',return_value=wrong) as recognizer:
            first=self.submit(client,challenge,request_id).json()
            retry=self.submit(client,challenge,request_id).json()
            self.assertEqual(first['attempts_remaining'],2);self.assertEqual(retry['attempts_remaining'],2)
            self.assertEqual(recognizer.call_count,1)

    def verified(self):
        client,challenge=self.client()
        result=client.post(self.base+'/api/access/verify',json={'challenge_id':challenge['challenge_id'],
            'request_id':secrets.token_hex(16),'transcript':challenge['code']}).json()
        self.assertTrue(result['verified']);return client

    def recorded_message(self,client,**updates):
        payload={'recording':'ordinary-sentence-fixture','language':'en-IN','expected_revision':0,'expected_stage':'chat'}
        payload.update(updates)
        return client.post(self.base+'/api/transcribe',json=payload,timeout=10)

    def test_conversation_transcription_requires_account_and_spoken_check(self):
        with patch('recognition_service.transcribe_message') as recognizer:
            with requests.Session() as anonymous:self.assertEqual(self.recorded_message(anonymous).status_code,401)
            client,_=self.client();self.assertEqual(self.recorded_message(client).status_code,403)
            recognizer.assert_not_called()

    def test_conversation_transcribes_without_mutation_then_uses_existing_chat(self):
        phrases={'en-IN':'sell a new product','hi-IN':'नया सामान बेचना है',
                 'as-IN':'নতুন সামগ্ৰী বিক্ৰী কৰিব বিচাৰোঁ','te-IN':'కొత్త వస్తువు అమ్మాలి'}
        for locale,text in phrases.items():
            with self.subTest(locale=locale):
                client=self.verified()
                with patch('recognition_service.transcribe_message',return_value=text) as recognizer:
                    response=self.recorded_message(client,language=locale)
                self.assertEqual(response.status_code,200,response.text)
                self.assertEqual(response.json()['text'],text)
                recognizer.assert_called_once_with('ordinary-sentence-fixture',locale)
                state=client.get(self.base+'/api/state').json()
                self.assertEqual(state['revision'],0);self.assertEqual(state['history'],[])
                reply=client.post(self.base+'/api/chat',json={'message':response.json()['text'],'voice':True,
                    'language':locale,'expected_revision':0,'expected_stage':'chat'}).json()
                self.assertEqual(reply['stage'],'collect:name');self.assertEqual(reply['revision'],1)
                self.assertEqual(reply['speech_language'],locale)

    def test_order_transcription_is_tied_to_owned_order_not_chat_draft(self):
        client = self.verified()
        other = self.verified()
        order = next(o for o in client.get(self.base+'/api/orders').json()['examples']
                     if o['status']=='New')
        context = {'order_id':order['id'], 'expected_status':'New',
                   'expected_revision':999, 'expected_stage':'stale'}
        with patch('recognition_service.transcribe_order_status', return_value='Order is packed') as recognizer:
            self.assertEqual(self.recorded_message(other, **context).status_code, 404)
            self.assertEqual(self.recorded_message(client, **dict(context, expected_status='Packed')).status_code, 409)
            response = self.recorded_message(client, **context)
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()['text'], 'Order is packed')
            recognizer.assert_called_once_with('ordinary-sentence-fixture', 'en-IN')
        before = client.get(self.base+'/api/orders').json()['examples']
        self.assertEqual(next(o for o in before if o['id']==order['id'])['status'], 'New')
        updated = client.post(self.base+'/api/orders/status', json={'id':order['id'],'status':'Packed'})
        self.assertEqual(updated.json()['order']['status'], 'Packed')
        with patch('recognition_service.transcribe_order_status') as recognizer:
            self.assertEqual(self.recorded_message(client, **context).status_code, 409)
            recognizer.assert_not_called()

    def test_conversation_rejects_stale_or_unsupported_recordings_before_inference(self):
        client=self.verified()
        with patch('recognition_service.transcribe_message') as recognizer:
            for updates in ({'expected_revision':1},{'expected_revision':True},{'expected_stage':'final_confirm'}):
                self.assertEqual(self.recorded_message(client,**updates).status_code,409)
            self.assertEqual(self.recorded_message(client,language='unsupported').status_code,422)
            recognizer.assert_not_called()

    def test_conversation_discards_late_transcript_after_state_change_or_logout(self):
        client=self.verified();session=client.cookies.get('saati')
        with self.app.connect() as db:actor=self.app.accounts.account(db,session)['id']
        def change_state(*_):
            with self.app.LOCK,self.app.connect() as db:
                state=self.app.get_state(db,actor);state['revision']=1;self.app.store(db,actor,state)
            return 'An old recorded message'
        with patch('recognition_service.transcribe_message',side_effect=change_state):
            self.assertEqual(self.recorded_message(client).status_code,409)
        def logout(*_):
            with self.app.connect() as db:self.app.accounts.logout(db,session)
            return 'A late private message'
        with patch('recognition_service.transcribe_message',side_effect=logout):
            self.assertEqual(self.recorded_message(client,expected_revision=1).status_code,403)

    def test_conversation_silence_and_processing_errors_never_change_chat(self):
        client=self.verified()
        with patch('recognition_service.transcribe_message',return_value=''):
            result=self.recorded_message(client);self.assertEqual(result.status_code,422)
            self.assertEqual(result.json()['reason'],'no_speech')
        with patch('recognition_service.transcribe_message',side_effect=RuntimeError('Unavailable')):
            self.assertEqual(self.recorded_message(client).status_code,503)
        self.assertEqual(client.get(self.base+'/api/state').json()['history'],[])

    def photo_client(self):
        client=self.verified()
        for text in ('sell a product','Bamboo basket','Bamboo','Handwoven','100','2','Basket'):
            response=client.post(self.base+'/api/chat',json={'message':text})
            self.assertEqual(response.status_code,200,response.text)
        self.assertEqual(response.json()['stage'],'photo')
        return client,response.json()

    def photo_post(self,client,action,state,**updates):
        payload={'expected_revision':state['revision'],'language':state.get('language','en-IN')}
        payload.update(updates)
        return client.post(self.base+'/api/photo/'+action,json=payload,timeout=15)

    def test_photo_review_then_approval_and_private_downloads_without_llm_calls(self):
        from test_product_images import fixture
        encoded,mask=fixture();client,state=self.photo_client()
        with patch('product_images.background_mask',return_value=mask),patch('lyzr.Lyzr.chat') as chat,patch('lyzr.Lyzr.image_asset') as assets,patch('engine.research',return_value={'status':'unconfigured','items':[]}) as search:
            for locale in ('en-IN','hi-IN','as-IN','te-IN'):
                # Replacing the pending preview must delete the previous files.
                old=state.get('photo_preview')
                response=self.photo_post(client,'prepare',state,image=encoded,language=locale)
                self.assertEqual(response.status_code,200,response.text);state=response.json()
                self.assertEqual(state['stage'],'photo');self.assertNotIn('photo',state['product'])
                bundle=state['photo_preview'];self.assertFalse(bundle['new_angle_generated'])
                self.assertEqual(state['speech_language'],locale)
                self.assertIn('photo_preview',state)
                for name in bundle['files'].values():self.assertEqual(client.get(self.base+'/photo/'+name).status_code,200)
                if old:
                    for name in old['files'].values():self.assertFalse((self.app.UPLOADS/name).exists())
                search.assert_not_called();chat.assert_not_called();assets.assert_not_called()
            other=self.verified()
            self.assertEqual(other.get(self.base+'/photo/'+bundle['files']['main']).status_code,404)
            bad=self.photo_post(client,'approve',state,preview_id='old-preview')
            self.assertEqual(bad.status_code,409);search.assert_not_called()
            response=self.photo_post(client,'approve',state,preview_id=bundle['id'],selection='main')
            self.assertEqual(response.status_code,200,response.text);approved=response.json()
            self.assertEqual(approved['stage'],'price');self.assertIsNone(approved['photo_preview'])
            self.assertEqual(approved['product']['photo'],bundle['files']['main'])
            self.assertEqual(len(approved['product']['photos']),3)
            self.assertEqual(search.call_count,1);chat.assert_not_called();assets.assert_not_called()
            retry=self.photo_post(client,'approve',state,preview_id=bundle['id'])
            self.assertEqual(retry.status_code,409);self.assertEqual(search.call_count,1)

    def test_photo_retake_quality_failure_and_keep_original(self):
        from test_product_images import fixture
        from product_images import PhotoQualityError
        encoded,mask=fixture();client,state=self.photo_client()
        with patch('product_images.background_mask',return_value=mask):
            state=self.photo_post(client,'prepare',state,image=encoded).json()
        bundle=state['photo_preview']
        with patch('product_images.prepare',side_effect=PhotoQualityError('bad','unclear')):
            response=self.photo_post(client,'prepare',state,image=encoded,language='hi-IN')
            self.assertEqual(response.status_code,422);self.assertTrue(response.json()['retake_required'])
            self.assertIn('फोटो',response.json()['error'])
        self.assertEqual(client.get(self.base+'/api/state').json()['photo_preview']['id'],bundle['id'])
        state=self.photo_post(client,'reject',state,preview_id=bundle['id']).json()
        self.assertIsNone(state['photo_preview']);self.assertEqual(state['stage'],'photo')
        for name in bundle['files'].values():self.assertFalse((self.app.UPLOADS/name).exists())
        with patch('product_images.background_mask',return_value=mask):state=self.photo_post(client,'prepare',state,image=encoded).json()
        bundle=state['photo_preview']
        with patch('engine.research',return_value={'status':'unconfigured','items':[]}):
            state=self.photo_post(client,'approve',state,preview_id=bundle['id'],selection='original').json()
        self.assertEqual(state['product']['photo'],bundle['files']['original'])
        self.assertEqual([v['kind'] for v in state['product']['photos']],['original'])

    def test_photo_border_contact_returns_reviewable_preview_and_can_be_approved(self):
        from test_product_images import fixture
        from PIL import Image,ImageDraw
        import photo_workflow
        encoded,mask=fixture();client,state=self.photo_client()
        edge=Image.new('L',mask.size,0);ImageDraw.Draw(edge).rectangle((0,50,400,900),fill=255)
        with patch('product_images.background_mask',return_value=edge):
            response=self.photo_post(client,'prepare',state,image=encoded,language='hi-IN')
        self.assertEqual(response.status_code,200,response.text);state=response.json()
        self.assertEqual(state['stage'],'photo')
        self.assertIn('check_framing',state['photo_preview']['warnings'])
        self.assertIn(photo_workflow.words('hi-IN')['check_framing'],state['reply'])
        with patch('engine.research',return_value={'status':'unconfigured','items':[]}):
            response=self.photo_post(client,'approve',state,preview_id=state['photo_preview']['id'],selection='main')
        self.assertEqual(response.status_code,200,response.text)
        self.assertEqual(response.json()['stage'],'price')

    def test_caption_is_reviewable_and_generic_names_or_gallery_labels_are_not_saved(self):
        from test_product_images import fixture
        encoded,mask=fixture();client,state=self.photo_client()
        caption={'status':'suggested','text':'A blue bottle with a black strap.','language':'en-IN','needs_review':True}
        with patch('product_images.background_mask',return_value=mask),patch('caption_service.describe',return_value=caption):
            response=self.photo_post(client,'prepare',state,image=encoded)
        self.assertEqual(response.status_code,200,response.text);state=response.json()
        self.assertEqual(state['photo_preview']['visual_description'],caption)
        self.assertNotIn('description',state['product'],'suggestion is not approved product data yet')
        for details in ({'name':'मुझे नया सामान बेचना है','description':caption['text']},{'name':'Blue bottle','description':'Same photo, tilted presentation'}):
            response=self.photo_post(client,'approve',state,preview_id=state['photo_preview']['id'],details=details)
            self.assertEqual(response.status_code,422,response.text)
            self.assertEqual(response.json()['reason'],'invalid_details')
            self.assertEqual(client.get(self.base+'/api/state').json()['revision'],state['revision'])
        with patch('engine.research',return_value={'status':'unconfigured','items':[]}),patch('lyzr.Lyzr.chat') as ai:
            response=self.photo_post(client,'approve',state,preview_id=state['photo_preview']['id'],details={'name':'Blue bottle','description':'A blue bottle with a silver-coloured cap and black strap.','price':1})
        self.assertEqual(response.status_code,200,response.text);product=response.json()['product']
        self.assertEqual(product['name'],'Blue bottle');self.assertIn('silver-coloured cap',product['description'])
        self.assertNotIn('price',product,'photo approval cannot approve a price');ai.assert_not_called()

    def test_photo_stale_pending_result_is_discarded_and_cancel_cleans_preview(self):
        from test_product_images import fixture
        import product_images
        encoded,mask=fixture();client,state=self.photo_client();session=client.cookies.get('saati')
        with self.app.connect() as db:actor=self.app.accounts.account(db,session)['id']
        generated=[]
        def change_during_preparation(*args):
            bundle=product_images.prepare(*args,mask_function=lambda _:mask);generated.append(bundle)
            with self.app.LOCK,self.app.connect() as db:
                current=self.app.get_state(db,actor);current['revision']+=1;self.app.store(db,actor,current)
            return bundle
        real_prepare=product_images.prepare
        def late(encoded,folder):
            with patch('product_images.prepare',real_prepare):return change_during_preparation(encoded,folder)
        with patch('product_images.prepare',side_effect=late):
            response=self.photo_post(client,'prepare',state,image=encoded)
        self.assertEqual(response.status_code,409,response.text)
        for name in generated[0]['files'].values():self.assertFalse((self.app.UPLOADS/name).exists())
        state=client.get(self.base+'/api/state').json()
        with patch('product_images.background_mask',return_value=mask):state=self.photo_post(client,'prepare',state,image=encoded).json()
        bundle=state['photo_preview']
        response=client.post(self.base+'/api/chat',json={'message':'cancel','expected_revision':state['revision']})
        self.assertEqual(response.status_code,200,response.text)
        self.assertIsNone(response.json()['photo_preview'])
        for name in bundle['files'].values():self.assertFalse((self.app.UPLOADS/name).exists())
