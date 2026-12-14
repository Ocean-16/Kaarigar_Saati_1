import unittest
from listing_view import detail,catalog
class ListingViewTests(unittest.TestCase):
    def item(self):return {'id':'a'*32,'url':'/listing/'+'a'*32,'product':{'name':'Blue bottle','description':'A blue bottle with a silver-coloured cap and black strap.','material':'Artisan supplied','category':'Bottle','quantity':10,'price':100,'photo':'b'*32+'.jpg','photos':[{'kind':'main','file':'b'*32+'.jpg'},{'kind':'presentation','file':'c'*32+'.jpg'},{'kind':'detail','file':'d'*32+'.jpg'}]}}
    def test_gallery_price_actual_description_and_no_fabricated_sales_claims(self):
        html=detail(self.item())
        self.assertEqual(html.count('data-gallery-src='),3)
        self.assertIn('id="listingHero"',html);self.assertIn('Product description',html);self.assertIn('silver-coloured cap',html);self.assertIn('₹100',html)
        for fake in ('Add to cart','Buy now','Free delivery','5.0 stars'):self.assertNotIn(fake,html)
    def test_description_does_not_reuse_view_labels_and_html_is_escaped(self):
        item=self.item();item['product']['description']='Same photo, tilted presentation';item['product']['name']='<script>alert(1)</script>'
        html=detail(item);self.assertIn('A product description has not been confirmed yet.',html);self.assertNotIn('<script>alert(1)</script>',html)
        self.assertIn('&lt;script&gt;',html)
    def test_generic_sell_intent_is_flagged_and_copy_available_in_four_languages(self):
        item=self.item();item['product']['name']='मुझे नया सामान बेचना है'
        self.assertIn('Product name needs confirmation',detail(item))
        for language in ('en-IN','hi-IN','as-IN','te-IN'):
            self.assertIn('product-grid',detail(item,language));self.assertIn('catalog-card',catalog([item],language))
if __name__=='__main__':unittest.main()
