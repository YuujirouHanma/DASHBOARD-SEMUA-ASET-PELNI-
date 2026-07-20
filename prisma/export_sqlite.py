# Export data dari aset.db (SQLite) -> seed-data.json (dibaca seed.ts).
# Jalankan dari folder web/:  python prisma/export_sqlite.py
# Hanya pakai stdlib (sqlite3, json) — tidak butuh dependency Python lain.
import json
import sqlite3
import os

# aset.db ada di folder induk proyek (satu tingkat di atas web/)
DB = os.path.join(os.path.dirname(__file__), "..", "..", "aset.db")
OUT = os.path.join(os.path.dirname(__file__), "seed-data.json")

TABEL = ["master_lokasi", "kontrak", "pembayaran", "users", "audit_log"]


def dump_tabel(cur, nama):
    cur.execute(f"SELECT * FROM {nama}")
    kolom = [d[0] for d in cur.description]
    return [dict(zip(kolom, row)) for row in cur.fetchall()]


def main():
    if not os.path.exists(DB):
        raise SystemExit(f"aset.db tidak ditemukan di: {os.path.abspath(DB)}")
    con = sqlite3.connect(DB)
    cur = con.cursor()
    data = {}
    for t in TABEL:
        try:
            data[t] = dump_tabel(cur, t)
            print(f"  {t:14s}: {len(data[t])} baris")
        except sqlite3.OperationalError as e:
            print(f"  {t:14s}: dilewati ({e})")
            data[t] = []
    con.close()
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print(f"Tersimpan -> {os.path.abspath(OUT)}")


if __name__ == "__main__":
    main()
