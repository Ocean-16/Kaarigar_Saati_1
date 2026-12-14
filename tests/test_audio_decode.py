"""Actual ffmpeg codec regression tests; no speech model or network calls."""
import base64
import io
import subprocess
import unittest
import imageio_ffmpeg
import numpy as np
import soundfile as sf
from speaker_service import decode

class BrowserAudioDecodeTests(unittest.TestCase):
    def encoded(self,samples,rate=16000,codec='libopus',fmt='webm',extra=()):
        source=io.BytesIO();sf.write(source,samples,rate,format='WAV',subtype='PCM_16')
        result=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-f','wav','-i','pipe:0',
                               '-c:a',codec,*extra,'-f',fmt,'pipe:1'],input=source.getvalue(),capture_output=True,check=True,timeout=10)
        return base64.b64encode(result.stdout).decode()

    def test_loud_opus_recording_decodes_despite_codec_peak_overshoot(self):
        rate=16000;time=np.arange(rate*3)/rate
        # This valid recording previously failed because Opus decoding exceeded 1.0.
        samples=(.99*np.sin(2*np.pi*440*time)).astype('float32')
        encoded=self.encoded(samples)
        result,hz=decode(encoded)
        self.assertEqual(hz,rate);self.assertAlmostEqual(len(result)/hz,3,delta=.1)
        self.assertTrue(np.isfinite(result).all());self.assertLessEqual(np.max(np.abs(result)),1)
        self.assertGreater(np.max(np.abs(result)),.9)
        self.assertGreater(np.corrcoef(samples[:len(result)],result[:len(samples)])[0,1],.95)

    def test_browser_mp4_and_stereo_are_decoded_to_mono(self):
        rate=16000;time=np.arange(rate*3)/rate
        mono=.2*np.sin(2*np.pi*600*time)
        encoded=self.encoded(np.column_stack([mono,mono]),codec='aac',fmt='mp4',extra=('-movflags','frag_keyframe+empty_moov'))
        result,hz=decode(encoded)
        self.assertEqual(result.ndim,1);self.assertEqual(hz,rate)
        self.assertTrue(2.9<=len(result)/hz<=3.2)

    def test_short_conversation_clip_is_optional_and_does_not_relax_speaker_checks(self):
        source=io.BytesIO();sf.write(source,np.zeros(8000),16000,format='WAV',subtype='PCM_16')
        encoded=base64.b64encode(source.getvalue()).decode()
        with self.assertRaises(ValueError):decode(encoded)
        samples,rate=decode(encoded,min_seconds=.25)
        self.assertEqual(len(samples)/rate,.5)

    def test_invalid_too_short_and_nonfinite_wav_remain_rejected(self):
        for samples in (np.zeros(100),np.full(16000,np.nan),np.full(16000,2.0)):
            source=io.BytesIO();sf.write(source,samples,16000,format='WAV',subtype='FLOAT')
            with self.assertRaises(ValueError):decode(base64.b64encode(source.getvalue()).decode())
        with self.assertRaises(ValueError):decode(base64.b64encode(b'not audio').decode())
