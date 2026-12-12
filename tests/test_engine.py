import unittest, os
from unittest.mock import patch
from engine import initial,handle,photo
class Fake:
    ready=False; upload_url=''
class TestFlow(unittest.TestCase):
    def setUp(self):
        self.s=initial();self.ls=[];self.ai=Fake()
        guard=patch.dict(os.environ,{'SERPER_API_KEY':''});guard.start();self.addCleanup(guard.stop)
    def msg(self,t):return handle(self.s,t,self.ai,'test',self.ls,[],self.ls.append)
    def fill(self):
        for x in ['sell a product','Basket','Bamboo','Family craft','200','5','Basket']:self.msg(x)
        self.assertEqual(self.s['stage'],'photo')
        photo(self.s,'abc.jpg',None,self.ai,'test',(600,600),False)
    def test_two_approvals(self):
        self.fill();self.msg('250');self.assertEqual(self.s['stage'],'price_confirm');self.assertFalse(self.ls)
        self.msg('yes');self.assertEqual(self.s['stage'],'final_confirm');self.assertFalse(self.ls)
        self.msg('yes');self.assertEqual(len(self.ls),1);self.assertEqual(self.ls[0]['mode'],'demo');self.assertIn('no recorded sales',self.msg('my sales').lower())
        self.msg('yes');self.assertEqual(len(self.ls),1)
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
