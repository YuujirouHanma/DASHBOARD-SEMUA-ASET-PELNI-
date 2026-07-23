import { getKontrakData, getTahunOpsi, getTahunDefault } from "@/lib/kontrak";
import { DashboardClient } from "./dashboard-client";

export default async function DashboardPage(props: {
  searchParams: Promise<{ tahun?: string | string[] }>;
}) {
  const sp = await props.searchParams;
  const years = getTahunOpsi();
  const tahunParam = Number(Array.isArray(sp.tahun) ? sp.tahun[0] : sp.tahun);
  // Tanpa ?tahun= dipakai tahun yang benar-benar punya data, bukan 2036 yang kosong.
  const tahun = years.includes(tahunParam) ? tahunParam : await getTahunDefault();

  const rows = await getKontrakData(tahun);

  return <DashboardClient rows={rows} years={years} tahun={tahun} />;
}
