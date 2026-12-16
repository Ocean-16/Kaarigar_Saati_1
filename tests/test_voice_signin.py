"""Voice-only HTTP contract with stubbed speech/voice scores, not an accuracy evaluation."""
import base64,importlib,secrets,tempfile,threading,time,unittest,os
from pathlib import Path
from contextlib import ExitStack
from unittest.mock import patch
from http.server import ThreadingHTTPServer
import requests
from voice_research.authenticity.speaker import SpeakerProfile,ConsentRecord
import voice_signin,speaker_service

class VoiceOnlyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.stack=ExitStack();cls.folder=cls.stack.enter_context(tempfile.TemporaryDirectory())
        cls.stack.enter_context(patch.dict(os.environ,{'SAATI_DATA_DIR':cls.folder,'LYZR_API_KEY':'','LYZR_AGENT_ID':'','SERPER_API_KEY':'','TAVILY_API_KEY':'','VOICE_SIGNIN_THRESHOLD':'0.60'}))
        cls.app=importlib.import_module('app')
        for attr,value in [('DATA',Path(cls.folder)),('DB',Path(cls.folder)/'saati.db')]:cls.stack.enter_context(patch.object(cls.app,attr,value))
        cls.app.init_db();cls.server=ThreadingHTTPServer(('127.0.0.1',0),cls.app.Handler)
        cls.base='http://localhost:'+str(cls.server.server_port)
        cls.stack.enter_context(patch.dict(os.environ,{'SAATI_ORIGIN':cls.base}))
        cls.stack.enter_context(patch.object(cls.app.Handler,'log_message'))
        cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True);cls.thread.start()
    @classmethod
    def tearDownClass(cls):cls.server.shutdown();cls.server.server_close();cls.thread.join(5);cls.stack.close()
    def enrolled(self,notice=voice_signin.NOTICE):
        c=requests.Session();self.addCleanup(c.close)
        signup=c.post(self.base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'});self.assertEqual(signup.status_code,200)
        number=signup.json()['account_number']
        with self.app.connect() as db:owner=db.execute('SELECT account FROM pin_accounts WHERE number=?',(number,)).fetchone()['account']
        now=time.time();profile=SpeakerProfile(secrets.token_hex(16),owner,'fixture',tuple([.1]*256),ConsentRecord(owner,'fixture',now,now+3600,notice),now,now+3600,3)
        with patch('speaker_service.enroll',return_value=profile):
            r=c.post(self.base+'/api/speaker/enroll',json={'consent':True,'notice':notice,'recordings':['1','2','3']})
        self.assertEqual(r.status_code,200,r.text);c.post(self.base+'/api/account/logout',json={});return c,number,owner
    def start(self,c,number):
        r=c.post(self.base+'/api/voice-login/start',json={'account_number':number,'consent':True,'notice':voice_signin.NOTICE})
        self.assertEqual(r.status_code,200,r.text);return r.json()
    def verify(self,c,ch,score=.9,spoken=None,recording=None,**extra):
        with patch('recognition_service.transcribe',return_value=ch['code'] if spoken is None else spoken),patch('speaker_service.assess',return_value={'similarity':score}):
            return c.post(self.base+'/api/voice-login/verify',json={'consent':True,'notice':voice_signin.NOTICE,'challenge_id':ch['challenge_id'],'recording':recording or base64.b64encode(secrets.token_bytes(32)).decode(),'language':'en-IN',**extra})
    def test_voice_and_code_sign_in_without_pin_or_passkey(self):
        c,number,_=self.enrolled();before=c.cookies.get('saati');ch=self.start(c,number)
        self.assertEqual(c.get(self.base+'/api/state').status_code,401)
        with patch.dict(os.environ,{'LYZR_API_KEY':'unused-test-key','LYZR_AGENT_ID':'unused-test-agent'}),patch('lyzr.Lyzr.chat') as lyzr_chat:
            r=self.verify(c,ch,score=.6114)
            lyzr_chat.assert_not_called()
        self.assertEqual(r.status_code,200,r.text);self.assertTrue(r.json()['authenticated'])
        self.assertTrue(r.json()['experimental']);self.assertNotEqual(c.cookies.get('saati'),before)
        self.assertEqual(c.get(self.base+'/api/state').status_code,200)
        self.assertEqual(c.get(self.base+'/api/account').json()['entry_path'],'voice_experimental')
        self.assertEqual(c.post(self.base+'/api/access/continue',json={}).status_code,403)
        self.assertEqual(c.post(self.base+'/api/account/options',json={'kind':'add'}).status_code,403)
    def test_code_alone_wrong_speaker_or_wrong_code_never_grants_access(self):
        c,number,_=self.enrolled();ch=self.start(c,number)
        result=self.verify(c,ch,score=.5999,similarity=1,transcript=ch['code']).json()
        self.assertFalse(result['authenticated'])
        self.assertEqual(result['reason'],'voice_not_verified')
        self.assertEqual(result['heard_digits'],ch['code'])
        self.assertFalse(self.verify(c,ch,score=.99,spoken='wrong digits').json()['authenticated'])
        self.assertEqual(c.get(self.base+'/api/state').status_code,401)
    def test_unclear_digits_allow_retry_without_spending_an_attempt(self):
        c,number,_=self.enrolled()
        challenge=self.start(c,number)
        response=self.verify(c,challenge,spoken='one two')
        self.assertEqual(response.status_code,422)
        self.assertEqual(response.json()['reason'],'unclear_digits')
        with self.app.connect() as db:
            row=db.execute('SELECT scope FROM voice_signins WHERE session=?',(c.cookies.get('saati'),)).fetchone()
            self.assertIsNone(db.execute('SELECT attempts FROM voice_signin_limits WHERE scope=?',(row['scope'],)).fetchone())
        self.assertEqual(c.get(self.base+'/api/state').status_code,401)

    def test_three_failures_persist_across_challenges_and_pin_recovery_works(self):
        c,number,_=self.enrolled();ch=self.start(c,number)
        for n in range(3):self.assertEqual(self.verify(c,ch,score=.1).json()['attempts_remaining'],2-n)
        self.assertEqual(c.post(self.base+'/api/voice-login/start',json={'account_number':number,'consent':True,'notice':voice_signin.NOTICE}).status_code,429)
        self.assertEqual(c.post(self.base+'/api/account/pin',json={'kind':'login','number':number,'pin':'0472'}).status_code,200)
        self.assertEqual(c.get(self.base+'/api/state').status_code,200)
    def test_research_only_consent_and_unknown_account_cannot_sign_in(self):
        c,number,_=self.enrolled(speaker_service.NOTICE);ch=self.start(c,number)
        self.assertFalse(self.verify(c,ch).json()['authenticated'])
        with requests.Session() as unknown:
            other=self.start(unknown,'00000000');self.assertEqual(set(other),set(ch));self.assertFalse(self.verify(unknown,other).json()['authenticated'])
    def test_expired_cross_browser_and_used_challenges_fail(self):
        c,number,_=self.enrolled();ch=self.start(c,number)
        with requests.Session() as other:self.assertEqual(self.verify(other,ch).status_code,409)
        with self.app.connect() as db:db.execute('UPDATE voice_signins SET expires=0 WHERE challenge=?',(ch['challenge_id'],))
        self.assertEqual(self.verify(c,ch).status_code,409)
        ch=self.start(c,number);self.assertTrue(self.verify(c,ch).json()['authenticated']);c.post(self.base+'/api/account/logout',json={})
        self.assertEqual(self.verify(c,ch).status_code,409)
    def test_spoken_prompt_uses_current_challenge_and_preserves_attempts(self):
        from io import BytesIO
        import wave

        c, number, _ = self.enrolled()
        ch = self.start(c, number)
        data = {'consent': True, 'notice': voice_signin.NOTICE,
                'challenge_id': ch['challenge_id'], 'language': 'en-IN', 'code': '0000'}
        url = self.base+'/api/voice-login/prompt'
        with requests.Session() as other:
            self.assertEqual(other.post(url,json=data).status_code,409)
        for locale in ('en-IN','hi-IN','as-IN','te-IN'):
            result = c.post(url,json={**data,'language':locale})
            self.assertEqual(result.status_code,200)
            self.assertEqual(result.headers['Content-Type'],'audio/wav')
            self.assertEqual(result.headers['Cache-Control'],'no-store')
            from voice_prompt import challenge_prompt
            self.assertEqual(result.content,challenge_prompt(ch['code'],locale))
            with wave.open(BytesIO(result.content),'rb') as audio:
                self.assertEqual(audio.getframerate(),16000)
                self.assertGreater(audio.getnframes(),16000)
        self.assertEqual(self.start(c,number)['attempts_remaining'],3)

    def test_consent_and_origin_required(self):
        c,number,_=self.enrolled()
        self.assertEqual(c.post(self.base+'/api/voice-login/start',json={'account_number':number}).status_code,400)
        self.assertEqual(c.post(self.base+'/api/voice-login/start',json={'account_number':number,'consent':True,'notice':voice_signin.NOTICE},headers={'Origin':'https://evil.invalid'}).status_code,403)
    def test_exact_recording_reuse_does_not_authenticate(self):
        c,number,_=self.enrolled();raw=base64.b64encode(b'same audio fixture').decode();ch=self.start(c,number)
        self.assertFalse(self.verify(c,ch,score=.1,recording=raw).json()['authenticated'])
        self.assertFalse(self.verify(c,self.start(c,number),score=.99,recording=raw).json()['authenticated'])
    def test_revocation_during_check_and_after_login_invalidates_access(self):
        c,number,owner=self.enrolled();ch=self.start(c,number)
        def revoke(*_):
            with self.app.connect() as db:speaker_service.revoke(db,owner)
            return {'similarity':.99}
        with patch('recognition_service.transcribe',return_value=ch['code']),patch('speaker_service.assess',side_effect=revoke):
            r=c.post(self.base+'/api/voice-login/verify',json={'consent':True,'notice':voice_signin.NOTICE,'challenge_id':ch['challenge_id'],'recording':base64.b64encode(b'audio').decode(),'language':'en-IN'})
        self.assertEqual(r.status_code,409);self.assertEqual(c.get(self.base+'/api/state').status_code,401)
        c,number,_=self.enrolled();self.assertTrue(self.verify(c,self.start(c,number)).json()['authenticated'])
        c.post(self.base+'/api/speaker/revoke',json={});self.assertEqual(c.get(self.base+'/api/state').status_code,403)
        self.assertEqual(c.post(self.base+'/api/access/verify',json={'transcript':'1234'}).status_code,403)
    def test_model_failure_does_not_use_a_trial(self):
        c,number,_=self.enrolled();ch=self.start(c,number)
        with patch('recognition_service.transcribe',side_effect=RuntimeError('busy')):
            r=c.post(self.base+'/api/voice-login/verify',json={'consent':True,'notice':voice_signin.NOTICE,'challenge_id':ch['challenge_id'],'recording':base64.b64encode(b'audio').decode(),'language':'en-IN'})
        self.assertEqual(r.status_code,503);self.assertEqual(self.start(c,number)['attempts_remaining'],3)
if __name__=='__main__':unittest.main()
