"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/actions/auth-actions";
import type { Role } from "@/lib/constants";

type Item = { href: string; label: string; icon: string; adminOnly?: boolean };

const ITEMS: Item[] = [
  { href: "/", label: "Dashboard", icon: "📊" },
  { href: "/tambah", label: "Tambah Kontrak", icon: "➕", adminOnly: true },
  { href: "/kelola", label: "Kelola Kontrak", icon: "✏️", adminOnly: true },
  { href: "/kelola/terhapus", label: "Kontrak Terhapus", icon: "🗄️", adminOnly: true },
  { href: "/users", label: "Manajemen User", icon: "👥", adminOnly: true },
  { href: "/ganti-password", label: "Ganti Password", icon: "🔑" },
];

export function Nav({ username, role }: { username: string; role: Role }) {
  const pathname = usePathname();
  const items = ITEMS.filter((i) => !i.adminOnly || role === "admin");
  // Menu aktif = pencocokan terpanjang, agar "/kelola/terhapus" tidak ikut
  // menyalakan "/kelola" (dua menu menyala sekaligus membingungkan — Heuristic #1).
  const aktifHref = items
    .filter((i) => (i.href === "/" ? pathname === "/" : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-surface">
      <div className="border-b border-border px-5 py-4">
        <div className="text-lg font-semibold">🏢 Aset PELNI</div>
        <div className="mt-2 text-sm font-medium">👤 {username}</div>
        {/* "admin"/"viewer" adalah istilah teknis; tampilkan artinya (Heuristic #2). */}
        <div className="text-xs text-muted">
          {role === "admin" ? "Admin — bisa mengubah data" : "Hanya lihat — tidak bisa mengubah"}
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        {items.map((i) => {
          const active = i.href === aktifHref;
          return (
            <Link
              key={i.href}
              href={i.href}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                active
                  ? "bg-brand text-brand-fg"
                  : "text-foreground hover:bg-background"
              }`}
            >
              <span>{i.icon}</span>
              {i.label}
            </Link>
          );
        })}
      </nav>

      <form action={logoutAction} className="border-t border-border p-3">
        <button
          type="submit"
          className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 transition hover:bg-red-50"
        >
          🚪 Keluar
        </button>
      </form>
    </aside>
  );
}
