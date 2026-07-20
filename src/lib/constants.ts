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

export type StatusKontrak =
  | "Aman"
  | "Segera habis"
  | "Sudah habis"
  | "Tidak ada tanggal";

export type Role = "admin" | "viewer";
