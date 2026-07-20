// Halaman 404 (Heuristic #9): pesan jelas + jalan kembali, bukan layar kosong.
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="text-4xl">🧭</div>
      <h1 className="text-xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="max-w-sm text-sm text-muted">
        Alamat yang kamu tuju tidak ada atau sudah dipindahkan.
      </p>
      <Link
        href="/"
        className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-fg transition hover:opacity-90"
      >
        Kembali ke Dashboard
      </Link>
    </div>
  );
}
