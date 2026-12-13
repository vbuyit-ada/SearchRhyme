#!/usr/bin/env python3
"""查韻: python3 rhyme.py 重 [東 ...]  /  python3 rhyme.py --same 東 詞林正韻"""
import sqlite3, sys, os
db = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rhyme.db")
con = sqlite3.connect(db)
def lookup(ch):
    rows = con.execute("SELECT book,bu,tone,rhyme,note FROM rhyme WHERE char=? ORDER BY book,bu,tone", (ch,)).fetchall()
    print(f"「{ch}」")
    if not rows:
        print("  (四部韻書均未收)"); return
    for book,bu,tone,rhyme,note in rows:
        print(f"  {book}: {bu} {tone} 【{rhyme}】" + (f" ({note})" if note else ""))
if len(sys.argv) > 2 and sys.argv[1] == "--same":
    ch, book = sys.argv[2], sys.argv[3] if len(sys.argv)>3 else None
    q = "SELECT DISTINCT bu,tone FROM rhyme WHERE char=?" + (" AND book=?" if book else "")
    for bu,tone in con.execute(q, (ch,book) if book else (ch,)):
        chars = [r[0] for r in con.execute("SELECT char FROM rhyme WHERE bu=? AND tone=?"+(" AND book=?" if book else ""), (bu,tone,book) if book else (bu,tone))]
        print(book or "", bu, tone, "".join(dict.fromkeys(chars)))
else:
    for ch in sys.argv[1:]:
        for c in ch:
            lookup(c)
