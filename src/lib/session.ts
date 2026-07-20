// Sesi berbasis cookie HttpOnly (server-only wrapper di atas jwt.ts).
// Cookie: HttpOnly (tak terbaca JS), SameSite=Lax, Secure di produksi.
import "server-only";
import { cookies } from "next/headers";
import {
  signSession, verifySession, SESSION_COOKIE, MAX_AGE_SECONDS,
  type SessionUser,
} from "./jwt";

export type { SessionUser };
export { SESSION_COOKIE };

export async function createSession(user: SessionUser): Promise<void> {
  const token = await signSession(user);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
