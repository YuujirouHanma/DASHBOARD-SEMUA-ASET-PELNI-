// Auth server-side: hashing password (bcrypt), autentikasi, penjaga akses,
// dan manajemen user. Kompatibel dengan hash bcrypt dari versi Python.
import "server-only";
import bcrypt from "bcryptjs";
import { prisma, withRetry } from "./prisma";
import { getSession, type SessionUser } from "./session";
import { logAudit } from "./audit";
import { validatePassword } from "./password";
import type { Role } from "./constants";

export function hashPassword(pw: string): string {
  // Batasi 72 byte seperti bcrypt (dan versi Python).
  return bcrypt.hashSync(pw.slice(0, 72), 12);
}

export function verifyPassword(pw: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(pw.slice(0, 72), hash);
  } catch {
    return false;
  }
}

/** Cek username+password. Kembalikan info user atau null. */
export async function authenticate(
  username: string,
  password: string,
): Promise<SessionUser | null> {
  const u = await prisma.user.findFirst({
    where: { username, isActive: true },
  });
  if (u && verifyPassword(password, u.passwordHash)) {
    return { uid: u.id, username: u.username, role: u.role as Role };
  }
  return null;
}

// ---------- Penjaga akses (dipakai di server actions / route handlers) ----------
export async function requireUser(): Promise<SessionUser> {
  const s = await getSession();
  if (!s) throw new Error("UNAUTHENTICATED");
  return s;
}

export async function requireAdmin(): Promise<SessionUser> {
  const s = await requireUser();
  if (s.role !== "admin") throw new Error("FORBIDDEN");
  return s;
}

// ---------- Manajemen user (khusus admin) ----------
export async function listUsers() {
  return withRetry(() => prisma.user.findMany({
    orderBy: { username: "asc" },
    select: {
      id: true,
      username: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  }));
}

export async function createUser(
  username: string,
  password: string,
  role: Role,
  actorId: number,
): Promise<{ ok: boolean; pesan: string }> {
  username = username.trim();
  if (!username || !password) return { ok: false, pesan: "Username & password wajib diisi." };
  if (!/^[A-Za-z]+$/.test(username)) {
    return { ok: false, pesan: "Username hanya boleh huruf (tanpa angka atau simbol)." };
  }
  const pw = validatePassword(password, username);
  if (!pw.ok) return pw;
  const ada = await prisma.user.findUnique({ where: { username } });
  if (ada) return { ok: false, pesan: "Username sudah dipakai." };
  await prisma.user.create({
    data: { username, passwordHash: hashPassword(password), role, isActive: true },
  });
  await logAudit({ userId: actorId, aksi: "create", tabel: "users", detail: username });
  return { ok: true, pesan: `User '${username}' dibuat.` };
}

export async function setPassword(
  userId: number,
  newPassword: string,
  actorId: number,
): Promise<{ ok: boolean; pesan: string }> {
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u) return { ok: false, pesan: "User tidak ditemukan." };
  const pw = validatePassword(newPassword, u.username);
  if (!pw.ok) return pw;
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: hashPassword(newPassword) },
  });
  await logAudit({
    userId: actorId, aksi: "update", tabel: "users",
    recordId: userId, detail: "reset password",
  });
  return { ok: true, pesan: `Password '${u.username}' diperbarui.` };
}

export async function setActive(
  userId: number,
  active: boolean,
  actorId: number,
): Promise<{ ok: boolean; pesan: string }> {
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u) return { ok: false, pesan: "User tidak ditemukan." };
  await prisma.user.update({ where: { id: userId }, data: { isActive: active } });
  await logAudit({
    userId: actorId, aksi: "update", tabel: "users",
    recordId: userId, detail: `is_active=${active}`,
  });
  return { ok: true, pesan: `User '${u.username}' ${active ? "diaktifkan" : "dinonaktifkan"}.` };
}

export async function changeOwnPassword(
  userId: number,
  oldPw: string,
  newPw: string,
): Promise<{ ok: boolean; pesan: string }> {
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u || !verifyPassword(oldPw, u.passwordHash)) {
    return { ok: false, pesan: "Password lama salah." };
  }
  const pw = validatePassword(newPw, u.username);
  if (!pw.ok) return pw;
  if (verifyPassword(newPw, u.passwordHash)) {
    return { ok: false, pesan: "Password baru harus berbeda dari yang lama." };
  }
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: hashPassword(newPw) },
  });
  await logAudit({
    userId, aksi: "update", tabel: "users",
    recordId: userId, detail: "ganti password sendiri",
  });
  return { ok: true, pesan: "Password berhasil diganti." };
}
