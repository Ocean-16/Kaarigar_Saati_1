"""CPU digit transcription for the Vercel voice sign-in runtime."""
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def recognizer(models, language):
    import sherpa_onnx

    folder = Path(models)/'ctc'
    tokens = folder/('en/tokens.txt' if language == 'en' else 'tokens.txt')
    return sherpa_onnx.OfflineRecognizer.from_nemo_ctc(
        model=str(folder/language/'model.int8.onnx'),
        tokens=str(tokens), num_threads=1, decoding_method='greedy_search',
    )


def transcript(samples, models, language):
    model = recognizer(models, language)
    stream = model.create_stream()
    stream.accept_waveform(16000, samples)
    model.decode_stream(stream)
    return stream.result.text.strip()[:200]
