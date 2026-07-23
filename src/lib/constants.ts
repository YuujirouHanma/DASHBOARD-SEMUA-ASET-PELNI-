// Konstanta domain — sama dengan versi Python (queries.py).

export const BULAN = [
  "jan", "feb", "mar", "apr", "mei", "jun",
  "jul", "agu", "sep", "okt", "nov", "des",
] as const;

export type Bulan = (typeof BULAN)[number];

// Tahapan proses perpanjangan/penerbitan kontrak (urut).
export const STATUS_PROSES = [
  "PENAWARAN",
  "PENYAMPAIAN BAKN",
  "IZIN PRINSIP",
  "NOTA DINAS PENERBITAN KONTRAK",
  "PENYAMPAIAN KONTRAK KE CABANG",
  "PENAGIHAN",
] as const;

export const KANTOR_LIST = ["PUSAT", "KEMAYORAN", "CABANG"] as const;
export type Kantor = (typeof KANTOR_LIST)[number];

// Batas tahun yang bisa dipilih di dropdown pembayaran.
// Kontrak terjauh di data berakhir 2031; 2036 memberi ruang perpanjangan.
export const TAHUN_AWAL = 2024;
export const TAHUN_AKHIR = 2036;

/** Daftar tahun untuk semua dropdown tahun (TAHUN_AWAL..TAHUN_AKHIR). */
export function daftarTahun(): number[] {
  const out: number[] = [];
  for (let y = TAHUN_AWAL; y <= TAHUN_AKHIR; y++) out.push(y);
  return out;
}

export type StatusKontrak =
  | "Aman"
  | "Segera habis"
  | "Sudah habis"
  | "Tidak ada tanggal";

export type Role = "admin" | "viewer";
