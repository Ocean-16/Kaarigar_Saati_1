import unittest
from PIL import Image, ImageDraw, ImageFilter
from photo_quality import quality_issue, GLARE, BLUR, BRIGHT, DARK, FLAT, HAZY

class QualityChecks(unittest.TestCase):
    def setUp(self):
        self.frame=Image.new('RGB',(640,480),'white')
        draw=ImageDraw.Draw(self.frame)
        draw.rectangle((124,50,512,430),fill='#973932')
        for x in range(140,510,15):
            draw.line((x,60,x,420),fill='#eda037',width=4)

    def test_clear_item_on_white(self):
        self.assertIsNone(quality_issue(self.frame))

    def test_soft_focus(self):
        for radius in [4,9]:
            self.assertEqual(quality_issue(self.frame.filter(ImageFilter.GaussianBlur(radius))),BLUR)

    def test_over_and_underexposure(self):
        self.assertEqual(quality_issue(self.frame.point(lambda x:235+x*.07)),BRIGHT)
        self.assertEqual(quality_issue(self.frame.point(lambda x:x*.12)),DARK)

    def test_haze_and_empty_frame(self):
        self.assertEqual(quality_issue(self.frame.point(lambda x:160+x*.14)),HAZY)
        self.assertEqual(quality_issue(Image.new('RGB',(400,400),'gray')),FLAT)

    def test_local_glare(self):
        ImageDraw.Draw(self.frame).ellipse((251,182,385,301),fill='white')
        self.assertEqual(quality_issue(self.frame),GLARE)
