"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { restoreKontrakAction } from "@/lib/actions/kontrak-actions";
import { rupiah, tanggalId } from "@/lib/format";
import { cabangDari, subCabangDari } from "@/lib/lokasi";
import { btnKecil } from "@/lib/ui";
import { Pesan } from "../../ui";

export type BarisTerhapus = {
  id: number;
  namaMitra: string;
  kantor: string;
  lokasi: string;
  subCabang: string | null;
  noKontrak: string | null;
  nilaiKontrak: number;
  selesai: string | null;
  diubah: string;
};

export function TerhapusList({ rows }: { rows: BarisTerhapus[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sedang, setSedang] = useState<number | null>(null);
  const [hasil, setHasil] = useState<{ ok?: boolean; pesan?: string }>({});

  function pulihkan(id: number) {
    setSedang(id);
    start(async () => {
      const res = await restoreKontrakAction(id);
      setHasil(res);
      setSedang(null);
      if (res.ok) router.refresh();
    });
  }

  if (!rows.length) {
    return (
      <>
        {hasil.pesan && <div className="mb-4"><Pesan ok={hasil.ok}>{hasil.pesan}</Pesan></div>}
        <div className="rounded-xl border border-border bg-surface p-8 text-center text-muted">
          ✅ Tidak ada kontrak yang disembunyikan. Semua kontrak sedang tampil di dashboard.
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {hasil.pesan && <Pesan ok={hasil.ok}>{hasil.pesan}</Pesan>}

      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="mb-3 text-sm text-muted">
          {rows.length} kontrak disembunyikan
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted">
                <th className="px-3 py-2 font-medium">Kantor</th>
                <th className="px-3 py-2 font-medium">Cabang</th>
                <th className="px-3 py-2 font-medium">Sub Cabang</th>
                <th className="px-3 py-2 font-medium">Mitra</th>
                <th className="px-3 py-2 text-right font-medium">Nilai</th>
                <th className="px-3 py-2 font-medium">Berakhir</th>
                <th className="px-3 py-2 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border/60 hover:bg-background">
                  <td className="px-3 py-2">{r.kantor}</td>
                  <td className="px-3 py-2">
                    {cabangDari(r) ?? <span className="text-muted">—</span>}
                  </td>
                  <td className="px-3 py-2">{subCabangDari(r)}</td>
                  <td className="max-w-xs truncate px-3 py-2">{r.namaMitra}</td>
                  <td className="px-3 py-2 text-right">{rupiah(r.nilaiKontrak)}</td>
                  <td className="px-3 py-2">{tanggalId(r.selesai)}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => pulihkan(r.id)}
                      className={btnKecil}
                    >
                      {sedang === r.id ? "Mengembalikan…" : "↩️ Kembalikan"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
