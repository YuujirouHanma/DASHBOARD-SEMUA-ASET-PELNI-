// Validasi kekuatan password — praktik terbaik modern (NIST 800-63B):
// - Utamakan PANJANG, bukan aturan komposisi rumit (wajib simbol+angka+kapital).
// - Terima semua karakter, termasuk spasi & passphrase panjang.
// - Tolak password umum / mudah ditebak & yang sama dengan username.
// File ini murni (tanpa akses DB) agar bisa dipakai di server maupun client.

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // batas efektif bcrypt (dihitung per byte)

// Subset password paling umum/lemah. Ditolak berapa pun panjangnya.
const COMMON = new Set([
  "password", "password1", "password123", "passw0rd", "kata sandi",
  "12345678", "123456789", "1234567890", "1234567890a", "87654321",
  "qwerty123", "qwertyuiop", "1q2w3e4r", "1qaz2wsx",
  "admin123", "administrator", "adminadmin", "root1234",
  "iloveyou", "welcome1", "letmein12", "changeme1",
  "abcd1234", "abcdefgh", "11111111", "00000000",
  "pelni123", "pelnijaya", "rahasia123", "bismillah",
]);

export type PwCheck = { ok: true } | { ok: false; pesan: string };

/** Validasi server-side yang otoritatif. Kembalikan pesan Indonesia bila gagal. */
export function validatePassword(password: string, username?: string): PwCheck {
  const pw = password ?? "";
  if (pw.length < PASSWORD_MIN) {
    return { ok: false, pesan: `Password minimal ${PASSWORD_MIN} karakter.` };
  }
  // Hitung per byte karena bcrypt memotong di 72 byte (karakter non-ASCII > 1 byte).
  if (new TextEncoder().encode(pw).length > PASSWORD_MAX) {
    return { ok: false, pesan: `Password terlalu panjang (maks. ${PASSWORD_MAX} karakter).` };
  }
  const lower = pw.toLowerCase();
  if (COMMON.has(lower)) {
    return { ok: false, pesan: "Password terlalu umum/mudah ditebak. Pilih yang lain." };
  }
  if (username && lower === username.toLowerCase()) {
    return { ok: false, pesan: "Password tidak boleh sama dengan username." };
  }
  if (/^(.)\1+$/.test(pw)) {
    return { ok: false, pesan: "Password terlalu lemah (semua karakter sama)." };
  }
  return { ok: true };
}
