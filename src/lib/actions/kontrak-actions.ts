"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { addKontrak, updateKontrak, softDeleteKontrak, type KontrakInput } from "@/lib/kontrak";
import { BULAN, KANTOR_LIST, STATUS_PROSES } from "@/lib/constants";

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
  tahun: z.coerce.number().int(),
});

export type KontrakState = { ok?: boolean; pesan?: string };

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
  const bulanan: Record<string, number> = {};
  for (const b of BULAN) bulanan[b] = Math.max(0, Number(formData.get(`b_${b}`) ?? 0) || 0);
  return { parsed, bulanan };
}

export async function createKontrakAction(
  _prev: KontrakState,
  formData: FormData,
): Promise<KontrakState> {
  const user = await requireAdmin();
  const { parsed, bulanan } = parseForm(formData);
  if (!parsed.success) {
    return { ok: false, pesan: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }
  const { tahun, ...data } = parsed.data;
  const id = await addKontrak(data as KontrakInput, bulanan, tahun, user.uid);
  revalidatePath("/");
  return { ok: true, pesan: `Kontrak '${data.namaMitra}' tersimpan (id ${id}).` };
}

export async function updateKontrakAction(
  _prev: KontrakState,
  formData: FormData,
): Promise<KontrakState> {
  const user = await requireAdmin();
  const id = Number(formData.get("id"));
  if (!id) return { ok: false, pesan: "ID kontrak tidak valid." };
  const { parsed, bulanan } = parseForm(formData);
  if (!parsed.success) {
    return { ok: false, pesan: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }
  const { tahun, ...data } = parsed.data;
  await updateKontrak(id, data as KontrakInput, bulanan, tahun, user.uid);
  revalidatePath("/");
  revalidatePath("/kelola");
  return { ok: true, pesan: "Perubahan tersimpan." };
}

export async function deleteKontrakAction(id: number): Promise<KontrakState> {
  const user = await requireAdmin();
  if (!id) return { ok: false, pesan: "ID kontrak tidak valid." };
  await softDeleteKontrak(id, user.uid);
  revalidatePath("/");
  revalidatePath("/kelola");
  return { ok: true, pesan: "Kontrak dihapus (soft delete)." };
}
