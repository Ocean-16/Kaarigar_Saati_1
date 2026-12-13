import sqlite3
import unittest
import access


class SpokenCodeTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(':memory:')
        self.db.row_factory=sqlite3.Row
        access.initialize(self.db)
        self.addCleanup(self.db.close)

    def begin(self, sid='a', now=1000):
        return access.begin(self.db,sid,now)

    def attempt(self, code, transcript, number=1, sid='a', now=1001):
        return access.verify(self.db,sid,code['challenge_id'],transcript,f'{number:032x}',now)

    def test_native_digits_and_spoken_words(self):
        for text in ('0 1 2 3','०१२३','০১২৩','౦౧౨౩','zero one two three','शून्य एक दो तीन',
                     'শূন্য এক দুই তিনি','సున్నా ఒకటి రెండు మూడు'):
            with self.subTest(text=text): self.assertEqual(access.normalize_digits(text),'0123')
        for text in ('my code is not 1234','one two','12345','1234 or 5678','',None,{},'one cat two three four'):
            with self.subTest(text=text): self.assertIsNone(access.normalize_digits(text))

    def test_fixed_code_prefixes_and_hindi_zero_variants(self):
        for phrase,digits in [
            ('मेरा कोड है जीरो चार सात दो','0472'),
            ('मेरा को है जिरो चार सात दो','0472'),
            ('मेरा कोर है शून्य, शून्य, शून्य, शून्य।','0000'),
            ('कोड है आठ छः पांच जीरो','8650'),
            ('my code is 1 2 3 4','1234'),
            ('the code is zero one two three','0123')]:
            self.assertEqual(access.normalize_digits(phrase),digits)
        for phrase in ('मेरा कोड है नहीं 1234','मेरा कोड है 1234 या 5678','my code is not 1234',
                       'not my code is 1234','मेरा कोड है आठ छ पास जीरो','Please accept 1234'):
            self.assertIsNone(access.normalize_digits(phrase))

    def test_code_matches_and_is_bound_to_session(self):
        code=self.begin()
        self.assertFalse(self.attempt(code,code['code'],sid='other')['verified'])
        self.assertTrue(self.attempt(code,code['code'])['verified'])
        self.assertFalse(access.status(self.db,'other',1001)['verified'])
        self.assertFalse(access.status(self.db,'a',1001+access.ACCESS_SECONDS)['verified'])

    def test_three_attempts_lock_and_start_does_not_reset(self):
        code=self.begin()
        wrong='9999' if code['code']!='9999' else '0000'
        for i in (1,2,3):
            result=self.attempt(code,wrong,i)
            self.assertEqual(result['attempts_remaining'],3-i)
            self.assertEqual(result['locked'],i==3)
            self.assertEqual(self.begin(now=1002)['attempts_remaining'],3-i)
        self.assertFalse(self.attempt(code,code['code'],4)['verified'])
        self.assertTrue(self.begin(now=1002)['locked'])
        self.assertEqual(self.begin(now=1002+access.LOCK_SECONDS)['attempts_remaining'],3)

    def test_duplicate_submission_does_not_use_an_extra_attempt(self):
        code=self.begin()
        self.attempt(code,'unclear')
        self.assertEqual(self.attempt(code,'unclear')['attempts_remaining'],2)
        self.assertEqual(self.begin()['attempts_remaining'],2)

    def test_expired_and_stale_codes_never_grant_access(self):
        old=self.begin()
        self.assertEqual(self.attempt(old,old['code'],now=1200)['reason'],'expired')
        new=self.begin(now=1200)
        self.assertNotEqual(old['challenge_id'],new['challenge_id'])
        self.assertEqual(self.attempt(old,old['code'],now=1201)['reason'],'stale_challenge')
        self.assertTrue(self.attempt(new,new['code'],now=1201)['verified'])

    def test_failures_persist_across_code_expiration(self):
        code=self.begin()
        self.attempt(code,'unclear')
        self.assertEqual(self.begin(now=1200)['attempts_remaining'],2)

    def test_new_visit_needs_fresh_challenge_and_old_success_cannot_unlock(self):
        code=self.begin()
        self.assertTrue(self.attempt(code,code['code'])['verified'])
        self.db.execute('UPDATE access_challenges SET verified_until=0 WHERE session=?',('a',))
        new=self.begin()
        self.assertNotEqual(new['challenge_id'],code['challenge_id'])
        self.assertFalse(self.attempt(code,code['code'])['verified'])
        self.assertFalse(access.status(self.db,'a',1001)['verified'])


if __name__=='__main__': unittest.main()
