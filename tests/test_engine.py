import unittest, os
from unittest.mock import patch
from engine import initial,handle,photo
class Fake:
    ready=False; upload_url=''
class TestFlow(unittest.TestCase):
    def setUp(self):
        matcher=patch('engine.check_photo',return_value=('match','a basket'))
        matcher.start(); self.addCleanup(matcher.stop)
        self.s=initial();self.ls=[];self.ai=Fake()
        guard=patch.dict(os.environ,{'SERPER_API_KEY':'','MARKETPLACE_MODE':'demo'});guard.start();self.addCleanup(guard.stop)
    def msg(self,t):return handle(self.s,t,self.ai,'test',self.ls,[],self.ls.append)
    def test_preview_navigation(self):
        request='i wanna see my product preview in simulated market'
        self.assertIn('this account',self.msg(request))
        self.assertEqual(self.s.pop('_navigate'),'/listings')
        self.ls.append({'product':{'name':'Basket','price':400},'url':'/listing/'+'a'*32})
        for phrase in [request,'Show my preview','Preview my product','Can I see my listing in the simulated marketplace?', 'My listings']:
            self.msg(phrase)
            self.assertEqual(self.s.pop('_navigate'),self.ls[0]['url'])
        self.ls.append(dict(self.ls[0],url='/listing/'+'b'*32))
        self.msg('sell a product')
        self.msg(request)
        self.assertEqual(self.s.pop('_navigate'),'/listings')
        self.assertEqual(self.s['stage'],'collect:name')
        self.msg('products')
        self.assertNotIn('name',self.s['product'],'records browsing must not fill a selling field')
        self.msg('continue my product')
        self.msg('products')
        self.assertEqual(self.s['product']['name'],'Products')
    def fill(self):
        for x in ['sell a product','Basket','Bamboo','Family craft','200','5','Basket']:self.msg(x)
        self.assertEqual(self.s['stage'],'photo')
        photo(self.s,'abc.jpg',None,self.ai,'test',(600,600),False)
    def test_two_approvals(self):
        self.fill();self.msg('250');self.assertEqual(self.s['stage'],'price_confirm');self.assertFalse(self.ls)
        self.msg('yes');self.assertEqual(self.s['stage'],'final_confirm');self.assertFalse(self.ls)
        self.msg('yes');self.assertEqual(len(self.ls),1);self.assertEqual(self.ls[0]['mode'],'demo');self.assertIn('no recorded sales',self.msg('my sales').lower())
        self.msg('yes');self.assertEqual(len(self.ls),1)
    def test_virtual_marketplace_waits_for_sandbox_acceptance(self):
        from demo_market import catalogue

        accepted = {'ok': True, 'submission_id': 'sandbox-ref'}
        with patch.dict(os.environ, {'MARKETPLACE_MODE': 'amazon_sandbox'}), patch(
            'marketplace.sandbox_test', side_effect=[{'ok': False, 'message': 'Try again.'}, accepted]
        ) as check:
            self.fill()
            self.msg('250')
            self.msg('yes')
            check.assert_not_called()
            draft = dict(self.s['product'])
            self.assertIn('sandbox check did not pass', self.msg('yes'))
            self.assertEqual(self.s['stage'], 'final_confirm')
            self.assertEqual(self.s['product'], draft)
            self.assertFalse(self.ls)
            reply = self.msg('yes')
            self.assertEqual(check.call_count, 2)
            self.assertEqual(len(self.ls), 1)
            listing = self.ls[0]
            self.assertEqual(listing['sandbox_approval'], accepted)
            self.assertIn(listing['marketplace_url'], reply)
            self.assertIn(listing['id'], {item['id'] for item in catalogue(self.ls)})

    def test_edit_and_reconfirm(self):
        self.fill();self.msg('250');self.msg('yes');self.msg('no');self.msg('price');self.msg('300');self.assertEqual(self.s['stage'],'price_confirm');self.assertFalse(self.ls)
    def test_reject_and_cancel(self):
        self.fill();self.msg('250');self.msg('no');self.assertEqual(self.s['stage'],'price');self.msg('cancel');self.assertFalse(self.ls);self.assertEqual(self.s['stage'],'chat')
    def test_failure_keeps_draft(self):
        self.fill();self.msg('250');self.msg('yes');
        with patch.dict(os.environ,{'MARKETPLACE_MODE':'live'}): self.msg('yes')
        self.assertFalse(self.ls);self.assertEqual(self.s['stage'],'final_confirm')
    def test_invalid(self):
        for x in ['sell a product','Basket','Bamboo','skip','-5']:self.msg(x)
        self.assertEqual(self.s['stage'],'collect:cost');self.msg('200');self.msg('3.5');self.assertEqual(self.s['stage'],'collect:quantity')
    def test_photo_reject(self):
        self.msg('sell a product');self.assertIn('before',photo(self.s,'a',None,self.ai,'test',(200,200),False))
        for x in ['Basket','Bamboo','skip','200','5','Basket']:self.msg(x)
        self.assertIn('too small',photo(self.s,'a',None,self.ai,'test',(100,100),False));self.assertEqual(self.s['stage'],'photo')
    def test_ai_intent(self):
        class AI:
            ready=True
            def structured(self,*args):return {'intent':'chat','reply':'A bamboo basket can be cleaned with a dry cloth.'}
        self.ai=AI();self.assertIn('dry cloth',self.msg('How do I clean it?'))
if __name__=='__main__':unittest.main()
