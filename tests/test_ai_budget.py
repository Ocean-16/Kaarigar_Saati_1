import concurrent.futures
import os
import tempfile
import unittest
from unittest.mock import patch
import requests
from ai_budget import reserve_call
from lyzr import Lyzr,LyzrError

class BudgetTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        env=patch.dict(os.environ,{'SAATI_DATA_DIR':self.temp.name,'LYZR_MAX_REQUESTS_PER_DAY':'2','LYZR_API_KEY':'fixture','LYZR_AGENT_ID':'fixture'})
        env.start();self.addCleanup(env.stop)

    def test_daily_cap_persists_and_resets_by_utc_day(self):
        self.assertTrue(reserve_call(0));self.assertTrue(reserve_call(100))
        self.assertFalse(reserve_call(80000));self.assertTrue(reserve_call(86400))

    def test_concurrent_requests_cannot_exceed_cap(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            results=list(pool.map(lambda _:reserve_call(0),range(12)))
        self.assertEqual(sum(results),2)

    def test_failed_requests_count_and_exhaustion_makes_no_network_call(self):
        with patch('lyzr.requests.post',side_effect=requests.Timeout) as post:
            for _ in range(2):
                with self.assertRaises(LyzrError) as error:Lyzr().chat('test','Question')
                self.assertEqual(error.exception.code,'timeout')
            with self.assertRaises(LyzrError) as error:Lyzr().chat('test','Question')
            self.assertEqual(error.exception.code,'request_budget');self.assertEqual(post.call_count,2)

    def test_zero_or_invalid_budget_and_missing_key_make_no_calls(self):
        with patch('lyzr.requests.post') as post:
            for cap in ('0','invalid','-1'):
                with patch.dict(os.environ,{'LYZR_MAX_REQUESTS_PER_DAY':cap}):
                    with self.assertRaises(LyzrError) as error:Lyzr().chat('test','Question')
                    self.assertEqual(error.exception.code,'request_budget')
            with patch.dict(os.environ,{'LYZR_API_KEY':''}):
                with self.assertRaises(LyzrError) as error:Lyzr().chat('test','Question')
                self.assertEqual(error.exception.code,'not_configured')
            post.assert_not_called()
