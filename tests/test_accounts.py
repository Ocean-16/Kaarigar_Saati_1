import os
import sqlite3
import unittest
from unittest.mock import patch
import accounts
from passkey_fixture import TestAuthenticator,b64


class AccountTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(':memory:');self.db.row_factory=sqlite3.Row
        accounts.initialize(self.db);self.addCleanup(self.db.close)
        self.config=patch.dict(os.environ,{'SAATI_ORIGIN':'http://localhost:8001'})
        self.config.start();self.addCleanup(self.config.stop)

    def register(self,sid='a'):
        options=accounts.begin(self.db,sid,'register','Artisan',now=1000)
        device=TestAuthenticator()
        new,user=accounts.finish(self.db,sid,'register',device.register(options,accounts.origin()),now=1001)
        return new,user,device

    def test_real_signature_registration_login_and_session_rotation(self):
        sid,user,device=self.register()
        self.assertNotEqual(sid,'a');self.assertIsNone(accounts.account(self.db,'a',1001))
        self.assertEqual(accounts.account(self.db,sid,1001)['id'],user)
        options=accounts.begin(self.db,'b','login',now=1002)
        session,owner=accounts.finish(self.db,'b','login',device.authenticate(options,accounts.origin()),now=1003)
        self.assertEqual(owner,user);self.assertEqual(accounts.account(self.db,session,1003)['id'],user)

    def test_wrong_origin_and_missing_user_verification_fail(self):
        for origin,uv in [('https://evil.example',True),(accounts.origin(),False)]:
            options=accounts.begin(self.db,'a','register',now=1000)
            response=TestAuthenticator().register(options,origin,uv)
            with self.assertRaises(ValueError):accounts.finish(self.db,'a','register',response,now=1001)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM accounts').fetchone()[0],0)

    def test_replay_expired_challenge_and_other_browser_session_fail(self):
        options=accounts.begin(self.db,'a','register',now=1000)
        response=TestAuthenticator().register(options,accounts.origin())
        with self.assertRaises(ValueError):accounts.finish(self.db,'other','register',response,now=1001)
        accounts.finish(self.db,'a','register',response,now=1001)
        with self.assertRaises(ValueError):accounts.finish(self.db,'a','register',response,now=1001)
        options=accounts.begin(self.db,'c','register',now=1000)
        with self.assertRaises(ValueError):accounts.finish(self.db,'c','register',TestAuthenticator().register(options,accounts.origin()),now=1201)

    def test_bad_signature_and_account_handle_cannot_sign_in(self):
        _,_,device=self.register()
        for mode in ('signature','handle','uv'):
            options=accounts.begin(self.db,'b','login',now=1002)
            response=device.authenticate(options,accounts.origin(),uv=mode!='uv')
            if mode=='signature':response['response']['signature']=b64(b'fake signature')
            if mode=='handle':response['response']['userHandle']=b64(os.urandom(32))
            with self.assertRaises(ValueError):accounts.finish(self.db,'b','login',response,now=1003)
            self.assertIsNone(accounts.account(self.db,'b',1003))

    def test_second_key_requires_login_and_uses_same_account(self):
        with self.assertRaises(PermissionError):accounts.begin(self.db,'a','add',now=1000)
        session,user,_=self.register()
        options=accounts.begin(self.db,session,'add',now=1002)
        second=TestAuthenticator()
        _,owner=accounts.finish(self.db,session,'add',second.register(options,accounts.origin()),now=1003)
        self.assertEqual(owner,user)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM passkeys WHERE account=?',(user,)).fetchone()[0],2)


if __name__=='__main__':unittest.main()
