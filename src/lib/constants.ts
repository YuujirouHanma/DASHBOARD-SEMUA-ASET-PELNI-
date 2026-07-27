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

// Status pembayaran per tahun. Sengaja hanya dua nilai: dari angka realisasi saja
// tidak mungkin dibedakan antara "lunas dibayar di muka 3 bulan" dan "baru dibayar
// 3 dari 12 bulan" — keduanya menghasilkan pola angka yang persis sama. Untuk
// membedakannya perlu angka tagihan/rencana per tahun (belum dipakai).
export const STATUS_BAYAR = ["Sudah bayar", "Belum bayar"] as const;
export type StatusBayar = (typeof STATUS_BAYAR)[number];

/** Sudah bayar bila ada realisasi tahun tsb, sekecil apa pun. */
export function statusBayar(realisasi: number): StatusBayar {
  return realisasi > 0 ? "Sudah bayar" : "Belum bayar";
}

export type StatusKontrak =
  | "Aman"
  | "Segera habis"
  | "Sudah habis"
  | "Tidak ada tanggal";

export type Role = "admin" | "viewer";
