// Aturan baca lokasi aset — dipakai bersama oleh dashboard, tabel, dan ekspor Excel.
// Aman diimpor dari komponen client (tidak menyentuh Prisma).
//
// Latar belakang: kolom `lokasi` punya dua arti tergantung kantor.
//   - kantor CABANG      -> `lokasi` = nama cabang pengelola (AMBON, KUPANG, ...)
//   - kantor PUSAT/KMY   -> `lokasi` = tempat fisiknya sendiri (GAJAH MADA, KEMAYORAN)
// Sedangkan `sub_cabang` terisi di semua baris dan selalu berarti tempat fisik.

type LokasiFields = { kantor: string; lokasi: string; subCabang: string | null };

/** Cabang pengelola. `null` untuk PUSAT/KEMAYORAN — keduanya memang tidak punya cabang. */
export function cabangDari(r: LokasiFields): string | null {
  return r.kantor === "CABANG" ? r.lokasi : null;
}

/** Sub cabang — tempat fisik aset berada. Selalu terisi untuk semua jenis kantor. */
export function subCabangDari(r: LokasiFields): string {
  return r.subCabang ?? r.lokasi;
}

/** Kantor yang tidak mengenal cabang — filter cabang disembunyikan untuk ini. */
export function punyaCabang(kantor: string): boolean {
  return kantor !== "PUSAT" && kantor !== "KEMAYORAN";
}
