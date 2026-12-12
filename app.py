import os, json, sqlite3, secrets, logging, threading, re, html, base64, io, uuid
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from urllib.parse import urlparse
from PIL import Image, ImageOps, ImageFilter, ImageStat, UnidentifiedImageError
from dotenv import load_dotenv
from lyzr import Lyzr
from engine import initial, handle, photo, LANGUAGES, YES, NO, norm
from voice import decision, present, TEMPLATES

ROOT=Path(__file__).resolve().parent
load_dotenv(ROOT/'.env')
DATA=Path(os.environ.get('SAATI_DATA_DIR',str(ROOT/'data'))); DATA.mkdir(parents=True,exist_ok=True)
UPLOADS=DATA/'photos'; UPLOADS.mkdir(exist_ok=True)
DB=DATA/'saati.db'; LOCK=threading.RLock(); MAX_BODY=12*1024*1024
Image.MAX_IMAGE_PIXELS=20_000_000

def connect():
    db=sqlite3.connect(DB,timeout=15)
    db.row_factory=sqlite3.Row
    return db

def init_db():
    with connect() as db:
        db.executescript('''CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY,state TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS listings (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY,owner TEXT NOT NULL,name TEXT NOT NULL,quantity INTEGER NOT NULL,total REAL NOT NULL);''')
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
    return {'stage':s['stage'],'product':s['product'],'history':s['history'],'lyzr':ai.ready,'vision_configured':bool(ai.ready and ai.upload_url),'marketplace':'demo','language':s.get('language','en-IN'),'market':s.get('market'),'search_configured':bool(os.getenv('SERPER_API_KEY','').strip()),'revision':s.get('revision',0),'approval_voice':bool(s.get('approval_voice',False)),'approval_language':s.get('approval_language')}

class Handler(BaseHTTPRequestHandler):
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
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'")
        if getattr(self,'new_cookie',False): self.send_header('Set-Cookie',f'saati={self.sid}; Path=/; HttpOnly; SameSite=Strict')
        self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        self.sid=self.session(); path=urlparse(self.path).path
        if path in {'/','/style.css','/app.js'}:
            name={'/':'index.html','/style.css':'style.css','/app.js':'app.js'}[path]
            return self.send(200,(ROOT/'static'/name).read_bytes(),{'index.html':'text/html; charset=utf-8','style.css':'text/css','app.js':'application/javascript'}[name])
        if path=='/api/state':
            with connect() as db: return self.send(200,state_view(get_state(db,self.sid),Lyzr()))
        if path=='/api/history':
            with connect() as db:
                ls,ss=records(db,self.sid); return self.send(200,{'listings':ls,'sales':ss})
        if re.fullmatch(r'/photo/[a-f0-9]{32}\.jpg',path):
            name=path.rsplit('/',1)[-1]
            with connect() as db:
                s=get_state(db,self.sid); ls,_=records(db,self.sid)
                allowed=s['product'].get('photo')==name or any(x['product'].get('photo')==name for x in ls)
            if allowed and (UPLOADS/name).is_file(): return self.send(200,(UPLOADS/name).read_bytes(),'image/jpeg')
        if path=='/listings' or re.fullmatch(r'/listing/[a-f0-9]{32}',path):
            with connect() as db: listings,_=records(db,self.sid)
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
        origin=self.headers.get('Origin'); host=self.headers.get('Host')
        if origin and urlparse(origin).netloc!=host: return self.send(403,{'error':'Please open Saati directly in your browser.'})
        if self.headers.get('Sec-Fetch-Site')=='cross-site': return self.send(403,{'error':'Please open Saati directly.'})
        if path not in {'/api/chat','/api/photo'}: return self.send(404,{'error':'Not available.'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=MAX_BODY: raise ValueError('Please send a smaller file or message.')
            body=json.loads(self.rfile.read(length))
            if not isinstance(body,dict): raise ValueError('Please try again.')
            with LOCK,connect() as db:
                s=get_state(db,self.sid); ai=Lyzr(); ls,ss=records(db,self.sid)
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
                    def save(x): db.execute('INSERT INTO listings VALUES (?,?,?)',(x['id'],self.sid,json.dumps(x,ensure_ascii=False)))
                    action=decision(msg,s.get('language','en-IN')) if old_stage in {'price_confirm','final_confirm'} else None
                    direct=action is not None or (old_stage in {'price_confirm','final_confirm'} and norm(msg) in YES|NO)
                    if voice_input and old_stage in {'price_confirm','final_confirm'} and direct:
                        # Only literal approval, and only after a supported readback in this locale.
                        if not action or not s.get('approval_voice') or s.get('approval_language')!=s.get('language','en-IN'):
                            reply='Please review the details and give a clear yes or no. If your language is unavailable, use the review and confirmation buttons.'
                            action=None
                        else:
                            reply=handle(s,action,ai,self.sid,ls,ss,save)
                        event='operation'
                    else:
                        reply=handle(s,action or msg,ai,self.sid,ls,ss,save)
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
                    reply=photo(s,name,file,ai,self.sid,dim,blur)
                    if s['product'].get('photo')!=name: file.unlink(missing_ok=True)
                navigate=s.pop('_navigate',None)
                reply,evidence,spoken_lang,approval_voice=present(s,old_stage,reply,ai,self.sid,event,direct)
                s['approval_voice']=approval_voice
                s['approval_language']=spoken_lang if approval_voice else None
                # Every response gets a new revision, even errors that retain the draft.
                s['revision']=revision+1
                entry={'role':'assistant','text':reply,'language':spoken_lang}
                if evidence: entry['evidence']=evidence
                s['history']=(s['history']+[{'role':'user','text':msg},entry])[-100:]
                store(db,self.sid,s); db.commit()
                self.send(200,{'reply':reply,'navigate':navigate,'speech_language':spoken_lang,**state_view(s,ai)})
        except ValueError as e: self.send(400,{'error':str(e) if not isinstance(e,json.JSONDecodeError) else 'Please try again.'})
        except Exception:
            logging.exception('Request failed'); self.send(500,{'error':'Something went wrong. Your saved details are safe. Please try again.'})

if __name__=='__main__':
    port=int(os.getenv('PORT','8000')); print(f'Karigar Saati: http://127.0.0.1:{port}',flush=True)
    ThreadingHTTPServer(('127.0.0.1',port),Handler).serve_forever()
