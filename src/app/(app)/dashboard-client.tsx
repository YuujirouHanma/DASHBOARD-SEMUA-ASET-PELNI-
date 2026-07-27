"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import type { KontrakRow } from "@/lib/kontrak";
import { BULAN, KANTOR_LIST, STATUS_BAYAR, statusBayar } from "@/lib/constants";
import { cabangDari, subCabangDari, punyaCabang } from "@/lib/lokasi";
import { rupiah, fmtId, labelBulan, tanggalId } from "@/lib/format";
import { MitraSearch } from "./mitra-search";
import { btnKecil } from "@/lib/ui";

// Kombinasi biru logo PELNI (navy → biru sedang → biru muda).
const WARNA_KANTOR: Record<string, string> = {
  PUSAT: "#232c8b",
  KEMAYORAN: "#3d62c0",
  CABANG: "#6ba4de",
};

export type FilterAwal = {
  mitra: string[]; kantor: string; cabang: string;
  subCabang: string; status: string; bayar: string;
};

export function DashboardClient({
  rows,
  years,
  tahun,
  awal,
}: {
  rows: KontrakRow[];
  years: number[];
  tahun: number;
  awal: FilterAwal;
}) {
  const router = useRouter();
  const [mitra, setMitra] = useState<string[]>(awal.mitra);
  const [kantor, setKantor] = useState<string>(awal.kantor);
  const [cabang, setCabang] = useState<string>(awal.cabang);
  const [subCabangFilter, setSubCabangFilter] = useState<string>(awal.subCabang);
  const [status, setStatus] = useState<string>(awal.status);
  const [bayar, setBayar] = useState<string>(awal.bayar);

  // PUSAT & KEMAYORAN tidak punya cabang — filternya disembunyikan.
  const tampilkanCabang = punyaCabang(kantor);

  const mitraOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.namaMitra))).sort(),
    [rows],
  );
  const cabangOptions = useMemo(
    () => Array.from(new Set(rows.map(cabangDari).filter((c): c is string => !!c))).sort(),
    [rows],
  );
  // Pilihan lokasi ikut menyesuaikan kantor & cabang yang sedang dipilih,
  // supaya tidak ada kombinasi filter yang mustahil (hasil 0 data).
  const subCabangOptions = useMemo(() => {
    const src = rows.filter((r) => {
      if (kantor && r.kantor !== kantor) return false;
      if (cabang && cabangDari(r) !== cabang) return false;
      return true;
    });
    return Array.from(new Set(src.map(subCabangDari))).sort();
  }, [rows, kantor, cabang]);
  const statusOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.statusKontrak))).sort(),
    [rows],
  );

  // Ganti filter induk -> filter turunannya direset agar tidak tertinggal nilai lama.
  function gantiKantor(v: string) {
    setKantor(v);
    setCabang("");
    setSubCabangFilter("");
  }
  function gantiCabang(v: string) {
    setCabang(v);
    setSubCabangFilter("");
  }

  const df = useMemo(() => {
    return rows.filter((r) => {
      if (mitra.length && !mitra.includes(r.namaMitra)) return false;
      if (kantor && r.kantor !== kantor) return false;
      if (cabang && cabangDari(r) !== cabang) return false;
      if (subCabangFilter && subCabangDari(r) !== subCabangFilter) return false;
      if (status && r.statusKontrak !== status) return false;
      if (bayar && statusBayar(r.realisasi) !== bayar) return false;
      return true;
    });
  }, [rows, mitra, kantor, cabang, subCabangFilter, status, bayar]);

  const totalNilai = df.reduce((s, r) => s + r.nilaiKontrak, 0);
  const totalRealisasi = df.reduce((s, r) => s + r.realisasi, 0);
  const segeraHabis = df.filter((r) => r.statusKontrak === "Segera habis").length;
  const belumBayar = df.filter((r) => r.realisasi <= 0).length;

  // Kontrak lewat masa berlaku > 3 bulan
  const overdue = useMemo(() => {
    const batas = new Date();
    batas.setMonth(batas.getMonth() - 3);
    return rows
      .filter((r) => r.selesai && new Date(r.selesai) < batas)
      .sort((a, b) => (a.selesai! < b.selesai! ? -1 : 1));
  }, [rows]);

  const perKantor = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of df) m.set(r.kantor, (m.get(r.kantor) ?? 0) + r.nilaiKontrak);
    return [...m.entries()].map(([kantor, nilai]) => ({ kantor, nilai }));
  }, [df]);

  const tren = useMemo(
    () =>
      BULAN.map((b) => ({
        bulan: labelBulan(b),
        pendapatan: df.reduce((s, r) => s + r.bulanan[b], 0),
      })),
    [df],
  );

  // Satu sumber untuk URL unduhan Excel maupun alamat halaman.
  const query = useMemo(() => {
    const p = new URLSearchParams();
    p.set("tahun", String(tahun));
    if (kantor) p.set("kantor", kantor);
    if (cabang) p.set("cabang", cabang);
    if (subCabangFilter) p.set("subCabang", subCabangFilter);
    if (status) p.set("status", status);
    if (bayar) p.set("bayar", bayar);
    for (const m of mitra) p.append("mitra", m);
    return p.toString();
  }, [tahun, kantor, cabang, subCabangFilter, status, bayar, mitra]);

  const exportUrl = `/api/export?${query}`;
  const adaFilter = !!(kantor || cabang || subCabangFilter || status || bayar || mitra.length);

  // Alamat halaman ikut berubah tanpa memuat ulang, supaya bisa di-bookmark,
  // dibagikan, dan tombol Back browser tetap berfungsi (Heuristic #7).
  useEffect(() => {
    window.history.replaceState(null, "", `/?${query}`);
  }, [query]);

  function resetFilter() {
    setMitra([]);
    setKantor("");
    setCabang("");
    setSubCabangFilter("");
    setStatus("");
    setBayar("");
  }

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Dashboard Aset Properti</h1>
        <div className="flex items-center gap-3">
          <a
            href={exportUrl}
            className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-brand-fg transition hover:opacity-90"
          >
            ⬇️ Download Excel
          </a>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted">Tahun</span>
            <select
              value={tahun}
              onChange={(e) => router.push(`/?tahun=${e.target.value}`)}
              className="rounded-lg border border-border bg-surface px-3 py-1.5"
            >
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {overdue.length > 0 && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          ⏰ <b>{overdue.length} kontrak</b> sudah lewat masa berlaku <b>&gt; 3 bulan</b> dan
          belum diperbarui — perlu segera ditindaklanjuti.
        </div>
      )}

      {/* Filter — bertingkat: Kantor -> Cabang -> Sub Cabang */}
      <div
        className={`mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 ${
          tampilkanCabang ? "xl:grid-cols-6" : "xl:grid-cols-5"
        }`}
      >
        <div className="md:col-span-1">
          <MitraSearch options={mitraOptions} selected={mitra} onChange={setMitra} />
        </div>
        <Select label="Kantor" value={kantor} onChange={gantiKantor} options={[...KANTOR_LIST]} />
        {tampilkanCabang && (
          <Select label="Cabang" value={cabang} onChange={gantiCabang} options={cabangOptions} />
        )}
        <Select
          label="Sub Cabang"
          value={subCabangFilter}
          onChange={setSubCabangFilter}
          options={subCabangOptions}
        />
        <Select label="Status Kontrak" value={status} onChange={setStatus} options={statusOptions} />
        <Select label="Pembayaran" value={bayar} onChange={setBayar} options={[...STATUS_BAYAR]} />
      </div>

      {adaFilter && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">
            Filter aktif — menampilkan {fmtId(df.length)} dari {fmtId(rows.length)} kontrak
          </span>
          <button type="button" onClick={resetFilter} className={btnKecil}>
            ✕ Reset filter
          </button>
        </div>
      )}

      {/* KPI */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Kpi label="Total Nilai Kontrak" value={rupiah(totalNilai)} />
        <Kpi label={`Realisasi ${tahun}`} value={rupiah(totalRealisasi)} />
        <Kpi label="Jumlah Kontrak" value={fmtId(df.length)} />
        <Kpi label={`⭕ Belum Bayar ${tahun}`} value={fmtId(belumBayar)} hint={`Belum ada realisasi tercatat di tahun ${tahun}`} />
        <Kpi label="⚠️ Segera Habis" value={fmtId(segeraHabis)} hint="Kontrak berakhir dalam 3 bulan ke depan" />
      </div>

      {df.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center text-muted">
          Tidak ada data yang cocok dengan filter/pencarian.
        </div>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card title="Nilai Kontrak per Kantor">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={perKantor} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tickFormatter={(v) => rupiah(Number(v))} fontSize={11} />
                  <YAxis type="category" dataKey="kantor" width={80} fontSize={12} />
                  <Tooltip formatter={(v) => rupiah(Number(v))} />
                  <Bar dataKey="nilai" radius={[0, 4, 4, 0]}>
                    {perKantor.map((d) => (
                      <Cell key={d.kantor} fill={WARNA_KANTOR[d.kantor] ?? "#232c8b"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card title={`Tren Realisasi Bulanan ${tahun}`}>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={tren} margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="bulan" fontSize={11} />
                  <YAxis tickFormatter={(v) => rupiah(Number(v))} fontSize={11} width={70} />
                  <Tooltip formatter={(v) => rupiah(Number(v))} />
                  <Line type="monotone" dataKey="pendapatan" stroke="#232c8b" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </div>

          <Card title="Data Kontrak">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted">
                    <Th>Kantor</Th><Th>Cabang</Th><Th>Sub Cabang</Th><Th>Mitra</Th>
                    <Th className="text-right">Nilai</Th>
                    <Th className="text-right">Realisasi</Th>
                    <Th>Bayar</Th><Th>Berakhir</Th><Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {df.map((r) => (
                    <tr key={r.id} className="border-b border-border/60 hover:bg-background">
                      <Td>{r.kantor}</Td>
                      <Td>{cabangDari(r) ?? <span className="text-muted">—</span>}</Td>
                      <Td>{subCabangDari(r)}</Td>
                      <Td className="max-w-xs truncate">{r.namaMitra}</Td>
                      <Td className="text-right">{rupiah(r.nilaiKontrak)}</Td>
                      <Td className="text-right">{rupiah(r.realisasi)}</Td>
                      <Td><BayarBadge realisasi={r.realisasi} /></Td>
                      <Td>{tanggalId(r.selesai)}</Td>
                      <Td><StatusBadge status={r.statusKontrak} /></Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4" title={hint}>
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
      {hint && <div className="mt-1 text-[11px] leading-snug text-muted">{hint}</div>}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <h2 className="mb-3 font-medium">{title}</h2>
      {children}
    </div>
  );
}

function Select({
  label, value, onChange, options,
}: {
  label: string; value: string; onChange: (v: string) => void; options: string[];
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-border bg-surface px-3 py-2"
      >
        <option value="">Semua</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-3 py-2 font-medium ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-2 ${className}`}>{children}</td>;
}

function BayarBadge({ realisasi }: { realisasi: number }) {
  const sudah = statusBayar(realisasi) === "Sudah bayar";
  return (
    <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${
      sudah ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
    }`}>
      {sudah ? "✅ Sudah" : "⭕ Belum"}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const warna: Record<string, string> = {
    "Aman": "bg-green-100 text-green-700",
    "Segera habis": "bg-amber-100 text-amber-700",
    "Sudah habis": "bg-red-100 text-red-700",
    "Tidak ada tanggal": "bg-gray-100 text-gray-600",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs ${warna[status] ?? "bg-gray-100"}`}>
      {status}
    </span>
  );
}
