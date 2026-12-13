"""Account-bound spoken interaction check, supplementary to passkey login.

This checks repeated content, not speaker identity, liveness or possession of a
secret. Callers must require a verified passkey session and supply its account ID.
"""
import json
import re
import secrets
import time
import unicodedata

CHALLENGE_SECONDS = 120
ACCESS_SECONDS = 1800
LOCK_SECONDS = 900
MAX_ATTEMPTS = 3
DIGIT_WORDS = {
    'en-IN': ('zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'),
    'hi-IN': ('शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ'),
    'as-IN': ('শূন্য', 'এক', 'দুই', 'তিনি', 'চাৰি', 'পাঁচ', 'ছয়', 'সাত', 'আঠ', 'ন'),
    'te-IN': ('సున్నా', 'ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది'),
}
ALIASES = {word: str(i) for words in DIGIT_WORDS.values() for i, word in enumerate(words)}
ALIASES.update({'oh': '0', 'o': '0', 'जीरो':'0', 'ज़ीरो':'0', 'जिरो':'0', 'पांच': '5', 'छः': '6', 'छे': '6', 'জিৰো': '0', 'ছয়': '6',
                'ek': '1', 'do': '2', 'teen': '3', 'char': '4', 'paanch': '5', 'chhe': '6',
                'saat': '7', 'aath': '8', 'nau': '9'})


def initialize(db):
    db.executescript('''
        CREATE TABLE IF NOT EXISTS access_challenges(
            session TEXT PRIMARY KEY, challenge TEXT NOT NULL, code TEXT NOT NULL,
            expires REAL NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
            locked_until REAL NOT NULL DEFAULT 0, verified_until REAL NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS access_attempts(
            session TEXT NOT NULL, request_id TEXT NOT NULL, result TEXT NOT NULL,
            PRIMARY KEY(session,request_id));
    ''')


def normalize_digits(text):
    if not isinstance(text, str) or len(text) > 200:
        return None
    text = unicodedata.normalize('NFC', text).lower().strip()
    text = ''.join(str(unicodedata.decimal(c)) if c.isdecimal() else c for c in text)
    text = re.sub(r'[,।.!?;:\-–—]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    # Fixed introductory phrases only; never extract four digits from arbitrary
    # prose, ignore negation, guess missing digits, or compare against the challenge.
    # को/कोर are common ASR renderings of the loanword "code" in this prefix.
    text = re.sub(r'^(?:(?:my|the) code is|(?:मेरा )?(?:कोड|को|कोर) है)\s+', '', text)
    result = ''
    for token in text.split():
        if token.isascii() and token.isdecimal():
            result += token
        elif token in ALIASES:
            result += ALIASES[token]
        else:
            return None
    return result if len(result) == 4 else None


def status(db, sid, now=None):
    now = time.time() if now is None else now
    row = db.execute('SELECT * FROM access_challenges WHERE session=?', (sid,)).fetchone()
    if not row:
        return {'verified': False, 'locked': False, 'attempts_remaining': MAX_ATTEMPTS, 'retry_after_seconds': 0}
    locked = row['locked_until'] > now
    return {'verified': row['verified_until'] > now and not locked, 'locked': locked,
            'access_expires_at': row['verified_until'] if row['verified_until'] > now and not locked else None,
            'attempts_remaining': 0 if locked else (MAX_ATTEMPTS if row['locked_until'] else MAX_ATTEMPTS-row['attempts']),
            'retry_after_seconds': max(0, int(row['locked_until']-now+0.999))}


def begin(db, sid, now=None):
    now = time.time() if now is None else now
    current = status(db, sid, now)
    if current['locked'] or current['verified']:
        return current
    row = db.execute('SELECT * FROM access_challenges WHERE session=?', (sid,)).fetchone()
    if row and not row['locked_until'] and row['expires'] > now and row['code']:
        return {**current, 'challenge_id': row['challenge'], 'code': row['code'], 'expires_at': row['expires']}
    attempts = row['attempts'] if row and not row['locked_until'] else 0
    challenge = secrets.token_hex(16)
    code = ''.join(str(secrets.randbelow(10)) for _ in range(4))
    db.execute('INSERT OR REPLACE INTO access_challenges VALUES(?,?,?,?,?,?,?)',
               (sid, challenge, code, now+CHALLENGE_SECONDS, attempts, 0, 0))
    return {**status(db, sid, now), 'challenge_id': challenge, 'code': code, 'expires_at': now+CHALLENGE_SECONDS}


def verify(db, sid, challenge, transcript, request_id, now=None):
    now = time.time() if now is None else now
    if not isinstance(request_id, str) or not re.fullmatch('[a-f0-9]{32}', request_id):
        raise ValueError('Invalid attempt identifier.')
    previous = db.execute('SELECT result FROM access_attempts WHERE session=? AND request_id=?', (sid,request_id)).fetchone()
    if previous:
        # An idempotent retry never grants access after its original grant expired.
        return {**json.loads(previous['result']), **status(db,sid,now)}
    current = status(db, sid, now)
    if current['locked'] or current['verified']:
        return current
    row = db.execute('SELECT * FROM access_challenges WHERE session=?', (sid,)).fetchone()
    if not row or row['challenge'] != challenge or not row['code']:
        return {**current, 'reason': 'stale_challenge'}
    if row['expires'] <= now:
        return {**current, 'reason': 'expired'}
    digits = normalize_digits(transcript)
    if digits is not None and secrets.compare_digest(digits, row['code']):
        db.execute('UPDATE access_challenges SET code=?,attempts=0,verified_until=? WHERE session=?', ('',now+ACCESS_SECONDS,sid))
        result = {**status(db,sid,now), 'reason': 'matched'}
    else:
        attempts = row['attempts']+1
        locked_until = now+LOCK_SECONDS if attempts >= MAX_ATTEMPTS else 0
        db.execute('UPDATE access_challenges SET attempts=?,locked_until=? WHERE session=?', (attempts,locked_until,sid))
        result = {**status(db,sid,now), 'reason': 'unclear' if digits is None else 'mismatch'}
    db.execute('INSERT INTO access_attempts VALUES(?,?,?)', (sid,request_id,json.dumps(result)))
    return result
