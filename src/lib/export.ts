// Pembuat file Excel (.xlsx) untuk data kontrak/aset PELNI.
// Server-only: exceljs berat & hanya jalan di runtime Node (route handler).
import "server-only";
import ExcelJS from "exceljs";
import { BULAN, statusBayar } from "./constants";
import { labelBulan } from "./format";
import { cabangDari, subCabangDari } from "./lokasi";
import type { KontrakRow } from "./kontrak";

const NAVY = "FF232C8B"; // biru logo PELNI (ARGB)
const FMT_RP = '#,##0;[Red]-#,##0'; // angka rupiah, minus merah
const FMT_TGL = "dd mmm yyyy";

function isoToDate(iso: string | null): Date | null {
  if (!iso) return null;
  const d = new Date(iso + "T00:00:00.000Z");
  return isNaN(d.getTime()) ? null : d;
}

function styleHeader(row: ExcelJS.Row) {
  row.height = 20;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = { bottom: { style: "thin", color: { argb: "FFCCCCCC" } } };
  });
}

/** Susun workbook 2 sheet: Ringkasan + Data Kontrak. */
export async function buildKontrakWorkbook(
  rows: KontrakRow[],
  tahun: number,
): Promise<ExcelJS.Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Dashboard Aset PELNI";
  wb.created = new Date();

  // ---------- Sheet 1: Ringkasan ----------
  const s1 = wb.addWorksheet("Ringkasan", {
    views: [{ showGridLines: false }],
  });
  s1.columns = [{ width: 32 }, { width: 22 }, { width: 22 }];

  s1.mergeCells("A1:C1");
  const judul = s1.getCell("A1");
  judul.value = `Dashboard Aset Properti PELNI — Tahun ${tahun}`;
  judul.font = { bold: true, size: 15, color: { argb: NAVY } };
  s1.getRow(1).height = 24;

  const totalNilai = rows.reduce((s, r) => s + r.nilaiKontrak, 0);
  const totalRealisasi = rows.reduce((s, r) => s + r.realisasi, 0);
  const segeraHabis = rows.filter((r) => r.statusKontrak === "Segera habis").length;

  s1.addRow([]);
  const kpiHead = s1.addRow(["Ringkasan", "Nilai"]);
  styleHeader(kpiHead);
  const kpiRows: [string, number | string, boolean][] = [
    ["Total Nilai Kontrak", totalNilai, true],
    [`Total Realisasi ${tahun}`, totalRealisasi, true],
    ["Jumlah Kontrak", rows.length, false],
    ["Kontrak Segera Habis (≤3 bln)", segeraHabis, false],
  ];
  for (const [label, val, isRp] of kpiRows) {
    const r = s1.addRow([label, val]);
    if (isRp) r.getCell(2).numFmt = FMT_RP;
  }

  // Nilai kontrak per kantor
  s1.addRow([]);
  const perKantor = new Map<string, number>();
  for (const r of rows) perKantor.set(r.kantor, (perKantor.get(r.kantor) ?? 0) + r.nilaiKontrak);
  const kantorHead = s1.addRow(["Nilai Kontrak per Kantor", "Nilai (Rp)"]);
  styleHeader(kantorHead);
  for (const [kantor, nilai] of perKantor) {
    const r = s1.addRow([kantor, nilai]);
    r.getCell(2).numFmt = FMT_RP;
  }

  // Tren realisasi bulanan
  s1.addRow([]);
  const trenHead = s1.addRow([`Tren Realisasi Bulanan ${tahun}`, "Realisasi (Rp)"]);
  styleHeader(trenHead);
  for (const b of BULAN) {
    const total = rows.reduce((s, r) => s + r.bulanan[b], 0);
    const r = s1.addRow([labelBulan(b), total]);
    r.getCell(2).numFmt = FMT_RP;
  }

  // ---------- Sheet 2: Data Kontrak ----------
  const s2 = wb.addWorksheet("Data Kontrak", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const kolomBulan = BULAN.map((b) => labelBulan(b));
  const headers = [
    "No", "Kantor", "Cabang", "Sub Cabang", "Nama Mitra", "Objek",
    "Luasan (m²)", "No Kontrak", "Tgl Mulai", "Tgl Selesai",
    "Nilai Kontrak (Rp)", `Realisasi ${tahun} (Rp)`,
    ...kolomBulan, `Pembayaran ${tahun}`, "Status Kontrak", "Status Proses",
  ];
  s2.columns = headers.map((h, i) => ({
    header: h,
    width: i === 0 ? 5 : i === 4 || i === 5 ? 34 : i >= 8 && i <= 11 ? 16 : 13,
  }));
  styleHeader(s2.getRow(1));

  rows.forEach((r, i) => {
    const row = s2.addRow([
      i + 1, r.kantor, cabangDari(r) ?? "", subCabangDari(r), r.namaMitra, r.objek ?? "",
      r.luasan ?? "", r.noKontrak ?? "",
      isoToDate(r.mulai), isoToDate(r.selesai),
      r.nilaiKontrak, r.realisasi,
      ...BULAN.map((b) => r.bulanan[b]),
      statusBayar(r.realisasi), r.statusKontrak, r.statusProses,
    ]);
    row.getCell(9).numFmt = FMT_TGL;
    row.getCell(10).numFmt = FMT_TGL;
    // Nilai, Realisasi, + 12 kolom bulan (kolom 11..24)
    for (let c = 11; c <= 24; c++) row.getCell(c).numFmt = FMT_RP;
  });

  // Baris total
  const totalRow = s2.addRow([
    "", "", "", "", `TOTAL (${rows.length} kontrak)`, "", "", "", "", "",
    totalNilai, totalRealisasi,
    ...BULAN.map((b) => rows.reduce((s, r) => s + r.bulanan[b], 0)),
    `${rows.filter((r) => r.realisasi <= 0).length} belum bayar`, "", "",
  ]);
  totalRow.font = { bold: true };
  for (let c = 11; c <= 24; c++) totalRow.getCell(c).numFmt = FMT_RP;

  s2.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };

  return wb.xlsx.writeBuffer();
}
