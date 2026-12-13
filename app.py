import os, json, sqlite3, secrets, logging, threading, re, html, base64, io, uuid
from pathlib import Path
import errno
import hashlib
from enhance import enhance, browser_settings
import vision_api
from photo_quality import quality_issue
from http.client import HTTPConnection, HTTPException
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from urllib.parse import urlparse
from PIL import Image, ImageOps, UnidentifiedImageError
from dotenv import load_dotenv
from lyzr import Lyzr
from amazon_sandbox import sandbox_test
from preview import preview
from engine import initial, handle, photo, inspect_capture, LANGUAGES, YES, NO, norm
from voice import decision, present, TEMPLATES

import time
import access
import accounts
import speaker_service
from dataclasses import asdict
from material_market import configured as material_search_configured

ROOT=Path(__file__).resolve().parent
HOSTED=os.getenv('VERCEL')=='1'
if HOSTED:
    os.environ['SAATI_DATA_DIR']='/tmp/saati'
else:
    load_dotenv(ROOT/'.env')
POSTGRES=HOSTED and bool(os.getenv('DATABASE_URL'))
DATA=Path(os.environ.get('SAATI_DATA_DIR',str(ROOT/'data'))); DATA.mkdir(parents=True,exist_ok=True)
os.environ.setdefault('HF_MODULES_CACHE',str(DATA/'hf-modules'))
os.environ.setdefault('NUMBA_CACHE_DIR',str(DATA/'numba-cache'))
UPLOADS=DATA/'photos'; UPLOADS.mkdir(exist_ok=True)
DB=DATA/'saati.db'; LOCK=threading.RLock(); MAX_BODY=12*1024*1024
Image.MAX_IMAGE_PIXELS=20_000_000

def connect():
    if POSTGRES:
        from cloud import postgres
        return postgres()
    db=sqlite3.connect(DB,timeout=15)
    db.row_factory=sqlite3.Row
    db.execute('PRAGMA secure_delete=ON')
    return db

def init_db():
    with connect() as db:
        if POSTGRES:
            db.lock('saati-schema')
            db.execute('CREATE TABLE IF NOT EXISTS product_photos (name TEXT PRIMARY KEY, owner TEXT NOT NULL, image BYTEA NOT NULL)')
        db.executescript('''CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY,state TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS listings (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY,owner TEXT NOT NULL,name TEXT NOT NULL,quantity INTEGER NOT NULL,total REAL NOT NULL);''')
        access.initialize(db)
        accounts.initialize(db)
        speaker_service.initialize(db)
        db.execute('DELETE FROM speaker_profiles WHERE expires<=?',(time.time(),))
_ready=False
def ensure_db():
    global _ready
    if not _ready:
        with LOCK:
            if not _ready:
                init_db()
                _ready=True

if not HOSTED:
    ensure_db()

def get_state(db,sid):
    row=db.execute('SELECT state FROM sessions WHERE id=?',(sid,)).fetchone()
    if not row: return initial()
    state=json.loads(row['state'])
    # Retired assistant messages must not be replayed or sent as current instructions.
    state.pop('pending_photo',None)
    state['history']=[entry for entry in state['history'] if not (
        entry.get('role')=='assistant' and
        entry.get('text','').startswith((
            'I have reached the request limit set for this demo.',
            'I can help you list a product or check your saved listings and sales.',
            'I couldn’t tell if this shows ',
            'Focus and lighting look usable. Show the '
        ))
    )]
    return state
def store(db,sid,s):
    db.execute('INSERT INTO sessions VALUES (?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state',(sid,json.dumps(s,ensure_ascii=False)))
def records(db,sid):
    ls=[json.loads(r['data']) for r in db.execute('SELECT data FROM listings WHERE owner=? ORDER BY rowid DESC',(sid,))]
    ss=[dict(r) for r in db.execute('SELECT name,quantity,total FROM sales WHERE owner=? ORDER BY id DESC',(sid,))]
    return ls,ss

def decode_photo(raw):
    try:
        if not isinstance(raw,str): raise ValueError('missing image')
        decoded=base64.b64decode(raw,validate=True)
        if len(decoded)>8*1024*1024: raise ValueError('too large')
        with Image.open(io.BytesIO(decoded)) as im:
            if im.format not in {'JPEG','PNG','WEBP'}: raise ValueError('unsupported')
            im=ImageOps.exif_transpose(im).convert('RGB'); dimensions=im.size
            im.thumbnail((1800,1800))
        return im,dimensions,quality_issue(im)
    except (ValueError,OSError,Image.DecompressionBombError,UnidentifiedImageError) as exc:
        raise ValueError('Please retake the photo. The image must be valid and under 8 MB.') from exc

def original_jpeg(capture):
    stream=io.BytesIO()
    capture.save(stream,'JPEG',quality=94,subsampling=0)
    return stream.getvalue()

def state_view(s,ai):
    return {'material_market':s.get('material_market'),'material_request':s.get('material_request'),'material_search_configured':material_search_configured(),'auto_enhance':True,'stage':s['stage'],'product':s['product'],'history':s['history'],'lyzr':ai.configured,'vision_configured':vision_api.configured(),'marketplace':'demo','language':s.get('language','en-IN'),'market':s.get('market'),'search_configured':bool(os.getenv('SERPER_API_KEY','').strip()),'revision':s.get('revision',0),'approval_voice':bool(s.get('approval_voice',False)),'approval_language':s.get('approval_language')}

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
        return {'signed_in':True,'access_verified':self.has_access(db),'name':who['name'],'voice_enrolled':bool(row and row['expires']>time.time()),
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
                if POSTGRES: db.lock('identity:'+self.sid)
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
        if HOSTED and typ.startswith('text/html'):
            if isinstance(body,bytes): body=body.decode('utf-8')
            body=body.replace('<body ', '<body data-hosted="true" ',1)
            if not POSTGRES:
                body=body.replace('</header>','</header><p class="demo-notice">Temporary demo · Use sample data only. Accounts and photos may reset.</p>',1)
        if typ.startswith('text/html') and not (Path(os.getenv('SAATI_TTS_MODELS','.models/mms'))/'manifest.json').is_file():
            if isinstance(body,bytes): body=body.decode('utf-8')
            body=body.replace('<body ', '<body data-speech="device" ',1)
        if not isinstance(body,bytes): body=(json.dumps(body,ensure_ascii=False) if typ.startswith('application/json') else body).encode()
        self.send_response(status); self.send_header('Content-Type',typ); self.send_header('Content-Length',str(len(body)))
        self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Cache-Control','no-store'); self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'")
        if getattr(self,'new_cookie',False): self.send_header('Set-Cookie',f'saati={self.sid}; Path=/; HttpOnly; SameSite=Strict'+('; Secure' if accounts.origin().startswith('https:') else ''))
        self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        self.sid=self.session(); path=urlparse(self.path).path
        if not self.valid_host(path): return
        if path=='/favicon.ico': return self.send(204,b'','image/x-icon')
        if path=='/' and not self.new_cookie:
            # Opening the application again requires a fresh spoken check.
            with LOCK,connect() as db:
                accounts.logout(db,self.sid)
        if path in {'/','/style.css','/app.js','/guidance.js','/access.js','/account.js','/tasks.js','/task-copy.json'}:
            name={'/':'index.html','/style.css':'style.css','/app.js':'app.js','/guidance.js':'guidance.js','/access.js':'access.js','/account.js':'account.js','/tasks.js':'tasks.js','/task-copy.json':'task-copy.json'}[path]
            return self.send(200,(ROOT/'static'/name).read_bytes(),{'index.html':'text/html; charset=utf-8','style.css':'text/css','app.js':'application/javascript','guidance.js':'application/javascript','access.js':'application/javascript','account.js':'application/javascript','tasks.js':'application/javascript','task-copy.json':'application/json; charset=utf-8'}[name])
        with connect() as db:
            who=accounts.account(db,self.sid)
            self.actor=who['id'] if who else None
        if path=='/api/account':
            with connect() as db: return self.send(200,self.account_view(db))
        if self.headers.get('Sec-Fetch-Mode')=='navigate' and (path in {'/home','/enhance','/listings'} or path.startswith('/listing/')):
            with connect() as db:
                if not self.has_access(db):
                    self.send_response(303)
                    self.send_header('Location','/')
                    self.end_headers()
                    return
        if not self.actor: return self.send(401,{'error':'Sign in to your account first.','account_required':True})
        if path=='/api/access':
            with connect() as db: return self.send(200,self.access_view(db))
        with connect() as db:
            if not self.has_access(db):
                return self.send(403,{'error':'Please repeat the spoken code before continuing.','access_required':True})
        if path=='/home': return self.send(200,(ROOT/'static/index.html').read_bytes(),'text/html; charset=utf-8')
        if path=='/enhance':
            page=(ROOT/'static/enhance.html').read_text(encoding='utf-8')
            provider='gemini' if vision_api.configured() else 'local'
            return self.send(200,page.replace('{{provider}}',provider),'text/html; charset=utf-8')
        if path=='/enhance.js':
            return self.send(200,(ROOT/'static/enhance.js').read_bytes(),'application/javascript')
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
                if allowed and POSTGRES:
                    row=db.execute('SELECT image FROM product_photos WHERE name=? AND owner=?',(name,self.actor)).fetchone()
                    if row: return self.send(200,row['image'],'image/jpeg')
            if allowed and not POSTGRES and (UPLOADS/name).is_file(): return self.send(200,(UPLOADS/name).read_bytes(),'image/jpeg')
        if path=='/listings' or re.fullmatch(r'/listing/[a-f0-9]{32}',path):
            with connect() as db: listings,_=records(db,self.actor)
            esc=lambda x:html.escape(str(x),quote=True)
            if path=='/listings':
                content='<h1>My listings</h1>'
                if not listings:
                    content+=("""<p>You have no saved listings yet in this account.</p>
                    <p>Already confirmed a product? Sign in with the account you used then.</p>
                    <p>For a new product, confirm the price and full listing to create a preview.</p>
                    <button id="backToChat">Back to Saati</button>""")
                for item in listings:
                    p=item['product']
                    content+=f'''<a class="listing-row" href="{esc(item['url'])}"><img src="/photo/{esc(p['photo'])}" alt="" loading="lazy"><strong>{esc(p['name'])}</strong><span>₹{p['price']:g}</span></a>'''
            else:
                item=next((x for x in listings if x['url']==path),None)
                if not item: return self.send(404,{'error':'This page is not available.'})
                content=preview(item)
            page=(ROOT/'static/index.html').read_text(encoding='utf-8')
            layout='listing' if path=='/listings' else 'storefront'
            return self.send(200,page.replace('<!-- Listings -->',f'<section id="listingPage" class="{layout}">{content}</section>'),'text/html; charset=utf-8')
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
                    if POSTGRES: db.lock('code:'+self.actor)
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
                models=Path(os.environ.get('SAATI_TTS_MODELS','.models/mms'))
                if not (models/'manifest.json').is_file():
                    return self.send(503,{'error':'Use browser speech on this device.'})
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
        if path not in {'/api/chat','/api/photo','/api/enhance','/api/analyze','/api/amazon-test'}: return self.send(404,{'error':'Not available.'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=MAX_BODY: raise ValueError('Please send a smaller file or message.')
            body=json.loads(self.rfile.read(length))
            if not isinstance(body,dict): raise ValueError('Please try again.')
            if path=='/api/analyze':
                # Standalone edits never read or mutate drafts, approvals or listings.
                try:
                    frame,_,_=decode_photo(body.get('image'))
                except ValueError:
                    return self.send(400,{'error':'Choose a valid JPEG, PNG or WebP image up to 8 MB.'})
                remote=body.get('analyze_photo') is True and vision_api.configured()
                plan=vision_api.analyze(frame,{}) if remote else None
                result={'analysis':'gemini' if plan else ('fallback' if remote else 'local')}
                if body.get('canvas') is True:
                    result.update(browser_settings(frame,plan))
                else:
                    jpeg,blurred=enhance(frame,plan)
                    result.update(enhanced=base64.b64encode(jpeg).decode('ascii'),blurred=blurred)
                return self.send(200,result)
            if path=='/api/amazon-test':
                listing_id=body.get('id')
                if not isinstance(listing_id,str) or not re.fullmatch('[a-f0-9]{32}',listing_id):
                    return self.send(400,{'error':'Open a saved listing to test Amazon.'})
                with connect() as db:
                    owned=db.execute('SELECT 1 FROM listings WHERE id=? AND owner=?',(listing_id,self.actor)).fetchone()
                if not owned: return self.send(404,{'error':'This preview is unavailable.'})
                result=sandbox_test()
                with connect() as db:
                    db.execute("UPDATE listings SET data=json_set(data,'$.sandbox',json(?)) WHERE id=? AND owner=?",
                               (json.dumps(result),listing_id,self.actor))
                return self.send(200,result)
            with LOCK,connect() as db:
                if POSTGRES: db.lock('draft:'+self.actor)
                if not self.has_access(db):
                    return self.send(403,{"error":"Please repeat the spoken code before continuing.","access_required":True})
                s=get_state(db,self.actor)
                ai=Lyzr(enabled=path=='/api/chat')
                ls,ss=records(db,self.actor)
                # A delayed microphone callback must not confirm a different stage.
                revision=s.get('revision',0); expected=body.get('expected_revision')
                if expected is not None and (type(expected) is not int or expected!=revision):
                    return self.send(409,{'error':'Your conversation has changed. Please review Saati’s latest message and try again.'})
                if path=='/api/enhance':
                    if s['stage']!='photo': raise ValueError('Start a product photo first.')
                    capture,dim,issue=decode_photo(body.get('image'))
                    original=original_jpeg(capture)
                    verdict,tip=inspect_capture(io.BytesIO(original),s['product'],dim,issue)
                    if verdict=='retake':
                        return self.send(200,{'retake':True,'tip':tip})
                    remote=body.get('analyze_photo') is True and vision_api.configured()
                    plan=vision_api.analyze(capture,s['product']) if remote else None
                    if plan and plan['subject']=='different':
                        return self.send(200,{'retake':True,'tip':f"This appears to be a different item. Centre {s['product']['name']} in the camera and try again."})
                    jpeg,blurred=enhance(capture,plan)
                    digest=hashlib.sha256(jpeg).hexdigest()
                    # Retain only the edit parameters, never the unapproved capture.
                    s['preview_plan']={'source':hashlib.sha256(original).hexdigest(),'digest':digest,'plan':plan}
                    store(db,self.actor,s)
                    db.commit()
                    return self.send(200,{'enhanced':base64.b64encode(jpeg).decode('ascii'),
                        'digest':digest,'blurred':blurred,'observation':(plan or {}).get('observation',''),
                        'analysis':'gemini' if plan else ('fallback' if remote else 'local')})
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
                    def save(x):
                        artisan=body.get('artisan')
                        if isinstance(artisan,str) and artisan.strip():
                            x['artisan']=artisan.strip()[:80]
                        x['sandbox']=sandbox_test()
                        db.execute('INSERT INTO listings (id,owner,data) VALUES (?,?,?)',(x['id'],self.actor,json.dumps(x,ensure_ascii=False)))
                        s['_navigate']=x['url']
                        s['_sample']=x['sandbox']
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
                    capture,dim,issue=decode_photo(raw)
                    selected=None
                    preview_plan=s.pop('preview_plan',{})
                    original=original_jpeg(capture)
                    same_frame=preview_plan.get('source')==hashlib.sha256(original).hexdigest()
                    if 'enhanced_digest' in body:
                        if not same_frame or preview_plan.get('digest')!=body['enhanced_digest']:
                            raise ValueError('This preview has expired. Retake the photo to make a new one.')
                        selected,_=enhance(capture,preview_plan['plan'])
                        if hashlib.sha256(selected).hexdigest()!=body['enhanced_digest']:
                            raise ValueError('The preview changed. Please retake the photo or use the original.')
                    name=uuid.uuid4().hex+'.jpg'
                    file=UPLOADS/name
                    msg='[Enhanced photo chosen]' if selected else '[Original photo chosen]'
                    event='photo'
                    try:
                        # Match and check the original, even if background removal hides an object.
                        file.write_bytes(original)
                        plan=preview_plan.get('plan') if same_frame else None
                        reply=photo(s,name,file,ai,self.actor,dim,issue,observation=(plan or {}).get('observation'))
                        if selected and s['product'].get('photo')==name:
                            file.write_bytes(selected)
                        if POSTGRES and s['product'].get('photo')==name:
                            db.execute('INSERT INTO product_photos VALUES(?,?,?)',(name,self.actor,selected or original))
                    finally:
                        if POSTGRES or s['product'].get('photo')!=name: file.unlink(missing_ok=True)
                    if s['stage']=='photo': ai.enabled=False
                if s['stage']!='photo': s.pop('preview_plan',None)
                navigate=s.pop('_navigate',None)
                # Never spend a second inference to rephrase the same turn.
                narrator=Lyzr(enabled=False) if ai.used else ai
                reply,evidence,spoken_lang,approval_voice=present(s,old_stage,reply,narrator,self.actor,event,direct)
                sample=s.pop('_sample',None)
                if sample and spoken_lang=='en-IN':
                    reply='Your private product preview is ready. '+sample['message']+' '+navigate
                s['approval_voice']=approval_voice
                s['approval_language']=spoken_lang if approval_voice else None
                # Every response gets a new revision, even errors that retain the draft.
                s['revision']=revision+1
                entry={'role':'assistant','text':reply,'language':spoken_lang}
                sources=s.pop('_sources',None)
                if sources: evidence='\n\n'.join(filter(None,[evidence,sources]))
                if evidence: entry['evidence']=evidence
                s['history']=(s['history']+[{'role':'user','text':msg},entry])[-100:]
                store(db,self.actor,s); db.commit()
                self.send(200,{'reply':reply,'navigate':navigate,'speech_language':spoken_lang,'used_ai':ai.used or narrator.used,**state_view(s,ai)})
        except ValueError as e: self.send(400,{'error':str(e) if not isinstance(e,json.JSONDecodeError) else 'Please try again.'})
        except Exception:
            logging.exception('Request failed'); self.send(500,{'error':'Something went wrong. Your saved details are safe. Please try again.'})

def saati_running(port):
    connection=HTTPConnection('127.0.0.1',port,timeout=2)
    try:
        connection.request('GET','/',headers={'Host':urlparse(accounts.origin()).netloc})
        response=connection.getresponse()
        return response.status==200 and b'<title>Karigar Saati</title>' in response.read(1024)
    except (OSError,HTTPException):
        return False
    finally:
        connection.close()

def main():
    port=int(os.getenv('PORT','8000'))
    try:
        server=ThreadingHTTPServer(('127.0.0.1',port),Handler)
    except OSError as exc:
        if exc.errno!=errno.EADDRINUSE:
            raise
        if saati_running(port):
            print(f'Karigar Saati is already running. Open {accounts.origin()}/')
            return
        raise SystemExit(f'Port {port} is busy. Choose a different PORT in .env and start Saati again.') from None
    def purge_expired_voice_profiles():
        while True:
            time.sleep(60)
            try:
                with LOCK,connect() as db: db.execute('DELETE FROM speaker_profiles WHERE expires<=?',(time.time(),))
            except sqlite3.Error: logging.warning('Expired voice profile cleanup will retry')
    threading.Thread(target=purge_expired_voice_profiles,daemon=True).start()
    with server:
        print(f'Karigar Saati: {accounts.origin()}/',flush=True)
        server.serve_forever()

if HOSTED:
    from cloud import make_app
    app=make_app(Handler,ensure_db)

if __name__=='__main__':
    main()
