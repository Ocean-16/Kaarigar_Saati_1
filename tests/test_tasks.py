import copy
import os
import tempfile
import unittest
from unittest.mock import patch
from assistant_tasks import COPY
from engine import initial, handle
from material_market import research, report
from voice import present

class Offline:
    ready=False
    upload_url=''

class TasksTests(unittest.TestCase):
    def send(self,s,text):
        return handle(s,text,Offline(),'test',[],[],lambda _:self.fail('A task must not publish'))

    def test_three_tasks_in_four_languages_and_product_intake(self):
        for language,pack in COPY.items():
            with self.subTest(language=language):
                s=initial();s['language']=language
                self.assertEqual(self.send(s,'other questions'),pack['other_prompt'])
                self.assertEqual(self.send(s,'sell a new product'),pack['fields'][0])
                self.assertEqual(self.send(s,'Basket'),pack['fields'][1])
                product=copy.deepcopy(s['product'])
                self.assertIn('0',self.send(s,'check product stats'))
                self.assertEqual(s['stage'],'collect:material');self.assertEqual(s['product'],product)
                self.send(s,'sell a new product');self.assertEqual(s['product'],product)

    def test_previous_sales_opens_catalogue_without_losing_a_draft(self):
        for text in ('previous sales','show my past sales','check product stats','sales history','Previous products & sales'):
            with self.subTest(text=text):
                s=initial()
                self.send(s,'sell a new product')
                self.send(s,'Basket')
                self.send(s,text)
                self.assertEqual(s.get('_navigate'),'/listings')
                self.assertEqual(s['product']['name'],'Basket')

    def test_non_selling_contexts_preserve_draft_and_cannot_approve(self):
        for language in COPY:
            s=initial();s.update(language=language,stage='final_confirm',product={'name':'Basket','material':'Bamboo','story':'','cost':100,'quantity':2,'category':'Basket','price':200,'photo':'a'*32+'.jpg'})
            before=copy.deepcopy(s['product']);published=[]
            def send(text):return handle(s,text,Offline(),'test',[],[],published.append)
            send('check product stats');self.assertEqual(s['active_task'],'records')
            send('yes');self.assertEqual(s['stage'],'final_confirm');self.assertFalse(published)
            send('other questions');self.assertEqual(s['active_task'],'questions')
            send('raw material prices');self.assertEqual(s['active_task'],'materials')
            self.assertEqual(s['product'],before)
            send('continue my product');self.assertEqual(s['active_task'],'product');self.assertNotIn('conversation_mode',s)
            self.assertEqual(s['product'],before)

    def test_real_saved_record_arithmetic_no_fake_sales(self):
        from assistant_tasks import stats
        s=initial()
        result=stats(s,[{'id':'one'},{'id':'two'}],[{'name':'Basket','quantity':3,'total':750},{'name':'Cloth','quantity':2,'total':525.5}])
        self.assertIn('2 saved',result);self.assertIn('5 items',result);self.assertIn('1,275.50',result)
        self.assertIn('no recorded sales',stats(s,[],[]))

    def test_market_request_is_separate_from_product_and_search_once(self):
        s=initial();self.send(s,'sell a new product');self.send(s,'Basket')
        original=copy.deepcopy(s['product'])
        with patch('assistant_tasks.material_research',return_value={'status':'unconfigured','items':[]}) as search:
            self.assertIn('Which raw material',self.send(s,'raw material prices'))
            self.send(s,'cotton yarn, 20 count')
            self.assertEqual(s['material_request']['awaiting'],'unit')
            self.send(s,'per kilogram');search.assert_not_called()
            reply=self.send(s,'Bengaluru')
            search.assert_called_once();self.assertIn('not connected',reply)
            self.assertNotIn('material_request',s);self.assertEqual(s['product'],original)
            self.assertEqual(s['stage'],'collect:material')
        self.send(s,'continue my product')
        self.send(s,'Bamboo');self.assertEqual(s['product']['material'],'Bamboo')

    def test_full_question_search_and_price_review_interruption(self):
        s=initial();s.update(stage='price_confirm',product={'price':500,'cost':200})
        with patch('assistant_tasks.material_research',return_value={'status':'limit','items':[]}) as search:
            reply=self.send(s,'What is the price of bamboo per kg in Bengaluru?')
            self.assertIn('allowance',reply);search.assert_called_once()
            fields=search.call_args.args[0];self.assertEqual(fields['material'],'bamboo');self.assertEqual(fields['location'],'Bengaluru')
            event=s.pop('_event');visible,evidence,language,approval=present(s,'price_confirm',reply,Offline(),'test',event)
            self.assertEqual(visible,reply);self.assertFalse(approval);self.assertEqual(s['stage'],'price_confirm')

    def test_cancel_search_keeps_product_and_task_switch_clears_pending(self):
        s=initial();self.send(s,'sell a new product');self.send(s,'raw material prices')
        self.send(s,'cancel');self.assertEqual(s['stage'],'collect:name');self.assertNotIn('material_request',s)
        self.send(s,'raw material prices');self.send(s,'check product stats');self.assertNotIn('material_request',s)
        self.send(s,'raw material prices');self.send(s,'other questions');self.assertNotIn('material_request',s)

    def test_regional_stats_sell_and_material_intents(self):
        for language,sell,stats,material in [
            ('hi-IN','नया सामान बेचना है','मेरी बिक्री','कच्चे माल की कीमत'),
            ('as-IN','নতুন সামগ্ৰী বিক্ৰী কৰিব বিচাৰোঁ','বিক্ৰীৰ হিচাপ','কেঁচামালৰ দাম'),
            ('te-IN','కొత్త వస్తువు అమ్మాలి','గత అమ్మకాలు','ముడి పదార్థాల ధరలు')]:
            s=initial();s['language']=language
            self.send(s,sell);self.assertEqual(s['stage'],'collect:name')
            self.send(s,stats);self.assertFalse(s['product'])
            self.send(s,material);self.assertEqual(s['material_request']['awaiting'],'material')

    def test_packaging_advice_preserves_draft_and_matches_product(self):
        cases = [
            ('en-IN', ['clay pot','large','yes','30 rupees'], 'protective+packaging'),
            ('hi-IN', ['साड़ी','छोटा','नहीं','50 रुपये'], 'paper+mailers'),
            ('as-IN', ['মাটিৰ পাত্ৰ','মজলীয়া','হয়','৩০ টকা'], 'protective+packaging'),
            ('te-IN', ['బుట్ట','పెద్దది','కాదు','50 రూపాయలు'], 'kraft+paper'),
        ]
        for locale, answers, supplier in cases:
            state=initial()
            state.update(language=locale,stage='collect:cost',product={'name':'Existing product'})
            self.send(state,'packaging help')
            for answer in answers:
                response=self.send(state,answer)
            self.assertIn(supplier,response)
            self.assertEqual(state['stage'],'collect:cost')
            self.assertEqual(state['product'],{'name':'Existing product'})
            self.assertNotIn('packaging_request',state)
            self.send(state,'packaging help')
            self.send(state,'cancel')
            self.assertNotIn('packaging_request',state)

class MaterialMarketTests(unittest.TestCase):
    def test_quota_cache_contract_and_no_unit_aggregation(self):
        with tempfile.TemporaryDirectory() as root,patch.dict(os.environ,{'SAATI_DATA_DIR':root,'TAVILY_API_KEY':'test','TAVILY_MAX_REQUESTS':'1'}),patch('material_market.requests.post') as post:
            post.return_value.status_code=200
            post.return_value.json.return_value={'results':[
                {'title':'Supplier','url':'https://example.com/one','content':'Cotton yarn Rs 250 / kg, minimum order 10 kg. GST extra.'},
                {'title':'Another','url':'https://other.example/two','content':'Cotton yarn ₹900 per bundle, 5 kg bundle.'},
                {'title':'Unsafe','url':'javascript:alert(1)','content':'Rs 1'},
                {'title':'Duplicate','url':'https://example.com/one','content':'Rs 0'}]}
            query={'material':'cotton yarn','unit':'per kg','location':'Bengaluru'}
            result=research(query);self.assertEqual(len(result['items']),2)
            reply,evidence=report(result,query,COPY['en-IN'])
            self.assertIn('/ kg',evidence);self.assertIn('per bundle',evidence)
            self.assertNotIn('median',result);self.assertNotIn('low',result)
            self.assertIn('not a verified base price',reply)
            self.assertTrue(research(query)['cached']);self.assertEqual(post.call_count,1)
            self.assertEqual(research({**query,'material':'clay'})['status'],'limit')
            payload=post.call_args.kwargs['json']
            self.assertEqual(payload['search_depth'],'basic');self.assertFalse(payload['auto_parameters']);self.assertFalse(payload['include_answer'])

    def test_failures_missing_key_and_price_free_sources(self):
        query={'material':'bamboo','unit':'piece','location':'Assam'}
        with patch.dict(os.environ,{'TAVILY_API_KEY':''}),patch('material_market.requests.post') as post:
            self.assertEqual(research(query)['status'],'unconfigured');post.assert_not_called()
        with tempfile.TemporaryDirectory() as root,patch.dict(os.environ,{'SAATI_DATA_DIR':root,'TAVILY_API_KEY':'test'}),patch('material_market.requests.post') as post:
            post.return_value.status_code=402
            self.assertEqual(research(query)['status'],'limit');self.assertEqual(post.call_count,1)
            post.return_value.status_code=200
            post.return_value.json.return_value={'results':[{'title':'Supplier','url':'https://example.com','content':'Contact us for a quote'}]}
            result=research(query);reply,evidence=report(result,query,COPY['en-IN'])
            self.assertIn('do not give a clear rupee price',reply);self.assertIn('https://example.com',evidence)

class ConversationProviderTests(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory();self.addCleanup(temp.cleanup)
        env=patch.dict(os.environ,{'SAATI_DATA_DIR':temp.name,'LYZR_MAX_REQUESTS_PER_DAY':'100'})
        env.start();self.addCleanup(env.stop)
    def test_conversation_uses_lyzr_even_with_legacy_local_settings(self):
        from lyzr import Lyzr
        with patch.dict(os.environ,{'LYZR_API_KEY':'test-key','LYZR_AGENT_ID':'test-agent','SAATI_AI_PROVIDER':'ollama','OLLAMA_MODEL':'test-local-model','LYZR_CHAT_URL':'https://agent-prod.studio.lyzr.ai/v3/inference/chat/'}),patch('lyzr.requests.post') as post:
            post.return_value.json.return_value={'response':{'intent':'chat','reply':'Keep baskets dry.'}}
            agent=Lyzr()
            self.assertIn('dry',agent.structured('test-account','Craft question')['reply'])
            self.assertEqual(post.call_args.args[0],'https://agent-prod.studio.lyzr.ai/v3/inference/chat/')
            self.assertEqual(post.call_args.kwargs['headers'],{'x-api-key':'test-key'})
            self.assertEqual(post.call_args.kwargs['json']['agent_id'],'test-agent')
            self.assertNotIn('model',post.call_args.kwargs['json'])
