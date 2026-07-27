"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteKontrakAction } from "@/lib/actions/kontrak-actions";
import { Pesan, TombolKonfirmasi } from "../ui";
import { inp } from "@/lib/ui";

type Opsi = { id: number; label: string };

export function KelolaPicker({
  years, tahun, options, selectedId,
}: {
  years: number[]; tahun: number; options: Opsi[]; selectedId?: number;
}) {
  const router = useRouter();
  const nav = (t: number, id?: number) =>
    router.push(`/kelola?tahun=${t}${id ? `&id=${id}` : ""}`);

  const terpilih = options.find((o) => o.id === selectedId);
  const [cari, setCari] = useState("");
  const [buka, setBuka] = useState(false);

  // 245 kontrak dalam satu <select> mustahil ditelusuri. Ketik untuk menyaring
  // (Heuristic #6: mengenali, bukan mengingat).
  const cocok = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [cari, options]);
  const hasil = cocok.slice(0, 30);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Tahun</span>
        <select value={tahun} onChange={(e) => nav(Number(e.target.value), selectedId)}
          className={inp}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </label>

      <div className="relative flex flex-col gap-1 text-sm md:col-span-2">
        <span className="text-muted">🔍 Cari &amp; pilih kontrak</span>
        <input
          value={buka ? cari : (terpilih?.label ?? "")}
          placeholder="Ketik nama mitra, cabang, atau sub cabang…"
          onChange={(e) => { setCari(e.target.value); setBuka(true); }}
          onFocus={() => { setCari(""); setBuka(true); }}
          onBlur={() => setTimeout(() => setBuka(false), 150)}
          className={inp}
        />
        {buka && (
          <div className="absolute top-full z-30 mt-1 w-full overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
            <div className="border-b border-border px-3 py-1.5 text-xs text-muted">
              {cocok.length === 0
                ? "Tidak ada kontrak yang cocok."
                : `Menampilkan ${hasil.length} dari ${cocok.length} kontrak`}
            </div>
            <ul className="max-h-72 overflow-auto">
              {hasil.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { setBuka(false); setCari(""); nav(tahun, o.id); }}
                    className={`block w-full truncate px-3 py-2 text-left text-sm hover:bg-background ${
                      o.id === selectedId ? "font-medium text-brand" : ""
                    }`}
                  >
                    {o.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export function DeleteButton({ id, nama }: { id: number; nama: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [hasil, setHasil] = useState<{ ok?: boolean; pesan?: string }>({});

  function hapus() {
    start(async () => {
      const res = await deleteKontrakAction(id);
      setHasil(res);
      if (res.ok) router.push("/kelola");
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <TombolKonfirmasi
        label={pending ? "Menyembunyikan…" : "🗑️ Sembunyikan kontrak ini"}
        konfirmasi={`Sembunyikan "${nama}" dari daftar?`}
        labelYa="Ya, sembunyikan"
        disabled={pending}
        onConfirm={hapus}
      />
      {hasil.pesan && <Pesan ok={hasil.ok}>{hasil.pesan}</Pesan>}
    </div>
  );
}
