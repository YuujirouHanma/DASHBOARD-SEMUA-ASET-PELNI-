// Data layer kontrak — replikasi queries.py.
// Semua BigInt dikonversi ke number di batas ini agar aman diserialisasi ke client
// (nilai rupiah jauh di bawah Number.MAX_SAFE_INTEGER = 9e15).
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma, withRetry } from "./prisma";
import { logAudit } from "./audit";
import { BULAN, type Bulan, type StatusKontrak } from "./constants";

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
export async function getTahunTersedia(): Promise<number[]> {
  return withRetry(async () => {
    const rows = await prisma.pembayaran.findMany({
      distinct: ["tahun"],
      select: { tahun: true },
      orderBy: { tahun: "asc" },
    });
    const list = rows.map((r) => r.tahun);
    return list.length ? list : [new Date().getFullYear()];
  });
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
  tahun: number,
): Promise<{ data: (KontrakInput & { id: number }) | null; bulanan: Record<Bulan, number> }> {
  const k = await withRetry(() =>
    prisma.kontrak.findUnique({
      where: { id: kontrakId },
      include: { lokasiRef: true, pembayaran: true },
    }),
  );
  if (!k) return { data: null, bulanan: emptyBulanan() };

  const bulanan = emptyBulanan();
  for (const p of k.pembayaran) {
    if (p.tahun === tahun && p.jenis === "realisasi") {
      const b = BULAN[p.bulan - 1];
      if (b) bulanan[b] = Number(p.jumlah);
    }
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
    bulanan,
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

export async function addKontrak(
  input: KontrakInput,
  bulanan: Record<string, number>,
  tahun: number,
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
        pembayaran: {
          create: BULAN.map((b, i) => ({
            tahun,
            bulan: i + 1,
            jumlah: BigInt(Math.round(bulanan[b] ?? 0)),
            jenis: "realisasi",
          })),
        },
      },
    });
    await tx.auditLog.create({
      data: { userId, aksi: "create", tabel: "kontrak", recordId: k.id, detail: input.namaMitra },
    });
    return k.id;
  });
}

export async function updateKontrak(
  kontrakId: number,
  input: KontrakInput,
  bulanan: Record<string, number>,
  tahun: number,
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
    // ganti pembayaran tahun tsb (hapus lama, isi baru)
    await tx.pembayaran.deleteMany({
      where: { kontrakId, tahun, jenis: "realisasi" },
    });
    await tx.pembayaran.createMany({
      data: BULAN.map((b, i) => ({
        kontrakId,
        tahun,
        bulan: i + 1,
        jumlah: BigInt(Math.round(bulanan[b] ?? 0)),
        jenis: "realisasi",
      })),
    });
    await tx.auditLog.create({
      data: { userId, aksi: "update", tabel: "kontrak", recordId: kontrakId, detail: input.namaMitra },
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
