import copy,json,unittest
from pathlib import Path
from unittest.mock import Mock
from voice_actions import match,price_change,PACK
from engine import initial,handle
from voice import present

class NaturalActionTests(unittest.TestCase):
    def setUp(self):
        self.ai=Mock(ready=True,upload_url='');self.ai.structured.side_effect=AssertionError('Common commands must not use AI credits')
        self.s=initial();self.listings=[]
    def send(self,text):return handle(self.s,text,self.ai,'test',self.listings,[{'name':'Basket','quantity':2,'total':800}],lambda _:self.fail('No publication expected'))
    def draft(self,stage='final_confirm'):
        self.s.update(stage=stage,product={'name':'Basket','material':'Bamboo','story':'Family craft','cost':200,'quantity':2,'category':'Basket','photo':'p.jpg','price':500},approval_voice=True,approval_language='en-IN')
    def test_switch_language_during_intake_without_using_credits(self):
        from voice_actions import LANGUAGE_CHOICES, requested_language
        from engine import LANGUAGES
        self.assertEqual(set(LANGUAGE_CHOICES),LANGUAGES)
        self.draft('collect:story')
        before=copy.deepcopy(self.s['product'])
        cases={'Can I talk to you in Telugu?':'te-IN','हिंदी में बात करो':'hi-IN',
               'क्या हम तेलुगु में बात कर सकते हैं?':'te-IN','తెలుగులో మాట్లాడండి':'te-IN',
               'హిందీలో మాట్లాడండి':'hi-IN','অসমীয়াত কথা পাতক':'as-IN',
               'বাংলায় কথা বলুন':'bn-IN','தமிழில் பேசுங்கள்':'ta-IN',
               'ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ':'kn-IN','मराठीत बोला':'mr-IN','ગુજરાતીમાં વાત કરો':'gu-IN',
               'ਪੰਜਾਬੀ ਵਿੱਚ ਗੱਲ ਕਰੋ':'pa-IN','اردو میں بات کریں':'ur-IN','മലയാളത്തിൽ സംസാരിക്കൂ':'ml-IN',
               'नेपालीमा बोल्नुहोस्':'ne-IN','Telugulo, Matladandi.':'te-IN','Hindilo matladandi.':'hi-IN'}
        for phrase,locale in cases.items():
            with self.subTest(phrase=phrase):
                reply=self.send(phrase)
                self.assertEqual(self.s['language'],locale)
                self.assertEqual(self.s['stage'],'collect:story')
                self.assertEqual(self.s['product'],before)
                self.assertEqual(present(self.s,'collect:story',reply,self.ai,'test',self.s.pop('_event')),
                                 (LANGUAGE_CHOICES[locale][1],None,locale,False))
        for phrase in ['Telugu saree','Do not switch to Hindi','Can you translate my listing into Tamil?', 'हिंदी किताब']:
            self.assertIsNone(requested_language(phrase))
        self.ai.structured.assert_not_called()

    def test_natural_aliases_in_four_languages_and_hinglish(self):
        cases={'repeat':['Could you please repeat that?','I did not understand','दोबारा बोलिए','phir se bolo','আকৌ কওক','మళ్లీ చెప్పండి'],
        'slower':['Speak a little slower','धीरे बोलिए','slow bolo','লাহে লাহে কওক','నెమ్మదిగా మాట్లాడండి'],
        'stop':['stop talking','बोलना बंद करो','ruko','বন্ধ কৰক','ఆపండి'],
        'back':['take me back to the main menu','वापस जाओ','wapas jao','পিছলৈ যাওক','వెనక్కి'],
        'stats':['How much money did I make?','Tell me my earnings','मेरी कितनी कमाई हुई','meri kamai dikhao','মোৰ উপাৰ্জন দেখুৱাওক','నా ఆదాయం చూపించండి'],
        'listings':['Show me my products','मेरे सामान दिखाओ','মোৰ সামগ্ৰী দেখুৱাওক','నా వస్తువులు చూపించండి'],
        'marketplace':['open the marketplace','बाजार खोलो','বজাৰ খোলক','మార్కెట్ తెరవండి']}
        for action,phrases in cases.items():
            for phrase in phrases:
                with self.subTest(phrase=phrase):self.assertEqual(match(phrase),action)
    def test_negations_compound_and_quoted_utterances_do_not_trigger_controls(self):
        for phrase in ["don't stop",'do not go back','why do you speak slowly','say stop in Hindi','stop making baskets','stop and delete my draft','repeat and publish','tell me how to increase my earnings','if I say stop what happens']:
            with self.subTest(phrase=phrase):self.assertIsNone(match(phrase))
    def test_commands_never_fill_product_fields_or_publish(self):
        self.draft();before=copy.deepcopy(self.s['product'])
        for text in ['repeat that','speak slowly','stop','go back','show me my earnings','open the marketplace']:
            self.send(text);self.assertEqual(self.s['product'],before);self.assertEqual(self.s['stage'],'final_confirm')
        self.assertEqual(self.s['_navigate'],'/marketplace?lang=en-IN');self.ai.structured.assert_not_called()
    def test_recorded_revenue_and_missing_date_information_are_honest(self):
        reply=self.send('How much money did I make?');self.assertIn('800',reply);self.assertIn('2 items',reply)
        reply=self.send('How much did I sell this month?');self.assertIn('do not have dates',reply);self.assertNotIn('800',reply)
    def test_literal_price_corrections_return_to_new_confirmation(self):
        phrases=['change the price to 400','could you please change my selling price to four hundred','कीमत चार सौ कर दो','price 400 kar do','দাম ৪০০ কৰক','ధర 400కి మార్చండి']
        for phrase in phrases:
            self.s=initial();self.draft();self.s['conversation_mode']='questions';before=copy.deepcopy(self.s['product'])
            result=self.send(phrase);self.assertEqual(self.s['stage'],'price_confirm',phrase);self.assertEqual(self.s['product']['price'],400,phrase)
            self.assertEqual(self.s['product']['photo'],before['photo']);self.assertNotIn('conversation_mode',self.s)
            self.assertFalse(self.s['approval_voice']);self.assertIsNone(self.s['approval_language'])
            visible,_,_,can_approve=present(self.s,'final_confirm',result,self.ai,'test');self.assertIn('400',visible)
        self.ai.structured.assert_not_called()
    def test_invalid_or_ambiguous_price_never_changes_a_review(self):
        for phrase in ['change price to -400','change price to 300 or 400','change price to 400 and publish','change price','change price to maybe 400','change price to zero']:
            self.s=initial();self.draft();before=copy.deepcopy(self.s['product']);result=self.send(phrase)
            self.assertEqual(self.s['product'],before,phrase);self.assertEqual(self.s['stage'],'final_confirm');self.assertIn('unchanged',result)
        self.s=initial();self.send('change price to 400');self.assertEqual(self.s['product'],{});self.assertEqual(self.s['stage'],'chat')
    def test_price_edit_is_not_a_general_advice_question(self):
        for text in ['Should I change my price to 400?','do not change price to 400','What if I change the price to 400?']:
            self.assertFalse(price_change(text)[0])
if __name__=='__main__':unittest.main()
