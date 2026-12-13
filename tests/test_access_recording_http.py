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
