import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { Nav } from "./nav";

// Halaman terautentikasi selalu dinamis (baca cookie sesi + data DB terbaru).
export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sesi = await getSession();
  if (!sesi) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <Nav username={sesi.username} role={sesi.role} />
      <main className="flex-1 overflow-x-auto px-6 py-6">{children}</main>
    </div>
  );
}
