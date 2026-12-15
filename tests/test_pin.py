import os
import sqlite3
import tempfile
import unittest
import accounts


class PINTests(unittest.TestCase):
    def setUp(self):
        self.folder=tempfile.TemporaryDirectory();self.addCleanup(self.folder.cleanup)
        self.db=sqlite3.connect(':memory:');self.db.row_factory=sqlite3.Row
        accounts.initialize(self.db);self.addCleanup(self.db.close)

    def register(self,pin='0472'):
        sid,owner=accounts.pin_register(self.db,'anonymous',pin,pin,'Artisan',self.folder.name,now=1000)
        row=self.db.execute('SELECT * FROM pin_accounts WHERE account=?',(owner,)).fetchone()
        return sid,owner,row

    def test_local_upgrade_and_sign_in_after_reopen(self):
        from contextlib import closing
        path=os.path.join(self.folder.name,'saati.db')
        def connect():
            db=sqlite3.connect(path)
            db.row_factory=sqlite3.Row
            return db
        with closing(connect()) as db, db:
            accounts.initialize(db)
            sid,owner=accounts.pin_register(db,'browser','0123','0123','करिगर',self.folder.name,now=1000)
            number=db.execute('SELECT number FROM pin_accounts').fetchone()[0]
            self.assertIsInstance(db.execute('SELECT name FROM accounts').fetchone()[0],bytes)
            db.execute('UPDATE accounts SET name=?',('Legacy name',))
            accounts.upgrade_local_names(db)
            sealed=db.execute('SELECT name FROM accounts').fetchone()[0]
            self.assertIsInstance(sealed,bytes)
            self.assertNotIn(b'Legacy name',sealed)
        with closing(connect()) as db, db:
            accounts.upgrade_local_names(db)
            self.assertEqual(db.execute('SELECT name FROM accounts').fetchone()[0],sealed)
            new,_=accounts.pin_login(db,'other',number,'0123',self.folder.name,'localhost',now=5000)
            self.assertEqual(accounts.account(db,new,5001)['name'],'Legacy name')

    def test_old_access_grants_migrate_without_changing_their_meaning(self):
        import sqlite3
        db=sqlite3.connect(':memory:')
        try:
            db.execute('CREATE TABLE access_login_grants(session TEXT PRIMARY KEY, account TEXT NOT NULL, expires REAL NOT NULL)')
            db.execute("INSERT INTO access_login_grants VALUES('existing-session','owner',1234)")
            accounts.initialize(db);accounts.initialize(db)
            row=db.execute('SELECT session,account,expires,method FROM access_login_grants').fetchone()
            self.assertEqual(row,('existing-session','owner',1234.0,'voice_code'))
        finally:db.close()

    def test_hash_storage_public_number_and_leading_zero_pin(self):
        sid,owner,row=self.register()
        self.assertEqual(len(row['number']),8);self.assertNotEqual(row['digest'],b'0472')
        self.assertEqual(len(row['salt']),16);self.assertEqual(len(row['digest']),32)
        self.assertEqual(os.stat(os.path.join(self.folder.name,'pin-pepper.key')).st_mode&0o777,0o600)
        new,account=accounts.pin_login(self.db,'new-browser',row['number'],'0472',self.folder.name,'127.0.0.1',now=1001)
        self.assertEqual(account,owner);self.assertNotEqual(new,'new-browser')
        self.assertEqual(accounts.account(self.db,new,1001)['id'],owner)

    def test_three_failures_persist_and_lock_until_timeout(self):
        _,_,row=self.register()
        for attempt in range(3):
            with self.assertRaises(accounts.PINError) as error:
                accounts.pin_login(self.db,'different-browser-'+str(attempt),row['number'],'9999',self.folder.name,'127.0.0.1',now=1001+attempt)
            self.assertEqual(error.exception.status,429 if attempt==2 else 401)
        with self.assertRaises(accounts.PINError) as error:
            accounts.pin_login(self.db,'fresh-cookie',row['number'],'0472',self.folder.name,'different-ip',now=1005)
        self.assertEqual(error.exception.status,429)
        self.assertEqual(accounts.pin_login(self.db,'later',row['number'],'0472',self.folder.name,'different-ip',now=2000)[1],row['account'])

    def test_format_confirmation_and_salt(self):
        for pin in ('12','12345','abcd',None):
            with self.assertRaises(ValueError):accounts.pin_register(self.db,'a',pin,pin,'',self.folder.name)
        with self.assertRaises(accounts.PINError):accounts.pin_register(self.db,'a','1234','5678','',self.folder.name)
        first=self.register()[2];second=self.register()[2]
        self.assertNotEqual(first['salt'],second['salt']);self.assertNotEqual(first['digest'],second['digest'])
        self.assertEqual(accounts.numeric('०१२३',4),'0123')

    def test_unknown_number_and_wrong_pin_do_not_create_login(self):
        self.register()
        with self.assertRaises(accounts.PINError):accounts.pin_login(self.db,'attacker','00000000','1234',self.folder.name,'test-ip',now=1002)
        self.assertIsNone(accounts.account(self.db,'attacker',1002))


if __name__=='__main__':unittest.main()
