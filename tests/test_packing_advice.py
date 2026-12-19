import unittest

from packing_advice import WORDS, advice, craft_type, package_type


class PackingAdviceTests(unittest.TestCase):
    def test_crafts_have_distinct_presentation_types(self):
        examples = {
            'Clay pot': 'pottery',
            'Handloom textile': 'textile',
            'Bamboo basket': 'basket',
            'Wooden craft': 'wood',
            'Handmade jewellery': 'jewellery',
            'Madhubani painting': 'paper',
            'लकड़ी का सामान': 'wood',
            'বাঁহৰ পাচি': 'basket',
            'చిత్రం, కాగితం కళ': 'paper',
        }
        for product, craft in examples.items():
            with self.subTest(product=product):
                request = dict(product=product, size='medium', fragile=False, budget=50)
                self.assertEqual(craft_type(product), craft)
                _, result = advice(request, WORDS['en-IN'])
                self.assertEqual(result['craft'], craft)

    def test_fragile_wood_keeps_wood_presentation_and_uses_extra_protection(self):
        request = dict(product='Carved wooden keepsake box', size='small', fragile=True, budget=30)
        self.assertEqual(package_type(request), 'fragile')
        reply, result = advice(request, WORDS['en-IN'])
        self.assertEqual(result['craft'], 'wood')
        self.assertIn('pad all sides', reply)
        self.assertIn('protect corners', reply)
