"""Regressions from real prototype utterances; a spent AI budget must not corrupt fields."""
import unittest
from unittest.mock import Mock
from engine import initial,handle,apply_details,number
from intake import generic_sell,spoken_number
from lyzr import LyzrError
from voice import decision
class IntakeTests(unittest.TestCase):
    def setUp(self):
        self.ai=Mock(ready=True,upload_url='');self.ai.structured.side_effect=LyzrError('request_budget');self.s=initial();self.s['language']='hi-IN'
    def send(self,text):return handle(self.s,text,self.ai,'test',[],[],lambda _:self.fail('No publication expected'))
    def test_repeated_sell_request_is_never_the_product_name(self):
        for phrase in ('मुझे नया सामान बेचना है','mujhe naya samman bechna hai','I want to sell a new product'):
            self.s=initial();self.s['language']='hi-IN'
            self.send('sell a new product');self.send(phrase)
            self.assertEqual(self.s['stage'],'collect:name');self.assertNotIn('name',self.s['product'])
            self.send('यह एक बोतल है');self.assertEqual(self.s['product']['name'],'बोतल');self.assertEqual(self.s['stage'],'collect:material')
        self.ai.structured.assert_not_called()
    def test_real_hindi_sequence_and_incomplete_materials_use_no_agent_calls(self):
        self.send('sell a new product');self.send('यह एक बोतल है')
        self.send('इसे बनाने में कार्डबोर्ड लगा है और कुछ')
        self.assertEqual(self.s['stage'],'collect:material');self.assertNotIn('material',self.s['product'])
        self.send('इसे बनाने में कार्डबोर्ड लगा है');self.assertEqual(self.s['product']['material'],'कार्डबोर्ड')
        self.send('skip');self.send('इसे बनाने में साठ रुपए लगते हैं');self.send('मेरे पास बेचने के लिए दस है');self.send('in a bottle me')
        self.assertEqual(self.s['stage'],'photo');self.assertEqual(self.s['product']['cost'],60);self.assertEqual(self.s['product']['quantity'],10);self.assertEqual(self.s['product']['category'],'Bottle')
        self.s['stage']='price';self.send('इसे मुझे सौ रुपये में बेचना है');self.assertEqual(self.s['product']['price'],100)
        self.assertEqual(self.s['stage'],'price_confirm');self.send('হ্যাঁ');self.assertEqual(self.s['stage'],'price_confirm')
        self.ai.structured.assert_not_called()
    def test_wrapped_names_are_cleaned_and_ai_cannot_insert_generic_intent(self):
        self.send('sell a new product');self.send('it is a phone');self.assertEqual(self.s['product']['name'],'Phone')
        p={};self.assertFalse(apply_details(p,{'name':'मुझे नया सामान बेचना है'}));self.assertEqual(p,{})
        self.assertTrue(apply_details(p,{'name':'this is a bottle'}));self.assertEqual(p['name'],'Bottle')
    def test_number_rules_reject_ranges_negations_negative_and_unrelated_units(self):
        for text,key in [('साठ से सौ','cost'),('-5','cost'),('not 100','cost'),('10 to 20','quantity'),('I have ten items','cost'),('sixty rupees','quantity')]:
            with self.subTest(text=text):self.assertIsNone(spoken_number(text,key,number))
        for text,key,value in [('sixty rupees','cost',60),('I have ten items','quantity',10),('twenty five','quantity',25),('३०० रुपये','price',300),('एक सौ तीस रुपये में','price',130),('one hundred fifty rupees','price',150)]:
            self.assertEqual(spoken_number(text,key,number),value)
    def test_cancel_and_listing_navigation_are_not_product_names(self):
        self.send('sell a new product');self.send('Show me my product listings');self.assertNotIn('name',self.s['product']);self.assertEqual(self.s['_navigate'],'/listings')
        self.send('cancel');self.assertEqual(self.s['stage'],'chat');self.assertEqual(self.s['product'],{})
    def test_short_literal_hindi_yes_keeps_negated_and_compound_speech_unapproved(self):
        self.assertEqual(decision('हा','hi-IN'),'yes')
        for phrase in ('हा लेकिन कीमत बदलो','not yes','maybe'):
            self.assertIsNone(decision(phrase,'hi-IN'))
if __name__=='__main__':unittest.main()
