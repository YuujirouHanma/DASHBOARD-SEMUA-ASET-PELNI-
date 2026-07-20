"use client";
import Link from "next/link";
import { useActionState } from "react";
import { KANTOR_LIST, STATUS_PROSES, BULAN } from "@/lib/constants";
import { labelBulan } from "@/lib/format";
import type { KontrakState } from "@/lib/actions/kontrak-actions";

type Initial = {
  id?: number;
  kantor?: string;
  lokasi?: string;
  subCabang?: string | null;
  namaMitra?: string;
  objek?: string | null;
  luasan?: number | null;
  noKontrak?: string | null;
  nilaiKontrak?: number | null;
  tglMulai?: string | null;
  tglSelesai?: string | null;
  statusProses?: string | null;
};

export function KontrakForm({
  action,
  years,
  tahun,
  initial = {},
  bulanan = {},
  submitLabel,
  cancelHref = "/",
}: {
  action: (prev: KontrakState, fd: FormData) => Promise<KontrakState>;
  years: number[];
  tahun: number;
  initial?: Initial;
  bulanan?: Record<string, number>;
  submitLabel: string;
  cancelHref?: string;
}) {
  const [state, formAction, pending] = useActionState<KontrakState, FormData>(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {initial.id != null && <input type="hidden" name="id" value={initial.id} />}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label="Kantor *">
          <select name="kantor" defaultValue={initial.kantor ?? KANTOR_LIST[0]} className={inp}>
            {KANTOR_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </Field>
        <Field label="Lokasi *">
          <input name="lokasi" required defaultValue={initial.lokasi ?? ""} className={inp} />
        </Field>
        <Field label="Sub-cabang">
          <input name="subCabang" defaultValue={initial.subCabang ?? ""} className={inp} />
        </Field>
      </div>

      <Field label="Nama Mitra *">
        <input name="namaMitra" required defaultValue={initial.namaMitra ?? ""} className={inp} />
      </Field>
      <Field label="Objek / Alamat">
        <input name="objek" defaultValue={initial.objek ?? ""} className={inp} />
      </Field>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label="Luasan (m²)">
          <input type="number" step="1" min="0" name="luasan"
            defaultValue={initial.luasan ?? 0} className={inp} />
        </Field>
        <Field label="No. Kontrak">
          <input name="noKontrak" defaultValue={initial.noKontrak ?? ""} className={inp} />
        </Field>
        <Field label="Nilai Kontrak (Rp)">
          <input type="number" step="1" min="0" name="nilaiKontrak"
            defaultValue={initial.nilaiKontrak ?? 0} className={inp} />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label="Tgl Mulai">
          <input type="date" name="tglMulai" defaultValue={initial.tglMulai ?? ""} className={inp} />
        </Field>
        <Field label="Tgl Selesai">
          <input type="date" name="tglSelesai" defaultValue={initial.tglSelesai ?? ""} className={inp} />
        </Field>
        <Field label="Tahun pembayaran">
          <select name="tahun" defaultValue={tahun} className={inp}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Tahap Proses">
        <select name="statusProses" defaultValue={initial.statusProses ?? ""} className={inp}>
          <option value="">(belum diproses)</option>
          {STATUS_PROSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </Field>

      <div>
        <div className="mb-2 text-sm font-medium">Realisasi per Bulan (Rp)</div>
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {BULAN.map((b) => (
            <label key={b} className="flex flex-col gap-1 text-xs">
              <span className="text-muted">{labelBulan(b)}</span>
              <input type="number" step="1" min="0" name={`b_${b}`}
                defaultValue={bulanan[b] ?? 0} className={inp} />
            </label>
          ))}
        </div>
      </div>

      {state.pesan && (
        <p className={`rounded-lg px-3 py-2 text-sm ${
          state.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
        }`}>
          {state.pesan}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending}
          className="rounded-lg bg-brand px-4 py-2.5 font-medium text-brand-fg transition hover:opacity-90 disabled:opacity-60">
          {pending ? "Menyimpan…" : submitLabel}
        </button>
        <Link href={cancelHref}
          className="rounded-lg border border-border px-4 py-2.5 font-medium transition hover:bg-background">
          Batal
        </Link>
      </div>
    </form>
  );
}

const inp = "rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 w-full";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}
