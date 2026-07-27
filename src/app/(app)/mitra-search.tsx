"use client";
import { useMemo, useRef, useState } from "react";

/**
 * Autocomplete pencarian mitra: ketik "SB" -> muncul saran (SBN, SB...),
 * klik untuk memilih. Bisa memilih beberapa mitra sekaligus (chip).
 */
export function MitraSearch({
  options,
  selected,
  onChange,
}: {
  options: string[];
  selected: string[];
  onChange: (v: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [sorot, setSorot] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const cocok = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return options.filter((o) => o.toLowerCase().includes(q) && !selected.includes(o));
  }, [query, options, selected]);
  // Daftar dipotong agar tidak kepanjangan, tapi jumlah sebenarnya tetap
  // diberitahukan supaya user tidak mengira ini semua (Heuristic #1).
  const saran = cocok.slice(0, 8);

  function pilih(nama: string) {
    onChange([...selected, nama]);
    setQuery("");
    setOpen(false);
    setSorot(0);
  }

  function tombol(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!saran.length) return;
      setSorot((s) => (e.key === "ArrowDown" ? (s + 1) % saran.length : (s - 1 + saran.length) % saran.length));
    } else if (e.key === "Enter" && saran[sorot]) {
      e.preventDefault();
      pilih(saran[sorot]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function hapus(nama: string) {
    onChange(selected.filter((s) => s !== nama));
  }

  return (
    <div className="relative flex flex-col gap-1 text-sm" ref={boxRef}>
      <span className="text-muted">🔍 Cari mitra</span>
      <div className="rounded-lg border border-border bg-surface px-2 py-1.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
        {selected.length > 0 && (
          <div className="mb-1 flex flex-wrap gap-1">
            {selected.map((s) => (
              <span
                key={s}
                className="flex max-w-full items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-xs text-brand"
              >
                <span className="truncate">{s}</span>
                <button
                  type="button"
                  onClick={() => hapus(s)}
                  className="shrink-0 font-bold hover:text-red-600"
                  aria-label={`Hapus ${s}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setSorot(0); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={tombol}
          placeholder="Ketik nama mitra, mis. SB…"
          aria-label="Cari mitra"
          className="w-full bg-transparent px-1 py-0.5 outline-none"
        />
      </div>

      {open && saran.length > 0 && (
        <div className="absolute top-full z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
          {cocok.length > saran.length && (
            <div className="border-b border-border px-3 py-1.5 text-xs text-muted">
              Menampilkan {saran.length} dari {cocok.length} — ketik lebih spesifik
            </div>
          )}
          <ul className="max-h-64 overflow-auto">
            {saran.map((o, i) => (
              <li key={o}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setSorot(i)}
                  onClick={() => pilih(o)}
                  className={`block w-full truncate px-3 py-2 text-left ${
                    i === sorot ? "bg-brand text-brand-fg" : "hover:bg-background"
                  }`}
                >
                  {o}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {open && query.trim() && saran.length === 0 && (
        <div className="absolute top-full z-20 mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-muted shadow-lg">
          Tidak ada mitra yang cocok.
        </div>
      )}
    </div>
  );
}
