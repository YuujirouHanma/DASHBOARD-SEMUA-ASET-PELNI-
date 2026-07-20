import { getTahunTersedia } from "@/lib/kontrak";
import { createKontrakAction } from "@/lib/actions/kontrak-actions";
import { KontrakForm } from "../kontrak-form";

export default async function TambahPage() {
  const years = await getTahunTersedia();
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-1 text-2xl font-semibold">➕ Tambah Kontrak</h1>
      <p className="mb-5 text-sm text-muted">
        Khusus admin. Semua perubahan tercatat di audit log.
      </p>
      <div className="rounded-xl border border-border bg-surface p-6">
        <KontrakForm
          action={createKontrakAction}
          years={years}
          tahun={years[years.length - 1]}
          submitLabel="Simpan Kontrak"
        />
      </div>
    </div>
  );
}
