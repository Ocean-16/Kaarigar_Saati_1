"""Decode-selection tests; no model inference, guessing or expected-code input."""
import unittest
from unittest.mock import patch
from recognition_service import hindi_transcript

class HindiRecognitionTests(unittest.TestCase):
    def test_clear_primary_digits_do_not_need_whisper(self):
        with patch('recognition_service.indic_transcript',return_value='मेरा कोड है जीरो चार सात दो'),patch('recognition_service.whisper_transcript') as fallback:
            self.assertEqual(hindi_transcript('fixture'),'मेरा कोड है जीरो चार सात दो')
            fallback.assert_not_called()

    def test_unclear_primary_uses_existing_whisper_without_expected_code(self):
        with patch('recognition_service.indic_transcript',return_value='एक दुध दिनचा'),patch('recognition_service.whisper_transcript',return_value='एक दो तीन चार') as fallback:
            self.assertEqual(hindi_transcript('fixture'),'एक दो तीन चार')
            fallback.assert_called_once_with('fixture','hi')

    def test_missing_primary_uses_whisper_but_no_guessing_when_both_unclear(self):
        with patch('recognition_service.indic_transcript',side_effect=RuntimeError('Missing checkpoint')),patch('recognition_service.whisper_transcript',return_value='1234'):
            self.assertEqual(hindi_transcript('fixture'),'1234')
        with patch('recognition_service.indic_transcript',return_value='अस्पष्ट आवाज'),patch('recognition_service.whisper_transcript',return_value='स्पष्ट नहीं'):
            self.assertEqual(hindi_transcript('fixture'),'अस्पष्ट आवाज')
        with patch('recognition_service.indic_transcript',return_value=''),patch('recognition_service.whisper_transcript',return_value=''):
            self.assertEqual(hindi_transcript('fixture'),'')
