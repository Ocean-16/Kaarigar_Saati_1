import unittest
from recognition_service import language_name


class LanguageChoice(unittest.TestCase):
    def test_one_supported_name(self):
        for words, code in [
            ('English, please.', 'en-IN'), ('Hindi mein.', 'hi-IN'),
            ('Angrezi', 'en-IN'), ('I speak Assamese.', 'as-IN'),
            ('Axomiya', 'as-IN'), ('Telugu!', 'te-IN'), ('Tamil', 'ta-IN'), ('Punjabi', 'pa-IN'), ('Marathi', 'mr-IN'), ('Bangla', 'bn-IN'),
        ]:
            self.assertEqual(language_name(words), code)

    def test_ambiguous_or_unrelated_speech(self):
        for words in ['', 'I sell baskets', 'Hindi or English', 'not Telugu',
                      'English, Hindi, Assamese, Telugu.', 'one two three four']:
            self.assertIsNone(language_name(words))
