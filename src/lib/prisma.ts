// Prisma client singleton — HANYA dipakai di server (API routes / server actions /
// server components). Jangan pernah import dari komponen client.
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/** Deteksi error koneksi transient (pooler Supabase menutup koneksi idle). */
function isTransientConnError(e: unknown): boolean {
  const code = (e as { code?: string })?.code;
  if (code && ["P1001", "P1002", "P1008", "P1017"].includes(code)) return true;
  const msg = e instanceof Error ? e.message : String(e);
  return /connection reset|forcibly closed|econnreset|closed the connection|server has closed|reach database server|timed out/i.test(
    msg,
  );
}

/**
 * Jalankan operasi BACA dengan retry singkat bila koneksi di-reset oleh pooler
 * Supabase — mencegah "gagal muat data" karena koneksi idle diputus. Percobaan
 * berikutnya mendapat koneksi baru. HANYA untuk operasi idempoten (baca);
 * jangan membungkus operasi tulis non-idempoten.
 */
export async function withRetry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (!isTransientConnError(e) || i === tries - 1) throw e;
      await new Promise((r) => setTimeout(r, 150 * (i + 1)));
    }
  }
  throw lastErr;
}
