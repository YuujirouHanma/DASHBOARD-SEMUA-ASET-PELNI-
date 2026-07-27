// Data layer kontrak — replikasi queries.py.
// Semua BigInt dikonversi ke number di batas ini agar aman diserialisasi ke client
// (nilai rupiah jauh di bawah Number.MAX_SAFE_INTEGER = 9e15).
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma, withRetry } from "./prisma";
import { logAudit } from "./audit";
import { BULAN, daftarTahun, type Bulan, type StatusKontrak } from "./constants";

export type KontrakInput = {
  kantor: string;
  lokasi: string;
  subCabang?: string | null;
  namaMitra: string;
  objek?: string | null;
  luasan?: number | null;
  noKontrak?: string | null;
  tglMulai?: string | null; // "YYYY-MM-DD"
  tglSelesai?: string | null;
  nilaiKontrak?: number | null;
  statusProses?: string | null;
};

/** Realisasi kontrak: tahun -> 12 bulan. Satu kontrak bisa punya banyak tahun
 *  dengan nilai berbeda (harga sewa berubah tiap perpanjangan). */
export type PembayaranTahun = Record<number, Record<Bulan, number>>;

export type KontrakRow = {
  id: number;
  namaMitra: string;
  objek: string | null;
  luasan: number | null;
  noKontrak: string | null;
  kantor: string;
  lokasi: string;
  subCabang: string | null;
  mulai: string | null;
  selesai: string | null;
  nilaiKontrak: number;
  statusProses: string;
  statusKontrak: StatusKontrak;
  bulanan: Record<Bulan, number>;
  realisasi: number;
};

// ---------- Bantu ----------
function toDateStr(d: Date | null): string | null {
  if (!d) return null;
  // Kolom @db.Date -> Date pada tengah malam UTC; ambil bagian tanggalnya.
  return d.toISOString().slice(0, 10);
}

function parseDate(s?: string | null): Date | null {
  if (!s) return null;
  const d = new Date(s + "T00:00:00.000Z");
  return isNaN(d.getTime()) ? null : d;
}

/** Aman / Segera habis (<=3 bln) / Sudah habis / Tidak ada tanggal. */
export function statusKontrak(selesai: string | null): StatusKontrak {
  if (!selesai) return "Tidak ada tanggal";
  const t = new Date(selesai + "T00:00:00.000Z");
  if (isNaN(t.getTime())) return "Tidak ada tanggal";
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const batas = new Date(today);
  batas.setUTCMonth(batas.getUTCMonth() + 3);
  if (t < today) return "Sudah habis";
  if (t <= batas) return "Segera habis";
  return "Aman";
}

function emptyBulanan(): Record<Bulan, number> {
  return Object.fromEntries(BULAN.map((b) => [b, 0])) as Record<Bulan, number>;
}

// ---------- BACA ----------
/**
 * Tahun yang bisa dipilih di semua dropdown — daftar tetap TAHUN_AWAL..TAHUN_AKHIR,
 * tidak bergantung isi data. Kontrak multi-tahun perlu bisa diisi tahun yang
 * pembayarannya belum ada sama sekali.
 */
export function getTahunOpsi(): number[] {
  return daftarTahun();
}

/** Tahun yang ditampilkan lebih dulu: tahun berjalan bila ada datanya,
 *  kalau tidak tahun terakhir (<= tahun berjalan) yang punya data. */
export async function getTahunDefault(): Promise<number> {
  const rows = await withRetry(() =>
    prisma.pembayaran.findMany({
      distinct: ["tahun"],
      select: { tahun: true },
      orderBy: { tahun: "asc" },
    }),
  );
  const ada = rows.map((r) => r.tahun);
  const kini = new Date().getFullYear();
  if (ada.includes(kini)) return kini;
  const sebelumnya = ada.filter((y) => y <= kini);
  return sebelumnya.at(-1) ?? ada.at(-1) ?? kini;
}

/** Tahun mana saja yang sudah punya baris realisasi (dipakai badge di form). */
export async function getTahunAdaData(): Promise<number[]> {
  const rows = await withRetry(() =>
    prisma.pembayaran.findMany({
      where: { jenis: "realisasi" },
      distinct: ["tahun"],
      select: { tahun: true },
      orderBy: { tahun: "asc" },
    }),
  );
  return rows.map((r) => r.tahun);
}

/**
 * Daftar cabang & sub cabang yang SUDAH ada, untuk saran di form.
 * Tanpa ini admin harus hafal ejaan 42 cabang dan salah ketik langsung
 * membuat lokasi baru diam-diam (Heuristic #5 & #6).
 */
export async function getDaftarLokasi(): Promise<{
  cabang: string[];
  subCabang: Record<string, string[]>;
  semuaSubCabang: string[];
}> {
  const rows = await withRetry(() =>
    prisma.masterLokasi.findMany({
      select: { kantor: true, lokasi: true, subCabang: true },
      orderBy: [{ lokasi: "asc" }, { subCabang: "asc" }],
    }),
  );
  const cabang = new Set<string>();
  const subCabang: Record<string, string[]> = {};
  const semua = new Set<string>();
  for (const r of rows) {
    const kunci = r.kantor === "CABANG" ? r.lokasi : r.kantor;
    if (r.kantor === "CABANG") cabang.add(r.lokasi);
    const sub = r.subCabang ?? r.lokasi;
    semua.add(sub);
    (subCabang[kunci] ??= []).push(sub);
  }
  for (const k of Object.keys(subCabang)) subCabang[k] = [...new Set(subCabang[k])].sort();
  return {
    cabang: [...cabang].sort(),
    subCabang,
    semuaSubCabang: [...semua].sort(),
  };
}

/** Kontrak yang disembunyikan (soft delete) — untuk halaman pemulihan. */
export async function getKontrakTerhapus(): Promise<
  { id: number; namaMitra: string; kantor: string; lokasi: string; subCabang: string | null;
    noKontrak: string | null; nilaiKontrak: number; selesai: string | null; diubah: string }[]
> {
  const rows = await withRetry(() =>
    prisma.kontrak.findMany({
      where: { isDeleted: true },
      include: { lokasiRef: true },
      orderBy: { updatedAt: "desc" },
    }),
  );
  return rows.map((k) => ({
    id: k.id,
    namaMitra: k.namaMitra,
    kantor: k.lokasiRef.kantor,
    lokasi: k.lokasiRef.lokasi,
    subCabang: k.lokasiRef.subCabang,
    noKontrak: k.noKontrak,
    nilaiKontrak: Number(k.nilaiKontrak ?? 0),
    selesai: toDateStr(k.tglSelesai),
    diubah: k.updatedAt.toISOString(),
  }));
}

export async function getKontrakData(tahun: number): Promise<KontrakRow[]> {
  const [kontrak, pembayaran] = await withRetry(() =>
    Promise.all([
      prisma.kontrak.findMany({
        where: { isDeleted: false },
        include: { lokasiRef: true },
      }),
      prisma.pembayaran.findMany({
        where: { tahun, jenis: "realisasi" },
        select: { kontrakId: true, bulan: true, jumlah: true },
      }),
    ]),
  );

  // pivot pembayaran: kontrakId -> { bulanIndex: jumlah }
  const pivot = new Map<number, Record<Bulan, number>>();
  for (const p of pembayaran) {
    let row = pivot.get(p.kontrakId);
    if (!row) {
      row = emptyBulanan();
      pivot.set(p.kontrakId, row);
    }
    const b = BULAN[p.bulan - 1];
    if (b) row[b] += Number(p.jumlah);
  }

  return kontrak.map((k) => {
    const bulanan = pivot.get(k.id) ?? emptyBulanan();
    const realisasi = BULAN.reduce((s, b) => s + bulanan[b], 0);
    const selesai = toDateStr(k.tglSelesai);
    return {
      id: k.id,
      namaMitra: k.namaMitra,
      objek: k.objek,
      luasan: k.luasan,
      noKontrak: k.noKontrak,
      kantor: k.lokasiRef.kantor,
      lokasi: k.lokasiRef.lokasi,
      subCabang: k.lokasiRef.subCabang,
      mulai: toDateStr(k.tglMulai),
      selesai,
      nilaiKontrak: Number(k.nilaiKontrak ?? 0),
      statusProses: k.statusProses ?? "-",
      statusKontrak: statusKontrak(selesai),
      bulanan,
      realisasi,
    };
  });
}

export async function getKontrakDetail(
  kontrakId: number,
): Promise<{ data: (KontrakInput & { id: number }) | null; pembayaran: PembayaranTahun }> {
  const k = await withRetry(() =>
    prisma.kontrak.findUnique({
      where: { id: kontrakId },
      include: { lokasiRef: true, pembayaran: true },
    }),
  );
  if (!k) return { data: null, pembayaran: {} };

  // Semua tahun yang punya realisasi — bukan hanya satu tahun terpilih.
  const pembayaran: PembayaranTahun = {};
  for (const p of k.pembayaran) {
    if (p.jenis !== "realisasi") continue;
    const b = BULAN[p.bulan - 1];
    if (!b) continue;
    (pembayaran[p.tahun] ??= emptyBulanan())[b] = Number(p.jumlah);
  }

  return {
    data: {
      id: k.id,
      kantor: k.lokasiRef.kantor,
      lokasi: k.lokasiRef.lokasi,
      subCabang: k.lokasiRef.subCabang,
      namaMitra: k.namaMitra,
      objek: k.objek,
      luasan: k.luasan,
      noKontrak: k.noKontrak,
      tglMulai: toDateStr(k.tglMulai),
      tglSelesai: toDateStr(k.tglSelesai),
      nilaiKontrak: Number(k.nilaiKontrak ?? 0),
      statusProses: k.statusProses,
    },
    pembayaran,
  };
}

// ---------- TULIS ----------
async function getOrCreateLokasiId(
  tx: Prisma.TransactionClient,
  kantor: string,
  lokasi: string,
  subCabang: string | null,
): Promise<number> {
  const sub = subCabang || null;
  const existing = await tx.masterLokasi.findFirst({
    where: { kantor, lokasi, subCabang: sub },
    select: { id: true },
  });
  if (existing) return existing.id;
  const created = await tx.masterLokasi.create({
    data: { kantor, lokasi, subCabang: sub },
    select: { id: true },
  });
  return created.id;
}

/**
 * Ubah peta tahun -> 12 bulan jadi baris `pembayaran`.
 * Tahun yang seluruh bulannya 0 tidak disimpan supaya tabel tidak membengkak
 * oleh tahun-tahun kontrak yang memang belum dibayar.
 */
function barisPembayaran(pembayaran: PembayaranTahun) {
  const out: { tahun: number; bulan: number; jumlah: bigint; jenis: string }[] = [];
  for (const [tahunStr, bulanan] of Object.entries(pembayaran)) {
    const tahun = Number(tahunStr);
    if (!Number.isInteger(tahun)) continue;
    const nilai = BULAN.map((b) => Math.max(0, Math.round(bulanan[b] ?? 0)));
    if (!nilai.some((n) => n > 0)) continue;
    nilai.forEach((jumlah, i) =>
      out.push({ tahun, bulan: i + 1, jumlah: BigInt(jumlah), jenis: "realisasi" }),
    );
  }
  return out;
}

/** Ringkas untuk audit log: "2026: Rp 120.000.000; 2027: Rp 132.000.000". */
function ringkasPembayaran(pembayaran: PembayaranTahun): string {
  const bagian = Object.entries(pembayaran)
    .map(([t, b]) => [Number(t), BULAN.reduce((s, k) => s + (b[k] ?? 0), 0)] as const)
    .filter(([, total]) => total > 0)
    .sort((a, b) => a[0] - b[0])
    .map(([t, total]) => `${t}: Rp ${total.toLocaleString("id-ID")}`);
  return bagian.length ? bagian.join("; ") : "tanpa realisasi";
}

export async function addKontrak(
  input: KontrakInput,
  pembayaran: PembayaranTahun,
  userId: number,
): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const lokasiId = await getOrCreateLokasiId(
      tx, input.kantor, input.lokasi, input.subCabang ?? null,
    );
    const k = await tx.kontrak.create({
      data: {
        lokasiId,
        namaMitra: input.namaMitra.trim(),
        objek: input.objek || null,
        luasan: input.luasan ?? null,
        noKontrak: input.noKontrak || null,
        tglMulai: parseDate(input.tglMulai),
        tglSelesai: parseDate(input.tglSelesai),
        nilaiKontrak: BigInt(Math.round(input.nilaiKontrak ?? 0)),
        statusProses: input.statusProses || null,
        createdBy: userId,
        pembayaran: { create: barisPembayaran(pembayaran) },
      },
    });
    await tx.auditLog.create({
      data: {
        userId, aksi: "create", tabel: "kontrak", recordId: k.id,
        detail: `${input.namaMitra} — ${ringkasPembayaran(pembayaran)}`.slice(0, 1000),
      },
    });
    return k.id;
  });
}

export async function updateKontrak(
  kontrakId: number,
  input: KontrakInput,
  pembayaran: PembayaranTahun,
  userId: number,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const k = await tx.kontrak.findUnique({ where: { id: kontrakId } });
    if (!k) return;
    const lokasiId = await getOrCreateLokasiId(
      tx, input.kantor, input.lokasi, input.subCabang ?? null,
    );
    await tx.kontrak.update({
      where: { id: kontrakId },
      data: {
        lokasiId,
        namaMitra: input.namaMitra.trim(),
        objek: input.objek || null,
        luasan: input.luasan ?? null,
        noKontrak: input.noKontrak || null,
        tglMulai: parseDate(input.tglMulai),
        tglSelesai: parseDate(input.tglSelesai),
        nilaiKontrak: BigInt(Math.round(input.nilaiKontrak ?? 0)),
        statusProses: input.statusProses || null,
      },
    });
    // Form selalu mengirim SELURUH tahun kontrak (termasuk yang sudah punya data),
    // jadi aman mengganti semuanya sekaligus: hapus lalu isi ulang.
    await tx.pembayaran.deleteMany({ where: { kontrakId, jenis: "realisasi" } });
    await tx.pembayaran.createMany({
      data: barisPembayaran(pembayaran).map((p) => ({ ...p, kontrakId })),
    });
    await tx.auditLog.create({
      data: {
        userId, aksi: "update", tabel: "kontrak", recordId: kontrakId,
        detail: `${input.namaMitra} — ${ringkasPembayaran(pembayaran)}`.slice(0, 1000),
      },
    });
  });
}

export async function softDeleteKontrak(kontrakId: number, userId: number): Promise<void> {
  const k = await prisma.kontrak.findUnique({ where: { id: kontrakId } });
  if (!k) return;
  await prisma.kontrak.update({ where: { id: kontrakId }, data: { isDeleted: true } });
  await logAudit({
    userId, aksi: "delete", tabel: "kontrak", recordId: kontrakId, detail: k.namaMitra,
  });
}

/** Kembalikan kontrak yang tadinya disembunyikan. Lawan dari softDeleteKontrak. */
export async function restoreKontrak(kontrakId: number, userId: number): Promise<string | null> {
  const k = await prisma.kontrak.findUnique({ where: { id: kontrakId } });
  if (!k || !k.isDeleted) return null;
  await prisma.kontrak.update({ where: { id: kontrakId }, data: { isDeleted: false } });
  await logAudit({
    userId, aksi: "restore", tabel: "kontrak", recordId: kontrakId, detail: k.namaMitra,
  });
  return k.namaMitra;
}
