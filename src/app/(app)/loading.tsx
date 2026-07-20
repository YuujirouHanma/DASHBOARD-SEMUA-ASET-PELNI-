// Indikator memuat saat berpindah halaman / mengambil data dari Supabase
// (Heuristic #1: visibility of system status). Ditampilkan otomatis oleh Next.js
// selama Server Component halaman menunggu data.
export default function Loading() {
  return (
    <div className="flex items-center gap-3 p-6 text-sm text-muted">
      <span
        aria-hidden
        className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-brand"
      />
      Memuat data…
    </div>
  );
}
