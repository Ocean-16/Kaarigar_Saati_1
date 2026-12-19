import unittest
from unittest.mock import patch
from speech_service import pronunciation, synthesize


class LocalSpeech(unittest.TestCase):
    def test_spoken_names_and_amounts(self):
        self.assertEqual(pronunciation('Karigar Saati, PIN, ₹1,25,000.50', 'en-IN'),
                         'Kaarigar Saathi, pin, 125000.50 rupees')
        self.assertEqual(pronunciation('Kaarigar Saathi ₹750', 'hi-IN'),
                         'कारीगर साथी 750 रुपये')
        self.assertEqual(pronunciation('PIN: INR 800', 'te-IN'), 'పిన్: 800 రూపాయలు')
        self.assertEqual(pronunciation('₹800', 'kn-IN'), '800 ರೂಪಾಯಿ')
        self.assertEqual(pronunciation('one, zero, two, four', 'en-IN'), 'one, zero, two, four')
        self.assertNotIn('[', pronunciation('[[rate 25]]', 'hi-IN'))

    def test_mac_path_checks_language_and_length_first(self):
        with patch('speech_service.mac_audio', return_value=b'fixture') as voice:
            for phrase, language in [('x'*501, 'hi-IN'), ('x', 'invalid'), (' ', 'te-IN')]:
                with self.assertRaises(ValueError):
                    synthesize(phrase, language, mac=True)
            voice.assert_not_called()
            self.assertEqual(synthesize('Test local voice', 'hi-IN', mac=True), b'fixture')
            voice.assert_called_once_with('Test local voice', 'hi-IN')
            self.assertEqual(synthesize('ನಮಸ್ಕಾರ', 'kn-IN', mac=True), b'fixture')
            self.assertEqual(voice.call_args.args, ('ನಮಸ್ಕಾರ', 'kn-IN'))
        synthesize.cache_clear()
