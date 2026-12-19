"""Private cash books. Money is stored and summed in whole paise."""
import re
from datetime import date, datetime, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))


def initialize(db):
    db.executescript('''
        CREATE TABLE IF NOT EXISTS book_entries (
            owner TEXT NOT NULL, id TEXT NOT NULL, day TEXT NOT NULL,
            kind TEXT NOT NULL, note TEXT NOT NULL, paise BIGINT NOT NULL,
            orders INTEGER NOT NULL, PRIMARY KEY(owner,id));
        CREATE INDEX IF NOT EXISTS book_dates ON book_entries(owner,day);
        CREATE TABLE IF NOT EXISTS book_targets (
            owner TEXT NOT NULL, day TEXT NOT NULL, paise BIGINT NOT NULL,
            PRIMARY KEY(owner,day));
    ''')


def sales(db, owner):
    return [dict(name=r['note'], orders=r['orders'], total=r['paise']/100)
            for r in db.execute("SELECT note,orders,paise FROM book_entries WHERE owner=? AND kind='sale' ORDER BY day DESC", (owner,))]


def read(db, owner):
    return dict(today=datetime.now(IST).date().isoformat(),
                entries=[dict(r) for r in db.execute(
                    'SELECT id,day,kind,note,paise,orders FROM book_entries WHERE owner=? ORDER BY day DESC', (owner,))],
                targets=[dict(r) for r in db.execute(
                    'SELECT day,paise FROM book_targets WHERE owner=? ORDER BY day DESC', (owner,))])


def write(db, owner, data):
    kind = data.get('kind')
    key = data.get('id')
    if kind not in ('sale', 'expense', 'target', 'remove'):
        raise ValueError('Choose a sale, expense or target.')
    if kind != 'target' and (not isinstance(key, str) or not re.fullmatch('[0-9a-f]{32}', key)):
        raise ValueError('Missing entry ID.')
    if kind == 'remove':
        db.execute('DELETE FROM book_entries WHERE owner=? AND id=?', (owner, key))
        return
    day = data.get('day')
    if not isinstance(day, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', day) or date.fromisoformat(day) > datetime.now(IST).date():
        raise ValueError('Choose today or an earlier date.')
    paise = data.get('paise')
    if type(paise) is not int or not 0 < paise <= 999999999:
        raise ValueError('Enter a positive amount up to ₹99,99,999.99.')
    if kind == 'target':
        db.execute('''INSERT INTO book_targets(owner,day,paise) VALUES (?,?,?)
                      ON CONFLICT(owner,day) DO UPDATE SET paise=excluded.paise''', (owner, day, paise))
        return
    orders = data.get('orders')
    if type(orders) is not int or not (1 <= orders <= 9999 if kind == 'sale' else orders == 0):
        raise ValueError('Check the number of orders.')
    note = data.get('note')
    if not isinstance(note, str) or not 1 <= len(note.strip()) <= 120:
        raise ValueError('Add a short description.')
    fields = (day, kind, note.strip(), paise, orders)
    db.execute('''INSERT INTO book_entries(owner,id,day,kind,note,paise,orders)
                  VALUES (?,?,?,?,?,?,?) ON CONFLICT(owner,id) DO NOTHING''', (owner, key, *fields))
    saved = db.execute('SELECT day,kind,note,paise,orders FROM book_entries WHERE owner=? AND id=?', (owner,key)).fetchone()
    if tuple(saved[k] for k in ('day','kind','note','paise','orders')) != fields:
        raise ValueError('This entry was already saved. Open the book again.')
