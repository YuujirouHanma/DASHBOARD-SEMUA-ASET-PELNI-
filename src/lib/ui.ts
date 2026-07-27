// Kelas Tailwind bersama untuk kontrol form & tombol.
// Sebelumnya `const inp` didefinisikan ulang di 4 file dengan isi sedikit berbeda,
// sehingga tampilan input tidak seragam antar halaman (Heuristic #4: konsistensi).

export const inp =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

/** Varian input yang menyediakan ruang untuk tombol di dalamnya (mis. "Lihat" password). */
export const inpPadKanan = `${inp} pr-24`;

export const btnUtama =
  "rounded-lg bg-brand px-4 py-2.5 font-medium text-brand-fg transition hover:opacity-90 disabled:opacity-60";

export const btnKedua =
  "rounded-lg border border-border px-4 py-2.5 font-medium transition hover:bg-background disabled:opacity-60";

export const btnKecil =
  "rounded-lg border border-border px-3 py-2 text-xs transition hover:bg-background disabled:opacity-60";

export const btnBahaya =
  "rounded-lg border border-red-300 px-3 py-2 text-xs text-red-600 transition hover:bg-red-50 disabled:opacity-60";
