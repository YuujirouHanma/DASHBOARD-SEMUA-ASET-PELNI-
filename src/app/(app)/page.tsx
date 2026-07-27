import { getKontrakData, getTahunOpsi, getTahunDefault } from "@/lib/kontrak";
import { DashboardClient } from "./dashboard-client";

type SP = Record<string, string | string[] | undefined>;
const satu = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function DashboardPage(props: { searchParams: Promise<SP> }) {
  const sp = await props.searchParams;
  const years = getTahunOpsi();
  const tahunParam = Number(Array.isArray(sp.tahun) ? sp.tahun[0] : sp.tahun);
  // Tanpa ?tahun= dipakai tahun yang benar-benar punya data, bukan 2036 yang kosong.
  const tahun = years.includes(tahunParam) ? tahunParam : await getTahunDefault();

  const rows = await getKontrakData(tahun);

  // Filter ikut dibaca dari URL agar tampilan terfilter bisa di-bookmark & dibagikan
  // (Heuristic #7). Nilai awal ini dipakai sekali saat komponen dipasang.
  const awal = {
    mitra: (Array.isArray(sp.mitra) ? sp.mitra : sp.mitra ? [sp.mitra] : []) as string[],
    kantor: satu(sp.kantor),
    cabang: satu(sp.cabang),
    subCabang: satu(sp.subCabang),
    status: satu(sp.status),
    bayar: satu(sp.bayar),
  };

  return <DashboardClient rows={rows} years={years} tahun={tahun} awal={awal} />;
}
