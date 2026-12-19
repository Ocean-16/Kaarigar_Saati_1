"""PIN accounts and retained WebAuthn adapters; experimental voice login is separate."""
import json
import base64
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import os
import secrets
import time
import hashlib
import hmac
import re
import threading
import unicodedata
from pathlib import Path
from urllib.parse import urlsplit

from webauthn import (generate_registration_options, generate_authentication_options,
                      verify_registration_response, verify_authentication_response,
                      options_to_json)
from webauthn.helpers import base64url_to_bytes
from webauthn.helpers.structs import (AuthenticatorSelectionCriteria, ResidentKeyRequirement,
                                      UserVerificationRequirement, PublicKeyCredentialDescriptor, AuthenticatorAttachment)

LOGIN_SECONDS = 1800
CEREMONY_SECONDS = 120
PIN_ATTEMPTS = 3
PIN_LOCK_SECONDS = 900
PIN_KEY_LOCK = threading.Lock()


class PINError(ValueError):
    def __init__(self,message,status=401,retry_after=0):
        super().__init__(message);self.status=status;self.retry_after=retry_after


def numeric(value,length):
    if not isinstance(value,str): raise ValueError('Use digits only.')
    value=''.join(str(unicodedata.decimal(c)) if c.isdecimal() else c for c in value.strip())
    if not re.fullmatch('[0-9]{'+str(length)+'}',value): raise ValueError(f'Enter exactly {length} digits.')
    return value


def hosted_key(purpose):
    secret=os.getenv('SAATI_PIN_SECRET','').strip()
    if len(secret)<32:
        raise RuntimeError('A stable SAATI_PIN_SECRET is required for hosted accounts.')
    return hmac.digest(secret.encode(),purpose,'sha256')


def name_key(db):
    purpose=b'saati-account-name-v1'
    if os.getenv('VERCEL')=='1':
        return hosted_key(purpose)
    filename=db.execute('PRAGMA database_list').fetchone()[2]
    if not filename:  # In-memory test databases have no persistent key.
        return None
    directory=Path(filename).parent
    if not (directory/'pin-pepper.key').exists() and (
            db.execute('SELECT 1 FROM pin_accounts LIMIT 1').fetchone() or
            db.execute("SELECT 1 FROM accounts WHERE typeof(name)='blob' LIMIT 1").fetchone()):
        raise RuntimeError('Restore the original pin-pepper.key beside saati.db before signing in.')
    return hmac.digest(pin_pepper(directory),purpose,'sha256')


def protect_name(db,user_id,name):
    if not name:
        return name
    key=name_key(db)
    if key is None:
        return name
    nonce=secrets.token_bytes(12)
    sealed=nonce+AESGCM(key).encrypt(nonce,name.encode(),user_id.encode())
    # SQLite BLOBs distinguish encrypted names from all legacy text.
    if os.getenv('VERCEL')!='1':
        return sealed
    return 'enc:v1:'+base64.b64encode(sealed).decode('ascii')


def reveal_name(db,user_id,name):
    if isinstance(name,bytes):
        data=name
    elif os.getenv('VERCEL')=='1' and name.startswith('enc:v1:'):
        data=base64.b64decode(name[7:],validate=True)
    else:
        return name
    return AESGCM(name_key(db)).decrypt(data[:12],data[12:],user_id.encode()).decode()


def upgrade_local_names(db):
    key=name_key(db)
    if key is None:
        return
    db.execute('CREATE TABLE IF NOT EXISTS account_keys (version INTEGER PRIMARY KEY, verifier BLOB NOT NULL)')
    verifier=hmac.digest(key,b'saati-local-key-check-v1','sha256')
    db.execute('INSERT OR IGNORE INTO account_keys VALUES (1,?)',(verifier,))
    if not hmac.compare_digest(db.execute('SELECT verifier FROM account_keys WHERE version=1').fetchone()[0],verifier):
        raise RuntimeError('Restore the matching pin-pepper.key for this account database.')
    rows=db.execute("SELECT id,name FROM accounts WHERE typeof(name)='text' AND name<>''").fetchall()
    for user_id,name in rows:
        db.execute('UPDATE accounts SET name=? WHERE id=?',(protect_name(db,user_id,name),user_id))


def pin_pepper(data_dir):
    if os.getenv('VERCEL')=='1':
        return hosted_key(b'saati-pin-v1')
    path=Path(data_dir)/'pin-pepper.key'
    with PIN_KEY_LOCK:
        try: fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
        except FileExistsError: value=path.read_bytes()
        else:
            value=secrets.token_bytes(32)
            with os.fdopen(fd,'wb') as output: output.write(value)
        if len(value)!=32: raise RuntimeError('PIN server secret is unavailable.')
        return value


def pin_hash(pin,salt,data_dir):
    derived=hashlib.scrypt(pin.encode(),salt=salt,n=2**17,r=8,p=1,dklen=32,maxmem=256*1024*1024)
    return hmac.digest(pin_pepper(data_dir),derived,'sha256')


def create_login(db,sid,user_id,now):
    new_session=secrets.token_hex(32)
    db.execute('DELETE FROM logins WHERE session=?',(sid,))
    db.execute('DELETE FROM access_login_grants WHERE session=?',(sid,))
    db.execute('INSERT INTO logins(session,account,expires) VALUES(?,?,?)',(new_session,user_id,now+LOGIN_SECONDS))
    db.commit()
    return new_session,user_id


def pin_register(db,sid,pin,confirmation,name,data_dir,now=None):
    now=time.time() if now is None else now
    if account(db,sid,now): raise PINError('Sign out before creating another account.',400)
    pin=numeric(pin,4)
    if numeric(confirmation,4)!=pin: raise PINError('The two PIN entries do not match.',400)
    if not isinstance(name,str) or len(name)>60: raise PINError('Use a name of at most 60 characters.',400)
    user_id=secrets.token_hex(32);salt=secrets.token_bytes(16)
    digest=pin_hash(pin,salt,data_dir)
    while True:
        number=''.join(str(secrets.randbelow(10)) for _ in range(8))
        if not db.execute('SELECT 1 FROM pin_accounts WHERE number=?',(number,)).fetchone(): break
    db.execute('INSERT INTO accounts VALUES(?,?,?)',(user_id,protect_name(db,user_id,name.strip() or 'Artisan '+number[-4:]),now))
    db.execute('INSERT INTO pin_accounts VALUES(?,?,?,?,?,?)',(user_id,number,salt,digest,0,0))
    return create_login(db,sid,user_id,now)


def pin_login(db,sid,number,pin,data_dir,client_ip,now=None):
    now=time.time() if now is None else now
    number=numeric(number,8);pin=numeric(pin,4)
    bucket=hmac.digest(pin_pepper(data_dir),client_ip.encode(),'sha256').hex()
    if hasattr(db,'lock'):
        db.lock('pin-ip:'+bucket)
        db.lock('pin-account:'+number)
    ip=db.execute('SELECT * FROM pin_ip_limits WHERE bucket=?',(bucket,)).fetchone()
    if ip and ip['until']>now and ip['failures']>=30:
        raise PINError('Too many attempts. Please wait before trying again.',429,int(ip['until']-now+1))
    row=db.execute('SELECT * FROM pin_accounts WHERE number=?',(number,)).fetchone()
    if row and row['locked_until']>now:
        raise PINError('Too many incorrect PINs. Try again after fifteen minutes.',429,int(row['locked_until']-now+1))
    salt=row['salt'] if row else b'unknown-account!'
    candidate=pin_hash(pin,salt,data_dir)
    if not row or not hmac.compare_digest(candidate,row['digest']):
        count=(ip['failures'] if ip and ip['until']>now else 0)+1
        until=ip['until'] if ip and ip['until']>now else now+PIN_LOCK_SECONDS
        db.execute('INSERT OR REPLACE INTO pin_ip_limits VALUES(?,?,?)',(bucket,count,until))
        failed=0
        if row:
            failed=(0 if row['locked_until'] else row['failures'])+1
            db.execute('UPDATE pin_accounts SET failures=?,locked_until=? WHERE account=?',
                       (failed,now+PIN_LOCK_SECONDS if failed>=PIN_ATTEMPTS else 0,row['account']))
        db.commit()  # Failed attempts must survive the error response and refreshes.
        if failed>=PIN_ATTEMPTS: raise PINError('Too many incorrect PINs. Try again after fifteen minutes.',429,PIN_LOCK_SECONDS)
        raise PINError('The account number or PIN is incorrect.')
    db.execute('UPDATE pin_accounts SET failures=0,locked_until=0 WHERE account=?',(row['account'],))
    return create_login(db,sid,row['account'],now)


def origin():
    value = os.getenv('SAATI_ORIGIN')
    if os.getenv('VERCEL')=='1' and os.getenv('VERCEL_ENV')=='preview':
        from flask import has_request_context, request
        preview_hosts={os.getenv(key) for key in ('VERCEL_URL','VERCEL_BRANCH_URL')}
        if has_request_context() and request.host in preview_hosts:
            return 'https://'+request.host
    if os.getenv('VERCEL')=='1' and (not value or urlsplit(value).hostname in ('localhost','127.0.0.1')):
        from flask import request, has_request_context
        domains={os.getenv(key) for key in ('VERCEL_URL','VERCEL_BRANCH_URL','VERCEL_PROJECT_PRODUCTION_URL')}
        domains.discard(None)
        if not os.getenv('VERCEL_PROJECT_PRODUCTION_URL'):
            domains.add('kaarigar-saati-1.vercel.app')
        host=request.host if has_request_context() else None
        value='https://'+(host if host in domains else os.getenv('VERCEL_PROJECT_PRODUCTION_URL') or os.getenv('VERCEL_URL') or 'kaarigar-saati-1.vercel.app')
    value=(value or 'http://localhost:'+os.environ.get('PORT','8000')).rstrip('/')
    parsed = urlsplit(value)
    if parsed.scheme != 'https' and not (parsed.scheme == 'http' and parsed.hostname == 'localhost'):
        raise ValueError('Use HTTPS, or http://localhost for the local preview.')
    if parsed.path or parsed.query or parsed.fragment or parsed.username or not parsed.hostname:
        raise ValueError('Configure one exact website origin without a path.')
    return value


def rp_id():
    return urlsplit(origin()).hostname


def initialize(db):
    db.executescript('''
      CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, name TEXT NOT NULL, created REAL NOT NULL);
      CREATE TABLE IF NOT EXISTS passkeys(id BLOB PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id),
          public_key BLOB NOT NULL, counter INTEGER NOT NULL, created REAL NOT NULL);
      CREATE TABLE IF NOT EXISTS logins(session TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), expires REAL NOT NULL);
      CREATE TABLE IF NOT EXISTS passkey_ceremonies(session TEXT PRIMARY KEY, kind TEXT NOT NULL,
          challenge BLOB NOT NULL, account TEXT NOT NULL, name TEXT NOT NULL, expires REAL NOT NULL);
      CREATE TABLE IF NOT EXISTS access_login_grants(session TEXT PRIMARY KEY, account TEXT NOT NULL, expires REAL NOT NULL);
      CREATE TABLE IF NOT EXISTS pin_accounts(account TEXT PRIMARY KEY REFERENCES accounts(id), number TEXT UNIQUE NOT NULL,
          salt BLOB NOT NULL, digest BLOB NOT NULL, failures INTEGER NOT NULL, locked_until REAL NOT NULL);
      CREATE TABLE IF NOT EXISTS pin_ip_limits(bucket TEXT PRIMARY KEY, failures INTEGER NOT NULL, until REAL NOT NULL);
    ''')
    # Preserve existing voice-code grants when upgrading older local databases.
    if hasattr(db,'lock'):
        db.execute("ALTER TABLE logins ADD COLUMN IF NOT EXISTS entry_path TEXT NOT NULL DEFAULT 'legacy'")
        db.execute("ALTER TABLE access_login_grants ADD COLUMN IF NOT EXISTS method TEXT NOT NULL DEFAULT 'voice_code'")
    else:
        if 'entry_path' not in {row[1] for row in db.execute('PRAGMA table_info(logins)')}:
            db.execute("ALTER TABLE logins ADD COLUMN entry_path TEXT NOT NULL DEFAULT 'legacy'")
        if 'method' not in {row[1] for row in db.execute('PRAGMA table_info(access_login_grants)')}:
            db.execute("ALTER TABLE access_login_grants ADD COLUMN method TEXT NOT NULL DEFAULT 'voice_code'")


def account(db, sid, now=None):
    now = time.time() if now is None else now
    row=db.execute('SELECT accounts.* FROM logins JOIN accounts ON accounts.id=logins.account '
                      'WHERE logins.session=? AND logins.expires>?', (sid,now)).fetchone()
    if row and (isinstance(row['name'],bytes) or os.getenv('VERCEL')=='1'):
        return {**row,'name':reveal_name(db,row['id'],row['name'])}
    return row


def begin(db, sid, kind, name='', now=None):
    now = time.time() if now is None else now
    if kind not in ('register','login','add'):
        raise ValueError('Invalid passkey operation.')
    who = account(db,sid,now)
    if kind == 'add' and not who:
        raise PermissionError('Sign in with your current passkey first.')
    if kind == 'register' and who:
        raise ValueError('Sign out before creating a different account.')
    challenge = secrets.token_bytes(32)
    user_id = who['id'] if kind == 'add' else secrets.token_hex(32)
    if not isinstance(name,str) or len(name)>60:
        raise ValueError('Use a name of at most 60 characters.')
    name = who['name'] if kind == 'add' else name.strip() or 'Artisan '+user_id[:6]
    if kind == 'login':
        options = generate_authentication_options(rp_id=rp_id(), challenge=challenge,
            timeout=120000, user_verification=UserVerificationRequirement.REQUIRED)
        user_id, name = '', ''
    else:
        exclude = [PublicKeyCredentialDescriptor(id=row['id']) for row in db.execute('SELECT id FROM passkeys WHERE account=?',(user_id,))]
        options = generate_registration_options(rp_id=rp_id(), rp_name='Kaarigar Saathi',
            user_id=bytes.fromhex(user_id), user_name='artisan-'+user_id[:12], user_display_name=name,
            challenge=challenge, timeout=120000, exclude_credentials=exclude,
            authenticator_selection=AuthenticatorSelectionCriteria(
                authenticator_attachment=AuthenticatorAttachment.PLATFORM,
                resident_key=ResidentKeyRequirement.REQUIRED, require_resident_key=True,
                user_verification=UserVerificationRequirement.REQUIRED))
    db.execute('INSERT OR REPLACE INTO passkey_ceremonies VALUES(?,?,?,?,?,?)',
               (sid,kind,challenge,user_id,protect_name(db,user_id,name),now+CEREMONY_SECONDS))
    return json.loads(options_to_json(options))


def consume(db,sid,kind,now):
    ceremony = db.execute('SELECT * FROM passkey_ceremonies WHERE session=?',(sid,)).fetchone()
    db.execute('DELETE FROM passkey_ceremonies WHERE session=?',(sid,))
    # Commit consumption even if verification subsequently fails.
    db.commit()
    if not ceremony or ceremony['kind']!=kind or ceremony['expires']<=now:
        raise ValueError('The passkey request expired. Please try again.')
    return ceremony


def finish(db,sid,kind,credential,now=None):
    now = time.time() if now is None else now
    ceremony=consume(db,sid,kind,now)
    try:
        if not isinstance(credential,dict): raise ValueError('Invalid passkey response.')
        if kind in ('register','add'):
            if kind=='add':
                current=account(db,sid,now)
                if not current or current['id']!=ceremony['account']: raise ValueError('Sign in again.')
            verified=verify_registration_response(credential=credential,
                expected_challenge=ceremony['challenge'],expected_rp_id=rp_id(),expected_origin=origin(),
                require_user_presence=True,require_user_verification=True)
            user_id=ceremony['account']
            if kind=='register': db.execute('INSERT INTO accounts VALUES(?,?,?)',(user_id,ceremony['name'],now))
            db.execute('INSERT INTO passkeys VALUES(?,?,?,?,?)',
                       (verified.credential_id,user_id,verified.credential_public_key,verified.sign_count,now))
        else:
            key_id=base64url_to_bytes(credential.get('id',''))
            key=db.execute('SELECT * FROM passkeys WHERE id=?',(key_id,)).fetchone()
            if not key: raise ValueError('Unknown passkey.')
            user_id=key['account']
            handle=credential.get('response',{}).get('userHandle')
            if not handle or base64url_to_bytes(handle)!=bytes.fromhex(user_id): raise ValueError('Invalid account handle.')
            verified=verify_authentication_response(credential=credential,
                expected_challenge=ceremony['challenge'],expected_rp_id=rp_id(),expected_origin=origin(),
                credential_public_key=key['public_key'],credential_current_sign_count=key['counter'],
                require_user_verification=True)
            db.execute('UPDATE passkeys SET counter=? WHERE id=?',(verified.new_sign_count,key_id))
        if kind=='add':return sid,user_id
        return create_login(db,sid,user_id,now)
    except Exception as error:
        db.rollback()
        raise ValueError('Passkey verification failed. Please try again.') from error


def logout(db,sid):
    who=account(db,sid)
    db.execute('DELETE FROM logins WHERE session=?',(sid,))
    db.execute('DELETE FROM access_login_grants WHERE session=?',(sid,))
    db.execute('DELETE FROM passkey_ceremonies WHERE session=?',(sid,))
    if who: db.execute('UPDATE access_challenges SET verified_until=0 WHERE session=?',(who['id'],))
