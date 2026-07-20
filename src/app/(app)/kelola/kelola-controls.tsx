"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteKontrakAction } from "@/lib/actions/kontrak-actions";

type Opsi = { id: number; label: string };

export function KelolaPicker({
  years, tahun, options, selectedId,
}: {
  years: number[]; tahun: number; options: Opsi[]; selectedId?: number;
}) {
  const router = useRouter();
  const nav = (t: number, id?: number) =>
    router.push(`/kelola?tahun=${t}${id ? `&id=${id}` : ""}`);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted">Tahun</span>
        <select value={tahun} onChange={(e) => nav(Number(e.target.value))}
          className="rounded-lg border border-border bg-surface px-3 py-2">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm md:col-span-2">
        <span className="text-muted">Pilih kontrak</span>
        <select value={selectedId ?? ""} onChange={(e) => nav(tahun, Number(e.target.value))}
          className="rounded-lg border border-border bg-surface px-3 py-2">
          <option value="" disabled>— pilih —</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>
    </div>
  );
}

export function DeleteButton({ id }: { id: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState<string>("");

  function hapus() {
    if (!confirm("Hapus kontrak ini? (soft delete — data masih tersimpan di DB)")) return;
    start(async () => {
      const res = await deleteKontrakAction(id);
      setPesan(res.pesan ?? "");
      if (res.ok) router.push("/kelola");
    });
  }

  return (
    <div>
      <button type="button" onClick={hapus} disabled={pending}
        className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-60">
        {pending ? "Menghapus…" : "🗑️ Hapus kontrak terpilih"}
      </button>
      {pesan && <p className="mt-2 text-sm text-muted">{pesan}</p>}
    </div>
  );
}
