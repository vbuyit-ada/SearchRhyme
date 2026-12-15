#!/usr/bin/env python3
"""Rebuild rhyme.db (SQLite) from the JSON files in data/.

Usage:  python3 build_db.py [output_path]   (default: rhyme.db next to this script)
No dependencies beyond the Python 3 standard library.
"""
import json
import sqlite3
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parent
DATA_FILES = ["wancuixuan.json", "cilinzhengyun.json", "peiwen.json", "zhongyuan.json"]


def main() -> None:
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else BASE / "rhyme.db"
    records = []
    for name in DATA_FILES:
        with open(BASE / "data" / name, encoding="utf-8") as f:
            records.extend(json.load(f))

    if out.exists():
        out.unlink()
    conn = sqlite3.connect(out)
    conn.execute(
        "CREATE TABLE rhyme(book TEXT, char TEXT, bu TEXT, tone TEXT, rhyme TEXT, note TEXT)"
    )
    conn.executemany(
        "INSERT INTO rhyme VALUES (?, ?, ?, ?, ?, ?)",
        [
            (r["book"], r["char"], r["bu"], r["tone"], r["rhyme"], r.get("note", ""))
            for r in records
        ],
    )
    conn.execute("CREATE INDEX idx_char ON rhyme(char)")
    conn.execute("CREATE INDEX idx_book_bu ON rhyme(book, bu, tone)")
    conn.commit()
    count = conn.execute("SELECT COUNT(*) FROM rhyme").fetchone()[0]
    conn.close()
    print(f"Wrote {count} records to {out}")


if __name__ == "__main__":
    main()
