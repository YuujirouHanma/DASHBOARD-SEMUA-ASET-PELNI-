"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  addKontrak, updateKontrak, softDeleteKontrak,
  type KontrakInput, type PembayaranTahun,
} from "@/lib/kontrak";
import {
  BULAN, KANTOR_LIST, STATUS_PROSES, TAHUN_AWAL, TAHUN_AKHIR, type Bulan,
} from "@/lib/constants";

const nonNeg = z.coerce.number().min(0).nullable().catch(null);

const kontrakSchema = z.object({
  kantor: z.enum(KANTOR_LIST),
  lokasi: z.string().trim().min(1, "Lokasi wajib diisi.").transform((s) => s.toUpperCase()),
  subCabang: z.string().trim().transform((s) => (s ? s.toUpperCase() : null)).nullable().catch(null),
  namaMitra: z.string().trim().min(1, "Nama mitra wajib diisi."),
  objek: z.string().trim().nullable().catch(null),
  luasan: nonNeg,
  noKontrak: z.string().trim().nullable().catch(null),
  nilaiKontrak: z.coerce.number().min(0).catch(0),
  tglMulai: z.string().trim().nullable().catch(null),
  tglSelesai: z.string().trim().nullable().catch(null),
  statusProses: z.enum(STATUS_PROSES).nullable().catch(null),
});

export type KontrakState = { ok?: boolean; pesan?: string };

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
    return { ok: false, pesan: parsed.error.issues[0]?.message ?? "Data tidak valid." };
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
    return { ok: false, pesan: parsed.error.issues[0]?.message ?? "Data tidak valid." };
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
  return { ok: true, pesan: "Kontrak dihapus (soft delete)." };
}
