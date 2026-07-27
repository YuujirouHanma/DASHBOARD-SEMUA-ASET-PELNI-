"use client";
// Komponen UI bersama. Dibuat agar pola yang sama tidak diulang dengan bentuk
// berbeda di tiap halaman (Heuristic #4: konsistensi & standar).
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { inp, btnBahaya, btnKecil } from "@/lib/ui";

/* ------------------------------------------------------------------ *
 * Pesan hasil aksi — satu bentuk untuk semua form.
 * ------------------------------------------------------------------ */
export function Pesan({ ok, children }: { ok?: boolean; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="status"
      aria-live="polite"
      className={`rounded-lg px-3 py-2 text-sm ${
        ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
      }`}
    >
      {children}
    </p>
  );
}

/** Daftar pesan kesalahan validasi — semuanya, bukan hanya yang pertama. */
export function DaftarError({ pesan }: { pesan: string[] }) {
  if (!pesan.length) return null;
  if (pesan.length === 1) return <Pesan ok={false}>{pesan[0]}</Pesan>;
  return (
    <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
      <div className="mb-1 font-medium">
        Ada {pesan.length} isian yang perlu diperbaiki:
      </div>
      <ul className="list-inside list-disc space-y-0.5">
        {pesan.map((p, i) => <li key={i}>{p}</li>)}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Tombol dengan konfirmasi di dalam halaman (bukan confirm() bawaan
 * browser) — Heuristic #3 & #4. Aksi merusak butuh langkah kedua.
 * ------------------------------------------------------------------ */
export function TombolKonfirmasi({
  label,
  konfirmasi = "Yakin?",
  labelYa = "Ya, hapus",
  onConfirm,
  disabled,
  className = btnBahaya,
}: {
  label: string;
  konfirmasi?: string;
  labelYa?: string;
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const [tanya, setTanya] = useState(false);

  if (!tanya) {
    return (
      <button type="button" disabled={disabled} onClick={() => setTanya(true)} className={className}>
        {label}
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-2 py-1">
      <span className="text-xs text-red-700">{konfirmasi}</span>
      <button
        type="button"
        onClick={() => { setTanya(false); onConfirm(); }}
        className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-red-700"
      >
        {labelYa}
      </button>
      <button type="button" onClick={() => setTanya(false)} className={btnKecil}>
        Batal
      </button>
    </span>
  );
}

/* ------------------------------------------------------------------ *
 * Combobox: ketik untuk mencari, pilih dari yang sudah ada.
 * Nilai baru tetap boleh diketik, tapi diberi peringatan lebih dulu
 * (Heuristic #5 & #6) — ini yang mencegah "PARE PARE" vs "PARE-PARE"
 * dan lokasi karangan seperti "PAPUA NUGINI" terbentuk tanpa disadari.
 * ------------------------------------------------------------------ */
export function Combobox({
  name,
  value,
  onChange,
  options,
  placeholder,
  required,
  izinkanBaru = true,
  labelBaru = "Belum ada dalam daftar — akan dibuat baru",
  kosongkanPesan = "Tidak ada yang cocok.",
}: {
  name?: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
  izinkanBaru?: boolean;
  labelBaru?: string;
  kosongkanPesan?: string;
}) {
  const [buka, setBuka] = useState(false);
  const [sorot, setSorot] = useState(0);
  const kotak = useRef<HTMLDivElement>(null);
  const listId = useId();

  const saran = useMemo(() => {
    const q = value.trim().toLowerCase();
    const cocok = q ? options.filter((o) => o.toLowerCase().includes(q)) : options;
    return cocok.slice(0, 50);
  }, [value, options]);

  const persisAda = options.some((o) => o.toLowerCase() === value.trim().toLowerCase());
  const nilaiBaru = izinkanBaru && value.trim() !== "" && !persisAda;

  // Klik di luar -> tutup daftar saran.
  useEffect(() => {
    function keluar(e: MouseEvent) {
      if (kotak.current && !kotak.current.contains(e.target as Node)) setBuka(false);
    }
    document.addEventListener("mousedown", keluar);
    return () => document.removeEventListener("mousedown", keluar);
  }, []);

  function tombol(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!buka) { setBuka(true); return; }
      setSorot((s) => {
        const n = saran.length;
        if (!n) return 0;
        return e.key === "ArrowDown" ? (s + 1) % n : (s - 1 + n) % n;
      });
    } else if (e.key === "Enter" && buka && saran[sorot]) {
      e.preventDefault();
      onChange(saran[sorot]);
      setBuka(false);
    } else if (e.key === "Escape") {
      setBuka(false);
    }
  }

  return (
    <div className="relative" ref={kotak}>
      <input
        name={name}
        value={value}
        required={required}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={buka}
        aria-controls={listId}
        aria-autocomplete="list"
        onChange={(e) => { onChange(e.target.value); setBuka(true); setSorot(0); }}
        onFocus={() => setBuka(true)}
        onKeyDown={tombol}
        className={inp}
      />

      {buka && (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full z-30 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-border bg-surface shadow-lg"
        >
          {saran.map((o, i) => (
            <li key={o} role="option" aria-selected={i === sorot}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setSorot(i)}
                onClick={() => { onChange(o); setBuka(false); }}
                className={`block w-full truncate px-3 py-2 text-left text-sm ${
                  i === sorot ? "bg-brand text-brand-fg" : "hover:bg-background"
                }`}
              >
                {o}
              </button>
            </li>
          ))}
          {saran.length === 0 && (
            <li className="px-3 py-2 text-xs text-muted">{kosongkanPesan}</li>
          )}
        </ul>
      )}

      {nilaiBaru && (
        <p className="mt-1 text-xs text-amber-700">⚠️ &ldquo;{value.trim()}&rdquo; — {labelBaru}</p>
      )}
    </div>
  );
}
