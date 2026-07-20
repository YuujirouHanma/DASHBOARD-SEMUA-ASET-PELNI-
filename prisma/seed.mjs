// Seed Supabase dari seed-data.json (hasil export_sqlite.py).
// Jalankan (setelah `prisma db push` & isi DATABASE_URL):  node prisma/seed.mjs
// Mempertahankan id asli lalu mereset sequence Postgres.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { PrismaClient } from "@prisma/client";

const __dirname = dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();

function loadData() {
  return JSON.parse(readFileSync(join(__dirname, "seed-data.json"), "utf-8"));
}

// "YYYY-MM-DD" -> Date (untuk kolom Date)
function dateOnly(s) {
  if (!s) return null;
  const d = new Date(s + "T00:00:00.000Z");
  return isNaN(d.getTime()) ? null : d;
}

// "YYYY-MM-DD HH:MM:SS.ffffff" (naif, anggap UTC) -> Date
function dateTime(s) {
  if (!s) return null;
  let iso = String(s).replace(" ", "T");
  iso = iso.replace(/(\.\d{3})\d+$/, "$1"); // pangkas ke milidetik
  const d = new Date(iso + "Z");
  return isNaN(d.getTime()) ? new Date() : d;
}

const bool = (v) => v === 1 || v === true || v === "1";
const big = (v) => (v === null || v === undefined ? 0n : BigInt(Math.round(Number(v))));

async function main() {
  const data = loadData();

  console.log("Menghapus data lama (urutan aman FK)...");
  await prisma.auditLog.deleteMany();
  await prisma.pembayaran.deleteMany();
  await prisma.kontrak.deleteMany();
  await prisma.user.deleteMany();
  await prisma.masterLokasi.deleteMany();

  console.log("Import master_lokasi...");
  await prisma.masterLokasi.createMany({
    data: data.master_lokasi.map((r) => ({
      id: r.id, kantor: r.kantor, lokasi: r.lokasi, subCabang: r.sub_cabang ?? null,
    })),
  });

  console.log("Import users...");
  await prisma.user.createMany({
    data: data.users.map((r) => ({
      id: r.id, username: r.username, passwordHash: r.password_hash,
      role: r.role, isActive: bool(r.is_active), createdAt: dateTime(r.created_at),
    })),
  });

  console.log("Import kontrak...");
  await prisma.kontrak.createMany({
    data: data.kontrak.map((r) => ({
      id: r.id, lokasiId: r.lokasi_id, namaMitra: r.nama_mitra,
      objek: r.objek ?? null, luasan: r.luasan ?? null, noKontrak: r.no_kontrak ?? null,
      tglMulai: dateOnly(r.tgl_mulai), tglSelesai: dateOnly(r.tgl_selesai),
      nilaiKontrak: r.nilai_kontrak === null ? null : big(r.nilai_kontrak),
      statusProses: r.status_proses ?? null, createdBy: r.created_by ?? null,
      createdAt: dateTime(r.created_at), updatedAt: dateTime(r.updated_at),
      isDeleted: bool(r.is_deleted),
    })),
  });

  console.log("Import pembayaran...");
  await prisma.pembayaran.createMany({
    data: data.pembayaran.map((r) => ({
      id: r.id, kontrakId: r.kontrak_id, tahun: r.tahun, bulan: r.bulan,
      jumlah: big(r.jumlah), jenis: r.jenis ?? "realisasi",
    })),
  });

  console.log("Import audit_log...");
  await prisma.auditLog.createMany({
    data: data.audit_log.map((r) => ({
      id: r.id, userId: r.user_id ?? null, aksi: r.aksi, tabel: r.tabel,
      recordId: r.record_id ?? null, waktu: dateTime(r.waktu), detail: r.detail ?? null,
    })),
  });

  console.log("Reset sequence Postgres...");
  for (const t of ["master_lokasi", "kontrak", "pembayaran", "users", "audit_log"]) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"${t}"', 'id'),
        (SELECT COALESCE(MAX(id), 1) FROM "${t}"))`,
    );
  }

  const n = await prisma.kontrak.count();
  console.log(`Selesai. Total kontrak di DB: ${n}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
