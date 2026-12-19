"""Explicit experimental voice-only sign-in. No claim of production biometric security."""
import base64,hashlib,hmac,math,os,re,secrets,time,logging
import accounts,access,speaker_service
NOTICE='voice-signin-prototype-v1'
MAX_ATTEMPTS=3
LOCK_SECONDS=900
CHALLENGE_SECONDS=120

def initialize(db):
    db.executescript('''
    CREATE TABLE IF NOT EXISTS voice_signins(session TEXT PRIMARY KEY, account TEXT, challenge TEXT NOT NULL,
      code TEXT NOT NULL, expires REAL NOT NULL, scope TEXT NOT NULL, ip_scope TEXT NOT NULL, processing INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS voice_signin_limits(scope TEXT PRIMARY KEY, attempts INTEGER NOT NULL, until REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS voice_signin_starts(scope TEXT PRIMARY KEY, count INTEGER NOT NULL, until REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS voice_signin_replays(account TEXT NOT NULL, fingerprint TEXT NOT NULL, expires REAL NOT NULL,
      PRIMARY KEY(account,fingerprint));
    ''')

def threshold():
    # User-selected prototype setting, not a calibrated biometric threshold.
    value=float(os.getenv('VOICE_SIGNIN_THRESHOLD','0.60'))
    if not math.isfinite(value) or not .5<=value<=1:raise RuntimeError('Invalid experimental voice threshold')
    return value

def limit(db,scope,now):
    row=db.execute('SELECT * FROM voice_signin_limits WHERE scope=?',(scope,)).fetchone()
    return row['attempts'] if row and row['until']>now else 0

def enrolled(db, account, data_dir):
    """Start fresh voice trials after a PIN-authorized replacement."""
    row = db.execute('SELECT number FROM pin_accounts WHERE account=?', (account,)).fetchone()
    if row:
        scope = 'account:' + hmac.digest(accounts.pin_pepper(data_dir), row['number'].encode(), 'sha256').hex()
        db.execute('DELETE FROM voice_signin_limits WHERE scope=?', (scope,))
    db.execute('DELETE FROM voice_signins WHERE account=?', (account,))


def fail(db,row,now):
    for scope in (row['scope'],row['ip_scope']):
        count=limit(db,scope,now)+1
        db.execute('INSERT OR REPLACE INTO voice_signin_limits VALUES(?,?,?)',(scope,count,now+LOCK_SECONDS))
    attempts=limit(db,row['scope'],now)
    return {'authenticated':False,'experimental':True,'attempts_remaining':max(0,MAX_ATTEMPTS-attempts),
            'locked':attempts>=MAX_ATTEMPTS,'reason':'not_verified',
            'error':'Voice sign-in was not verified. Try a fresh recording, or use PIN sign-in.'}

def handle(handler,path,connect,lock,data_dir,*,hosted=False):
    sid=handler.sid;claimed=None
    try:
        length=int(handler.headers.get('Content-Length','0'))
        if not 0<length<=4*1024*1024:raise ValueError('Keep the voice recording short.')
        import json
        body=json.loads(handler.rfile.read(length))
        if not isinstance(body,dict):raise ValueError('Invalid voice sign-in request.')
        if body.get('consent') is not True or body.get('notice')!=NOTICE:
            return handler.send(400,{'error':'Please agree to experimental voice sign-in before recording.'})
        now=time.time()
        with lock,connect() as db:
            if hosted:db.lock('voice-session:'+sid)
            if accounts.account(db,sid):return handler.send(409,{'error':'Sign out before choosing another sign-in method.'})
            if path.endswith('/start'):
                number=accounts.numeric(body.get('account_number'),8)
                ip=handler.client_address[0]
                secret=accounts.pin_pepper(data_dir)
                ip_scope='ip:'+hmac.digest(secret,ip.encode(),'sha256').hex()
                scope='account:'+hmac.digest(secret,number.encode(),'sha256').hex()
                if hosted:
                    db.lock('voice-limit:'+ip_scope)
                    db.lock('voice-limit:'+scope)
                starts=db.execute('SELECT * FROM voice_signin_starts WHERE scope=?',(ip_scope,)).fetchone()
                count=starts['count'] if starts and starts['until']>now else 0
                if count>=15:return handler.send(429,{'error':'Too many voice requests. Wait a minute, or use PIN.'})
                db.execute('INSERT OR REPLACE INTO voice_signin_starts VALUES(?,?,?)',(ip_scope,count+1,starts['until'] if count else now+60))
                attempts=limit(db,scope,now)
                if attempts>=MAX_ATTEMPTS or limit(db,ip_scope,now)>=30:
                    return handler.send(429,{'error':'Voice sign-in is paused for fifteen minutes. PIN sign-in is still available.','locked':True})
                owner=db.execute('SELECT account FROM pin_accounts WHERE number=?',(number,)).fetchone()
                challenge=secrets.token_hex(16);code=''.join(str(secrets.randbelow(10)) for _ in range(4))
                # The same challenge response is returned for missing/unconfigured accounts.
                db.execute('INSERT OR REPLACE INTO voice_signins VALUES(?,?,?,?,?,?,?,0)',
                           (sid,owner['account'] if owner else None,challenge,code,now+CHALLENGE_SECONDS,scope,ip_scope))
                db.execute('DELETE FROM voice_signins WHERE expires<?',(now-60,))
                db.execute('DELETE FROM voice_signin_replays WHERE expires<?',(now,))
                return handler.send(200,{'experimental':True,'challenge_id':challenge,'code':code,'expires_at':now+CHALLENGE_SECONDS,
                                        'attempts_remaining':MAX_ATTEMPTS-attempts,'notice':NOTICE})
            if body.get('language') not in ('en-IN','hi-IN','as-IN','te-IN'):raise ValueError('Choose English, Hindi, Assamese or Telugu.')
            if not re.fullmatch('[a-f0-9]{32}',str(body.get('challenge_id',''))):raise ValueError('Start a fresh voice sign-in.')
            row=db.execute('SELECT * FROM voice_signins WHERE session=?',(sid,)).fetchone()
            if not row or row['challenge']!=body['challenge_id'] or row['expires']<=now:
                return handler.send(409,{'reason':'expired_challenge','error':'This voice code expired or was used. Start again.'})
            if hosted:
                db.lock('voice-limit:'+row['ip_scope'])
                db.lock('voice-limit:'+row['scope'])
            if limit(db,row['scope'],now)>=MAX_ATTEMPTS or limit(db,row['ip_scope'],now)>=30:
                return handler.send(429,{'error':'Voice sign-in is paused. Use PIN or try again after fifteen minutes.','locked':True})
            if row['processing']:return handler.send(409,{'error':'This recording is already being checked.'})
            stored=speaker_service.profile(db,row['account'],data_dir) if row['account'] else None
            if not stored or stored.consent.notice_version!=NOTICE:
                # Research-only consent cannot silently become login consent.
                # Missing setup is not a failed recording and must not lock PIN
                # users out of trying their freshly enrolled voice later.
                return handler.send(200,{'authenticated':False,'experimental':True,
                    'attempts_remaining':MAX_ATTEMPTS-limit(db,row['scope'],now),'locked':False,
                    'reason':'setup_required','error':'Check your account number, then sign in with PIN and enroll three new samples for experimental voice sign-in. No voice trial was used.'})
            consent_revision=speaker_service.revision(db,row['account'])
            db.execute('UPDATE voice_signins SET processing=1 WHERE session=?',(sid,));claimed=row['challenge']
        encoded=body.get('recording')
        if not isinstance(encoded,str) or len(encoded)>4*1024*1024:raise ValueError('Use a short recording.')
        raw=base64.b64decode(encoded,validate=True)
        if not raw or len(raw)>3*1024*1024:raise ValueError('Use a recording under 3 MB.')
        fingerprint=hashlib.sha256(raw).hexdigest()
        with lock,connect() as db:
            if hosted:
                db.lock('voice-limit:'+row['ip_scope'])
                db.lock('voice-limit:'+row['scope'])
            if db.execute('SELECT 1 FROM voice_signin_replays WHERE account=? AND fingerprint=? AND expires>?',
                          (row['account'],fingerprint,time.time())).fetchone():
                return handler.send(200,fail(db,row,time.time()))
        from recognition_service import transcribe
        transcript=transcribe(encoded,body['language'])  # challenge text is never supplied to STT
        digits=access.normalize_digits(transcript)
        if digits is None:
            return handler.send(422,{'authenticated':False,'reason':'unclear_digits',
                                     'error':'I couldn’t recognize all four digits. No attempt was used.'})
        try:
            assessment=speaker_service.assess(encoded,stored)
        except speaker_service.InsufficientSpeech:
            return handler.send(422,{'authenticated':False,'reason':'too_short',
                                     'error':'The recording had too little speech to compare voices. No attempt was used.'})
        score=assessment.get('similarity');cutoff=threshold()
        heard_digits=access.normalize_digits(transcript)
        code_matched=heard_digits==row['code']
        if os.getenv('SAATI_VOICE_DEBUG')=='1' and os.getenv('VERCEL')!='1':
            # Explicit local debugging only. No audio, transcript, challenge,
            # profile vector or account identifier is retained in this output.
            logging.warning('Local voice check: score=%s cutoff=%s code_matched=%s speech_seconds=%s recording_seconds=%s',
                            round(score,4) if isinstance(score,(int,float)) else None,cutoff,code_matched,
                            assessment.get('speech_seconds'),assessment.get('recording_seconds'))
        matched=code_matched and isinstance(score,(int,float)) and not isinstance(score,bool) and math.isfinite(score) and score>=cutoff
        with lock,connect() as db:
            if hosted:
                db.lock('voice-session:'+sid)
                db.lock('voice-limit:'+row['ip_scope'])
                db.lock('voice-limit:'+row['scope'])
                db.lock('voice-profile:'+row['account'])
            latest=db.execute('SELECT * FROM voice_signins WHERE session=?',(sid,)).fetchone()
            active=speaker_service.profile(db,row['account'],data_dir)
            if not latest or latest['challenge']!=claimed or latest['expires']<=time.time():
                return handler.send(409,{'reason':'expired_challenge','error':'The voice code changed or expired. Start again.'})
            if not active or active.profile_id!=stored.profile_id or active.consent.notice_version!=NOTICE or speaker_service.revision(db,row['account'])!=consent_revision:
                return handler.send(409,{'error':'Voice enrollment changed or expired. Sign in with PIN to enroll again.'})
            if limit(db,row['scope'],time.time())>=MAX_ATTEMPTS or limit(db,row['ip_scope'],time.time())>=30:
                return handler.send(429,{'error':'Voice sign-in is paused. Use PIN instead.','locked':True})
            recorded=db.execute('INSERT INTO voice_signin_replays VALUES(?,?,?) ON CONFLICT DO NOTHING',
                                (row['account'],fingerprint,time.time()+86400))
            if not recorded.rowcount:
                return handler.send(200,fail(db,row,time.time()))
            if not matched:
                return handler.send(200,{**fail(db,row,time.time()),'heard_digits':heard_digits,
                    'code_matched':code_matched,'reason':'voice_not_verified' if code_matched else 'code_mismatch'})
            # Both the spoken challenge and the experimental voice comparison passed.
            db.execute('DELETE FROM voice_signins WHERE session=?',(sid,))
            db.execute('DELETE FROM voice_signin_limits WHERE scope=?',(row['scope'],))
            handler.sid,handler.actor=accounts.create_login(db,sid,row['account'],time.time())
            db.execute("UPDATE logins SET entry_path='voice_experimental' WHERE session=?",(handler.sid,))
            expires=min(time.time()+accounts.LOGIN_SECONDS,stored.expires_at,stored.consent.expires_at)
            db.execute("INSERT OR REPLACE INTO access_login_grants(session,account,expires,method) VALUES(?,?,?,'voice_experimental')",(handler.sid,row['account'],expires))
            db.commit();handler.new_cookie=True
            return handler.send(200,{'authenticated':True,'experimental':True,'account':handler.account_view(db),
                'warning':'Experimental voice-only sign-in. Replay, imitation or synthetic speech may pass. Not production security.'})
    except (ValueError,TypeError):
        return handler.send(422,{'error':'Could not check that recording. Speak clearly for 3–10 seconds and try again. No attempt was used.'})
    except Exception:
        return handler.send(503,{'error':'Voice processing is unavailable. Use PIN or try later. No attempt was used.'})
    finally:
        if claimed:
            with lock,connect() as db:db.execute('UPDATE voice_signins SET processing=0 WHERE session=? AND challenge=?',(sid,claimed))
