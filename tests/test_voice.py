import unittest
from unittest.mock import Mock
from voice import decision, readback, present, dynamic_readback
from engine import initial

class VoiceTests(unittest.TestCase):
    def test_exact_only(self):
        for lang,yes,no in [('hi-IN','हाँ','नहीं'),('te-IN','అవును','కాదు'),('kn-IN','ಹೌದು','ಇಲ್ಲ'),('ta-IN','ஆம்','இல்லை'),('en-IN','yes','no')]:
            self.assertEqual(decision(yes,lang),'yes'); self.assertEqual(decision(no,lang),'no')
            self.assertIsNone(decision(yes+' maybe',lang))
        for text in ['okay','correct','yes but not yet','not yes','yes no','sure maybe']:
            self.assertIsNone(decision(text,'en-IN'))
    def test_exact_saved_details(self):
        p={'name':'Basket','material':'Bamboo','story':'Family craft','cost':150,'quantity':20,'category':'Basket','price':350,'photo':'abc','dimensions':'30 cm'}
        for lang in ['hi-IN','kn-IN','te-IN','ta-IN','en-IN']:
            review=readback('final_confirm',p,lang)
            for value in ['Basket','Bamboo','Family craft','150','20','350','30 cm']:
                self.assertIn(value,review)
    def test_dynamic_translation_placeholders(self):
        ai=Mock(ready=True);s=initial();s.update(stage='price_confirm',language='ne-IN',product={'price':350,'cost':150})
        ai.structured.return_value={'template':'बिक्री मूल्य {price} रुपैयाँ, लागत {cost} रुपैयाँ। हो वा होइन?'}
        self.assertIn('350',dynamic_readback(s,'price_confirm',ai,'session'));self.assertIn('150',dynamic_readback(s,'price_confirm',ai,'session'));self.assertEqual(ai.structured.call_count,1)
        s.pop('readback_templates');ai.structured.return_value={'template':'हो वा होइन {price}'}
        self.assertIsNone(dynamic_readback(s,'price_confirm',ai,'session'))
        reply,evidence,lang,allowed=present(s,'price','original',ai,'session',direct=True)
        self.assertFalse(allowed);self.assertEqual(lang,'en-IN');self.assertIn('350',reply)
    def test_narration_retains_evidence_and_rejects_new_numeric_claim(self):
        ai=Mock(ready=True); s=initial();s['language']='hi-IN';s['stage']='price'
        canonical='Possible price ₹350, not verified. What price would you like?'
        ai.chat.return_value='करीब 350 रुपये। कितने में बेचेंगे?'
        reply,evidence,lang,_=present(s,'photo',canonical,ai,'session','photo')
        self.assertEqual(lang,'hi-IN');self.assertEqual(evidence,canonical);self.assertIn('350',reply)
        ai.chat.return_value='99999 रुपये';reply,evidence,lang,_=present(s,'photo',canonical,ai,'session','photo')
        self.assertEqual(reply,canonical);self.assertEqual(lang,'en-IN')
