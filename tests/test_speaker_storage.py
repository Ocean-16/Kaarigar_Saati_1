import json
import os
import sqlite3
import tempfile
import unittest
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import speaker_service


class SpeakerStorageTests(unittest.TestCase):
    def test_revocation_invalidates_pending_consent_revision(self):
        with sqlite3.connect(':memory:') as db:
            db.row_factory=sqlite3.Row;speaker_service.initialize(db)
            self.assertEqual(speaker_service.revision(db,'a'),0)
            db.execute('INSERT INTO speaker_profiles VALUES(?,?,?,?)',('a',b'encrypted',9999999999,speaker_service.NOTICE))
            speaker_service.revoke(db,'a')
            self.assertEqual(speaker_service.revision(db,'a'),1)
            self.assertIsNone(db.execute('SELECT * FROM speaker_profiles WHERE account=?',('a',)).fetchone())
            self.assertEqual(speaker_service.revision(db,'other'),0)

    def test_encryption_is_account_bound_and_key_is_private(self):
        with tempfile.TemporaryDirectory() as folder:
            value={'embedding':[0.12,0.34],'consent':'explicit test-fixture consent'}
            blob=speaker_service.encrypt(value,'account-a',folder)
            self.assertNotIn(b'embedding',blob)
            key=speaker_service.key(folder)
            self.assertEqual(json.loads(AESGCM(key).decrypt(blob[:12],blob[12:],b'account-a')),value)
            with self.assertRaises(InvalidTag):AESGCM(key).decrypt(blob[:12],blob[12:],b'account-b')
            self.assertEqual(os.stat(os.path.join(folder,'speaker-profile.key')).st_mode&0o777,0o600)


if __name__=='__main__':unittest.main()
