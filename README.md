# Dashboard Aset PELNI — Next.js

Migrasi dari Streamlit (Python) ke **Next.js 16 full-stack** + **Supabase (Postgres)**.

- UI + API + akses DB dalam satu codebase (App Router, Server Actions, Prisma).
- Auth: cookie **HttpOnly + JWT** (jose), password **bcrypt**. Akses DB **hanya di server** — browser tidak pernah menyentuh koneksi database (anti data-leaking).
- Proteksi rute lewat `proxy.ts` (dulu "middleware") + cek role ulang di server actions.

## Arsitektur

```
Browser ──HTTPS──▶ Next.js (Server Components + Server Actions)
                         │  Prisma (server-only)
                         ▼
                   Supabase Postgres
```

Struktur penting:
- `prisma/schema.prisma` — model DB (master_lokasi, kontrak, pembayaran, users, audit_log)
- `src/lib/` — `prisma`, `jwt`, `session`, `auth`, `kontrak` (data layer), `constants`, `format`
- `src/lib/actions/` — server actions (auth, kontrak, user)
- `src/proxy.ts` — proteksi rute
- `src/app/(app)/` — dashboard & halaman admin; `src/app/login/` — login

## Setup

### 1. Buat project Supabase
Di [supabase.com](https://supabase.com) → New project. Lalu **Project Settings → Database → Connection string**:
- **DATABASE_URL** = koneksi *pooled* (Transaction/Session pooler, port `6543`), tambahkan `?pgbouncer=true`
- **DIRECT_URL** = koneksi *direct* (port `5432`) — dipakai Prisma untuk migrasi

### 2. Isi `.env`
Salin `.env.example` → `.env`, isi `DATABASE_URL` & `DIRECT_URL`. `AUTH_SECRET` sudah digenerate acak.

### 3. Buat tabel di Supabase
```bash
npx prisma db push
```

### 4. Migrasi data dari SQLite lama (aset.db)
```bash
python prisma/export_sqlite.py   # aset.db -> prisma/seed-data.json
node prisma/seed.mjs             # import ke Supabase (pertahankan id + reset sequence)
```

### 5. Jalankan
```bash
npm run dev        # http://localhost:3000
```
Login awal: **admin / admin123** (ganti via menu Ganti Password).

## Build produksi
```bash
npm run build && npm start
```

## Keamanan
- Password bcrypt (tak pernah plaintext); sesi JWT ditandatangani, cookie HttpOnly + SameSite=Lax + Secure (produksi).
- Rate-limit login (anti brute-force) berbasis DB — kunci per-username (5 gagal → 15 mnt) & per-IP (20 gagal → 15 mnt); login gagal dicatat ke `audit_log`. Setelan di `src/lib/rate-limit.ts`.
- Otorisasi dicek di server (`requireAdmin`) — viewer tak bisa menulis.
- Query lewat Prisma (parameterized, anti SQL-injection). Soft delete + audit log.
- Rahasia di `.env` (di-`.gitignore`). Saat deploy, set env di platform, aktifkan HTTPS.
- Ketahanan koneksi: operasi **baca** dibungkus `withRetry` (`src/lib/prisma.ts`) — bila
  pooler Supabase memutus koneksi idle, query dicoba ulang otomatis (mencegah "gagal muat data").

## Backup & Restore (Supabase)

Wajib sebelum go-live: pastikan ada backup rutin **dan** pernah diuji restore-nya.

**Backup otomatis (dashboard):**
- Supabase → **Project → Database → Backups**. Plan gratis: daily backup (retensi terbatas);
  plan berbayar: Point-in-Time Recovery (PITR). Untuk data produksi BUMN, pertimbangkan PITR.

**Backup manual / terjadwal sendiri (disarankan sebagai cadangan):**
```bash
# Dump seluruh database ke file (pakai DIRECT_URL, port 5432)
pg_dump "$DIRECT_URL" -Fc -f backup_$(date +%F).dump
```
Jadwalkan (mis. Windows Task Scheduler / cron) harian, simpan salinan **di luar** Supabase
(mis. drive internal PELNI). Simpan minimal 7 salinan harian.

**Uji restore (lakukan berkala, jangan hanya backup):**
```bash
# Restore ke database KOSONG/terpisah untuk verifikasi, JANGAN ke produksi
pg_restore -d "postgresql://.../db_uji" --clean --no-owner backup_2026-07-20.dump
```
Backup yang belum pernah diuji restore = belum tentu bisa dipakai saat darurat.
