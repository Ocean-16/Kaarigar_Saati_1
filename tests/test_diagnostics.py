import tempfile
import os, unittest
from unittest.mock import patch, Mock
import requests
from lyzr import Lyzr, LyzrError
from engine import initial, handle

class DiagnosticsTests(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory();self.addCleanup(temp.cleanup)
        env=patch.dict(os.environ,{'SAATI_DATA_DIR':temp.name,'LYZR_MAX_REQUESTS_PER_DAY':'100'})
        env.start();self.addCleanup(env.stop)
    def test_multiline_and_fenced_json(self):
        a=Lyzr()
        with patch.object(a,'chat',return_value='```json\n{"intent":"chat","reply":"1. PAN\n2. Bank details"}\n```'):
            self.assertEqual(a.structured('test','prompt')['reply'],'1. PAN\n2. Bank details')
    def test_invalid_format_is_not_connection_error(self):
        a=Mock(ready=True); a.structured.side_effect=LyzrError('invalid_json')
        s=initial(); s['product']={'name':'Basket'}
        with self.assertLogs(level='WARNING') as logs:
            reply=handle(s,'List documents',a,'test',[],[],lambda x:self.fail('published'))
        self.assertIn('could not read',reply); self.assertIn('invalid_json',logs.output[0]); self.assertEqual(s['product'],{'name':'Basket'})
    def test_provider_rate_limit(self):
        with patch.dict(os.environ,{'LYZR_API_KEY':'fake','LYZR_AGENT_ID':'fake'}),patch('lyzr.requests.post') as post:
            response=requests.Response();response.status_code=429
            post.return_value.raise_for_status.side_effect=requests.HTTPError(response=response)
            a=Lyzr()
            with self.assertRaises(LyzrError) as ctx: a.chat('test','prompt')
            self.assertEqual(ctx.exception.code,'rate_limit')
            self.assertEqual(post.call_count,1)
    def test_object_response(self):
        with patch.dict(os.environ,{'LYZR_API_KEY':'fake','LYZR_AGENT_ID':'fake'}),patch('lyzr.requests.post') as post:
            post.return_value.json.return_value={'response':{'intent':'chat','reply':'hello'}}
            self.assertEqual(Lyzr().structured('test','prompt')['reply'],'hello')
