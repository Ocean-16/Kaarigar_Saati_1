"""Shared persistent Lyzr attempt cap, not an estimate of provider credits."""
from contextlib import closing
import os
from pathlib import Path
import sqlite3
import time


def reserve_call(now=None):
    setting=os.getenv('LYZR_MAX_REQUESTS_PER_DAY','').strip()
    if not setting: return True
    try: limit=max(0,int(setting))
    except ValueError: limit=0
    day=time.strftime('%Y-%m-%d',time.gmtime(time.time() if now is None else now))
    if os.getenv('VERCEL')=='1' and os.getenv('DATABASE_URL'):
        from cloud import postgres
        with postgres() as db:
            db.lock('lyzr-daily-budget')
            db.execute('CREATE TABLE IF NOT EXISTS lyzr_usage (day TEXT PRIMARY KEY, attempts INTEGER NOT NULL)')
            db.execute('INSERT INTO lyzr_usage VALUES (?,0) ON CONFLICT(day) DO NOTHING',(day,))
            if db.execute('SELECT attempts FROM lyzr_usage WHERE day=?',(day,)).fetchone()['attempts']>=limit:return False
            db.execute('UPDATE lyzr_usage SET attempts=attempts+1 WHERE day=?',(day,))
            return True
    root=Path(os.getenv('SAATI_DATA_DIR',str(Path(__file__).parent/'data')))
    root.mkdir(parents=True,exist_ok=True)
    with closing(sqlite3.connect(root/'ai-budget.db',timeout=15)) as db, db:
        db.execute('CREATE TABLE IF NOT EXISTS usage (day TEXT PRIMARY KEY, attempts INTEGER NOT NULL)')
        db.execute('BEGIN IMMEDIATE')
        db.execute('INSERT OR IGNORE INTO usage VALUES (?,0)',(day,))
        if db.execute('SELECT attempts FROM usage WHERE day=?',(day,)).fetchone()[0]>=limit:return False
        db.execute('UPDATE usage SET attempts=attempts+1 WHERE day=?',(day,))
        return True
