"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  addKontrak, updateKontrak, softDeleteKontrak, restoreKontrak,
  type KontrakInput, type PembayaranTahun,
} from "@/lib/kontrak";
import {
  BULAN, KANTOR_LIST, STATUS_PROSES, TAHUN_AWAL, TAHUN_AKHIR, type Bulan,
} from "@/lib/constants";

const nonNeg = z.coerce.number().min(0).nullable().catch(null);

const kontrakSchema = z.object({
  kantor: z.enum(KANTOR_LIST, { message: "Pilih salah satu: PUSAT, KEMAYORAN, atau CABANG." }),
  lokasi: z.string().trim().min(1, "Lokasi wajib diisi.").transform((s) => s.toUpperCase()),
  subCabang: z.string().trim().transform((s) => (s ? s.toUpperCase() : null)).nullable().catch(null),
  namaMitra: z.string().trim().min(1, "Nama mitra wajib diisi."),
  objek: z.string().trim().nullable().catch(null),
  luasan: nonNeg,
  noKontrak: z.string().trim().nullable().catch(null),
  nilaiKontrak: z.coerce.number().min(0).catch(0),
  tglMulai: z.string().trim().nullable().catch(null),
  tglSelesai: z.string().trim().nullable().catch(null),
  statusProses: z.enum(STATUS_PROSES, { message: "Tahap proses tidak dikenal." }).nullable().catch(null),
}).superRefine((v, ctx) => {
  // Tanggal selesai tidak boleh mendahului tanggal mulai — kalau lolos, rentang
  // tahun kontrak jadi kosong dan realisasi tidak bisa diisi (Heuristic #5).
  if (v.tglMulai && v.tglSelesai && v.tglSelesai < v.tglMulai) {
    ctx.addIssue({
      code: "custom",
      path: ["tglSelesai"],
      message: "Tgl Selesai tidak boleh lebih awal daripada Tgl Mulai.",
    });
  }
});

export type KontrakState = { ok?: boolean; pesan?: string; errors?: string[] };

/** Semua pesan validasi sekaligus, diberi nama field agar jelas letak salahnya. */
const LABEL_FIELD: Record<string, string> = {
  kantor: "Kantor", lokasi: "Cabang/Lokasi", subCabang: "Sub Cabang",
  namaMitra: "Nama Mitra", objek: "Objek/Alamat", luasan: "Luasan",
  noKontrak: "No. Kontrak", nilaiKontrak: "Nilai Kontrak",
  tglMulai: "Tgl Mulai", tglSelesai: "Tgl Selesai", statusProses: "Tahap Proses",
};

function semuaPesan(err: z.ZodError): string[] {
  const out = err.issues.map((i) => {
    const f = LABEL_FIELD[String(i.path[0] ?? "")];
    return f && !i.message.startsWith(f) ? `${f}: ${i.message}` : i.message;
  });
  return [...new Set(out)];
}

/**
 * Baca field realisasi bernama `p_<tahun>_<bulan>` (mis. `p_2027_jan`).
 * Satu kontrak bisa mengirim banyak tahun sekaligus — tahun di luar
 * TAHUN_AWAL..TAHUN_AKHIR diabaikan agar input tidak bisa dimanipulasi.
 */
function parsePembayaran(formData: FormData): PembayaranTahun {
  const out: PembayaranTahun = {};
  for (const [key, val] of formData.entries()) {
    const m = /^p_(\d{4})_([a-z]{3})$/.exec(key);
    if (!m) continue;
    const tahun = Number(m[1]);
    const bulan = m[2] as Bulan;
    if (tahun < TAHUN_AWAL || tahun > TAHUN_AKHIR) continue;
    if (!BULAN.includes(bulan)) continue;
    const angka = Math.max(0, Math.round(Number(val) || 0));
    (out[tahun] ??= Object.fromEntries(BULAN.map((b) => [b, 0])) as Record<Bulan, number>)[bulan] =
      angka;
  }
  return out;
}

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  const parsed = kontrakSchema.safeParse({
    ...raw,
    subCabang: raw.subCabang || null,
    objek: raw.objek || null,
    noKontrak: raw.noKontrak || null,
    tglMulai: raw.tglMulai || null,
    tglSelesai: raw.tglSelesai || null,
    statusProses: raw.statusProses || null,
  });
  return { parsed, pembayaran: parsePembayaran(formData) };
}

export async function createKontrakAction(
  _prev: KontrakState,
  formData: FormData,
): Promise<KontrakState> {
  const user = await requireAdmin();
  const { parsed, pembayaran } = parseForm(formData);
  if (!parsed.success) {
    return { ok: false, errors: semuaPesan(parsed.error) };
  }
  const data = parsed.data;
  const id = await addKontrak(data as KontrakInput, pembayaran, user.uid);
  const jmlTahun = Object.values(pembayaran).filter((b) =>
    BULAN.some((k) => (b[k] ?? 0) > 0),
  ).length;
  revalidatePath("/");
  revalidatePath("/kelola");
  return {
    ok: true,
    pesan: `Kontrak '${data.namaMitra}' tersimpan (id ${id}), realisasi ${jmlTahun} tahun.`,
  };
}

export async function updateKontrakAction(
  _prev: KontrakState,
  formData: FormData,
): Promise<KontrakState> {
  const user = await requireAdmin();
  const id = Number(formData.get("id"));
  if (!id) return { ok: false, pesan: "ID kontrak tidak valid." };
  const { parsed, pembayaran } = parseForm(formData);
  if (!parsed.success) {
    return { ok: false, errors: semuaPesan(parsed.error) };
  }
  const data = parsed.data;
  await updateKontrak(id, data as KontrakInput, pembayaran, user.uid);
  const jmlTahun = Object.values(pembayaran).filter((b) =>
    BULAN.some((k) => (b[k] ?? 0) > 0),
  ).length;
  revalidatePath("/");
  revalidatePath("/kelola");
  return { ok: true, pesan: `Perubahan tersimpan (realisasi ${jmlTahun} tahun).` };
}

export async function deleteKontrakAction(id: number): Promise<KontrakState> {
  const user = await requireAdmin();
  if (!id) return { ok: false, pesan: "ID kontrak tidak valid." };
  await softDeleteKontrak(id, user.uid);
  revalidatePath("/");
  revalidatePath("/kelola");
  revalidatePath("/kelola/terhapus");
  return {
    ok: true,
    pesan: "Kontrak disembunyikan dari daftar. Bisa dikembalikan lewat menu 'Kontrak Terhapus'.",
  };
}

export async function restoreKontrakAction(id: number): Promise<KontrakState> {
  const user = await requireAdmin();
  if (!id) return { ok: false, pesan: "ID kontrak tidak valid." };
  const nama = await restoreKontrak(id, user.uid);
  if (!nama) return { ok: false, pesan: "Kontrak tidak ditemukan atau memang tidak terhapus." };
  revalidatePath("/");
  revalidatePath("/kelola");
  revalidatePath("/kelola/terhapus");
  return { ok: true, pesan: `Kontrak '${nama}' berhasil dikembalikan.` };
}

