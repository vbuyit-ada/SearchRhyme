#!/usr/bin/env python3
"""查韻: python3 rhyme.py 重 [東 ...]  /  python3 rhyme.py --same 東 [詞林正韻]

需要 rhyme.db（未入 repo）。第一次用先重建：
    python3 build_db.py
"""
import sqlite3, sys, os
db = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rhyme.db")
if not os.path.exists(db):
    sys.exit(f"找不到 {db}\n請先執行: python3 build_db.py")
con = sqlite3.connect(db)
if not con.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='rhyme'").fetchone():
    con.close()
    sys.exit(f"{db} 入面冇 rhyme 資料表（可能係空檔）\n請執行: python3 build_db.py")
def lookup(ch):
    rows = con.execute("SELECT book,bu,tone,rhyme,note FROM rhyme WHERE char=? ORDER BY book,bu,tone", (ch,)).fetchall()
    print(f"「{ch}」")
    if not rows:
        print("  (四部韻書均未收)"); return
    for book,bu,tone,rhyme,note in rows:
        print(f"  {book}: {bu} {tone} 【{rhyme}】" + (f" ({note})" if note else ""))
if len(sys.argv) > 2 and sys.argv[1] == "--same":
    ch, book = sys.argv[2], sys.argv[3] if len(sys.argv)>3 else None
    q = "SELECT DISTINCT book,bu,tone FROM rhyme WHERE char=?" + (" AND book=?" if book else "") + " ORDER BY book,bu,tone"
    for bk,bu,tone in con.execute(q, (ch,book) if book else (ch,)):
        chars = [r[0] for r in con.execute("SELECT char FROM rhyme WHERE book=? AND bu=? AND tone=?", (bk,bu,tone))]
        print(bk, bu, tone, "".join(dict.fromkeys(chars)))
elif len(sys.argv) > 1:
    for ch in sys.argv[1:]:
        for c in ch:
            lookup(c)
else:
    print(__doc__)
