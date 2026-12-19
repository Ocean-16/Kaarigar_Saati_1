"""Consented, encrypted speaker research. Never returns an authentication grant."""
import base64
import hashlib
import io
import json
import os
import secrets
import subprocess
import threading
import time
from dataclasses import asdict, replace
from pathlib import Path
from tempfile import TemporaryDirectory

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

NOTICE='speaker-research-v1'
CONSENT_SECONDS=30*86400
LOCK=threading.Lock()


def initialize(db):
    db.execute('CREATE TABLE IF NOT EXISTS speaker_profiles(account TEXT PRIMARY KEY, '
               'encrypted BLOB NOT NULL, expires REAL NOT NULL, notice TEXT NOT NULL)')
    db.execute('CREATE TABLE IF NOT EXISTS speaker_controls(account TEXT PRIMARY KEY, revision INTEGER NOT NULL)')


def revision(db,account):
    row=db.execute('SELECT revision FROM speaker_controls WHERE account=?',(account,)).fetchone()
    return row['revision'] if row else 0


def revoke(db,account):
    db.execute('DELETE FROM speaker_profiles WHERE account=?',(account,))
    db.execute('INSERT INTO speaker_controls VALUES(?,1) ON CONFLICT(account) DO UPDATE SET revision=revision+1',(account,))


def key(data_dir):
    if os.getenv('VERCEL')=='1' and os.getenv('DATABASE_URL'):
        from accounts import pin_pepper
        import hmac
        return hmac.digest(pin_pepper(data_dir),b'saati-speaker-profile-v1','sha256')
    path=Path(data_dir)/'speaker-profile.key'
    try:
        fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
    except FileExistsError:
        return path.read_bytes()
    value=secrets.token_bytes(32)
    with os.fdopen(fd,'wb') as output: output.write(value)
    return value


def encrypt(data,account,data_dir):
    nonce=secrets.token_bytes(12)
    return nonce+AESGCM(key(data_dir)).encrypt(nonce,json.dumps(data).encode(),account.encode())


def profile(db,account,data_dir):
    from voice_research.authenticity.speaker import SpeakerProfile,ConsentRecord
    row=db.execute('SELECT * FROM speaker_profiles WHERE account=?',(account,)).fetchone()
    if not row or row['expires']<=time.time(): return None
    blob=row['encrypted']
    data=json.loads(AESGCM(key(data_dir)).decrypt(blob[:12],blob[12:],account.encode()))
    data['consent']=ConsentRecord(**data['consent'])
    data['embedding']=tuple(data['embedding'])
    return SpeakerProfile(**data)


def decode(encoded,*,min_seconds=1):
    """Decode bounded browser recordings locally. No recording is retained."""
    import soundfile as sf
    import numpy as np
    import imageio_ffmpeg
    if not isinstance(encoded,str) or len(encoded)>4*1024*1024: raise ValueError('Keep each recording under 3 MB.')
    raw=base64.b64decode(encoded,validate=True)
    if len(raw)>3*1024*1024: raise ValueError('Recording is too large.')
    compressed=False
    if raw[:4] in (b'RIFF',b'fLaC'):
        source=io.BytesIO(raw)
        with sf.SoundFile(source) as stream:
            if stream.channels!=1 or not min_seconds<=stream.frames/stream.samplerate<=20:
                raise ValueError('Use a mono recording between one and twenty seconds.')
            samples=stream.read(dtype='float32'); rate=stream.samplerate
    else:
        compressed=True
        if raw.startswith(b'\x1aE\xdf\xa3'): fmt,suffix='matroska','.webm'
        elif raw.startswith(b'OggS'): fmt,suffix='ogg','.ogg'
        elif raw[4:8]==b'ftyp': fmt,suffix='mov','.m4a'
        else: raise ValueError('Unsupported recording format.')
        with TemporaryDirectory() as folder:
            path=Path(folder)/('recording'+suffix);path.write_bytes(raw)
            result=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-v','error',
                '-protocol_whitelist','file,pipe','-f',fmt,'-i',str(path),'-map','0:a:0',
                '-t','21','-ac','1','-ar','16000','-f','f32le','pipe:1'],capture_output=True,timeout=12)
        if result.returncode: raise ValueError('Could not decode the recording.')
        samples=np.frombuffer(result.stdout,dtype='<f4').copy();rate=16000
    if not min_seconds<=len(samples)/rate<=20 or not np.isfinite(samples).all():
        raise ValueError('Use a clear recording between one and twenty seconds.')
    peak=float(np.max(np.abs(samples)))
    if peak>1:
        if not compressed: raise ValueError('Use normalized audio samples.')
        # Lossy Opus/AAC decoding may legitimately overshoot digital full scale.
        # One constant gain preserves the waveform instead of clipping its peaks.
        samples=samples/peak
    return samples,rate


def enroll(recordings,account,notice=NOTICE):
    from voice_research.audio import encode_audio
    from voice_research.authenticity.speaker import ConsentRecord,enroll_speaker
    if not isinstance(recordings,list) or len(recordings)!=3: raise ValueError('Record three separate samples.')
    if not LOCK.acquire(blocking=False): raise RuntimeError('Voice processing is busy. Please try again.')
    try:
        now=time.time()
        consent=ConsentRecord(account,secrets.token_hex(16),now,now+CONSENT_SECONDS,notice)
        clips=[encode_audio(*decode(clip)) for clip in recordings]
        result=enroll_speaker(clips,subject_id=account,consent=consent,now=now)
        return replace(result,expires_at=consent.expires_at)
    finally: LOCK.release()


class InsufficientSpeech(ValueError):
    """The recording did not contain enough speech to compare voices."""


def assess(encoded,stored):
    from voice_research.authenticity.speaker import verify_speaker
    from voice_research.authenticity.models import SileroVAD
    if not LOCK.acquire(blocking=False): raise RuntimeError('Voice processing is busy. Please try again.')
    try:
        samples,rate=decode(encoded)
        speech_seconds=SileroVAD().analyze(samples,rate).speech_duration_seconds or 0
        if speech_seconds<1.5:
            raise InsufficientSpeech('Please speak clearly for at least three seconds.')
        result=verify_speaker(samples,rate,stored,subject_id=stored.subject_id)
        return {'status':result.status,'similarity':result.score,'authenticated_by_voice':False,
                'speech_seconds':speech_seconds,'recording_seconds':len(samples)/rate,
                'message':'Experimental voice similarity; no validated match threshold. Your PIN or registered account credential protects access.'}
    finally: LOCK.release()
