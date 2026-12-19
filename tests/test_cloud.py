"""Compatibility checks for the merged hosted adapter; no live PostgreSQL/network."""
import json,os,sqlite3,tempfile,unittest
from contextlib import contextmanager
from unittest.mock import Mock,patch
import cloud,accounts,speaker_service

class CloudCompatibility(unittest.TestCase):
    def test_upserts_preserve_explicit_grant_columns_and_voice_tables(self):
        conn=Mock();db=cloud.Postgres(conn)
        db.execute("INSERT OR REPLACE INTO access_login_grants(session,account,expires,method) VALUES(?,?,?,'pin_only')",('s','a',123))
        sql,args=conn.execute.call_args.args
        self.assertIn('ON CONFLICT (session)',sql);self.assertIn('method=excluded.method',sql);self.assertNotIn('?',sql)
        self.assertEqual(args,('s','a',123))
        db.execute('INSERT OR REPLACE INTO voice_signins VALUES(?,?,?,?,?,?,?,0)',tuple(range(7)))
        sql=conn.execute.call_args.args[0]
        self.assertIn('processing=excluded.processing',sql);self.assertIn('ip_scope=excluded.ip_scope',sql)
        db.execute('INSERT OR REPLACE INTO voice_signin_limits VALUES(?,?,?)',('scope',2,123))
        self.assertIn('ON CONFLICT (scope)',conn.execute.call_args.args[0])
        db.execute('INSERT OR REPLACE INTO access_login_grants(session,account,expires) VALUES(?,?,?)',('s','a',123))
        self.assertNotIn('method=excluded.method',conn.execute.call_args.args[0])

    def test_existing_postgres_accounts_get_idempotent_schema_upgrade(self):
        conn=Mock();accounts.initialize(cloud.Postgres(conn))
        sql=[call.args[0] for call in conn.execute.call_args_list]
        self.assertFalse(any('PRAGMA' in item for item in sql))
        self.assertTrue(any('ADD COLUMN IF NOT EXISTS entry_path' in item for item in sql))
        self.assertTrue(any('ADD COLUMN IF NOT EXISTS method' in item for item in sql))

    def test_wsgi_preserves_search_queries_and_checks_host(self):
        class Handler:
            def do_GET(self):
                self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(json.dumps({'path':self.path}).encode())
        app=cloud.make_app(Handler);app.testing=True
        with patch.dict(os.environ,{'SAATI_ORIGIN':'https://example.test'}):
            client=app.test_client()
            result=client.get('/marketplace?q=bamboo+basket&sort=low',base_url='https://example.test')
            self.assertEqual(result.json['path'],'/marketplace?q=bamboo+basket&sort=low')
            self.assertEqual(client.get('/',base_url='https://wrong.test').status_code,421)

    def test_only_known_vercel_preview_host_can_override_production_origin(self):
        from flask import Flask
        application=Flask(__name__)
        settings={'SAATI_ORIGIN':'https://production.test','VERCEL':'1',
                  'VERCEL_URL':'build.vercel.app','VERCEL_BRANCH_URL':'branch.vercel.app',
                  'VERCEL_ENV':'preview'}
        with patch.dict(os.environ,settings):
            for host in ('build.vercel.app','branch.vercel.app'):
                with application.test_request_context(base_url='https://'+host):
                    self.assertEqual(accounts.origin(),'https://'+host)
            with application.test_request_context(base_url='https://unknown.vercel.app'):
                self.assertEqual(accounts.origin(),'https://production.test')
            with patch.dict(os.environ,{'VERCEL_ENV':'production'}):
                with application.test_request_context(base_url='https://build.vercel.app'):
                    self.assertEqual(accounts.origin(),'https://production.test')

    def test_hosted_profile_key_survives_worker_temp_directories(self):
        with patch.dict(os.environ,{'VERCEL':'1','DATABASE_URL':'postgresql://fixture','SAATI_PIN_SECRET':'fixture-secret-'+'x'*32}),tempfile.TemporaryDirectory() as a,tempfile.TemporaryDirectory() as b:
            encrypted=speaker_service.encrypt({'fixture':'no-biometric-data'},'account',a)
            from cryptography.hazmat.primitives.ciphers.aead import AESGCM
            self.assertEqual(json.loads(AESGCM(speaker_service.key(b)).decrypt(encrypted[:12],encrypted[12:],b'account')),{'fixture':'no-biometric-data'})

    def test_unset_or_blank_budget_has_no_implicit_daily_limit(self):
        from ai_budget import reserve_call
        with patch.dict(os.environ,{},clear=True):
            for value in (None,''):
                if value is not None:
                    os.environ['LYZR_MAX_REQUESTS_PER_DAY']=value
                self.assertTrue(all(reserve_call(0) for _ in range(101)))

    def test_postgres_daily_budget_uses_shared_transaction_counter(self):
        from ai_budget import reserve_call
        conn=sqlite3.connect(':memory:');conn.row_factory=sqlite3.Row
        self.addCleanup(conn.close);locks=[]
        class TestDatabase:
            def lock(self,key):locks.append(key)
            def execute(self,*args):return conn.execute(*args)
        @contextmanager
        def database():
            with conn:yield TestDatabase()
        with patch.dict(os.environ,{'VERCEL':'1','DATABASE_URL':'fixture','LYZR_MAX_REQUESTS_PER_DAY':'2'}),patch('cloud.postgres',database):
            self.assertTrue(reserve_call(0));self.assertTrue(reserve_call(1));self.assertFalse(reserve_call(2));self.assertTrue(reserve_call(86400))
        self.assertEqual(locks,['lyzr-daily-budget']*4)

if __name__=='__main__':unittest.main()
