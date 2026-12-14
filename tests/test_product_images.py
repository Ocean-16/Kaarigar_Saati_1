"""Real image transforms with explicit fixture masks; no model downloads or APIs."""
import base64
import io
from pathlib import Path
import tempfile
import unittest
from PIL import Image,ImageDraw,ImageFilter
from product_images import prepare,PhotoQualityError,discard


def fixture(size=(900,1100)):
    image=Image.new('RGB',size,'#b8bfc5');draw=ImageDraw.Draw(image)
    box=(size[0]//4,size[1]//8,3*size[0]//4,7*size[1]//8)
    draw.ellipse(box,fill='#ae7144',outline='#52361f',width=8)
    for y in range(box[1]+50,box[3]-20,45):draw.line((box[0]+25,y,box[2]-25,y),fill='#e8c58e',width=5)
    mask=Image.new('L',size,0);ImageDraw.Draw(mask).ellipse(box,fill=255)
    buffer=io.BytesIO();exif=Image.Exif();exif[270]='private-fixture-metadata'
    image.save(buffer,'JPEG',quality=96,exif=exif)
    return base64.b64encode(buffer.getvalue()).decode(),mask

class ProductImageTests(unittest.TestCase):
    def test_three_distinct_views_white_main_transparency_and_metadata_removal(self):
        encoded,mask=fixture()
        with tempfile.TemporaryDirectory() as folder:
            result=prepare(encoded,folder,mask_function=lambda _:mask)
            self.assertEqual(result['views'],['main','presentation','detail'])
            self.assertFalse(result['new_angle_generated']);self.assertFalse(result['product_details_generated'])
            for kind in ('main','presentation','detail'):
                with Image.open(Path(folder)/result['files'][kind]) as image:
                    self.assertEqual(image.size,(2000,2000));self.assertEqual(image.mode,'RGB')
                    self.assertFalse(image.getexif())
                    if kind=='main':self.assertEqual(image.getpixel((0,0)),(255,255,255))
            with Image.open(Path(folder)/result['files']['cutout']) as image:
                self.assertEqual(image.mode,'RGBA');self.assertEqual(image.getchannel('A').getextrema(),(0,255))
            data=[(Path(folder)/result['files'][kind]).read_bytes() for kind in ('main','presentation','detail')]
            self.assertEqual(len(set(data)),3)
            for name in result['files'].values():self.assertNotIn(b'private-fixture-metadata',(Path(folder)/name).read_bytes())
            self.assertIn('limited_detail',result['warnings'])
            discard(result,folder);self.assertFalse(list(Path(folder).iterdir()))

    def test_bad_small_blank_and_failed_foreground_photos_request_retake_without_files(self):
        with tempfile.TemporaryDirectory() as folder:
            for size in ((100,100),(900,900)):
                image=Image.new('RGB',size,'#777777');output=io.BytesIO();image.save(output,'JPEG')
                with self.assertRaises(PhotoQualityError):prepare(base64.b64encode(output.getvalue()).decode(),folder)
            encoded,mask=fixture()
            for invalid in (Image.new('L',mask.size,0),Image.new('L',mask.size,255)):
                with self.assertRaises(PhotoQualityError) as caught:prepare(encoded,folder,mask_function=lambda _:invalid)
                self.assertEqual(caught.exception.reason,'background')
            self.assertFalse(list(Path(folder).iterdir()))

    def test_substantial_border_contact_shows_preview_with_review_note(self):
        encoded,mask=fixture()
        edge=Image.new('L',mask.size,0);ImageDraw.Draw(edge).rectangle((0,50,400,900),fill=255)
        with tempfile.TemporaryDirectory() as folder:
            result=prepare(encoded,folder,mask_function=lambda _:edge)
            self.assertIn('check_framing',result['warnings'])
            self.assertTrue((Path(folder)/result['files']['main']).exists())

    def test_existing_transparent_input_preserves_its_mask_without_running_model(self):
        encoded,mask=fixture();raw=Image.open(io.BytesIO(base64.b64decode(encoded))).convert('RGBA');raw.putalpha(mask)
        output=io.BytesIO();raw.save(output,'PNG')
        with tempfile.TemporaryDirectory() as folder:
            result=prepare(base64.b64encode(output.getvalue()).decode(),folder,mask_function=lambda _:self.fail('No second segmentation for a cutout'))
            self.assertTrue((Path(folder)/result['files']['main']).is_file())

    def test_faint_border_background_does_not_reject_clear_product(self):
        encoded,mask=fixture()
        # Low-confidence background leakage must not be mistaken for truncation.
        ImageDraw.Draw(mask).rectangle((300,0,330,160),fill=20)
        with tempfile.TemporaryDirectory() as folder:
            result=prepare(encoded,folder,mask_function=lambda _:mask)
            self.assertNotIn('check_framing',result['warnings'])
            self.assertTrue((Path(folder)/result['files']['main']).exists())

    def test_isolated_confident_border_speck_does_not_trigger_framing_note(self):
        encoded,mask=fixture();mask.putpixel((0,100),255)
        with tempfile.TemporaryDirectory() as folder:
            result=prepare(encoded,folder,mask_function=lambda _:mask)
            self.assertNotIn('check_framing',result['warnings'])

    def test_heavily_blurred_photo_requests_retake_before_model_inference(self):
        encoded,_=fixture()
        source=Image.open(io.BytesIO(base64.b64decode(encoded))).filter(ImageFilter.GaussianBlur(35))
        raw=io.BytesIO();source.save(raw,'JPEG')
        with tempfile.TemporaryDirectory() as folder:
            with self.assertRaises(PhotoQualityError):
                prepare(base64.b64encode(raw.getvalue()).decode(),folder,mask_function=lambda _:self.fail('Bad image must not reach model'))

    def test_discard_never_follows_untrusted_paths(self):
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'keep.txt';path.write_text('keep')
            discard({'files':{'bad':'../keep.txt','other':str(path)}},folder)
            self.assertTrue(path.exists())
