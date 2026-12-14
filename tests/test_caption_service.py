import tempfile,unittest
from pathlib import Path
from unittest.mock import Mock,patch
from PIL import Image
import caption_service
class CaptionServiceTests(unittest.TestCase):
    def test_missing_setup_does_not_attempt_a_model_download(self):
        with tempfile.TemporaryDirectory() as folder,patch('caption_service.root',return_value=Path(folder)),patch('caption_service.session') as load:
            result=caption_service.describe('not-needed.jpg')
        self.assertEqual(result['status'],'unavailable');load.assert_not_called()
    def caption(self,text):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder);(root/'manifest.json').write_text('{}');path=root/'photo.jpg';Image.new('RGB',(400,500),'blue').save(path)
            processor=Mock();processor.return_value={};processor.decode.return_value=text
            model=Mock();model.generate.return_value=[[1]]
            with patch('caption_service.root',return_value=root),patch('caption_service.session',return_value=(processor,model)):
                return caption_service.describe(path)
    def test_background_staging_is_not_part_of_the_product_description(self):
        for caption in ('a blue water bottle on a white background','a blue water bottle sitting on a wooden table'):
            result=self.caption(caption);self.assertEqual(result['text'],'A blue water bottle.');self.assertTrue(result['needs_review'])
    def test_material_capacity_and_performance_are_not_inferred(self):
        for caption in ('a stainless steel bottle','a 500 ml bottle','a waterproof bag'):
            result=self.caption(caption);self.assertEqual(result['text'],'');self.assertEqual(result['status'],'needs_description')
if __name__=='__main__':unittest.main()
