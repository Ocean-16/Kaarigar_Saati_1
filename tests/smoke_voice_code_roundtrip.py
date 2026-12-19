"""Opt-in real STT check with synthetic digit audio; not a speaker-accuracy test."""
import base64,io,json,os,subprocess,sys,time,argparse
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parents[1]/'.env')
import requests,numpy as np,soundfile as sf,imageio_ffmpeg
from recognition_service import transcribe
from access import DIGIT_WORDS,normalize_digits

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--server',default='http://localhost:8001');args=parser.parse_args()
    for locale,expected in [('en-IN','1234'),('hi-IN','0472')]:
        text=', '.join(DIGIT_WORDS[locale][int(d)] for d in expected)+'.'
        response=requests.post(args.server+'/api/speech',json={'text':text,'language':locale},timeout=60);response.raise_for_status()
        samples,rate=sf.read(io.BytesIO(response.content),dtype='float32');duration=len(samples)/rate
        samples=np.pad(samples,(int(rate*.25),int(rate*.35)));source=io.BytesIO();sf.write(source,samples,rate,format='WAV',subtype='PCM_16')
        for fmt,codec,extra in [('webm','libopus',[]),('mp4','aac',['-movflags','frag_keyframe+empty_moov'])]:
            encoded=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-f','wav','-i','pipe:0','-c:a',codec,*extra,'-f',fmt,'pipe:1'],input=source.getvalue(),capture_output=True,check=True,timeout=15).stdout
            started=time.monotonic();heard=transcribe(base64.b64encode(encoded).decode(),locale)
            result={'language':locale,'codec':fmt,'synthetic_audio':True,'audio_seconds':round(duration,2),'heard':heard,'normalized':normalize_digits(heard),'seconds':round(time.monotonic()-started,2)}
            print(json.dumps(result,ensure_ascii=False),flush=True)
            assert result['normalized']==expected,result
    print('PASS: real local recognizers read synthetic English/Hindi digits in browser Opus/AAC formats. No personal recording, enrollment or Lyzr request used.',flush=True)
if __name__=='__main__':main()
