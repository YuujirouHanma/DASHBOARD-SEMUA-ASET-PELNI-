// Helper format — aman dipakai di client & server (tidak ada import server-only).

/** Format rupiah ringkas: M (miliar), Jt (juta), atau angka penuh. */
export function rupiah(n: number | null | undefined): string {
  const v = Number(n || 0);
  if (v >= 1e9) return `Rp ${fmtId(v / 1e9, 2)} M`;
  if (v >= 1e6) return `Rp ${fmtId(v / 1e6, 1)} Jt`;
  return `Rp ${fmtId(v, 0)}`;
}

/** Format angka gaya Indonesia (titik ribuan, koma desimal). */
export function fmtId(n: number, desimal = 0): string {
  return n.toLocaleString("id-ID", {
    minimumFractionDigits: desimal,
    maximumFractionDigits: desimal,
  });
}

const NAMA_BULAN: Record<string, string> = {
  jan: "Jan", feb: "Feb", mar: "Mar", apr: "Apr", mei: "Mei", jun: "Jun",
  jul: "Jul", agu: "Agu", sep: "Sep", okt: "Okt", nov: "Nov", des: "Des",
};

export function labelBulan(b: string): string {
  return NAMA_BULAN[b] ?? b;
}

/** "2025-01-28" -> "28 Jan 2025". */
export function tanggalId(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso + "T00:00:00.000Z");
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  });
}
