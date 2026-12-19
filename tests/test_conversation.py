"""Questions cannot become field values or authorize a listing."""
import copy,unittest
from unittest.mock import Mock
from engine import initial,handle
from assistant_tasks import COPY
from lyzr import LyzrError
from voice import present

class QuestionFlowTests(unittest.TestCase):
    def setUp(self):
        self.s=initial();self.ai=Mock(ready=True,upload_url='')
        self.ai.structured.return_value={'intent':'chat','reply':'You can store a basket in a cool, dry place.'}
    def send(self,text):
        return handle(self.s,text,self.ai,'test-account',[],[],lambda _:self.fail('Questions cannot publish'))
    def test_other_questions_pause_draft_and_explicit_resume_restores_next_field(self):
        for language in COPY:
            self.s=initial();self.s['language']=language
            self.send('sell a new product');self.send('Basket');before=copy.deepcopy(self.s['product'])
            self.send('other questions');self.assertEqual(self.s['conversation_mode'],'questions')
            reply=self.send('Tell me a joke');self.assertIn('cool, dry',reply)
            self.assertEqual(self.s['stage'],'collect:material');self.assertEqual(self.s['product'],before)
            self.send('yes');self.assertEqual(self.s['product'],before)
            self.send('continue my product');self.assertNotIn('conversation_mode',self.s)
            self.send('Bamboo');self.assertEqual(self.s['product']['material'],'Bamboo')
    def test_multilingual_questions_and_uncertainty_are_not_product_names(self):
        for language,question,unclear in [('en-IN','What can you do','I do not know'),('hi-IN','आप मेली क्या कर सकते हैं','मुझे नहीं बता'),('as-IN','আপুনি কোন','মই নাজানো'),('te-IN','మీరెవరు','నాకు తెలియదు')]:
            self.s=initial();self.s['language']=language;self.send('sell a new product')
            self.assertTrue(self.send(question));self.assertTrue(self.send(unclear))
            self.assertEqual(self.s['stage'],'collect:name');self.assertEqual(self.s['product'],{})
        self.ai.structured.assert_not_called()
    def test_questions_at_each_stage_ignore_model_field_updates(self):
        self.ai.structured.return_value={'intent':'update','reply':'Keep it dry.','details':{'name':'Injected','cost':1},'selling_price':1}
        for stage in ['collect:name','collect:material','collect:story','collect:cost','collect:quantity','collect:category','photo','price','price_confirm','final_confirm','edit']:
            self.s=initial();self.s.update(stage=stage,product={'name':'Basket','cost':100,'price':200,'photo':'original.jpg'},photo_preview={'id':'pending'})
            before=copy.deepcopy(self.s)
            reply=self.send('How do I store my baskets?')
            self.assertEqual(reply,'Keep it dry.');self.assertEqual(self.s['product'],before['product']);self.assertEqual(self.s['stage'],stage);self.assertEqual(self.s['photo_preview'],before['photo_preview'])
            visible,_,_,approval=present(self.s,stage,reply,self.ai,'test',self.s.pop('_event'))
            self.assertEqual(visible,'Keep it dry.');self.assertFalse(approval,'a side question must not read another approval request')
    def test_budget_failure_explains_question_failure_without_form_prompt(self):
        self.ai.structured.side_effect=LyzrError('request_budget')
        for locale in COPY:
            self.s=initial();self.s.update(stage='collect:name',language=locale,conversation_mode='questions')
            reply=self.send('Tell me about block printing')
            self.assertNotEqual(reply,COPY[locale]['fields'][0]);self.assertEqual(self.s['product'],{});self.assertEqual(self.s['_task_language'],locale)
        self.assertEqual(self.ai.structured.call_count,len(COPY),'one provider attempt per question, no paid retry or narration')
    def test_without_provider_question_does_not_advance_form(self):
        self.ai.ready=False;self.s['stage']='collect:name';self.send('Who invented the telephone?')
        self.assertEqual(self.s['stage'],'collect:name');self.assertEqual(self.s['product'],{})
    def test_apology_does_not_become_a_product_name(self):
        self.s['stage']='collect:name'
        self.send('Sorry.')
        self.assertEqual(self.s['stage'],'collect:name')
        self.assertEqual(self.s['product'],{})
        self.ai.structured.assert_not_called()
    def test_plain_field_answer_still_uses_no_credits(self):
        self.send('sell a new product');self.send('This is a blue vase');self.send('Clay');self.send('My grandmother taught me how to make it')
        self.assertEqual(self.s['product']['story'],'My grandmother taught me how to make it');self.assertEqual(self.s['stage'],'collect:cost');self.ai.structured.assert_not_called()
    def test_followup_question_context_and_no_autoresume(self):
        self.s['history']=[{'role':'user','text':'Tell me about block printing'},{'role':'assistant','text':'Use a carved block to print fabric.'}]
        self.send('other questions');self.send('And how do I clean that block?')
        prompt=self.ai.structured.call_args.args[1];self.assertIn('carved block',prompt);self.assertIn('CURRENT user question: And how do I clean that block?',prompt)
        self.assertEqual(self.s['stage'],'chat')
    def test_explicit_selling_request_can_leave_question_mode(self):
        self.s['conversation_mode']='questions'
        self.ai.structured.return_value={'intent':'sell','reply':'What material is it made from?','details':{'name':'Blue basket'}}
        self.send('I want to sell a blue basket')
        self.assertNotIn('conversation_mode',self.s);self.assertEqual(self.s['product']['name'],'Blue basket')
        self.assertEqual(self.s['stage'],'collect:material')
    def test_explanation_of_material_prices_does_not_trigger_supplier_search(self):
        self.send('Why do clay prices vary?')
        self.assertNotIn('material_request',self.s);self.ai.structured.assert_called_once()

    def test_resume_review_requires_fresh_review_then_separate_approval(self):
        self.s.update(stage='final_confirm',conversation_mode='questions',product={'name':'Basket','material':'Bamboo','story':'','cost':100,'quantity':1,'category':'Basket','price':200,'photo':'p.jpg'})
        self.send('yes');self.assertEqual(self.s['stage'],'final_confirm')
        reply=self.send('continue my product');self.assertNotIn('conversation_mode',self.s)
        visible,_,_,approval=present(self.s,'final_confirm',reply,self.ai,'test')
        self.assertIn('Basket',visible);self.assertTrue(approval);self.assertEqual(self.s['stage'],'final_confirm')
if __name__=='__main__':unittest.main()
