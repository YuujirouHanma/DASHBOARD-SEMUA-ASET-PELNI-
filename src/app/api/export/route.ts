// Unduh data kontrak/aset sebagai file Excel (.xlsx).
// Query: ?tahun=YYYY (opsional) + filter opsional kantor/cabang/subCabang/status/mitra
// (dipakai tombol Dashboard agar hasil unduhan mengikuti filter yang aktif).
import type { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { getKontrakData, getTahunOpsi, getTahunDefault } from "@/lib/kontrak";
import { cabangDari, subCabangDari } from "@/lib/lokasi";
import { statusBayar } from "@/lib/constants";
import { buildKontrakWorkbook } from "@/lib/export";

export async function GET(req: NextRequest) {
  try {
    await requireUser();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const years = getTahunOpsi();
  const tp = Number(sp.get("tahun"));
  const tahun = years.includes(tp) ? tp : await getTahunDefault();

  let rows = await getKontrakData(tahun);

  const kantor = sp.get("kantor");
  const cabang = sp.get("cabang");
  const subCabangFilter = sp.get("subCabang");
  const status = sp.get("status");
  const bayar = sp.get("bayar");
  const mitra = sp.getAll("mitra");
  rows = rows.filter((r) => {
    if (bayar && statusBayar(r.realisasi) !== bayar) return false;
    if (kantor && r.kantor !== kantor) return false;
    if (cabang && cabangDari(r) !== cabang) return false;
    if (subCabangFilter && subCabangDari(r) !== subCabangFilter) return false;
    if (status && r.statusKontrak !== status) return false;
    if (mitra.length && !mitra.includes(r.namaMitra)) return false;
    return true;
  });

  const buf = await buildKontrakWorkbook(rows, tahun);
  const filename = `Aset_PELNI_${tahun}.xlsx`;

  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
