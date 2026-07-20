import { getKontrakData, getKontrakDetail, getTahunTersedia } from "@/lib/kontrak";
import { updateKontrakAction } from "@/lib/actions/kontrak-actions";
import { KontrakForm } from "../kontrak-form";
import { KelolaPicker, DeleteButton } from "./kelola-controls";

export default async function KelolaPage(props: {
  searchParams: Promise<{ tahun?: string; id?: string }>;
}) {
  const sp = await props.searchParams;
  const years = await getTahunTersedia();
  const tahunParam = Number(sp.tahun);
  const tahun = years.includes(tahunParam) ? tahunParam : years[years.length - 1];
  const id = sp.id ? Number(sp.id) : undefined;

  const rows = await getKontrakData(tahun);
  const options = rows
    .slice()
    .sort((a, b) =>
      `${a.kantor}${a.lokasi}${a.namaMitra}`.localeCompare(`${b.kantor}${b.lokasi}${b.namaMitra}`),
    )
    .map((r) => ({ id: r.id, label: `[${r.kantor}] ${r.namaMitra} — ${r.lokasi}` }));

  const detail = id ? await getKontrakDetail(id, tahun) : null;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 text-2xl font-semibold">✏️ Kelola Kontrak (Edit / Hapus)</h1>

      <div className="mb-5 rounded-xl border border-border bg-surface p-6">
        <KelolaPicker years={years} tahun={tahun} options={options} selectedId={id} />
      </div>

      {detail?.data ? (
        <>
          <div className="mb-5 rounded-xl border border-border bg-surface p-6">
            <KontrakForm
              action={updateKontrakAction}
              years={years}
              tahun={tahun}
              initial={detail.data}
              bulanan={detail.bulanan}
              submitLabel="Simpan Perubahan"
              cancelHref="/kelola"
            />
          </div>
          <div className="rounded-xl border border-red-200 bg-surface p-6">
            <h2 className="mb-1 font-medium">🗑️ Hapus kontrak</h2>
            <p className="mb-3 text-sm text-muted">
              Hapus = soft delete (data disembunyikan, masih tersimpan di DB).
            </p>
            <DeleteButton id={detail.data.id} />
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
