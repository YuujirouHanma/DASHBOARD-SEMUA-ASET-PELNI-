// Pemulihan kontrak yang disembunyikan (Heuristic #3: kendali & kebebasan user).
// Sebelumnya penghapusan bersifat satu arah dari sisi aplikasi — datanya masih
// ada di database tapi tidak ada satu pun layar yang bisa mengembalikannya.
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getKontrakTerhapus } from "@/lib/kontrak";
import { TerhapusList } from "./terhapus-client";

export default async function TerhapusPage() {
  await requireAdmin();
  const rows = await getKontrakTerhapus();

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">🗄️ Kontrak Terhapus</h1>
        <Link href="/kelola" className="text-sm text-brand underline">
          ← Kembali ke Kelola Kontrak
        </Link>
      </div>
      <p className="mb-5 text-sm text-muted">
        Kontrak di bawah ini disembunyikan dari dashboard dan laporan, tetapi datanya
        masih utuh — termasuk seluruh riwayat pembayarannya. Tekan{" "}
        <b>Kembalikan</b> untuk memunculkannya lagi.
      </p>

      <TerhapusList rows={rows} />
    </div>
  );
}
