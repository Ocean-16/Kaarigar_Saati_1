"""Vercel WSGI bridge and PostgreSQL support for Saati."""
import io
import os
import re
from contextlib import contextmanager
from flask import Flask, request, Response

class Postgres:
    """Adapt the small set of SQLite-specific statements used by Saati."""
    replacements = {
        'pin_ip_limits': 'bucket failures until',
        'passkey_ceremonies': 'session kind challenge account name expires',
        'access_login_grants': 'session account expires method',
        'access_challenges': 'session challenge code expires attempts locked_until verified_until',
        'speaker_profiles': 'account encrypted expires notice',
        'voice_signins': 'session account challenge code expires scope ip_scope processing',
        'voice_signin_limits': 'scope attempts until',
        'voice_signin_starts': 'scope count until',
    }

    def __init__(self, conn):
        self.conn = conn

    def rollback(self):
        self.conn.rollback()

    def commit(self):
        self.conn.commit()

    def executescript(self, script):
        for sql in script.split(';'):
            if sql.strip():
                self.execute(sql.strip())

    def execute(self, sql, args=()):
        if sql.startswith('CREATE TABLE'):
            sql = sql.replace(' BLOB', ' BYTEA').replace(' REAL', ' DOUBLE PRECISION')
            sql = sql.replace('listings (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL)',
                              'listings (id TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL, rowid BIGSERIAL)')
            sql = sql.replace('sales (id INTEGER PRIMARY KEY', 'sales (id BIGSERIAL PRIMARY KEY')
        if sql.startswith('INSERT OR REPLACE INTO'):
            match=re.match(r'INSERT OR REPLACE INTO (\w+)\s*(?:\(([^)]+)\))?',sql)
            table=match[1]
            key,*all_fields=self.replacements[table].split()
            columns=[x.strip() for x in match[2].split(',')] if match[2] else [key,*all_fields]
            fields=[f for f in columns if f!=key]
            sql = sql.replace('INSERT OR REPLACE', 'INSERT')
            sql += f' ON CONFLICT ({key}) DO UPDATE SET ' + ','.join(f'{f}=excluded.{f}' for f in fields)
        sql = sql.replace("json_set(data,'$.sandbox',json(?))",
                          "jsonb_set(data::jsonb,'{sandbox}',?::jsonb)::text")
        sql = sql.replace('revision=revision+1','revision=speaker_controls.revision+1')
        return self.conn.execute(sql.replace('?', '%s'),args)

    def lock(self, key):
        self.conn.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))',(key,))


@contextmanager
def postgres():
    import psycopg
    from psycopg.rows import dict_row
    with psycopg.connect(os.environ['DATABASE_URL'],row_factory=dict_row,
                         connect_timeout=10,prepare_threshold=None) as conn:
        yield Postgres(conn)


def make_app(handler, initialize, *, app=None, public_files=(), hosted=True):
    if app is None:
        app = Flask(__name__,static_folder=None)
    app.config['MAX_CONTENT_LENGTH'] = 4_400_000

    class WebRequest(handler):
        def __init__(self):
            self.headers = request.headers
            self.path = request.full_path.removesuffix('?')
            self.client_address = (request.headers.get('X-Vercel-Forwarded-For') or request.remote_addr or 'unknown',0)
            self.rfile = io.BytesIO(request.get_data())
            self.wfile = io.BytesIO()
            self.out_headers = []

        def send_response(self, status, message=None):
            self.status = status

        def send_header(self, key, value):
            self.out_headers.append((key,value))

        def end_headers(self):
            pass

    @app.route('/',defaults={'path':''},methods=['GET','POST'])
    @app.route('/<path:path>',methods=['GET','POST'])
    def dispatch(path):
        from accounts import origin
        from urllib.parse import urlsplit
        if request.host != urlsplit(origin()).netloc:
            return 'Open Saati at its configured address.',421
        if hosted and request.method=='POST' and (path.startswith('api/speaker/') or path in ('api/access/recording','api/voice-login/verify','api/transcribe')):
            return {'error':'Speech and speaker models are unavailable on this hosted demo. Use PIN sign-in or typed chat. No voice trial was used.'},503
        # The public shell must still load when storage is unavailable.
        if request.method == 'POST' or (request.path not in public_files and not path.startswith('assets/')):
            try:
                initialize()
            except Exception as exc:
                reason = type(exc).__name__
                if not os.getenv('DATABASE_URL','').strip():
                    reason='missing DATABASE_URL'
                elif len(os.getenv('SAATI_PIN_SECRET','').strip())<32:
                    reason='missing or short SAATI_PIN_SECRET'
                elif isinstance(exc,RuntimeError) and str(exc)=='Account key mismatch':
                    reason='SAATI_PIN_SECRET does not match this database'
                app.logger.error('Storage initialization failed (%s)', reason)
                return {'error':'Sign-in is unavailable. We could not open the account database. Please try again later.'},503
        job = WebRequest()
        if request.method=='POST':
            job.do_POST()
        else:
            job.do_GET()
        return Response(job.wfile.getvalue(),status=job.status,headers=job.out_headers)

    return app
