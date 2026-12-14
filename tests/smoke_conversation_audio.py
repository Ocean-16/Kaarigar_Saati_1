"""Real recorded-message → transcript → chat smoke test with synthetic audio.
No live Lyzr/search calls, personal recordings or changes to preview accounts.
"""
import base64
import io
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import time

ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from dotenv import load_dotenv
load_dotenv(ROOT/'.env')
import imageio_ffmpeg
import numpy as np
import requests
import soundfile as sf
from speech_service import synthesize


def main():
    phrases={'en-IN':'I want to sell a bamboo basket.','hi-IN':'नया सामान बेचना है।'}
    clips={}
    for language,phrase in phrases.items():
        samples,rate=sf.read(io.BytesIO(synthesize(phrase,language)),dtype='float32')
        samples=np.pad(samples,(int(rate*.25),int(rate*.35)))
        source=io.BytesIO();sf.write(source,samples,rate,format='WAV',subtype='PCM_16')
        for fmt in ('webm','mp4'):
            codec,extra=('libopus',[]) if fmt=='webm' else ('aac',['-movflags','frag_keyframe+empty_moov'])
            result=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-f','wav','-i','pipe:0',
                '-c:a',codec,*extra,'-f',fmt,'pipe:1'],input=source.getvalue(),capture_output=True,check=True,timeout=15)
            clips[language,fmt]=base64.b64encode(result.stdout).decode()
    results=[]
    with tempfile.TemporaryDirectory(prefix='saati-message-smoke-') as folder:
        with socket.socket() as listener:listener.bind(('127.0.0.1',0));port=listener.getsockname()[1]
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
                for language,fmt in clips:
                    with requests.Session() as client:
                        signup=client.post(base+'/api/account/pin',json={'kind':'register','pin':'0472','confirmation':'0472'},timeout=10);signup.raise_for_status()
                        verified=client.get(base+'/api/access',timeout=5).json()
                        assert verified['verified']
                        before=client.get(base+'/api/state',timeout=5).json()
                        started=time.monotonic()
                        result=client.post(base+'/api/transcribe',json={'recording':clips[language,fmt],
                            'language':language,'expected_revision':before['revision'],'expected_stage':before['stage']},timeout=100)
                        result.raise_for_status();text=result.json()['text']
                        assert len(text)>10 and not text.isdigit(),text
                        unchanged=client.get(base+'/api/state',timeout=5).json()
                        assert unchanged['history']==before['history'] and unchanged['revision']==before['revision']
                        reply=client.post(base+'/api/chat',json={'message':text,'language':language,'voice':True,
                            'expected_revision':before['revision'],'expected_stage':before['stage']},timeout=10)
                        reply.raise_for_status();body=reply.json()
                        assert body['reply'].strip() and body['revision']==before['revision']+1
                        assert body['history'][-2]['text']==text
                        entry={'language':language,'format':fmt,'heard':text,'reply':body['reply'],
                               'stage':body['stage'],'seconds':round(time.monotonic()-started,2),'lyzr_calls':0}
                        results.append(entry);print(json.dumps(entry,ensure_ascii=False),flush=True)
            finally:process.terminate();process.wait(timeout=10)
    output=ROOT/'data'/'diagnostics'/'conversation-recording-smoke.json';output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps({'synthetic_audio_only':True,'results':results},ensure_ascii=False,indent=2)+'\n')
    print('PASS: actual English/Hindi speech, WebM/MP4 uploads, authenticated transcript endpoint and existing chat flow. No Lyzr or search credits used.',flush=True)

if __name__=='__main__':main()
