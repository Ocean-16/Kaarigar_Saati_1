"""Opt-in real STT → HTTP code-check smoke test using synthetic audio only.

Run: .venv/bin/python tests/smoke_access_audio.py
Requires the existing local speech models. Never calls Lyzr or search services.
Creates temporary test accounts/database; does not modify the preview's accounts.
"""
import argparse
import base64
import io
import json
import os
from pathlib import Path
import secrets
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from dotenv import load_dotenv
load_dotenv(ROOT/'.env')
import imageio_ffmpeg
import numpy as np
import requests
import soundfile as sf
from speech_service import synthesize
from access import DIGIT_WORDS


def encode_recording(text,fmt,language='en-IN'):
    raw=synthesize(text,language)
    samples,rate=sf.read(io.BytesIO(raw),dtype='float32')
    samples=np.pad(samples,(int(rate*.25),int(rate*.35)))
    source=io.BytesIO();sf.write(source,samples,rate,format='WAV',subtype='PCM_16')
    codec,extra=('libopus',[]) if fmt=='webm' else ('aac',['-movflags','frag_keyframe+empty_moov'])
    result=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-f','wav','-i','pipe:0',
        '-c:a',codec,*extra,'-f',fmt,'pipe:1'],input=source.getvalue(),capture_output=True,check=True,timeout=15)
    return base64.b64encode(result.stdout).decode()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--language',choices=['en-IN','hi-IN'],default='en-IN')
    language=parser.parse_args().language
    correct_digits,wrong_digits=('0472','8650') if language=='hi-IN' else ('1234','2341')
    words=list(DIGIT_WORDS[language])
    if language=='hi-IN':words[0]='जीरो'
    clips={}
    for fmt in ('webm','mp4'):
        for digits in (correct_digits,wrong_digits):
            text=', '.join(words[int(x)] for x in digits)+'.'
            if language=='hi-IN':text='मेरा कोड है, '+text
            clips[(fmt,digits)]=encode_recording(text,fmt,language)
    results=[]
    with tempfile.TemporaryDirectory(prefix='saati-code-smoke-') as folder:
        with socket.socket() as listener:
            listener.bind(('127.0.0.1',0));port=listener.getsockname()[1]
        base=f'http://localhost:{port}'
        env={**os.environ,'PORT':str(port),'SAATI_ORIGIN':base,'SAATI_DATA_DIR':folder,
             'LYZR_API_KEY':'','LYZR_AGENT_ID':'','SERPER_API_KEY':'','TAVILY_API_KEY':''}
        with tempfile.TemporaryFile() as log:
            process=subprocess.Popen([sys.executable,'app.py'],cwd=ROOT,env=env,stdout=log,stderr=log)
            try:
                for _ in range(100):
                    try:
                        if requests.get(base+'/task-copy.json',timeout=.3).ok:break
                    except requests.RequestException:pass
                    time.sleep(.1)
                else:raise RuntimeError('Test server did not start')
                for fmt in ('webm','mp4'):
                    for success_at in (1,2,3,None):
                        with requests.Session() as client:
                            signup=client.post(base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'},timeout=10)
                            signup.raise_for_status()
                            challenge=client.post(base+'/api/access/start',json={},timeout=10).json()
                            # A known code in this isolated fixture only; the recognizer never receives it.
                            with sqlite3.connect(Path(folder)/'saati.db') as db:
                                db.execute('UPDATE access_challenges SET code=? WHERE challenge=?',(correct_digits,challenge['challenge_id']))
                            heard=[];request_id=None
                            for trial in range(1,(success_at or 3)+1):
                                correct=trial==success_at
                                request_id=secrets.token_hex(16)
                                started=time.monotonic()
                                response=client.post(base+'/api/access/recording',json={
                                    'challenge_id':challenge['challenge_id'],'request_id':request_id,
                                    'recording':clips[(fmt,correct_digits if correct else wrong_digits)],'language':language},timeout=100)
                                response.raise_for_status();result=response.json()
                                heard.append({'trial':trial,'heard':result.get('heard_text'),
                                              'verified':result['verified'],'attempts_remaining':result['attempts_remaining'],
                                              'seconds':round(time.monotonic()-started,2)})
                                assert result['verified']==correct,(fmt,success_at,heard)
                                if not correct:
                                    assert result['attempts_remaining']==3-trial,(fmt,success_at,heard)
                                    assert result['reason']=='mismatch',(fmt,success_at,heard)
                                expected=200 if correct else 403
                                assert client.get(base+'/api/state',timeout=5).status_code==expected
                                if not correct and trial<3:
                                    retry=client.post(base+'/api/access/start',json={},timeout=5).json()
                                    assert retry['attempts_remaining']==3-trial
                            if success_at is None:
                                assert result['locked']
                                blocked=client.post(base+'/api/access/recording',json={
                                    'challenge_id':challenge['challenge_id'],'request_id':secrets.token_hex(16),
                                    'recording':clips[(fmt,correct_digits)],'language':language},timeout=5).json()
                                assert blocked['locked'] and not blocked['verified']
                            entry={'language':language,'format':fmt,'success_on':success_at,'three_failures_locked':success_at is None,'attempts':heard}
                            results.append(entry);print(json.dumps(entry),flush=True)
            finally:
                process.terminate();process.wait(timeout=10)
    out=ROOT/'data'/'diagnostics'/('code-check-smoke-'+language+'.json');out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps({'synthetic_audio_only':True,'provider_calls':0,'results':results},indent=2)+'\n')
    print('PASS: actual speech models, browser audio codecs, recorded-code HTTP endpoint, success on all three trials and three-failure lockout. No Lyzr/search requests.',flush=True)

if __name__=='__main__':main()
