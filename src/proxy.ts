// Proxy (dulu "middleware", diganti nama di Next.js 16). Runtime: nodejs.
// Proteksi rute lapisan pertama: cek cookie sesi sebelum halaman dirender.
// Server actions tetap mengecek ulang role (defense in depth).
import { NextResponse, type NextRequest } from "next/server";
import { verifySession, SESSION_COOKIE } from "@/lib/jwt";

const ADMIN_ONLY = ["/tambah", "/kelola", "/users"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const sesi = token ? await verifySession(token) : null;

  // Halaman login: kalau sudah masuk, lempar ke dashboard.
  if (pathname === "/login") {
    if (sesi) return NextResponse.redirect(new URL("/", req.url));
    return NextResponse.next();
  }

  // Belum login -> ke halaman login (simpan tujuan awal).
  if (!sesi) {
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Rute khusus admin.
  if (ADMIN_ONLY.some((p) => pathname.startsWith(p)) && sesi.role !== "admin") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
