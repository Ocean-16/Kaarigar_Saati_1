"""Run with an isolated test database only. Does not start a web server."""
import os,sys,io,secrets,base64,tempfile,json
from http.cookies import SimpleCookie
from pathlib import Path
from PIL import Image, ImageDraw
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
os.environ.update(SAATI_PIN_SECRET='isolated-test-only-'+'x'*32,VERCEL='1',VERCEL_URL='saati-test.vercel.app',SAATI_ORIGIN='https://saati-test.vercel.app',
    DATABASE_URL=os.environ.get('SAATI_TEST_DATABASE_URL',''),SAATI_DISABLE_AMAZON='1',
    LYZR_API_KEY='',LYZR_AGENT_ID='',GEMINI_API_KEY='',TAVILY_API_KEY='',SERPER_API_KEY='')
test_data=tempfile.TemporaryDirectory(prefix='saati-hosted-check-')
os.environ['SAATI_DATA_DIR']=test_data.name
import app
app.app.testing=True
client=app.app.test_client()
def call(path,body=None,status=200):
    r=client.open(path,method='POST' if body is not None else 'GET',json=body,base_url=os.environ['SAATI_ORIGIN'])
    assert r.status_code==status,(path,r.status_code,r.data[:200])
    return r.json if r.is_json else r.data
from unittest.mock import patch

def direct_post(path, body):
    """Exercise the HTTP handler Vercel selected, without the Flask bridge."""
    raw=json.dumps(body).encode()
    handler=app.Handler.__new__(app.Handler)
    handler.path=path
    handler.headers={'Host':'saati-test.vercel.app','Content-Type':'application/json','Content-Length':str(len(raw))}
    handler.client_address=('127.0.0.1',0)
    handler.rfile=io.BytesIO(raw)
    handler.wfile=io.BytesIO()
    headers={}
    with patch.object(handler,'send_response') as respond, patch.object(handler,'send_header',headers.__setitem__), patch.object(handler,'end_headers'):
        handler.do_POST()
    return respond.call_args.args[0], json.loads(handler.wfile.getvalue()), headers

for path in ('/api/voice-login/verify','/api/transcribe','/api/speaker/enroll'):
    assert 'No voice trial' in call(path,{'recording':'fixture'},status=503)['error']
# The home page and its scripts must work before storage is provisioned.
with patch.object(app,'init_db',side_effect=RuntimeError('private connection details')) as init:
    with patch.dict(os.environ,{'SAATI_ORIGIN':'http://localhost:8000'}):
        response=client.get('/',base_url='https://saati-test.vercel.app')
        assert response.status_code==200 and b'accountGate' in response.data
        assert not response.headers.get('Set-Cookie')
    for path in app.PUBLIC_FILES:
        assert call(path), path
    init.assert_not_called()
    assert 'private' not in call('/api/account',status=503)['error']
    init.assert_called_once()
assert b'accountGate' in call('/')
assert b'accountGate' in call('/style.css')
if not app.POSTGRES:
    call('/api/account/pin',dict(kind='register',pin='4321',confirmation='4321'),status=503)
    assert not app.DB.exists()
    print('Hosted storage missing: registration blocked, no SQLite database created')
    test_data.cleanup()
    sys.exit(0)
with patch.dict(os.environ,{'SAATI_PIN_SECRET':''}):
    call('/api/account',status=503)
status,who,headers=direct_post('/api/account/pin',dict(kind='register',pin='4321',confirmation='4321',name='Test'))
assert status==200,(status,who)
assert who['name']=='Test'
client.set_cookie('saati',SimpleCookie(headers['Set-Cookie'])['saati'].value,domain='saati-test.vercel.app')
with app.connect() as db:
    row=db.execute('SELECT a.name,p.digest,p.salt FROM accounts a JOIN pin_accounts p ON p.account=a.id WHERE p.number=?',(who['account_number'],)).fetchone()
    assert row['name'].startswith('enc:v1:') and len(row['digest'])==32 and len(row['salt'])==16
app._ready=False
with patch.dict(os.environ,{'SAATI_PIN_SECRET':'changed-key-'+'x'*32}):
    call('/api/account',status=503)
assert call('/api/account')['name']=='Test'
original=client.get_cookie('saati',domain='saati-test.vercel.app').value
client.set_cookie('saati',original.split('.')[0],domain='saati-test.vercel.app')
assert not call('/api/account')['signed_in']
client.set_cookie('saati',original,domain='saati-test.vercel.app')
assert call('/api/account')['signed_in']
def verify():
    code=call('/api/access/start',{})
    if code.get('verified'):return
    assert call('/api/access/verify',dict(challenge_id=code['challenge_id'],request_id=secrets.token_hex(16),transcript=code['code']))['verified']
verify()
def chat(text):
    return call('/api/chat',{'message':text})
for value in ('sell a new product','Bamboo basket','Bamboo','skip','200','3','Basket'):
    state=chat(value)
assert state['stage']=='photo',state['stage']
image=Image.new('RGB',(600,600),'white')
draw=ImageDraw.Draw(image)
for n in range(0,600,20):
    draw.line((0,n,600,n),fill='black',width=5)
    draw.line((n,0,n,600),fill='black',width=5)
buf=io.BytesIO()
image.save(buf,'PNG')
raw=base64.b64encode(buf.getvalue()).decode()
state=call('/api/photo',dict(image=raw))
assert state['stage']=='price',state['reply']
photo='/photo/'+state['product']['photo']
assert chat('350')['stage']=='price_confirm'
assert chat('yes')['stage']=='final_confirm'
url=chat('yes')['navigate']
assert b'Bamboo basket' in call(url)
call('/api/account/logout',{})
call(photo,status=401)
app._ready=False
call('/api/account/pin',dict(kind='login',number=who['account_number'],pin='4321'))
verify()
assert call(photo)[:2]==b'\xff\xd8'
assert call('/api/history')['listings'][0]['url']==url
print('Hosted flow passed with encrypted PostgreSQL accounts')
assert b'DEMO-' in call('/marketplace?q=Basket')
assert b'No matching products' in call('/marketplace?q=NoSuchProduct999') or b'No products' in call('/marketplace?q=NoSuchProduct999')
test_data.cleanup()
