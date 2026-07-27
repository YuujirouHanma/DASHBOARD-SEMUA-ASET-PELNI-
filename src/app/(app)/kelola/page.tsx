import Link from "next/link";
import {
  getKontrakData, getKontrakDetail, getTahunOpsi, getTahunDefault, getDaftarLokasi,
} from "@/lib/kontrak";
import { cabangDari, subCabangDari } from "@/lib/lokasi";
import { updateKontrakAction } from "@/lib/actions/kontrak-actions";
import { KontrakForm } from "../kontrak-form";
import { KelolaPicker, DeleteButton } from "./kelola-controls";

export default async function KelolaPage(props: {
  searchParams: Promise<{ tahun?: string; id?: string }>;
}) {
  const sp = await props.searchParams;
  const years = getTahunOpsi();
  const tahunParam = Number(sp.tahun);
  const tahun = years.includes(tahunParam) ? tahunParam : await getTahunDefault();
  const id = sp.id ? Number(sp.id) : undefined;

  const rows = await getKontrakData(tahun);
  const options = rows
    .slice()
    .sort((a, b) =>
      `${a.kantor}${a.lokasi}${a.namaMitra}`.localeCompare(`${b.kantor}${b.lokasi}${b.namaMitra}`),
    )
    .map((r) => {
      const cabang = cabangDari(r);
      return {
        id: r.id,
        label: `[${cabang ? `CABANG ${cabang}` : r.kantor}] ${r.namaMitra} — ${subCabangDari(r)}`,
      };
    });

  const detail = id ? await getKontrakDetail(id) : null;
  const daftarLokasi = await getDaftarLokasi();

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">✏️ Kelola Kontrak (Edit / Hapus)</h1>
        <a
          href={`/api/export?tahun=${tahun}`}
          className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-brand-fg transition hover:opacity-90"
        >
          ⬇️ Download Excel
        </a>
      </div>

      <div className="mb-5 rounded-xl border border-border bg-surface p-6">
        <KelolaPicker years={years} tahun={tahun} options={options} selectedId={id} />
      </div>

      {detail?.data ? (
        <>
          <div className="mb-5 rounded-xl border border-border bg-surface p-6">
            <KontrakForm
              action={updateKontrakAction}
              years={years}
              tahunDefault={tahun}
              daftarLokasi={daftarLokasi}
              initial={detail.data}
              pembayaran={detail.pembayaran}
              submitLabel="Simpan Perubahan"
              cancelHref="/kelola"
            />
          </div>
          <div className="rounded-xl border border-red-200 bg-surface p-6">
            <h2 className="mb-1 font-medium">🗑️ Sembunyikan kontrak</h2>
            <p className="mb-3 text-sm text-muted">
              Kontrak akan hilang dari dashboard dan laporan, tetapi{" "}
              <b>tidak dihapus permanen</b> — kapan saja bisa dikembalikan lewat menu{" "}
              <Link href="/kelola/terhapus" className="text-brand underline">
                Kontrak Terhapus
              </Link>.
            </p>
            <DeleteButton id={detail.data.id} nama={detail.data.namaMitra} />
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-border bg-surface p-8 text-center text-muted">
          Pilih kontrak untuk mengedit atau menghapus.
        </div>
      )}
    </div>
  );
}
