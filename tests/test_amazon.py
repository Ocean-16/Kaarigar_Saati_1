import unittest
from unittest.mock import patch
from amazon_sandbox import sandbox_test

class AmazonTests(unittest.TestCase):
    def setUp(self):
        self.config={'AMAZON_CLIENT_ID':'test-id','AMAZON_CLIENT_SECRET':'fake-secret',
                     'AMAZON_REFRESH_TOKEN':'fake-refresh','AMAZON_APPLICATION_ID':'app-ref'}
        for name,target in [('post','requests.post'),('put','requests.put'),('values','dotenv_values')]:
            mock=patch('amazon_sandbox.'+target)
            setattr(self,name,mock.start())
            self.addCleanup(mock.stop)
        env=patch.dict('os.environ',{'SAATI_DISABLE_AMAZON':'0'})
        env.start(); self.addCleanup(env.stop)
        self.values.return_value=self.config
        self.post.return_value.status_code=200
        self.post.return_value.json.return_value={'access_token':'fake-access'}
        self.put.return_value.status_code=202
        self.put.return_value.json.return_value={'status':'ACCEPTED','submissionId':'sample'}

    def test_static_sample_only(self):
        result=sandbox_test()
        ok,message=result['ok'],result['message']
        self.assertTrue(ok)
        self.assertEqual(result['submission_id'],'sample')
        self.assertIn('sandbox',message)
        self.assertNotIn('application_id',self.post.call_args.kwargs['data'])
        self.assertEqual(self.post.call_args.args[0],'https://api.amazon.com/auth/o2/token')
        self.assertFalse(self.post.call_args.kwargs['allow_redirects'])
        self.assertTrue(self.put.call_args.args[0].startswith('https://sandbox.sellingpartnerapi-eu.amazon.com/'))
        self.assertEqual(self.put.call_args.kwargs['json'],{})
        self.assertFalse(self.put.call_args.kwargs['allow_redirects'])
        self.assertNotIn('fake-secret',str(self.put.call_args))

    def test_missing_configuration(self):
        self.config.clear()
        self.assertFalse(sandbox_test()['ok'])
        self.post.assert_not_called()

    def test_sign_in_failure(self):
        self.post.return_value.status_code=401
        self.assertFalse(sandbox_test()['ok'])
        self.put.assert_not_called()

    def test_rejected_sample(self):
        self.put.return_value.json.return_value={'status':'INVALID','issues':['fake-secret']}
        result=sandbox_test()
        ok,message=result['ok'],result['message']
        self.assertFalse(ok)
        self.assertNotIn('fake-secret',message)

class PreviewTests(unittest.TestCase):
    def test_private_preview(self):
        from preview import preview
        item={'product':dict(name='Basket <script>',material='Bamboo',price=1250.50,cost=321,
                             category='Baskets',quantity=2,photo='example.jpg',story='Family craft'),
              'sandbox':{'ok':True,'submission_id':'test-123','message':'Sample accepted'}}
        html=preview(item)
        for value in ['test-123','Sample accepted','₹1,250.50','Family craft','Basket &lt;script&gt;']:
            self.assertIn(value,html)
        self.assertNotIn('321',html)
        self.assertNotIn('<script>',html)
