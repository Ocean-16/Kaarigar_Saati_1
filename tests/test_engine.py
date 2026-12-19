import unittest, os
from unittest.mock import Mock, patch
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

    def test_telugu_cancel_from_material_prompt(self):
        self.s['language']='te-IN'
        self.msg('నేను ఒక వస్తువును అమ్మాలనుకుంటున్నాను')
        self.msg('బుట్ట')
        self.assertEqual(self.s['stage'], 'collect:material')
        self.assertIn('క్యాన్సల్', self.msg('నేను ఒక వస్తువును అమ్మాలనుకుంటున్నాను'))

        reply=self.msg('క్యాన్సల్')
        self.assertIn('రద్దు చేశాను', reply)
        self.assertEqual(self.s['_task_language'], 'te-IN')
        self.assertEqual(self.s['stage'], 'chat')
        self.assertEqual(self.s['product'], {})
        self.assertFalse(self.ls)

    def test_kannada_sell_request_is_not_taken_as_product_name(self):
        self.s['language']='kn-IN'
        self.assertEqual(self.msg('sell a product'), 'ನಿಮ್ಮ ಉತ್ಪನ್ನದ ಹೆಸರೇನು?')
        self.assertEqual(self.msg('ನಾನು ಒಂದು ಉತ್ಪನ್ನವನ್ನು ಮಾರಾಟ ಮಾಡಲು ಬಯಸುತ್ತೇನೆ'), 'ನಿಮ್ಮ ಉತ್ಪನ್ನದ ಹೆಸರೇನು?')
        self.assertEqual(self.s['product'], {})
        self.assertEqual(self.msg('ಬುಟ್ಟಿ'), 'ಯಾವ ಕಚ್ಚಾ ವಸ್ತುಗಳನ್ನು ಬಳಸಿದ್ದೀರಿ?')
        self.assertEqual(self.s['product'], {'name': 'ಬುಟ್ಟಿ'})

    def test_localized_cancel_offline(self):
        for language, phrase, confirmation in [
            ('hi-IN', 'कैंसल', 'रद्द कर दिया'),
            ('hi-IN', 'रद्द', 'रद्द कर दिया'),
            ('as-IN', 'কেনচেল', 'বাতিল কৰিলোঁ'),
            ('as-IN', 'বাতিল', 'বাতিল কৰিলোঁ'),
            ('kn-IN', 'ರದ್ದು', 'ರದ್ದು ಮಾಡಿದ್ದೇನೆ'),
            ('kn-IN', 'ರದ್ದು ಮಾಡಿ', 'ರದ್ದು ಮಾಡಿದ್ದೇನೆ'),
            ('kn-IN', 'ಕ್ಯಾನ್ಸಲ್', 'ರದ್ದು ಮಾಡಿದ್ದೇನೆ'),
            ('kn-IN', 'ಕ್ಯಾನ್ಸೆಲ್', 'ರದ್ದು ಮಾಡಿದ್ದೇನೆ'),
        ]:
            with self.subTest(language=language, phrase=phrase):
                self.s.update(language=language, stage='collect:material', product={'name': 'Basket'})
                self.assertIn(confirmation, self.msg(phrase))
                self.assertEqual(self.s['_task_language'], language)
                self.assertEqual(self.s['stage'], 'chat')
                self.assertEqual(self.s['product'], {})
                self.assertFalse(self.ls)

    def test_declining_to_sell_cancels_the_draft(self):
        for phrase, stage, ai_ready in [
            ("I don't want to sell it", 'photo', False),
            ("I don't want to sell product", 'photo', True),
            ("I don't wanna sell the product", 'photo', True),
            ("I want to cancel a draft", 'collect:material', True),
            ("Could you discard my draft?", 'final_confirm', True),
            ("No, I don’t want to sell this item anymore.", 'final_confirm', True),
        ]:
            with self.subTest(phrase=phrase):
                self.s.update(stage=stage, product={'name': 'Basket'})
                self.ai=Mock(ready=ai_ready)
                self.assertIn('cancelled this draft', self.msg(phrase))
                self.assertEqual(self.s['stage'], 'chat')
                self.assertEqual(self.s['product'], {})
                self.assertEqual(self.s.pop('_event'), 'operation')
                self.assertFalse(self.ls)
                self.ai.structured.assert_not_called()

    def test_declining_to_sell_from_chat_does_not_start_a_draft(self):
        self.msg("I don't wanna sell the product")
        self.assertEqual(self.s['stage'], 'chat')
        self.assertEqual(self.s['product'], {})

    def test_declining_a_price_does_not_discard_the_draft(self):
        self.s.update(stage='price_confirm', product={'name': 'Basket', 'price': 250})
        self.msg('no')
        self.assertEqual(self.s['stage'], 'price')
        self.assertEqual(self.s['product'], {'name': 'Basket'})

    def test_recognized_cancel_executes_in_one_turn_across_languages_and_stages(self):
        for language, phrase, stage, mode in [
            ('en-IN', "I've changed my mind about this listing.", 'photo', None),
            ('hi-IN', 'मुझे अपना ड्राफ्ट रद्द करना है।', 'collect:name', None),
            ('as-IN', 'মোৰ খচৰাটো বাতিল কৰিব বিচাৰোঁ।', 'collect:material', None),
            ('te-IN', 'ఈ డ్రాఫ్ట్‌ను రద్దు చేయాలనుకుంటున్నాను.', 'price_confirm', None),
            ('kn-IN', 'ದಯವಿಟ್ಟು ನನ್ನ ಕರಡನ್ನು ರದ್ದು ಮಾಡಬಹುದೇ?', 'final_confirm', 'questions'),
            ('ta-IN', 'இந்த வரைவினை நீக்க விரும்புகிறேன்.', 'collect:story', None),
        ]:
            with self.subTest(language=language, phrase=phrase):
                self.s=initial()
                self.s.update(stage=stage, language=language, conversation_mode=mode,
                              product={'name': 'Basket'}, approval_voice=True, approval_language=language)
                self.ai=Mock(ready=True)
                self.ai.structured.return_value={'intent':'cancel','language':language,'reply':'Draft discarded.'}
                self.assertTrue(self.msg(phrase))
                self.assertEqual(self.s['stage'], 'chat')
                self.assertEqual(self.s['product'], {})
                self.assertFalse(self.s['approval_voice'])
                self.assertNotIn('conversation_mode', self.s)
                self.assertFalse(self.ls)
                self.ai.structured.assert_called_once()

    def test_informational_cancel_question_keeps_draft(self):
        self.s.update(stage='photo',product={'name':'Basket'})
        self.ai=Mock(ready=True)
        self.ai.structured.return_value={'intent':'chat','reply':'Cancelling discards the active draft.'}
        self.assertEqual(self.msg('How do I cancel a draft?'),'Cancelling discards the active draft.')
        self.assertEqual(self.s['stage'],'photo')
        self.assertEqual(self.s['product'],{'name':'Basket'})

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
