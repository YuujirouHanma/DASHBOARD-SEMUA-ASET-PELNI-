// Rate-limit login — cegah brute-force. Berbasis DB (Postgres) supaya tahan
// restart & konsisten lintas instance (mis. serverless). Dua dimensi kunci:
//  - per-username: lindungi tiap akun dari tebak password (batas ketat).
//  - per-IP: rem sumber yang menghajar login (batas lebih longgar karena satu
//    kantor bisa berbagi satu IP publik/NAT).
// Hitungan gagal auto-reset setelah jendela waktu tenang atau login sukses.
import "server-only";
import { headers } from "next/headers";
import { prisma } from "./prisma";

type Rule = { max: number; windowMs: number; lockMs: number };

const MENIT = 60_000;

// Ubah di sini untuk menyetel ketat/longgarnya.
export const RULES: Record<"user" | "ip", Rule> = {
  user: { max: 5, windowMs: 15 * MENIT, lockMs: 15 * MENIT },
  ip: { max: 20, windowMs: 15 * MENIT, lockMs: 15 * MENIT },
};

/** IP klien dari header proxy (hop pertama x-forwarded-for). */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return h.get("x-real-ip")?.trim() || "unknown";
}

/** Sisa detik penguncian untuk sebuah key, 0 jika tidak terkunci. */
async function lockRemainingSec(key: string): Promise<number> {
  const row = await prisma.loginAttempt.findUnique({ where: { key } });
  if (row?.lockedUntil) {
    const sisa = row.lockedUntil.getTime() - Date.now();
    if (sisa > 0) return Math.ceil(sisa / 1000);
  }
  return 0;
}

/** Sisa detik terlama dari kunci IP atau username; 0 jika keduanya bebas. */
export async function loginLockRemaining(
  ip: string,
  username: string,
): Promise<number> {
  const [a, b] = await Promise.all([
    lockRemainingSec(`ip:${ip}`),
    lockRemainingSec(`user:${username}`),
  ]);
  return Math.max(a, b);
}

async function bump(key: string, rule: Rule): Promise<void> {
  const now = Date.now();
  const row = await prisma.loginAttempt.findUnique({ where: { key } });
  // Sudah terkunci: jangan sentuh — biarkan lock berjalan sampai habis.
  if (row?.lockedUntil && row.lockedUntil.getTime() > now) return;
  // Reset hitungan bila sudah lewat jendela tenang sejak kegagalan terakhir.
  const stale = row ? now - row.updatedAt.getTime() > rule.windowMs : true;
  const fails = stale ? 1 : row!.fails + 1;
  const lock = fails >= rule.max;
  const data = {
    // Saat mengunci, nolkan counter agar setelah lock habis mulai dari bersih.
    fails: lock ? 0 : fails,
    lockedUntil: lock ? new Date(now + rule.lockMs) : null,
  };
  await prisma.loginAttempt.upsert({
    where: { key },
    create: { key, ...data },
    update: data,
  });
}

/** Catat satu kegagalan login untuk IP & username sekaligus. */
export async function registerLoginFail(
  ip: string,
  username: string,
): Promise<void> {
  await Promise.all([
    bump(`ip:${ip}`, RULES.ip),
    bump(`user:${username}`, RULES.user),
  ]);
}

/** Bersihkan hitungan gagal setelah login sukses. */
export async function clearLoginFails(
  ip: string,
  username: string,
): Promise<void> {
  await prisma.loginAttempt.deleteMany({
    where: { key: { in: [`ip:${ip}`, `user:${username}`] } },
  });
}
