import os, tempfile, unittest
from unittest.mock import patch, Mock
from engine import initial, handle, photo
from market import research
from lyzr import Lyzr

class Agent:
    ready=True; upload_url=''
    def __init__(self): self.result={}
    def structured(self,*args): return self.result

class V2Tests(unittest.TestCase):
    def setUp(self):
        matcher=patch('engine.check_photo',return_value=('match','a basket'))
        matcher.start(); self.addCleanup(matcher.stop)

    def test_natural_extraction_interruptions_and_approvals(self):
        ai=Agent(); s=initial(); listings=[]
        def send(text,result=None):
            if result is not None: ai.result=result
            return handle(s,text,ai,'test',listings,[],listings.append)
        send('I want to sell 20 bamboo baskets that cost 150 each',{'intent':'sell','reply':'Tell me about your craft.','language':'hi-IN','details':{'name':'Bamboo basket','material':'Bamboo','cost':150,'quantity':20,'category':'Basket','price':5}})
        self.assertEqual(s['product']['quantity'],20); self.assertNotIn('price',s['product']); self.assertEqual(s['stage'],'collect:story')
        send('Actually 25, my grandmother taught me',{'intent':'update','reply':'Please show a photo.','details':{'quantity':25,'story':'Grandmother taught me'}})
        self.assertEqual(s['stage'],'photo'); self.assertEqual(s['language'],'hi-IN')
        send('How do I store baskets?',{'intent':'chat','reply':'Keep dry.'}); self.assertEqual(s['stage'],'photo')
        with patch('engine.research',return_value={'status':'unconfigured','items':[]}): photo(s,'a.jpg',None,ai,'test',(600,600),False)
        send('teen sau',{'intent':'update','reply':'300 rupees','selling_price':300}); self.assertEqual(s['stage'],'price_confirm')
        send('maybe',{'intent':'update','reply':'approved','approve':True}); self.assertEqual(s['stage'],'price_confirm'); self.assertFalse(listings)
        send('yes'); self.assertEqual(s['stage'],'final_confirm'); self.assertFalse(listings)
        send('yes'); self.assertEqual(len(listings),1)
    def test_correction_invalidates_approval(self):
        s=initial();s.update(stage='final_confirm',product={'name':'Basket','material':'Bamboo','story':'','cost':100,'quantity':3,'category':'Basket','price':200,'photo':'a.jpg'})
        ai=Agent();ai.result={'intent':'update','reply':'Updated','details':{'quantity':4}}
        handle(s,'Actually four',ai,'test',[],[],lambda x:self.fail('published'))
        self.assertEqual(s['stage'],'photo');self.assertNotIn('price',s['product'])
    def test_market_cache_cap_filter(self):
        with tempfile.TemporaryDirectory() as d, patch.dict(os.environ,{'SAATI_DATA_DIR':d,'SERPER_API_KEY':'mock','SERPER_MAX_REQUESTS':'1'}), patch('market.requests.post') as post:
            post.return_value.status_code=200
            post.return_value.json.return_value={'shopping':[{'title':'Bamboo Basket','price':'₹300','link':'https://example.com/a'},{'title':'Bamboo Basket','price':'₹400','link':'https://example.com/b'},{'title':'Basket','price':'$25','link':'https://example.com/c'},{'title':'Basket','price':'₹1','link':'javascript:alert(1)'},{'title':'Basket','price':'₹300','link':'https://example.com/a'}]}
            p={'name':'Basket','material':'Bamboo','category':'Basket'}; m=research(p)
            self.assertEqual(m['median'],350); self.assertEqual(len(m['items']),2)
            self.assertTrue(research(p)['cached']);self.assertEqual(research({'name':'Pottery'})['status'],'limit');self.assertEqual(post.call_count,1)
    def test_market_broadens_one_empty_search_and_caches_both_queries(self):
        product={'name':'Basket','material':'Thin bamboo strips woven by hand','category':'Basket'}
        rows=[{'title':'Round Basket','price':'₹450','link':'https://example.com/basket'}]
        with tempfile.TemporaryDirectory() as data, patch.dict(os.environ,{
            'SAATI_DATA_DIR':data,'SERPER_API_KEY':'mock','SERPER_MAX_REQUESTS':'2'
        }), patch('market.requests.post') as post:
            post.return_value.status_code=200
            post.return_value.json.side_effect=[{'shopping':[]},{'shopping':rows}]
            comparison=research(product)
            self.assertEqual(comparison['median'],450)
            self.assertEqual(post.call_args.kwargs['json']['q'],'Basket India')
            self.assertTrue(research(product)['cached'])
            self.assertEqual(post.call_count,2)
            self.assertEqual(research({'name':'Vase'})['status'],'limit')
    def test_market_recognizes_a_joined_category_when_name_is_an_apology(self):
        product={'name':'Sorry','material':'Silk','category':'Silksaris'}
        row={'title':'Handwoven Silk Saree','price':'₹1,450','link':'https://example.com/saree'}
        with tempfile.TemporaryDirectory() as data, patch.dict(os.environ,{
            'SAATI_DATA_DIR':data,'SERPER_API_KEY':'mock','SERPER_MAX_REQUESTS':'2'
        }), patch('market.requests.post') as post:
            post.return_value.status_code=200
            post.return_value.json.side_effect=[{'shopping':[]},{'shopping':[row]}]
            self.assertEqual(research(product)['median'],1450)
            self.assertEqual(post.call_args.kwargs['json']['q'],'silk sari India')
    def test_price_summary_and_sources_without_ai(self):
        s=initial()
        s.update(stage='photo',product={'name':'Basket','cost':200})
        market={'items':[{'name':'Basket','price':350,'url':'https://example.com/basket','source':'Shop'}],
                'median':350,'low':350,'high':350,'retrieved_at':'2026-01-01T00:00:00Z'}
        with patch('engine.research',return_value=market), patch('lyzr.requests.post') as post:
            reply=photo(s,'a.jpg',None,Lyzr(enabled=False),'session',(600,600),False)
            self.assertIn('Basket at Shop',reply)
            self.assertIn('₹350',reply)
            self.assertIn('₹150',reply)
            self.assertIn('https://example.com/basket',s['_sources'])
            post.assert_not_called()
    def test_missing_key_does_not_call(self):
        with patch.dict(os.environ,{'SERPER_API_KEY':''}),patch('market.requests.post') as post:
            self.assertEqual(research({'name':'Basket'})['status'],'unconfigured');post.assert_not_called()
    def test_repeated_lyzr_requests(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ,{'SAATI_DATA_DIR':folder,'LYZR_MAX_REQUESTS_PER_DAY':'100','LYZR_API_KEY':'fake','LYZR_AGENT_ID':'fake'}), patch('lyzr.requests.post') as post:
            post.return_value.json.return_value={'response':'hello'}
            agent=Lyzr()
            for _ in range(50):
                self.assertEqual(agent.chat('session','hi'),'hello')
            self.assertEqual(post.call_count,50)
