"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { KANTOR_LIST, STATUS_PROSES, BULAN, type Bulan } from "@/lib/constants";
import { labelBulan, rupiah } from "@/lib/format";
import { punyaCabang } from "@/lib/lokasi";
import { inp, btnUtama, btnKedua, btnKecil } from "@/lib/ui";
import { Pesan, DaftarError, TombolKonfirmasi, Combobox } from "./ui";
import type { KontrakState } from "@/lib/actions/kontrak-actions";

type Bulanan = Record<Bulan, number>;
type PembayaranTahun = Record<number, Bulanan>;
export type DaftarLokasi = {
  cabang: string[];
  subCabang: Record<string, string[]>;
  semuaSubCabang: string[];
};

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

function bulananKosong(): Bulanan {
  return Object.fromEntries(BULAN.map((b) => [b, 0])) as Bulanan;
}

function totalBulanan(b: Bulanan): number {
  return BULAN.reduce((s, k) => s + (b[k] ?? 0), 0);
}

/** Tahun-tahun yang tersentuh masa kontrak. */
function tahunRentang(mulai: string, selesai: string): number[] {
  const a = mulai ? Number(mulai.slice(0, 4)) : NaN;
  const b = selesai ? Number(selesai.slice(0, 4)) : NaN;
  if (!Number.isInteger(a) || !Number.isInteger(b) || b < a) return [];
  const out: number[] = [];
  for (let y = a; y <= b; y++) out.push(y);
  return out;
}

const SEMUA_BULAN = BULAN.map((_, i) => i);

/**
 * Bulan (indeks 0–11) yang benar-benar masuk masa kontrak pada tahun tsb.
 * Kontrak mulai Juli 2026 -> tahun 2026 hanya 6 bulan, jadi pembagian rata
 * memakai 6 bulan, bukan 12. Kosong = tahun itu di luar masa kontrak.
 */
function bulanAktif(tahun: number, mulai: string, selesai: string): number[] {
  const thMulai = mulai ? Number(mulai.slice(0, 4)) : null;
  const thSelesai = selesai ? Number(selesai.slice(0, 4)) : null;
  if (thMulai !== null && tahun < thMulai) return [];
  if (thSelesai !== null && tahun > thSelesai) return [];
  const dari = thMulai === tahun ? Number(mulai.slice(5, 7)) - 1 : 0;
  const sampai = thSelesai === tahun ? Number(selesai.slice(5, 7)) - 1 : 11;
  if (!(dari >= 0 && sampai <= 11 && dari <= sampai)) return SEMUA_BULAN;
  return Array.from({ length: sampai - dari + 1 }, (_, i) => dari + i);
}

/** Bulan yang dipakai saat membagi rata. Tahun di luar masa kontrak tetap harus
 *  bisa diisi (mis. pembayaran menyusul di tahun berikutnya), jadi jatuh ke 12 bulan. */
function bulanPembagi(aktif: number[]): number[] {
  return aktif.length ? aktif : SEMUA_BULAN;
}

/** Bagi total setahun ke bulan-bulan aktif; sisa pembagian ditaruh di bulan terakhir
 *  supaya jumlahnya persis sama dengan yang diketik (tidak ada rupiah yang hilang). */
function bagiRata(total: number, idx: number[]): Bulanan {
  const out = bulananKosong();
  if (total <= 0 || !idx.length) return out;
  const per = Math.floor(total / idx.length);
  for (const i of idx) out[BULAN[i]] = per;
  out[BULAN[idx[idx.length - 1]]] += total - per * idx.length;
  return out;
}

export function KontrakForm({
  action,
  years,
  tahunDefault,
  daftarLokasi = { cabang: [], subCabang: {}, semuaSubCabang: [] },
  initial = {},
  pembayaran = {},
  submitLabel,
  cancelHref = "/",
}: {
  action: (prev: KontrakState, fd: FormData) => Promise<KontrakState>;
  years: number[];
  tahunDefault: number;
  daftarLokasi?: DaftarLokasi;
  initial?: Initial;
  pembayaran?: PembayaranTahun;
  submitLabel: string;
  cancelHref?: string;
}) {
  const [state, formAction, pending] = useActionState<KontrakState, FormData>(action, {});

  const [kantor, setKantor] = useState(initial.kantor ?? KANTOR_LIST[0]);
  const [lokasi, setLokasi] = useState(initial.lokasi ?? "");
  const [subCabang, setSubCabang] = useState(initial.subCabang ?? "");
  const [mulai, setMulai] = useState(initial.tglMulai ?? "");
  const [selesai, setSelesai] = useState(initial.tglSelesai ?? "");

  // Tahun yang ditampilkan = tahun yang sudah punya data ∪ rentang masa kontrak.
  const [tahunTampil, setTahunTampil] = useState<number[]>(() => {
    const dariData = Object.keys(pembayaran).map(Number).filter(Number.isInteger);
    const dariTanggal = tahunRentang(initial.tglMulai ?? "", initial.tglSelesai ?? "");
    const gabung = [...dariData, ...dariTanggal];
    return gabung.length
      ? Array.from(new Set(gabung)).sort((a, b) => a - b)
      : [tahunDefault];
  });
  const [nilai, setNilai] = useState<PembayaranTahun>(() => {
    const awal: PembayaranTahun = {};
    for (const [t, b] of Object.entries(pembayaran)) awal[Number(t)] = { ...bulananKosong(), ...b };
    return awal;
  });
  const [rinci, setRinci] = useState<Record<number, boolean>>({});
  const [tahunBaru, setTahunBaru] = useState<number>(tahunDefault);

  const adalahCabang = punyaCabang(kantor);
  // Saran cabang hanya relevan untuk kantor CABANG; PUSAT/KEMAYORAN memakai
  // nama tempat (GAJAH MADA, SINGAPURA, KEMAYORAN).
  const saranLokasi = adalahCabang
    ? daftarLokasi.cabang
    : (daftarLokasi.subCabang[kantor] ?? []);
  // Sub cabang dipersempit ke cabang yang sedang dipilih bila ada.
  const saranSub = daftarLokasi.subCabang[adalahCabang ? lokasi : kantor]
    ?? daftarLokasi.semuaSubCabang;

  // Ganti tanggal -> tahun baru dalam rentang ikut ditambahkan (tidak pernah menghapus
  // tahun yang sudah terisi, supaya data lama tidak hilang tanpa sengaja).
  function gantiTanggal(m: string, s: string) {
    setMulai(m);
    setSelesai(s);
    const rentang = tahunRentang(m, s);
    if (rentang.length) {
      setTahunTampil((prev) => Array.from(new Set([...prev, ...rentang])).sort((a, b) => a - b));
    }
  }

  function setBulan(tahun: number, bulan: Bulan, angka: number) {
    setNilai((prev) => ({
      ...prev,
      [tahun]: { ...(prev[tahun] ?? bulananKosong()), [bulan]: Math.max(0, angka) },
    }));
  }

  function isiSetahun(tahun: number, total: number) {
    const idx = bulanPembagi(bulanAktif(tahun, mulai, selesai));
    setNilai((prev) => ({ ...prev, [tahun]: bagiRata(total, idx) }));
  }

  function tambahTahun() {
    if (tahunTampil.includes(tahunBaru)) return;
    setTahunTampil((prev) => [...prev, tahunBaru].sort((a, b) => a - b));
  }

  function hapusTahun(tahun: number) {
    setTahunTampil((prev) => prev.filter((t) => t !== tahun));
    setNilai((prev) => {
      const next = { ...prev };
      delete next[tahun];
      return next;
    });
  }

  const totalSemua = tahunTampil.reduce((s, t) => s + totalBulanan(nilai[t] ?? bulananKosong()), 0);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {initial.id != null && <input type="hidden" name="id" value={initial.id} />}

      <div className="rounded-xl border border-border p-4">
        <div className="mb-1 font-medium">Lokasi Aset</div>
        <p className="mb-4 text-xs text-muted">
          <b>Cabang</b> = unit yang mengelola aset (mis. AMBON, KUPANG).{" "}
          <b>Sub Cabang</b> = tempat aset berada (mis. BANDA NEIRA, KALABAHI).
          Keduanya sering sama, dan itu wajar. PUSAT &amp; KEMAYORAN tidak punya cabang,
          jadi cukup isi nama tempatnya.
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label="Kantor *">
            <select
              name="kantor"
              value={kantor}
              onChange={(e) => { setKantor(e.target.value); setLokasi(""); setSubCabang(""); }}
              className={inp}
            >
              {KANTOR_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </Field>
          <Field label={adalahCabang ? "Cabang *" : "Lokasi *"}>
            <Combobox
              name="lokasi"
              value={lokasi}
              onChange={setLokasi}
              options={saranLokasi}
              required
              placeholder={adalahCabang ? "Ketik/pilih cabang, mis. AMBON" : "mis. GAJAH MADA"}
              labelBaru={
                adalahCabang
                  ? "cabang baru akan dibuat. Pastikan ejaannya benar."
                  : "lokasi baru akan dibuat. Pastikan ejaannya benar."
              }
            />
          </Field>
          <Field label="Sub Cabang">
            <Combobox
              name="subCabang"
              value={subCabang}
              onChange={setSubCabang}
              options={saranSub}
              placeholder={adalahCabang ? "mis. BANDA NEIRA" : "kosongkan = sama dengan lokasi"}
              labelBaru="sub cabang baru akan dibuat. Pastikan ejaannya benar."
            />
          </Field>
        </div>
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
          <input type="date" name="tglMulai" value={mulai}
            onChange={(e) => gantiTanggal(e.target.value, selesai)} className={inp} />
        </Field>
        <Field label="Tgl Selesai">
          {/* min= mencegah tanggal mundur sejak di browser; server tetap memvalidasi ulang. */}
          <input type="date" name="tglSelesai" value={selesai} min={mulai || undefined}
            onChange={(e) => gantiTanggal(mulai, e.target.value)} className={inp} />
        </Field>
        <Field label="Tahap Proses">
          <select name="statusProses" defaultValue={initial.statusProses ?? ""} className={inp}>
            <option value="">(belum diproses)</option>
            {STATUS_PROSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <span className="text-xs text-muted">
            Tahapan administrasi kontrak, urut dari Penawaran sampai Penagihan.
          </span>
        </Field>
      </div>

      {/* ---------- Realisasi per tahun ---------- */}
      <div className="rounded-xl border border-border p-4">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="font-medium">Realisasi per Tahun</div>
          <div className="text-sm text-muted">
            Total semua tahun: <b className="text-foreground">{rupiah(totalSemua)}</b>
          </div>
        </div>
        <p className="mb-4 text-xs text-muted">
          Isi <b>Total Setahun</b> — nilainya otomatis dibagi rata ke bulan yang masuk masa
          kontrak. Tiap tahun berdiri sendiri, jadi kenaikan harga saat perpanjangan bisa
          diisi berbeda. Tahun yang belum dibayar cukup dibiarkan kosong.
        </p>

        <div className="flex flex-col gap-3">
          {tahunTampil.map((t) => {
            const bulanan = nilai[t] ?? bulananKosong();
            const aktif = bulanAktif(t, mulai, selesai);
            const pembagi = bulanPembagi(aktif);
            const total = totalBulanan(bulanan);
            const terbuka = !!rinci[t];
            // Bulan yang benar-benar ada nilainya — supaya pembayaran di bulan
            // tertentu saja (mis. lunas di Jan–Mar) terlihat tanpa membuka rincian.
            const terisi = SEMUA_BULAN.filter((i) => (bulanan[BULAN[i]] ?? 0) > 0);
            return (
              <div key={t} className="rounded-lg border border-border bg-background p-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="text-sm font-semibold">{t}</div>
                  <label className="flex min-w-45 flex-1 flex-col gap-1 text-xs">
                    <span className="text-muted">
                      Total Setahun (Rp) — dibagi {pembagi.length} bulan
                      {pembagi.length < 12 &&
                        ` (${labelBulan(BULAN[pembagi[0]])}–${labelBulan(BULAN[pembagi[pembagi.length - 1]])})`}
                    </span>
                    <input
                      type="number" step="1" min="0" value={total}
                      onChange={(e) => isiSetahun(t, Math.max(0, Number(e.target.value) || 0))}
                      className={inp}
                    />
                  </label>
                  <button type="button" onClick={() => setRinci((p) => ({ ...p, [t]: !terbuka }))}
                    className={btnKecil}>
                    {terbuka ? "Tutup rincian" : "Rinci per bulan"}
                  </button>
                  <TombolKonfirmasi
                    label="Hapus tahun"
                    konfirmasi={
                      total > 0
                        ? `Hapus ${t}? Realisasi ${rupiah(total)} ikut hilang.`
                        : `Hapus tahun ${t}?`
                    }
                    labelYa="Ya, hapus"
                    onConfirm={() => hapusTahun(t)}
                  />
                </div>

                {terbuka ? (
                  <div className="mt-3 grid grid-cols-3 gap-2 md:grid-cols-6">
                    {BULAN.map((b, i) => (
                      <label key={b} className="flex flex-col gap-1 text-xs">
                        <span className={aktif.includes(i) ? "text-muted" : "text-muted/50"}>
                          {labelBulan(b)}{aktif.includes(i) ? "" : " ·"}
                        </span>
                        <input
                          type="number" step="1" min="0" name={`p_${t}_${b}`}
                          value={bulanan[b] ?? 0}
                          onChange={(e) => setBulan(t, b, Number(e.target.value) || 0)}
                          className={inp}
                        />
                      </label>
                    ))}
                  </div>
                ) : (
                  <>
                    {terisi.length > 0 && terisi.length < 12 && (
                      <p className="mt-2 text-xs text-muted">
                        Terisi di: <b className="text-foreground">
                          {terisi.map((i) => labelBulan(BULAN[i])).join(", ")}
                        </b>
                      </p>
                    )}
                    {BULAN.map((b) => (
                      <input key={b} type="hidden" name={`p_${t}_${b}`} value={bulanan[b] ?? 0} />
                    ))}
                  </>
                )}
              </div>
            );
          })}

          {tahunTampil.length === 0 && (
            <p className="text-sm text-muted">
              Belum ada tahun. Isi tanggal kontrak, atau tambahkan tahun di bawah.
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-muted">Tambah tahun</span>
            <select value={tahunBaru} onChange={(e) => setTahunBaru(Number(e.target.value))}
              className={inp}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <button type="button" onClick={tambahTahun}
            className={btnKecil}>
            + Tambah
          </button>
        </div>
      </div>

      <DaftarError pesan={state.errors ?? []} />
      {state.pesan && <Pesan ok={state.ok}>{state.pesan}</Pesan>}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={btnUtama}>
          {pending ? "Menyimpan…" : submitLabel}
        </button>
        <Link href={cancelHref} className={btnKedua}>Batal</Link>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}
