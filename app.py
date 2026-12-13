import os, json, sqlite3, secrets, logging, threading, re, html, base64, io, uuid, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from urllib.parse import urlparse
from PIL import Image, ImageOps, ImageFilter, ImageStat, UnidentifiedImageError
from dotenv import load_dotenv
from lyzr import Lyzr
from engine import initial, handle, photo, LANGUAGES, YES, NO, norm
from voice import decision, present, TEMPLATES
import access
import accounts
import speaker_service
from dataclasses import asdict
from material_market import configured as material_search_configured

ROOT=Path(__file__).resolve().parent
load_dotenv(ROOT/'.env')
DATA=Path(os.environ.get('SAATI_DATA_DIR',str(ROOT/'data'))); DATA.mkdir(parents=True,exist_ok=True)
os.environ.setdefault('HF_MODULES_CACHE',str(DATA/'hf-modules'))
os.environ.setdefault('NUMBA_CACHE_DIR',str(DATA/'numba-cache'))
UPLOADS=DATA/'photos'; UPLOADS.mkdir(exist_ok=True)
DB=DATA/'saati.db'; LOCK=threading.RLock(); MAX_BODY=12*1024*1024
Image.MAX_IMAGE_PIXELS=20_000_000

def connect():
    db=sqlite3.connect(DB,timeout=15)
    db.row_factory=sqlite3.Row
    db.execute('PRAGMA secure_delete=ON')
    return db

def init_db():
    with connect() as db:
        db.executescript('''CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY,state TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS listings (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY,owner TEXT NOT NULL,name TEXT NOT NULL,quantity INTEGER NOT NULL,total REAL NOT NULL);''')
        access.initialize(db)
        accounts.initialize(db)
        speaker_service.initialize(db)
        db.execute('DELETE FROM speaker_profiles WHERE expires<=?',(time.time(),))
init_db()

def get_state(db,sid):
    row=db.execute('SELECT state FROM sessions WHERE id=?',(sid,)).fetchone()
    return json.loads(row['state']) if row else initial()
def store(db,sid,s):
    db.execute('INSERT INTO sessions VALUES (?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state',(sid,json.dumps(s,ensure_ascii=False)))
def records(db,sid):
    ls=[json.loads(r['data']) for r in db.execute('SELECT data FROM listings WHERE owner=? ORDER BY rowid DESC',(sid,))]
    ss=[dict(r) for r in db.execute('SELECT name,quantity,total FROM sales WHERE owner=? ORDER BY id DESC',(sid,))]
    return ls,ss

def save_photo(raw):
    try:
        decoded=base64.b64decode(raw,validate=True)
        if len(decoded)>8*1024*1024: raise ValueError('too large')
        with Image.open(io.BytesIO(decoded)) as im:
            if im.format not in {'JPEG','PNG','WEBP'}: raise ValueError('unsupported')
            im=ImageOps.exif_transpose(im).convert('RGB'); dimensions=im.size
            small=im.copy(); small.thumbnail((600,600)); grey=small.convert('L')
            edge=grey.filter(ImageFilter.FIND_EDGES)
            if min(edge.size)>20: edge=edge.crop((5,5,edge.width-5,edge.height-5))
            blur=ImageStat.Stat(edge).var[0]<18
            im.thumbnail((1800,1800)); name=uuid.uuid4().hex+'.jpg'
            path=UPLOADS/name; im.save(path,'JPEG',quality=88)
        return name,path,dimensions,blur
    except (ValueError,OSError,Image.DecompressionBombError,UnidentifiedImageError) as exc:
        raise ValueError('Please retake the photo. The image must be valid and under 8 MB.') from exc

def state_view(s,ai):
    return {'stage':s['stage'],'product':s['product'],'history':s['history'],'lyzr':ai.ready,'vision_configured':bool(ai.ready and ai.upload_url),'marketplace':'demo','language':s.get('language','en-IN'),'market':s.get('market'),'material_market':s.get('material_market'),'material_request':s.get('material_request'),'search_configured':bool(os.getenv('SERPER_API_KEY','').strip()),'material_search_configured':material_search_configured(),'revision':s.get('revision',0),'approval_voice':bool(s.get('approval_voice',False)),'approval_language':s.get('approval_language')}

class Handler(BaseHTTPRequestHandler):
    def code_result(self,db,challenge,transcript,request_id):
        if self.has_access(db): return self.access_view(db)
        if access.status(db,self.actor)['verified']:
            db.execute('UPDATE access_challenges SET verified_until=0 WHERE session=?',(self.actor,))
        result=access.verify(db,self.actor,challenge,transcript,request_id)
        if result.get('verified'):
            login=db.execute('SELECT expires FROM logins WHERE session=?',(self.sid,)).fetchone()
            if not login or login['expires']<=time.time(): raise PermissionError('Sign in again.')
            expires=min(result['access_expires_at'],login['expires'])
            db.execute('INSERT OR REPLACE INTO access_login_grants VALUES(?,?,?)',(self.sid,self.actor,expires))
            result['access_expires_at']=expires
        return result

    def recorded_code(self):
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=4*1024*1024: raise ValueError('Please keep the recording short.')
            body=json.loads(self.rfile.read(length))
            if not isinstance(body,dict) or not re.fullmatch('[a-f0-9]{32}',str(body.get('request_id',''))):
                raise ValueError('Invalid recording request.')
            with LOCK,connect() as db:
                if self.has_access(db): return self.send(200,self.access_view(db))
                row=db.execute('SELECT * FROM access_challenges WHERE session=?',(self.actor,)).fetchone()
                previous=db.execute('SELECT 1 FROM access_attempts WHERE session=? AND request_id=?',(self.actor,body['request_id'])).fetchone()
                if previous or access.status(db,self.actor)['locked'] or not row or row['challenge']!=body.get('challenge_id') or row['expires']<=time.time():
                    return self.send(200,self.code_result(db,body.get('challenge_id'),'',body['request_id']))
            from recognition_service import transcribe
            transcript=transcribe(body.get('recording'),body.get('language'))
            if not isinstance(transcript,str) or not transcript.strip():
                return self.send(422,{'error':'No clear speech was detected. Record again; no attempt was used.','reason':'no_speech'})
            with LOCK,connect() as db:
                who=accounts.account(db,self.sid)
                if not who or who['id']!=self.actor: return self.send(401,{'error':'Sign in again.'})
                result=self.code_result(db,body.get('challenge_id'),transcript,body['request_id'])
            return self.send(200,{**result,'heard_text':transcript})
        except (ValueError,TypeError):
            return self.send(422,{'error':'Could not read that recording. Please record again. No attempt was used.'})
        except Exception:
            logging.warning('Local code transcription unavailable')
            return self.send(503,{'error':'Speech processing could not finish. Please try again. No attempt was used.'})

    def has_access(self,db):
        if not self.actor or not accounts.account(db,self.sid): return False
        row=db.execute('SELECT expires FROM access_login_grants WHERE session=? AND account=?',(self.sid,self.actor)).fetchone()
        return bool(row and row['expires']>time.time() and not access.status(db,self.actor)['locked'])

    def access_view(self,db):
        result=access.status(db,self.actor)
        row=db.execute('SELECT expires FROM access_login_grants WHERE session=? AND account=?',(self.sid,self.actor)).fetchone()
        verified=self.has_access(db)
        return {**result,'verified':verified,'access_expires_at':row['expires'] if verified else None}

    def valid_host(self,path):
        expected=urlparse(accounts.origin()).netloc
        if self.headers.get('Host')==expected: return True
        if path=='/' and self.headers.get('Host')=='127.0.0.1:'+str(urlparse(accounts.origin()).port):
            self.send_response(303); self.send_header('Location',accounts.origin()+'/'); self.end_headers()
        else: self.send(421,{'error':'Open '+accounts.origin()+' to use your passkey.'})
        return False

    def account_view(self,db):
        who=accounts.account(db,self.sid)
        if not who: return {'signed_in':False,'origin':accounts.origin()}
        row=db.execute('SELECT expires FROM speaker_profiles WHERE account=?',(who['id'],)).fetchone()
        login=db.execute('SELECT expires FROM logins WHERE session=?',(self.sid,)).fetchone()
        pin=db.execute('SELECT number FROM pin_accounts WHERE account=?',(who['id'],)).fetchone()
        return {'signed_in':True,'name':who['name'],'voice_enrolled':bool(row and row['expires']>time.time()),
                'voice_notice':speaker_service.NOTICE,'voice_expires_at':row['expires'] if row else None,'session_expires_at':login['expires'],
                'account_number':pin['number'] if pin else None}

    def identity_route(self,path):
        try:
            length=int(self.headers.get('Content-Length','0'))
            limit=10*1024*1024 if path.startswith('/api/speaker/') else 64*1024
            if not 0<length<=limit: raise ValueError('Please send a smaller request.')
            body=json.loads(self.rfile.read(length))
            if not isinstance(body,dict): raise ValueError('Invalid request.')
            with LOCK,connect() as db:
                if path=='/api/account/pin':
                    if body.get('kind')=='register':
                        self.sid,self.actor=accounts.pin_register(db,self.sid,body.get('pin'),body.get('confirmation'),body.get('name',''),DATA)
                    elif body.get('kind')=='login':
                        self.sid,self.actor=accounts.pin_login(db,self.sid,body.get('number'),body.get('pin'),DATA,self.client_address[0])
                    else: raise ValueError('Invalid PIN operation.')
                    db.execute('UPDATE access_challenges SET verified_until=0,code=?,expires=0 WHERE session=?',('',self.actor))
                    db.commit();self.new_cookie=True
                    return self.send(200,self.account_view(db))
                if path=='/api/account/options':
                    return self.send(200,accounts.begin(db,self.sid,body.get('kind'),body.get('name','')))
                if path=='/api/account/finish':
                    self.sid,self.actor=accounts.finish(db,self.sid,body.get('kind'),body.get('credential'))
                    if body.get('kind')!='add':
                        db.execute('UPDATE access_challenges SET verified_until=0,code=?,expires=0 WHERE session=?',('',self.actor))
                    db.commit()
                    self.new_cookie=True
                    return self.send(200,self.account_view(db))
                if path=='/api/account/logout':
                    accounts.logout(db,self.sid)
                    return self.send(200,{'signed_in':False})
                who=accounts.account(db,self.sid)
                if not who: return self.send(401,{'error':'Sign in to your account first.'})
                account=who['id']
                if path=='/api/speaker/revoke':
                    speaker_service.revoke(db,account)
                    return self.send(200,{'voice_enrolled':False})
                if path not in {'/api/speaker/enroll','/api/speaker/check'}:
                    return self.send(404,{'error':'Not available.'})
                stored=speaker_service.profile(db,account,DATA) if path.endswith('/check') else None
                consent_revision=speaker_service.revision(db,account)
            # Inference runs outside the application/database lock.
            if path=='/api/speaker/enroll':
                if body.get('consent') is not True or body.get('notice')!=speaker_service.NOTICE:
                    raise ValueError('Please give informed permission before recording a voice profile.')
                profile=speaker_service.enroll(body.get('recordings'),account)
                encrypted=speaker_service.encrypt(asdict(profile),account,DATA)
                with LOCK,connect() as db:
                    current=accounts.account(db,self.sid)
                    if not current or current['id']!=account: return self.send(401,{'error':'Sign in again.'})
                    if speaker_service.revision(db,account)!=consent_revision:
                        return self.send(409,{'error':'Voice permission was removed. The pending enrollment was discarded.'})
                    db.execute('INSERT OR REPLACE INTO speaker_profiles VALUES(?,?,?,?)',
                        (account,encrypted,profile.expires_at,speaker_service.NOTICE))
                return self.send(200,{'voice_enrolled':True,'expires_at':profile.expires_at,'status':'experimental'})
            if not stored: raise ValueError('Please enroll your voice first, with your permission.')
            result=speaker_service.assess(body.get('recording'),stored)
            with LOCK,connect() as db:
                if speaker_service.revision(db,account)!=consent_revision or not speaker_service.profile(db,account,DATA):
                    return self.send(409,{'error':'Voice permission was removed or expired.'})
            return self.send(200,result)
        except accounts.PINError as error:
            return self.send(error.status,{'error':str(error),'retry_after_seconds':error.retry_after})
        except PermissionError:
            return self.send(401,{'error':'Sign in to your account first.'})
        except (ValueError,TypeError):
            return self.send(400,{'error':'The request could not be verified. Please try again.'})
        except Exception:
            logging.warning('Account or voice operation unavailable')
            return self.send(503,{'error':'This operation is unavailable right now. Please try again.'})

    def session(self):
        cookie=SimpleCookie()
        try: cookie.load(self.headers.get('Cookie',''))
        except Exception: pass
        sid=cookie['saati'].value if 'saati' in cookie else ''
        self.new_cookie=not bool(re.fullmatch('[0-9a-f]{64}',sid)); return secrets.token_hex(32) if self.new_cookie else sid
    def send(self,status,body,typ='application/json; charset=utf-8'):
        if not isinstance(body,bytes): body=(json.dumps(body,ensure_ascii=False) if typ.startswith('application/json') else body).encode()
        self.send_response(status); self.send_header('Content-Type',typ); self.send_header('Content-Length',str(len(body)))
        self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Cache-Control','no-store'); self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'")
        if getattr(self,'new_cookie',False): self.send_header('Set-Cookie',f'saati={self.sid}; Path=/; HttpOnly; SameSite=Strict'+('; Secure' if accounts.origin().startswith('https:') else ''))
        self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        self.sid=self.session(); path=urlparse(self.path).path
        if not self.valid_host(path): return
        with connect() as db:
            who=accounts.account(db,self.sid)
            self.actor=who["id"] if who else None
        if path=='/':
            # Opening the application again requires a fresh spoken check.
            with LOCK,connect() as db:
                accounts.logout(db,self.sid)
        if path in {'/','/style.css','/app.js','/guidance.js','/access.js','/account.js','/tasks.js','/task-copy.json'}:
            name={'/':'index.html','/style.css':'style.css','/app.js':'app.js','/guidance.js':'guidance.js','/access.js':'access.js','/account.js':'account.js','/tasks.js':'tasks.js','/task-copy.json':'task-copy.json'}[path]
            return self.send(200,(ROOT/'static'/name).read_bytes(),{'index.html':'text/html; charset=utf-8','style.css':'text/css','app.js':'application/javascript','guidance.js':'application/javascript','access.js':'application/javascript','account.js':'application/javascript','tasks.js':'application/javascript','task-copy.json':'application/json; charset=utf-8'}[name])
        if path=='/api/account':
            with connect() as db: return self.send(200,self.account_view(db))
        if not self.actor: return self.send(401,{'error':'Sign in to your account first.','account_required':True})
        if path=='/api/access':
            with connect() as db: return self.send(200,self.access_view(db))
        with connect() as db:
            if not self.has_access(db):
                return self.send(403,{'error':'Please repeat the spoken code before continuing.','access_required':True})
        if path=='/api/state':
            with connect() as db: return self.send(200,state_view(get_state(db,self.actor),Lyzr()))
        if path=='/api/history':
            with connect() as db:
                ls,ss=records(db,self.actor); return self.send(200,{'listings':ls,'sales':ss})
        if re.fullmatch(r'/photo/[a-f0-9]{32}\.jpg',path):
            name=path.rsplit('/',1)[-1]
            with connect() as db:
                s=get_state(db,self.actor); ls,_=records(db,self.actor)
                allowed=s['product'].get('photo')==name or any(x['product'].get('photo')==name for x in ls)
            if allowed and (UPLOADS/name).is_file(): return self.send(200,(UPLOADS/name).read_bytes(),'image/jpeg')
        if path=='/listings' or re.fullmatch(r'/listing/[a-f0-9]{32}',path):
            with connect() as db: listings,_=records(db,self.actor)
            esc=lambda x:html.escape(str(x),quote=True)
            if path=='/listings':
                content='<h1>My listings</h1>'
                if not listings: content+='<p>You have no saved listings yet.</p>'
                for item in listings:
                    p=item['product']
                    content+=f'''<a class="listing-row" href="{esc(item['url'])}"><img src="/photo/{esc(p['photo'])}" alt="" loading="lazy"><strong>{esc(p['name'])}</strong><span>₹{p['price']:g}</span></a>'''
            else:
                item=next((x for x in listings if x['url']==path),None)
                if not item: return self.send(404,{'error':'This page is not available.'})
                p=item['product']
                content=f'''<a href="/listings">All listings</a><p class="pill">LOCAL DEMO • NOT AMAZON</p><img src="/photo/{esc(p['photo'])}" alt="Product photo"><h1>{esc(p['name'])}</h1><h2>₹{p['price']:g}</h2><p>{esc(p['material'])} · {esc(p['category'])}</p><p>{esc(p['story'])}</p><p>{p['quantity']} available</p><p>This is a local preview, not an online purchase page.</p>'''
            page=(ROOT/'static/index.html').read_text(encoding='utf-8')
            return self.send(200,page.replace('<!-- Listings -->',f'<section id="listingPage" class="listing">{content}</section>'),'text/html; charset=utf-8')
        return self.send(404,{'error':'This page is not available.'})
    def do_POST(self):
        self.sid=self.session(); path=urlparse(self.path).path
        if not self.valid_host(path): return
        with connect() as db:
            who=accounts.account(db,self.sid)
            self.actor=who["id"] if who else None
        origin=self.headers.get('Origin'); host=self.headers.get('Host')
        if origin and origin!=accounts.origin(): return self.send(403,{'error':'Please open Saati directly in your browser.'})
        if self.headers.get('Sec-Fetch-Site')=='cross-site': return self.send(403,{'error':'Please open Saati directly.'})
        if path.startswith('/api/account/') or path.startswith('/api/speaker/'):
            return self.identity_route(path)
        if path!='/api/speech' and not self.actor:
            return self.send(401,{'error':'Sign in to your account first.','account_required':True})
        if path=='/api/access/recording': return self.recorded_code()
        if path in {'/api/access/start','/api/access/verify'}:
            try:
                length=int(self.headers.get('Content-Length','0'))
                if not 0<length<=4096: raise ValueError('Invalid code request.')
                body=json.loads(self.rfile.read(length))
                if not isinstance(body,dict): raise ValueError('Invalid code request.')
                with LOCK,connect() as db:
                    if self.has_access(db): return self.send(200,self.access_view(db))
                    # Another login for this account must not share a completed code grant.
                    if access.status(db,self.actor)['verified']:
                        db.execute('UPDATE access_challenges SET verified_until=0 WHERE session=?',(self.actor,))
                    if path.endswith('/start'): result=access.begin(db,self.actor)
                    else: result=access.verify(db,self.actor,body.get('challenge_id'),body.get('transcript'),body.get('request_id'))
                    if result.get('verified'):
                        login=db.execute('SELECT expires FROM logins WHERE session=?',(self.sid,)).fetchone()
                        expires=min(result['access_expires_at'],login['expires'])
                        db.execute('INSERT OR REPLACE INTO access_login_grants VALUES(?,?,?)',(self.sid,self.actor,expires))
                        result['access_expires_at']=expires
                return self.send(200,result)
            except (ValueError,TypeError) as error:
                return self.send(422,{'error':str(error)})
        if path=='/api/speech':
            try:
                length=int(self.headers.get('Content-Length','0'))
                if not 0<length<=4096: raise ValueError('Use a short spoken sentence.')
                body=json.loads(self.rfile.read(length))
                if not isinstance(body,dict): raise ValueError('Invalid speech request.')
                from speech_service import synthesize
                return self.send(200,synthesize(body.get('text'),body.get('language')),'audio/wav')
            except (ValueError,TypeError) as error:
                return self.send(422,{'error':str(error)})
            except Exception:
                logging.warning('Guidance speech unavailable; check local TTS setup')
                return self.send(503,{'error':'Speech is unavailable. Please try again.'})
        with connect() as db:
            if not self.has_access(db):
                return self.send(403,{'error':'Please repeat the spoken code before continuing.','access_required':True})
        if path not in {'/api/chat','/api/photo'}: return self.send(404,{'error':'Not available.'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=MAX_BODY: raise ValueError('Please send a smaller file or message.')
            body=json.loads(self.rfile.read(length))
            if not isinstance(body,dict): raise ValueError('Please try again.')
            with LOCK,connect() as db:
                if not self.has_access(db):
                    return self.send(403,{'error':'Please repeat the spoken code before continuing.','access_required':True})
                s=get_state(db,self.actor); ai=Lyzr(); ls,ss=records(db,self.actor)
                # A delayed microphone callback must not confirm a different stage.
                revision=s.get('revision',0); expected=body.get('expected_revision')
                if expected is not None and (type(expected) is not int or expected!=revision):
                    return self.send(409,{'error':'Your conversation has changed. Please review Saati’s latest message and try again.'})
                voice_input=body.get('voice') is True
                if voice_input and (expected is None or body.get('expected_stage')!=s['stage']):
                    return self.send(409,{'error':'Please listen to the latest message before replying.'})
                old_stage=s['stage']; old_lang=s.get('language','en-IN'); locale=body.get('language')
                if isinstance(locale,str) and locale in LANGUAGES: s['language']=locale
                event='chat'; direct=False
                if path=='/api/chat':
                    msg=body.get('message')
                    if not isinstance(msg,str) or not msg.strip() or len(msg)>4000: raise ValueError('Please enter a short message.')
                    msg=msg.strip()
                    def save(x): db.execute('INSERT INTO listings VALUES (?,?,?)',(x['id'],self.actor,json.dumps(x,ensure_ascii=False)))
                    action=decision(msg,s.get('language','en-IN')) if old_stage in {'price_confirm','final_confirm'} else None
                    direct=action is not None or (old_stage in {'price_confirm','final_confirm'} and norm(msg) in YES|NO)
                    if voice_input and old_stage in {'price_confirm','final_confirm'} and direct:
                        # Only literal approval, and only after a supported readback in this locale.
                        if not action or not s.get('approval_voice') or s.get('approval_language')!=s.get('language','en-IN'):
                            reply='Please review the details and give a clear yes or no. If your language is unavailable, use the review and confirmation buttons.'
                            action=None
                        else:
                            reply=handle(s,action,ai,self.actor,ls,ss,save)
                        event='operation'
                    else:
                        reply=handle(s,action or msg,ai,self.actor,ls,ss,save)
                        if direct or norm(msg) in {'cancel','cancel listing','start over'}: event='operation'
                    if norm(msg) in {'my sales','sales history','sold products','my sold products','my listings','show my listings','my products'}: event='records'
                    event=s.pop('_event',event)
                    if old_stage=='price' and s['stage']=='price_confirm': direct=True
                    if s['stage'] in {'price_confirm','final_confirm'} and old_lang!=s.get('language','en-IN'): direct=True
                else:
                    if s['stage']!='photo': raise ValueError('Saati is not asking for a product photo yet.')
                    raw=body.get('image')
                    if not isinstance(raw,str): raise ValueError('Please take a photo.')
                    name,file,dim,blur=save_photo(raw); msg='[Product photo attached]'
                    event='photo'
                    reply=photo(s,name,file,ai,self.actor,dim,blur)
                    if s['product'].get('photo')!=name: file.unlink(missing_ok=True)
                navigate=s.pop('_navigate',None)
                reply,evidence,spoken_lang,approval_voice=present(s,old_stage,reply,ai,self.actor,event,direct)
                s['approval_voice']=approval_voice
                s['approval_language']=spoken_lang if approval_voice else None
                # Every response gets a new revision, even errors that retain the draft.
                s['revision']=revision+1
                entry={'role':'assistant','text':reply,'language':spoken_lang}
                if evidence: entry['evidence']=evidence
                s['history']=(s['history']+[{'role':'user','text':msg},entry])[-100:]
                store(db,self.actor,s); db.commit()
                self.send(200,{'reply':reply,'navigate':navigate,'speech_language':spoken_lang,**state_view(s,ai)})
        except ValueError as e: self.send(400,{'error':str(e) if not isinstance(e,json.JSONDecodeError) else 'Please try again.'})
        except Exception:
            logging.exception('Request failed'); self.send(500,{'error':'Something went wrong. Your saved details are safe. Please try again.'})

if __name__=='__main__':
    def purge_expired_voice_profiles():
        while True:
            time.sleep(60)
            try:
                with LOCK,connect() as db: db.execute('DELETE FROM speaker_profiles WHERE expires<=?',(time.time(),))
            except sqlite3.Error: logging.warning('Expired voice profile cleanup will retry')
    threading.Thread(target=purge_expired_voice_profiles,daemon=True).start()
    port=int(os.getenv('PORT','8000')); print(f'Karigar Saati: {accounts.origin()}',flush=True)
    ThreadingHTTPServer(('127.0.0.1',port),Handler).serve_forever()
