import { getKontrakData, getTahunTersedia } from "@/lib/kontrak";
import { DashboardClient } from "./dashboard-client";

export default async function DashboardPage(props: {
  searchParams: Promise<{ tahun?: string | string[] }>;
}) {
  const sp = await props.searchParams;
  const years = await getTahunTersedia();
  const tahunParam = Number(Array.isArray(sp.tahun) ? sp.tahun[0] : sp.tahun);
  const tahun = years.includes(tahunParam) ? tahunParam : years[years.length - 1];

  const rows = await getKontrakData(tahun);

  return <DashboardClient rows={rows} years={years} tahun={tahun} />;
}
