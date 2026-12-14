import copy,unittest
from demo_market import catalogue,search,params,browse,detail,COPY,SAMPLES

class DemoMarketTests(unittest.TestCase):
    def item(self,name='Blue bottle'):
        return {'id':'a'*32,'mode':'demo','status':'demo_listed','url':'/listing/'+'a'*32,'product':{'name':name,'description':'A blue bottle and carry strap.','material':'Artisan supplied','category':'Bottle','quantity':10,'price':100,'photo':'b'*32+'.jpg','photos':[{'kind':'main','file':'b'*32+'.jpg'},{'kind':'presentation','file':'c'*32+'.jpg'}]}}
    def options(self,**kw):return params({k:[v] for k,v in kw.items()})
    def test_samples_and_published_items_only_never_mutate_original(self):
        owner=self.item();before=copy.deepcopy(owner)
        draft=self.item('Not published');draft['status']='draft'
        items=catalogue([owner,draft]);self.assertEqual(len(items),len(SAMPLES)+1);self.assertEqual(items[0]['kind'],'mine');self.assertEqual(owner,before)
        self.assertEqual(len(catalogue([])),6)
    def test_search_by_name_exact_id_formatted_id_and_regional_name(self):
        items=catalogue([self.item()])
        for query in ['Blue bottle','bottle blue','A'*32,'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa']:
            self.assertEqual([x['id'] for x in search(items,self.options(q=query))],['a'*32])
        for query in ['DEMO-VASE-001','demo vase 001','फूलदान','నీలి','ফুলদানি']:
            self.assertIn('DEMO-VASE-001',[x['id'] for x in search(items,self.options(q=query))])
        self.assertEqual(search(items,self.options(q='unfindable xyz')),[])
    def test_source_category_sort_and_no_fabricated_stock_or_ratings(self):
        items=catalogue([self.item()])
        self.assertEqual(len(search(items,self.options(source='mine'))),1)
        pottery=search(items,self.options(category='Pottery'));self.assertEqual(len(pottery),2)
        ordered=search(items,self.options(sort='low'));values=[x['product']['price'] for x in ordered];self.assertEqual(values,sorted(values))
        page=browse(items,self.options(),True)
        for fake in ['Free delivery','Buy now','5.0 stars','Only 3 left','Sponsored']:self.assertNotIn(fake,page)
        self.assertIn('Not Amazon',page);self.assertIn('Sample product',page);self.assertIn('Your published listing',page)
    def test_query_and_product_html_escaped_in_four_languages(self):
        item=self.item('<script>alert(1)</script>');items=catalogue([item])
        for locale in COPY:
            p=self.options(lang=locale,q='"><script>alert(2)</script>')
            page=browse(items,p,True);product=detail(items[0],items,p,True)
            self.assertNotIn('<script>alert(',page);self.assertNotIn('<script>alert(',product)
            self.assertIn('&lt;script&gt;',page);self.assertIn('&lt;script&gt;',product)
            self.assertIn('name="q"',page);self.assertIn('productId',product)
    def test_detail_uses_actual_listing_photo_values_and_id(self):
        items=catalogue([self.item()]);page=detail(items[0],items,self.options(),True)
        self.assertIn('₹100',page);self.assertIn('A blue bottle and carry strap.',page)
        self.assertEqual(page.count('data-image='),2);self.assertIn('a'*32,page)
        self.assertNotIn('Fictional catalogue item.',page)
        sample_page=detail(items[1],items,self.options(),True);self.assertIn('Fictional catalogue item.',sample_page)
    def test_invalid_filters_are_bounded_and_do_not_create_routes(self):
        p=self.options(q='x'*1000,sort='hacked',category='<script>',source='all-users',lang='../../etc')
        self.assertEqual(len(p['q']),160);self.assertEqual(p['sort'],'');self.assertEqual(p['source'],'');self.assertEqual(p['lang'],'en-IN')
if __name__=='__main__':unittest.main()
