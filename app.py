import os, json, sqlite3, secrets, logging, threading, re, html, base64, io, uuid, time
from pathlib import Path
from tempfile import gettempdir
import errno,hashlib,sys
from http.client import HTTPConnection,HTTPException
from flask import Flask
from cloud import make_app

# Hosted workers can have Vercel system variables disabled.
HOSTED = os.getenv('VERCEL') == '1' or any(os.getenv(name) for name in (
    'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_PROJECT_PRODUCTION_URL', 'LAMBDA_TASK_ROOT'))
if HOSTED:
    os.environ['VERCEL'] = '1'
    configured = Path(os.getenv('SAATI_DATA_DIR') or '/tmp/saati').resolve()
    if not any(configured.is_relative_to(root) for root in (Path('/tmp').resolve(), Path(gettempdir()).resolve())):
        configured = Path('/tmp/saati')
    os.environ['SAATI_DATA_DIR'] = str(configured)

from enhance import enhance,browser_settings
from photo_quality import quality_issue
from amazon_sandbox import sandbox_test
from preview import preview
import vision_api
import ledger
import dispatch_orders
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from urllib.parse import urlparse,parse_qs
from PIL import Image, ImageOps, ImageFilter, ImageStat, UnidentifiedImageError
from dotenv import load_dotenv
from lyzr import Lyzr
from engine import initial, handle, photo, inspect_capture, LANGUAGES, YES, NO, norm
from voice import decision, present, TEMPLATES
import access
import voice_signin
import accounts
import speaker_service
from dataclasses import asdict
from material_market import configured as material_search_configured

ROOT=Path(__file__).resolve().parent
VOICE_BUNDLE=ROOT/'hosted_voice_bundle'
HOSTED_VOICE=HOSTED and (VOICE_BUNDLE/'ready').is_file()
if HOSTED_VOICE:
    sys.path.append(str(VOICE_BUNDLE/'packages'))
    os.environ['SAATI_VOICE_MODELS']=str(VOICE_BUNDLE/'models')
    os.environ.setdefault('OMP_NUM_THREADS','1')
    os.environ.setdefault('MKL_NUM_THREADS','1')
    os.environ.setdefault('HF_HUB_OFFLINE','1')
if not HOSTED:
    load_dotenv(ROOT/'.env')
POSTGRES=HOSTED and bool(os.getenv('DATABASE_URL','').strip())
DATA=Path(os.environ.get('SAATI_DATA_DIR',str(ROOT/'data')))
os.environ.setdefault('HF_MODULES_CACHE',str(DATA/'hf-modules'))
os.environ.setdefault('NUMBA_CACHE_DIR',str(DATA/'numba-cache'))
UPLOADS=DATA/'photos'
DB=DATA/'saati.db'; LOCK=threading.RLock(); MAX_BODY=12*1024*1024
Image.MAX_IMAGE_PIXELS=20_000_000

def connect():
    if HOSTED and not POSTGRES:
        raise RuntimeError('Hosted accounts require PostgreSQL.')
    if POSTGRES:
        from cloud import postgres
        return postgres()
    db=sqlite3.connect(DB,timeout=15)
    db.row_factory=sqlite3.Row
    db.execute('PRAGMA secure_delete=ON')
    return db

def init_db():
    if HOSTED:
        accounts.hosted_key(b'saati-pin-v1')
    UPLOADS.mkdir(parents=True,exist_ok=True)
    with connect() as db:
        if POSTGRES:
            db.lock('saati-schema')
            # Reject accidentally changed keys before accepting any new accounts.
            db.execute('CREATE TABLE IF NOT EXISTS account_keys (version INTEGER PRIMARY KEY, verifier BYTEA NOT NULL)')
            verifier=accounts.hosted_key(b'saati-key-check-v1')
            db.execute('INSERT INTO account_keys VALUES (1,?) ON CONFLICT DO NOTHING',(verifier,))
            saved=db.execute('SELECT verifier FROM account_keys WHERE version=1').fetchone()
            if not secrets.compare_digest(saved['verifier'],verifier):
                raise RuntimeError('Account key mismatch')
            db.execute('CREATE TABLE IF NOT EXISTS product_photos (name TEXT PRIMARY KEY, owner TEXT NOT NULL, image BYTEA NOT NULL)')
        db.executescript('''CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY,state TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS listings (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY,owner TEXT NOT NULL,name TEXT NOT NULL,quantity INTEGER NOT NULL,total REAL NOT NULL);''')
        ledger.initialize(db)
        dispatch_orders.initialize(db)
        access.initialize(db)
        accounts.initialize(db)
        speaker_service.initialize(db)
        voice_signin.initialize(db)
        if not HOSTED:
            accounts.upgrade_local_names(db)
        db.execute('DELETE FROM speaker_profiles WHERE expires<=?',(time.time(),))
_ready=False
def ensure_db():
    global _ready
    if not _ready:
        with LOCK:
            if not _ready:
                init_db()
                _ready=True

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
    return ls,ss+ledger.sales(db,sid)

def photo_names(product):
    names={product.get('photo')}
    names.update(item.get('file') for item in product.get('photos',[]) if isinstance(item,dict))
    names.update((product.get('photo_bundle') or {}).get('files',{}).values())
    return names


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

def save_photo(raw):
    capture,dimensions,issue=decode_photo(raw)
    name=uuid.uuid4().hex+'.jpg';path=UPLOADS/name
    path.write_bytes(original_jpeg(capture))
    return name,path,dimensions,issue


def persist_photos(db,owner,names):
    if POSTGRES:
        for name in names:
            if isinstance(name,str) and re.fullmatch(r'[a-f0-9]{32}\.(?:jpg|png)',name) and (UPLOADS/name).is_file():
                db.execute('INSERT INTO product_photos(name,owner,image) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET image=excluded.image',
                           (name,owner,(UPLOADS/name).read_bytes()))


def restore_photos(db,owner,names):
    if POSTGRES:
        for name in names:
            if isinstance(name,str) and re.fullmatch(r'[a-f0-9]{32}\.(?:jpg|png)',name):
                row=db.execute('SELECT image FROM product_photos WHERE name=? AND owner=?',(name,owner)).fetchone()
                if row:(UPLOADS/name).write_bytes(row['image'])


def state_view(s,ai):
    return {'active_task':s.get('active_task','questions' if s.get('conversation_mode')=='questions' else 'product'),'conversation_mode':s.get('conversation_mode','product'),'stage':s['stage'],'product':s['product'],'history':s['history'],'lyzr':getattr(ai,'configured',ai.ready),'vision_configured':vision_api.configured(),'auto_enhance':True,'marketplace':'demo','sandbox_required':os.getenv('MARKETPLACE_MODE')=='amazon_sandbox','language':s.get('language','en-IN'),'market':s.get('market'),'photo_preview':s.get('photo_preview'),'material_market':s.get('material_market'),'material_request':s.get('material_request'),'packaging_request':s.get('packaging_request'),'packaging_result':s.get('packaging_result'),'search_configured':bool(os.getenv('SERPER_API_KEY','').strip()),'material_search_configured':material_search_configured(),'revision':s.get('revision',0),'approval_voice':bool(s.get('approval_voice',False)),'approval_language':s.get('approval_language')}

PUBLIC_TYPES={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
              '.json':'application/json; charset=utf-8','.js':'application/javascript; charset=utf-8'}
PUBLIC_FILES=frozenset({
    '/', '/style.css', '/app.js', '/guidance.js', '/access.js', '/account.js', '/tasks.js',
    '/task-copy.json', '/photos.js', '/photo-copy.json', '/speech-end.js', '/flower.js', '/companion.js', '/companion.css', '/book.js', '/book.css', '/book-data.js', '/packing.js', '/packing.css', '/orders.js', '/orders.css', '/checkout.js', '/listing.js',
    '/journey.js', '/journey.css', '/voice-login.js', '/voice-actions.json', '/voice-actions.js', '/design.css',
    '/craft-ui.js', '/craft-scenes.js', '/atelier.css', '/artisan-motion.js', '/opening.js', '/language-choice.js', '/marketplace.css', '/marketplace.js', '/enhance.js',
})

class Handler(BaseHTTPRequestHandler):
    def storage_ready(self):
        try:
            ensure_db()
        except Exception as exc:
            reason = type(exc).__name__
            if HOSTED:
                if not POSTGRES:
                    reason = 'missing DATABASE_URL'
                elif len(os.getenv('SAATI_PIN_SECRET', '').strip()) < 32:
                    reason = 'missing or short SAATI_PIN_SECRET'
                elif isinstance(exc, RuntimeError) and str(exc) == 'Account key mismatch':
                    reason = 'SAATI_PIN_SECRET does not match this database'
            logging.error('Storage initialization failed (%s)', reason)
            self.send(503, {'error': 'Saathi could not open the account database. Please try again later.'})
            return False
        return True

    def photo_action(self,action):
        import product_images
        import photo_workflow
        bundle=None;committed=False;locale='en-IN'
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=MAX_BODY:raise ValueError('Invalid image request.')
            body=json.loads(self.rfile.read(length))
            if not isinstance(body,dict):raise ValueError('Invalid image request.')
            expected=body.get('expected_revision')
            def checked(db):
                if not self.has_access(db):raise PermissionError('Sign in and choose Continue with PIN only, or complete the optional code.')
                state=get_state(db,self.actor)
                if type(expected) is not int or expected!=state.get('revision',0) or state['stage']!='photo':
                    return None
                if body.get('voice') is True and body.get('expected_stage')!='photo':return None
                return state
            with LOCK,connect() as db:
                s=checked(db)
                if s is None:return self.send(409,{'error':'The product changed. Please review the latest message and try again.'})
                locale=body.get('language') if body.get('language') in LANGUAGES else s.get('language','en-IN')
                s['language']=locale;w=photo_workflow.words(locale)
                if action!='prepare':
                    bundle=s.get('photo_preview')
                    if not bundle or bundle['id']!=body.get('preview_id'):
                        return self.send(409,{'error':'This photo preview is no longer current. Please prepare the photo again.'})
                    if action=='approve':
                        selection=body.get('selection','main')
                        if selection not in ('main','original'):raise ValueError('Invalid image selection.')
                        restore_photos(db,self.actor,bundle['files'].values())
                        reply,evidence=photo_workflow.accept(s,bundle,UPLOADS,Lyzr(),self.actor,selection,body.get('details'))
                        photo_workflow.append_reply(s,'[Product photo approved]',reply,locale,evidence)
                    else:
                        s.pop('photo_preview',None);reply=w['rejected']
                        photo_workflow.append_reply(s,'[Product photo rejected]',reply,locale)
                    store(db,self.actor,s);db.commit();committed=True
                    if action=='reject':product_images.discard(bundle,UPLOADS)
                    return self.send(200,{'reply':reply,'speech_language':locale,**state_view(s,Lyzr())})
            # Segmentation is outside the database lock, and never calls Lyzr/search.
            source=product_images.read_photo(body.get('image'))
            verdict,tip=inspect_capture(io.BytesIO(original_jpeg(source.convert('RGB'))),s['product'],source.size,quality_issue(source.convert('RGB')))
            if verdict=='retake':return self.send(422,{'error':tip,'retake_required':True})
            mask_function=None
            if HOSTED:
                # Reuse the verified lightweight model already installed by the
                # deployment branch; do not download the desktop IS-Net at runtime.
                from enhance import foreground
                def mask_function(image):
                    mask=foreground(image)
                    if mask is None:raise product_images.PhotoQualityError('Use a plain contrasting background.','background')
                    return mask
            bundle=product_images.prepare(body.get('image'),UPLOADS,mask_function=mask_function) if HOSTED else product_images.prepare(body.get('image'),UPLOADS)
            if HOSTED:bundle['provider']='u2netp-server'
            from caption_service import describe
            bundle['visual_description']=describe(UPLOADS/bundle['files']['main'])
            with LOCK,connect() as db:
                s=checked(db)
                if s is None:
                    product_images.discard(bundle,UPLOADS);bundle=None
                    return self.send(409,{'error':'The product changed. Please prepare this photo again.'})
                s['language']=locale;old=s.get('photo_preview');s['photo_preview']=bundle;reply=w['ready']
                if 'check_framing' in bundle.get('warnings',[]):reply=w['check_framing']+' '+reply
                photo_workflow.append_reply(s,'[Product photo prepared]',reply,locale)
                persist_photos(db,self.actor,bundle['files'].values())
                store(db,self.actor,s);db.commit();committed=True
                if old:product_images.discard(old,UPLOADS)
                return self.send(200,{'reply':reply,'speech_language':locale,**state_view(s,Lyzr())})
        except product_images.PhotoQualityError as error:
            return self.send(422,{'error':photo_workflow.words(locale).get('retake_'+error.reason,photo_workflow.words(locale)['retake_unclear']),'retake_required':True})
        except photo_workflow.PhotoDetailsError as error:
            return self.send(422,{'error':str(error),'reason':'invalid_details'})
        except PermissionError:
            return self.send(403,{'error':'Sign in and choose how to continue.'})
        except (ValueError,TypeError):
            return self.send(422,{'error':photo_workflow.words(locale)['retake_unclear']})
        except Exception:
            logging.warning('Photo enhancement unavailable')
            return self.send(503,{'error':photo_workflow.words(locale)['unavailable']})
        finally:
            if action=='prepare' and bundle and not committed:product_images.discard(bundle,UPLOADS)

    def transcribed_message(self):
        """Transcribe only. The chat and orders endpoints still authorize their own updates."""
        locale=None
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=4*1024*1024:raise ValueError('Use a recording under 3 MB.')
            body=json.loads(self.rfile.read(length))
            if not isinstance(body,dict):raise ValueError('Invalid recording request.')
            locale=body.get('language')
            if locale not in ('en-IN','hi-IN','as-IN','te-IN'):
                raise ValueError('Recorded speech supports English, Hindi, Assamese and Telugu. Choose one of these languages.')
            expected=body.get('expected_revision');stage=body.get('expected_stage')
            order_id=body.get('order_id');expected_status=body.get('expected_status')
            if order_id is not None and (not isinstance(order_id,str) or not re.fullmatch(r'[a-f0-9]{32}',order_id) or expected_status not in dispatch_orders.STAGES[:-1]):
                raise ValueError('Choose an active order.')
            def current(db):
                if not self.has_access(db):return 403,'Please sign in and choose how to continue before recording.'
                if order_id is not None:
                    order=dispatch_orders.find(db,self.actor,order_id)
                    if not order:return 404,'Order not found.'
                    if order['status']!=expected_status:return 409,'The order status changed. Open Orders and try again.'
                    return None
                state=get_state(db,self.actor)
                if type(expected) is not int or expected!=state.get('revision',0) or stage!=state['stage']:
                    return 409,'Your conversation changed. Please listen to the latest reply and record again.'
                return None
            with LOCK,connect() as db:
                error=current(db)
                if error:return self.send(error[0],{'error':error[1]})
            from recognition_service import transcribe_message, transcribe_order_status
            recognizer=transcribe_order_status if order_id is not None else transcribe_message
            text=recognizer(body.get('recording'),locale)
            if not isinstance(text,str) or not text.strip():
                return self.send(422,{'error':'I could not hear a clear message. Tap the microphone and record again.','reason':'no_speech'})
            with LOCK,connect() as db:
                error=current(db)
                if error:return self.send(error[0],{'error':error[1]})
            return self.send(200,{'text':text.strip(),'language':locale,'revision':expected,'stage':stage})
        except (ValueError,TypeError):
            return self.send(422,{'error':'Please record a clear message under twenty seconds.'})
        except Exception:
            logging.warning('Conversation transcription unavailable')
            if locale=='as-IN':
                return self.send(503,{'error':'Assamese voice recognition is unavailable. Please type in Assamese or switch to English, Hindi or Telugu.'})
            return self.send(503,{'error':'I received the recording, but speech recognition is unavailable. Please type your message for now.'})

    def code_result(self,db,challenge,transcript,request_id):
        if self.has_access(db): return self.access_view(db)
        if access.status(db,self.actor)['verified']:
            db.execute('UPDATE access_challenges SET verified_until=0 WHERE session=?',(self.actor,))
        result=access.verify(db,self.actor,challenge,transcript,request_id)
        if result.get('verified'):
            login=db.execute('SELECT expires FROM logins WHERE session=?',(self.sid,)).fetchone()
            if not login or login['expires']<=time.time(): raise PermissionError('Sign in again.')
            expires=min(result['access_expires_at'],login['expires'])
            db.execute('INSERT OR REPLACE INTO access_login_grants(session,account,expires) VALUES(?,?,?)',(self.sid,self.actor,expires))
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
        row=db.execute('SELECT expires,method FROM access_login_grants WHERE session=? AND account=?',(self.sid,self.actor)).fetchone()
        if not row or row['expires']<=time.time():return False
        if row['method']=='voice_experimental':
            return bool(db.execute('SELECT 1 FROM speaker_profiles WHERE account=? AND notice=? AND expires>?',(self.actor,voice_signin.NOTICE,time.time())).fetchone())
        return bool(row['method']=='pin_only' or not access.status(db,self.actor)['locked'])

    def access_view(self,db):
        result=access.status(db,self.actor)
        row=db.execute('SELECT expires,method FROM access_login_grants WHERE session=? AND account=?',(self.sid,self.actor)).fetchone()
        verified=self.has_access(db)
        return {**result,'verified':verified,'voice_optional':True,'access_method':row['method'] if verified else None,'access_expires_at':row['expires'] if verified else None}

    def valid_host(self,path):
        expected=urlparse(accounts.origin()).netloc
        if self.headers.get('Host')==expected: return True
        if path=='/' and self.headers.get('Host')=='127.0.0.1:'+str(urlparse(accounts.origin()).port):
            self.send_response(303); self.send_header('Location',accounts.origin()+'/'); self.end_headers()
        else: self.send(421,{'error':'Open '+accounts.origin()+' to sign in.'})
        return False

    def account_view(self,db):
        who=accounts.account(db,self.sid)
        if not who: return {'signed_in':False,'origin':accounts.origin()}
        row=db.execute('SELECT expires FROM speaker_profiles WHERE account=?',(who['id'],)).fetchone()
        login=db.execute('SELECT expires,entry_path FROM logins WHERE session=?',(self.sid,)).fetchone()
        pin=db.execute('SELECT number FROM pin_accounts WHERE account=?',(who['id'],)).fetchone()
        return {'signed_in':True,'access_verified':self.has_access(db),'name':who['name'],'voice_enrolled':bool(row and row['expires']>time.time()),
                'voice_notice':speaker_service.NOTICE,'voice_expires_at':row['expires'] if row else None,'session_expires_at':login['expires'],
                'account_number':pin['number'] if pin else None,'entry_path':login['entry_path'],
                'voice_signin_enabled':bool(row and row['expires']>time.time() and db.execute('SELECT 1 FROM speaker_profiles WHERE account=? AND notice=?',(who['id'],voice_signin.NOTICE)).fetchone())}

    def identity_route(self,path):
        try:
            length=int(self.headers.get('Content-Length','0'))
            limit=10*1024*1024 if path.startswith('/api/speaker/') else 64*1024
            if not 0<length<=limit: raise ValueError('Please send a smaller request.')
            body=json.loads(self.rfile.read(length))
            if not isinstance(body,dict): raise ValueError('Invalid request.')
            with LOCK,connect() as db:
                if POSTGRES:db.lock('identity:'+self.sid)
                if path=='/api/account/pin':
                    if body.get('kind')=='register':
                        self.sid,self.actor=accounts.pin_register(db,self.sid,body.get('pin'),body.get('confirmation'),body.get('name',''),DATA)
                    elif body.get('kind')=='login':
                        self.sid,self.actor=accounts.pin_login(db,self.sid,body.get('number'),body.get('pin'),DATA,self.client_address[0])
                    else: raise ValueError('Invalid PIN operation.')
                    db.execute('UPDATE access_challenges SET verified_until=0,code=?,expires=0 WHERE session=?',('',self.actor))
                    db.execute("UPDATE logins SET entry_path='pin' WHERE session=?",(self.sid,))
                    login=db.execute('SELECT expires FROM logins WHERE session=?',(self.sid,)).fetchone()
                    db.execute("INSERT OR REPLACE INTO access_login_grants(session,account,expires,method) VALUES(?,?,?,'pin_only')",(self.sid,self.actor,login['expires']))
                    db.commit();self.new_cookie=True
                    return self.send(200,self.account_view(db))
                if path=='/api/account/options':
                    if body.get('kind')=='add':
                        login=db.execute('SELECT entry_path FROM logins WHERE session=?',(self.sid,)).fetchone()
                        if login and login['entry_path']=='voice_experimental':
                            return self.send(403,{'error':'Sign in with PIN to change account credentials.'})
                    return self.send(200,accounts.begin(db,self.sid,body.get('kind'),body.get('name','')))
                if path=='/api/account/finish':
                    self.sid,self.actor=accounts.finish(db,self.sid,body.get('kind'),body.get('credential'))
                    if body.get('kind')!='add':
                        db.execute('UPDATE access_challenges SET verified_until=0,code=?,expires=0 WHERE session=?',('',self.actor))
                        if body.get('entry_path')=='voice_device':db.execute("UPDATE logins SET entry_path='voice_device' WHERE session=?",(self.sid,))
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
                    if POSTGRES:db.lock('voice-profile:'+account)
                    speaker_service.revoke(db,account)
                    db.execute("DELETE FROM access_login_grants WHERE account=? AND method='voice_experimental'",(account,))
                    return self.send(200,{'voice_enrolled':False})
                if path not in {'/api/speaker/enroll','/api/speaker/check'}:
                    return self.send(404,{'error':'Not available.'})
                stored=speaker_service.profile(db,account,DATA) if path.endswith('/check') else None
                consent_revision=speaker_service.revision(db,account)
            # Inference runs outside the application/database lock.
            if path=='/api/speaker/enroll':
                if body.get('consent') is not True or body.get('notice') not in {speaker_service.NOTICE,voice_signin.NOTICE}:
                    raise ValueError('Please give informed permission before recording a voice profile.')
                with connect() as db:
                    login=db.execute('SELECT entry_path FROM logins WHERE session=?',(self.sid,)).fetchone()
                    if body.get('notice')==voice_signin.NOTICE and (not login or login['entry_path']!='pin'):
                        return self.send(403,{'error':'Sign in with PIN to enroll or replace your voice sign-in profile.'})
                profile=speaker_service.enroll(body.get('recordings'),account,notice=body['notice'])
                encrypted=speaker_service.encrypt(asdict(profile),account,DATA)
                with LOCK,connect() as db:
                    if POSTGRES:db.lock('voice-profile:'+account)
                    current=accounts.account(db,self.sid)
                    if not current or current['id']!=account: return self.send(401,{'error':'Sign in again.'})
                    if speaker_service.revision(db,account)!=consent_revision:
                        return self.send(409,{'error':'Voice permission was removed. The pending enrollment was discarded.'})
                    db.execute('INSERT OR REPLACE INTO speaker_profiles VALUES(?,?,?,?)',
                        (account,encrypted,profile.expires_at,body['notice']))
                    db.execute("DELETE FROM access_login_grants WHERE account=? AND method='voice_experimental'",(account,))
                    if body['notice']==voice_signin.NOTICE:voice_signin.enrolled(db,account,DATA)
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
        if HOSTED:
            from itsdangerous import BadSignature, Signer
            try:
                sid=Signer(accounts.hosted_key(b'saati-cookie-v1')).unsign(sid).decode()
            except BadSignature:
                sid=''
        self.new_cookie=not bool(re.fullmatch('[0-9a-f]{64}',sid))
        return secrets.token_hex(32) if self.new_cookie else sid
    def send(self,status,body,typ='application/json; charset=utf-8',cache_control='no-store'):
        if HOSTED and typ.startswith('text/html'):
            if isinstance(body,bytes): body=body.decode('utf-8')
            body=re.sub(r'<body(?=[\s>])','<body data-hosted="true"',body,count=1)
        if HOSTED and typ.startswith('text/html'):
            capability='data-voice-server="true"' if HOSTED_VOICE else 'data-voice-signin="unavailable"'
            body=re.sub(r'<body(?=[\s>])','<body '+capability,body,count=1)
        if not HOSTED and sys.platform=='darwin' and typ.startswith('text/html'):
            if isinstance(body,bytes): body=body.decode('utf-8')
            body=re.sub(r'<body(?=[\s>])','<body data-local-telugu="true" data-mac-voice="true"',body,count=1)
        if typ.startswith('text/html') and not (Path(os.getenv('SAATI_TTS_MODELS','.models/mms'))/'manifest.json').is_file():
            if isinstance(body,bytes): body=body.decode('utf-8')
            body=re.sub(r'<body(?=[\s>])','<body data-speech="device"',body,count=1)
        if not isinstance(body,bytes): body=(json.dumps(body,ensure_ascii=False) if typ.startswith('application/json') else body).encode()
        self.send_response(status); self.send_header('Content-Type',typ); self.send_header('Content-Length',str(len(body)))
        self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Cache-Control',cache_control); self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'")
        if getattr(self,'new_cookie',False):
            value=self.sid
            if HOSTED:
                from itsdangerous import Signer
                value=Signer(accounts.hosted_key(b'saati-cookie-v1')).sign(value).decode()
            self.send_header('Set-Cookie',f'saati={value}; Path=/; HttpOnly; SameSite=Strict'+('; Secure' if accounts.origin().startswith('https:') else ''))
        self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        path=urlparse(self.path).path
        if not self.valid_host(path): return
        if path in PUBLIC_FILES:
            asset=ROOT/'static'/('index.html' if path=='/' else path[1:])
            return self.send(200,asset.read_bytes(),PUBLIC_TYPES[asset.suffix])
        if re.fullmatch(r'/assets/(?:namaste|ask-(?:all-)?(?:en|hi|as|te))\.wav',path):
            return self.send(200,(ROOT/'static'/path.lstrip('/')).read_bytes(),'audio/wav',cache_control='private, max-age=86400')
        if re.fullmatch(r'/assets/journey-(?:en|hi|as|te)-IN-[a-z0-9-]+\.mp3',path):
            asset=ROOT/'static'/path.lstrip('/')
            if asset.is_file():return self.send(200,asset.read_bytes(),'audio/mpeg',cache_control='public, max-age=3600')
            return self.send(404,{'error':'Guidance audio unavailable.'})
        if re.fullmatch(r'/assets/(?:fonts/)?[A-Za-z0-9_-]+\.(?:png|jpg|woff2|txt)',path):
            asset=ROOT/'static'/path.lstrip('/')
            if not asset.is_file():return self.send(404,{'error':'Asset unavailable.'})
            kind='image/png' if path.endswith('.png') else 'image/jpeg' if path.endswith('.jpg') else 'font/woff2' if path.endswith('.woff2') else 'text/plain; charset=utf-8'
            return self.send(200,asset.read_bytes(),kind,cache_control='private, max-age=86400')
        if not self.storage_ready(): return
        self.sid=self.session()
        with connect() as db:
            who=accounts.account(db,self.sid)
            self.actor=who["id"] if who else None
            if path=='/api/account':
                return self.send(200,self.account_view(db))
        if path=='/marketplace' or re.fullmatch(r'/marketplace/product/(?:[a-f0-9]{32}|DEMO-[A-Z]+-[0-9]{3})',path):
            import demo_market
            try:raw=parse_qs(urlparse(self.path).query,keep_blank_values=True,max_num_fields=20)
            except ValueError:return self.send(400,{'error':'Please use a shorter marketplace search.'})
            listings=[];verified=False
            with connect() as db:
                if self.actor and self.has_access(db):
                    verified=True;listings,_=records(db,self.actor)
                    raw.setdefault('lang',[get_state(db,self.actor).get('language','en-IN')])
            options=demo_market.params(raw);items=demo_market.catalogue(listings)
            if path=='/marketplace':page=demo_market.browse(items,options,verified)
            else:
                item=next((item for item in items if item['id']==path.rsplit('/',1)[-1]),None)
                if not item:return self.send(404,{'error':'This product is not available in this demo catalogue.'})
                page=demo_market.detail(item,items,options,verified)
            return self.send(200,page,'text/html; charset=utf-8')
        checkout_match=re.fullmatch(r'/marketplace/checkout/([a-f0-9]{48})(/photo)?',path)
        if checkout_match:
            with connect() as db:
                link=dispatch_orders.checkout(db,checkout_match[1])
                if not link:return self.send(404,{'error':'Checkout link unavailable.'})
                if checkout_match[2]:
                    source=link['snapshot'].get('image','')
                    if re.fullmatch(r'/assets/[A-Za-z0-9_-]+\.jpg',source):
                        asset=ROOT/'static'/source.lstrip('/')
                        if asset.is_file():return self.send(200,asset.read_bytes(),'image/jpeg')
                    if re.fullmatch(r'/photo/[a-f0-9]{32}\.(?:jpg|png)',source):
                        name=source.rsplit('/',1)[-1]
                        kind='image/png' if name.endswith('.png') else 'image/jpeg'
                        if POSTGRES:
                            photo=db.execute('SELECT image FROM product_photos WHERE owner=? AND name=?',(link['owner'],name)).fetchone()
                            if photo:return self.send(200,bytes(photo['image']),kind)
                        elif (UPLOADS/name).is_file():return self.send(200,(UPLOADS/name).read_bytes(),kind)
                    return self.send(404,{'error':'Photo unavailable.'})
                lang=parse_qs(urlparse(self.path).query).get('lang',['en-IN'])[0]
                return self.send(200,dispatch_orders.checkout_page(link,lang),'text/html; charset=utf-8')
        if not self.actor: return self.send(401,{'error':'Sign in to your account first.','account_required':True})
        if path=='/api/access':
            with connect() as db: return self.send(200,self.access_view(db))
        with connect() as db:
            if not self.has_access(db):
                return self.send(403,{'error':'Choose Continue with PIN only, or complete the optional spoken code.','access_required':True})
        if path=='/home': return self.send(200,(ROOT/'static/index.html').read_bytes(),'text/html; charset=utf-8')
        if path=='/enhance':
            page=(ROOT/'static/enhance.html').read_text(encoding='utf-8')
            provider='gemini' if vision_api.configured() else 'local'
            return self.send(200,page.replace('{{provider}}',provider),'text/html; charset=utf-8')
        if path=='/api/state':
            with connect() as db: return self.send(200,state_view(get_state(db,self.actor),Lyzr()))
        if path=='/api/orders':
            with connect() as db:return self.send(200,{'orders':dispatch_orders.read(db,self.actor),'examples':dispatch_orders.practice_orders(db,self.actor)})
        label_match=re.fullmatch(r'/orders/([a-f0-9]{32})/label',path)
        if label_match:
            with connect() as db:order=dispatch_orders.find(db,self.actor,label_match[1])
            if not order:return self.send(404,{'error':'Order unavailable.'})
            return self.send(200,dispatch_orders.label(order),'text/html; charset=utf-8')
        if path=='/api/book':
            with connect() as db: return self.send(200,ledger.read(db,self.actor))
        if path=='/api/history':
            with connect() as db:
                ls,ss=records(db,self.actor); return self.send(200,{'listings':ls,'sales':ss})
        if re.fullmatch(r'/photo/[a-f0-9]{32}\.(?:jpg|png)',path):
            name=path.rsplit('/',1)[-1]
            with connect() as db:
                s=get_state(db,self.actor); ls,_=records(db,self.actor)
                allowed=name in photo_names(s['product']) or name in set((s.get('photo_preview') or {}).get('files',{}).values()) or any(name in photo_names(x['product']) for x in ls)
                if allowed and POSTGRES:
                    row=db.execute('SELECT image FROM product_photos WHERE name=? AND owner=?',(name,self.actor)).fetchone()
                    if row:return self.send(200,bytes(row['image']),'image/png' if name.endswith('.png') else 'image/jpeg')
            if allowed and (UPLOADS/name).is_file(): return self.send(200,(UPLOADS/name).read_bytes(),'image/png' if name.endswith('.png') else 'image/jpeg')
        if path=='/listings' or re.fullmatch(r'/listing/[a-f0-9]{32}',path):
            import listing_view
            from assistant_tasks import sales_summary
            with connect() as db:
                listings,sales=records(db,self.actor)
                state=get_state(db,self.actor)
            locale=state.get('language','en-IN')
            if path=='/listings':
                content=listing_view.catalog(listings,locale,sales_summary(state,listings,sales))
                page_class='catalog-page'
            else:
                item=next((x for x in listings if x['url']==path),None)
                if not item:return self.send(404,{'error':'This page is not available.'})
                content=listing_view.detail(item,locale);page_class='product-page'
            page=(ROOT/'static/index.html').read_text(encoding='utf-8')
            # This route already verified the account and selected access-method grant.
            # Render the listing directly rather than flashing the sign-in gate
            # while the frontend restores that same authenticated session.
            page=page.replace('<body class="account-pending access-pending">','<body>')
            page=page.replace('<section id="accountGate"','<section id="accountGate" hidden')
            page=page.replace('<section id="accessGate"','<section id="accessGate" hidden')
            return self.send(200,page.replace('<!-- Listings -->',f'<section id="listingPage" data-published-id="{path.rsplit("/",1)[-1] if path!="/listings" else ""}" class="listing {page_class}">{content}</section>'),'text/html; charset=utf-8')
        return self.send(404,{'error':'This page is not available.'})
    def do_POST(self):
        path=urlparse(self.path).path
        if not self.valid_host(path): return
        origin=self.headers.get('Origin')
        if origin and origin!=accounts.origin(): return self.send(403,{'error':'Please open Saati directly in your browser.'})
        if self.headers.get('Sec-Fetch-Site')=='cross-site': return self.send(403,{'error':'Please open Saati directly.'})
        voice_login=path in {'/api/voice-login/start','/api/voice-login/verify','/api/speaker/enroll','/api/speaker/check'}
        if HOSTED and (path=='/api/access/recording' or
                       ((voice_login or path=='/api/transcribe') and not HOSTED_VOICE)):
            return self.send(503,{'error':'Voice processing is unavailable on this deployment. Use PIN sign-in. No voice trial was used.'})
        if not self.storage_ready(): return
        self.sid=self.session()
        with connect() as db:
            who=accounts.account(db,self.sid)
            self.actor=who["id"] if who else None
        if path in {'/api/voice-login/start','/api/voice-login/verify'}:
            return voice_signin.handle(self,path,connect,LOCK,DATA,hosted=HOSTED)
        if path.startswith('/api/account/') or path.startswith('/api/speaker/'):
            return self.identity_route(path)
        if path=='/api/language-choice' and not HOSTED:
            try:
                length=int(self.headers.get('Content-Length','0'))
                if not 0 < length <= 1048576:
                    raise ValueError('Invalid length')
                body=json.loads(self.rfile.read(length))
                if not isinstance(body,dict) or not isinstance(body.get('recording'),str):
                    raise ValueError('Invalid clip')
                from recognition_service import spoken_language
                choice=spoken_language(body['recording'])
                if choice:return self.send(200,{'language':choice})
            except (ValueError,TypeError):
                pass
            except Exception:
                return self.send(503,{'error':'Language recognition unavailable.'})
            return self.send(422,{'error':'Please say just one language name.'})
        order_match=re.fullmatch(r'/api/checkout/([a-f0-9]{48})',path)
        if order_match:
            try:
                length=int(self.headers.get('Content-Length','0'))
                if not 0<length<=4096:raise ValueError('Check the order details.')
                body=json.loads(self.rfile.read(length))
                if not isinstance(body,dict):raise ValueError('Check the order details.')
                with LOCK,connect() as db:
                    link=dispatch_orders.checkout(db,order_match[1])
                    if not link:return self.send(404,{'error':'Checkout link unavailable.'})
                    if POSTGRES:db.lock('dispatch:'+link['owner'])
                    link=dispatch_orders.checkout(db,order_match[1])
                    order_id=dispatch_orders.place(db,link,body);db.commit()
                return self.send(200,{'order_code':'KS-'+order_id[:8].upper()})
            except (TypeError,ValueError):return self.send(400,{'error':'Check customer, address, quantity and availability.'})
            except Exception:
                logging.exception('Checkout unavailable')
                return self.send(503,{'error':'Order unavailable. Please try again.'})
        if path!='/api/speech' and not self.actor:
            return self.send(401,{'error':'Sign in to your account first.','account_required':True})
        if path.startswith('/api/access/'):
            with connect() as db:
                login=db.execute('SELECT entry_path FROM logins WHERE session=?',(self.sid,)).fetchone()
                if login and login['entry_path']=='voice_experimental':
                    return self.send(403,{'error':'Use a fresh voice sign-in or sign in with PIN. A code alone cannot renew voice access.'})
        if path=='/api/access/continue':
            try:
                length=int(self.headers.get('Content-Length','0'))
                if not 0<length<=4096:raise ValueError('Invalid continuation request.')
                body=json.loads(self.rfile.read(length))
                if not isinstance(body,dict):raise ValueError('Invalid continuation request.')
                with LOCK,connect() as db:
                    who=accounts.account(db,self.sid)
                    if not who or who['id']!=self.actor:return self.send(401,{'error':'Sign in with your PIN first.'})
                    login=db.execute('SELECT expires,entry_path FROM logins WHERE session=? AND account=?',(self.sid,self.actor)).fetchone()
                    if login['entry_path']=='voice_experimental':return self.send(403,{'error':'Sign in with PIN to switch access methods.'})
                    # Only the authenticated login session receives a grant; never extend its expiry.
                    db.execute("INSERT OR REPLACE INTO access_login_grants(session,account,expires,method) VALUES(?,?,?,'pin_only')",(self.sid,self.actor,login['expires']))
                    result=self.access_view(db)
                return self.send(200,result)
            except (ValueError,TypeError):return self.send(422,{'error':'Please try continuing again.'})
        if path=='/api/access/recording': return self.recorded_code()
        if path in {'/api/access/start','/api/access/verify'}:
            try:
                length=int(self.headers.get('Content-Length','0'))
                if not 0<length<=4096: raise ValueError('Invalid code request.')
                body=json.loads(self.rfile.read(length))
                if not isinstance(body,dict): raise ValueError('Invalid code request.')
                with LOCK,connect() as db:
                    if POSTGRES:db.lock('code:'+self.actor)
                    if self.has_access(db): return self.send(200,self.access_view(db))
                    # Another login for this account must not share a completed code grant.
                    if access.status(db,self.actor)['verified']:
                        db.execute('UPDATE access_challenges SET verified_until=0 WHERE session=?',(self.actor,))
                    if path.endswith('/start'): result=access.begin(db,self.actor)
                    else: result=access.verify(db,self.actor,body.get('challenge_id'),body.get('transcript'),body.get('request_id'))
                    if result.get('verified'):
                        login=db.execute('SELECT expires FROM logins WHERE session=?',(self.sid,)).fetchone()
                        expires=min(result['access_expires_at'],login['expires'])
                        db.execute('INSERT OR REPLACE INTO access_login_grants(session,account,expires) VALUES(?,?,?)',(self.sid,self.actor,expires))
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
                text,locale=body.get('text'),body.get('language')
                if HOSTED and locale in ('en-IN','hi-IN','as-IN','te-IN') and isinstance(text,str) and len(text)<=500:
                    fingerprint=hashlib.sha256(text.encode()).hexdigest()[:20]
                    clip=ROOT/'static'/'assets'/f'guide-{locale}-{fingerprint}.mp3'
                    if clip.is_file():
                        return self.send(200,clip.read_bytes(),'audio/mpeg')
                from speech_service import synthesize
                return self.send(200,synthesize(text,locale,mac=not HOSTED and sys.platform=='darwin'),'audio/wav')
            except (ValueError,TypeError) as error:
                return self.send(422,{'error':str(error)})
            except Exception:
                logging.warning('Guidance speech unavailable; check local TTS setup')
                return self.send(503,{'error':'Speech is unavailable. Please try again.'})
        with connect() as db:
            if not self.has_access(db):
                return self.send(403,{'error':'Choose Continue with PIN only, or complete the optional spoken code.','access_required':True})
        if path in {'/api/photo/prepare','/api/photo/approve','/api/photo/reject'}:return self.photo_action(path.rsplit('/',1)[-1])
        if path=='/api/transcribe':return self.transcribed_message()
        if path not in {'/api/orders/share','/api/orders/status','/api/book','/api/chat','/api/photo','/api/enhance','/api/analyze','/api/amazon-test'}: return self.send(404,{'error':'Not available.'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=MAX_BODY: raise ValueError('Please send a smaller file or message.')
            body=json.loads(self.rfile.read(length))
            if not isinstance(body,dict): raise ValueError('Please try again.')
            if path in ('/api/orders/share','/api/orders/status'):
                with LOCK,connect() as db:
                    if not self.has_access(db):return self.send(403,{'error':'Sign in again.'})
                    if POSTGRES:db.lock('dispatch:'+self.actor)
                    if path.endswith('/share'):
                        import demo_market
                        listings,_=records(db,self.actor)
                        item=next((x for x in demo_market.catalogue(listings) if x['id']==body.get('listing')),None)
                        if not item:return self.send(404,{'error':'Product unavailable.'})
                        result={'url':dispatch_orders.share(db,self.actor,item)}
                    else:
                        order_id=body.get('id')
                        if not isinstance(order_id,str) or not re.fullmatch('[a-f0-9]{32}',order_id):raise ValueError('Choose an order.')
                        result={'order':dispatch_orders.advance(db,self.actor,order_id,body.get('status'))}
                    db.commit()
                return self.send(200,result)
            if path=='/api/book':
                with LOCK,connect() as db:
                    if not self.has_access(db): return self.send(403,{'error':'Sign in again.'})
                    ledger.write(db,self.actor,body)
                    result=ledger.read(db,self.actor)
                    db.commit()
                return self.send(200,result)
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
                if POSTGRES:db.lock('draft:'+self.actor)
                if not self.has_access(db):
                    return self.send(403,{'error':'Choose Continue with PIN only, or complete the optional spoken code.','access_required':True})
                s=get_state(db,self.actor); ai=Lyzr(enabled=path=='/api/chat'); ls,ss=records(db,self.actor)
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
                        if isinstance(artisan,str) and artisan.strip():x['artisan']=artisan.strip()[:80]
                        db.execute('INSERT INTO listings(id,owner,data) VALUES (?,?,?)',(x['id'],self.actor,json.dumps(x,ensure_ascii=False)))
                        s['_navigate']=x['url']
                    question_mode=s.get('conversation_mode')=='questions'
                    action=decision(msg,s.get('language','en-IN')) if old_stage in {'price_confirm','final_confirm'} and not question_mode else None
                    direct=not question_mode and (action is not None or (old_stage in {'price_confirm','final_confirm'} and norm(msg) in YES|NO))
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
                if s['stage']!='photo' and s.get('photo_preview'):
                    import product_images
                    product_images.discard(s.pop('photo_preview'),UPLOADS)
                navigate=s.pop('_navigate',None)
                narrator=Lyzr(enabled=False) if ai.used else ai
                reply,evidence,spoken_lang,approval_voice=present(s,old_stage,reply,narrator,self.actor,event,direct)
                s['approval_voice']=approval_voice
                s['approval_language']=spoken_lang if approval_voice else None
                # Every response gets a new revision, even errors that retain the draft.
                s['revision']=revision+1
                entry={'role':'assistant','text':reply,'language':spoken_lang}
                sources=s.pop('_sources',None)
                if sources:evidence='\n\n'.join(filter(None,[evidence,sources]))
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
        return response.status==200 and b'Saathi' in response.read(1024)
    except (OSError,HTTPException):
        return False
    finally:
        connection.close()

def main():
    ensure_db()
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

# Export the WSGI application even during deployment discovery.
app = Flask(__name__, static_folder=None)
make_app(Handler, app=app)

if __name__=='__main__':
    main()
