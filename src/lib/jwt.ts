// Sign/verify JWT sesi — edge-safe (dipakai server actions & middleware).
// Tidak mengimpor next/headers atau server-only agar bisa jalan di middleware.
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./constants";

export const SESSION_COOKIE = "sesi";
export const MAX_AGE_SECONDS = 60 * 60 * 8; // 8 jam

export type SessionUser = {
  uid: number;
  username: string;
  role: Role;
};

function secretKey(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) {
    throw new Error("AUTH_SECRET belum diset / terlalu pendek (min 32 karakter).");
  }
  return new TextEncoder().encode(s);
}

export async function signSession(user: SessionUser): Promise<string> {
  return new SignJWT({ username: user.username, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.uid))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

export async function verifySession(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const uid = Number(payload.sub);
    const username = String(payload.username ?? "");
    const role: Role = payload.role === "admin" ? "admin" : "viewer";
    if (!uid || !username) return null;
    return { uid, username, role };
  } catch {
    return null;
  }
}
