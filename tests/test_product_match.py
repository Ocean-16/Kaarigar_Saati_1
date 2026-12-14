import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch
from engine import initial, photo
from product_match import check_photo
from setup_vision import MODEL_DIR

class ProductMatchTests(unittest.TestCase):
    def setUp(self):
        self.state=initial()
        self.state.update(stage='photo',product={'name':'Saree','material':'silk','cost':500})
        self.ai=Mock(ready=True,upload_url='mock')
        self.temp=TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path=Path(self.temp.name)/'capture.jpg'
        self.path.write_bytes(b'one')
        market=patch('engine.research',return_value={'items':[]})
        self.search=market.start()
        self.addCleanup(market.stop)

    def submit(self):
        return photo(self.state,'item.jpg',self.path,self.ai,'test',(600,600),False)

    def test_unrelated_product_cannot_be_confirmed(self):
        for label in ['a toy','a pot','a basket']:
            with patch('product_match.scores',return_value=('a saree',{'a saree':17,label:29})):
                self.assertIn(label,self.submit())
                self.assertEqual(self.state['stage'],'photo')
                self.assertNotIn('photo',self.state['product'])
                self.search.assert_not_called()
                self.ai.image_asset.assert_not_called()

    @patch('engine.check_photo',return_value=('uncertain',None))
    def test_uncertain_but_usable_photo(self,_):
        self.ai.ready=False
        self.submit()
        self.assertEqual(self.state['stage'],'price')
        self.search.assert_called_once()

    def test_missing_model_does_not_loop(self):
        self.ai.ready=False
        with patch('product_match.scores',side_effect=OSError):
            self.submit()
        self.assertEqual(self.state['stage'],'price')

    @unittest.skipUnless((MODEL_DIR/'model_quantized.onnx').exists(),'Run setup_vision.py for model tests')
    def test_toy_car_for_saree(self):
        from PIL import Image, ImageDraw
        im=Image.new('RGB',(600,600),'white')
        d=ImageDraw.Draw(im)
        d.rounded_rectangle((51,255,550,398),radius=46,fill='#d12318')
        d.polygon([(139,264),(204,160),(363,160),(458,265)],fill='#d12318')
        d.polygon([(165,249),(215,173),(273,173),(273,249)],fill='#89c6df')
        d.polygon([(292,249),(292,173),(355,173),(426,249)],fill='#89c6df')
        for x in [159,434]:
            for r,c in [(73,'black'),(42,'gray'),(28,'yellow')]:
                d.ellipse((x-r,376-r,x+r,376+r),fill=c)
        im.save(self.path)
        self.assertIn('a toy',self.submit())
        self.assertEqual(self.state['stage'],'photo')
        self.search.assert_not_called()
        self.assertEqual(check_photo(self.path,{'name':'toy','material':'plastic'})[0],'match')
