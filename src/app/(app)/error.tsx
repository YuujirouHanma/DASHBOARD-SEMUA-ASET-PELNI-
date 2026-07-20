"use client";
// Error boundary halaman terautentikasi (Heuristic #9: bantu user mengenali &
// pulih dari error). Muncul bila render/query DB gagal — mis. koneksi Supabase
// tetap gagal setelah retry. Beri jalan keluar: "Coba lagi" & kembali ke Dashboard.
import Link from "next/link";
import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Bantu debugging di konsol; pesan detail tak ditampilkan ke user.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto mt-12 max-w-md rounded-xl border border-border bg-surface p-8 text-center">
      <div className="mb-3 text-3xl">⚠️</div>
      <h2 className="mb-2 text-lg font-semibold">Gagal memuat halaman</h2>
      <p className="mb-1 text-sm text-muted">
        Terjadi kesalahan saat mengambil data. Ini sering kali bersifat sementara
        (mis. koneksi database terputus sesaat).
      </p>
      <p className="mb-5 text-sm text-muted">
        Silakan coba lagi. Bila terus terjadi, hubungi admin.
      </p>
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={reset}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-fg transition hover:opacity-90"
        >
          Coba lagi
        </button>
        <Link
          href="/"
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-background"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
