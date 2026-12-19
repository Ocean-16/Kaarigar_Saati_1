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


class MessageRecognitionTests(unittest.TestCase):
    def test_installed_multilingual_model_is_used_when_specialized_files_are_absent(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from unittest.mock import Mock
        from recognition_service import whisper_model
        whisper_model.cache_clear()
        self.addCleanup(whisper_model.cache_clear)
        stub=Mock()
        with TemporaryDirectory() as folder, patch('recognition_service.root',return_value=Path(folder)),patch.dict('sys.modules',{'whisper':stub}):
            model=Path(folder)/'whisper'/'base.pt'
            model.parent.mkdir()
            model.touch()
            whisper_model('base.en')
            stub.load_model.assert_called_once_with(str(model),device='cpu')

    def test_ordinary_english_has_no_digit_prompt_or_code_parser(self):
        from recognition_service import message_transcript
        from unittest.mock import Mock
        model=Mock();model.transcribe.return_value={'text':'I want to sell a bamboo basket.'}
        with patch('recognition_service.whisper_model',return_value=model),patch('recognition_service.hindi_transcript') as code_decoder:
            self.assertEqual(message_transcript('samples','en'),'I want to sell a bamboo basket.')
            self.assertNotIn('initial_prompt',model.transcribe.call_args.kwargs)
            code_decoder.assert_not_called()

    def test_ordinary_hindi_uses_long_text_path_without_four_digit_restriction(self):
        from recognition_service import message_transcript
        text='मुझे अपने हाथ से बने सामान के बारे में पूछना है। '*8
        with patch('recognition_service.indic_transcript',return_value=text) as recognizer,patch('recognition_service.whisper_model') as whisper:
            self.assertEqual(message_transcript('samples','hi'),text)
            recognizer.assert_called_once_with('samples',max_chars=4000);whisper.assert_not_called()

    def test_recording_wrapper_selects_message_task(self):
        from recognition_service import transcribe_message
        with patch('recognition_service.transcribe',return_value='A normal sentence') as recognizer:
            self.assertEqual(transcribe_message('recording','hi-IN'),'A normal sentence')
            recognizer.assert_called_once_with('recording','hi-IN',purpose='message')

    def test_kannada_is_for_messages_and_uses_the_kannada_model(self):
        from recognition_service import CODE_LANGUAGES, MESSAGE_LANGUAGES, message_transcript
        from unittest.mock import Mock

        self.assertIn('kn-IN', MESSAGE_LANGUAGES)
        self.assertNotIn('kn-IN', CODE_LANGUAGES)
        processor,model=Mock(return_value={'input_features':'features'}),Mock()
        model.config.decoder_start_token_id=50258
        processor.get_decoder_prompt_ids.return_value=[(1,50276),(2,50359)]
        text='ನಾನು ಒಂದು ಉತ್ಪನ್ನವನ್ನು ಮಾರಾಟ ಮಾಡಲು ಬಯಸುತ್ತೇನೆ.'
        processor.batch_decode.return_value=[text]
        with patch('recognition_service.kannada_model',return_value=(processor,model)), patch('recognition_service.whisper_model') as fallback:
            self.assertEqual(message_transcript('samples','kn'),text)
        fallback.assert_not_called()
        processor.get_decoder_prompt_ids.assert_called_once_with(language='kn',task='transcribe')
        self.assertEqual(model.generate.call_args.kwargs['decoder_input_ids'].tolist(), [[50258,50276,50359]])
