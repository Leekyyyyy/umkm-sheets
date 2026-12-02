// Builds one .xlsx per product into dist/<slug>.xlsx. Open in Google Sheets (File > Import) or Excel.
// Formulas only (no macros/scripts) so it works in the Sheets phone app.
import ExcelJS from 'exceljs';
import { mkdirSync } from 'node:fs';
import { products } from '../products/catalog.mjs';

const ROWS = 1000; // Transaksi rows 2..1001
const LAST = ROWS + 1;
const RP = '"Rp"#,##0';
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HEAD = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E7D32' } } };
const INPUT = { fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF8E1' } } };

function header(ws, cells) {
  ws.addRow(cells).eachCell((c) => Object.assign(c, { font: HEAD.font, fill: HEAD.fill }));
}

export async function buildWorkbook(p, sample = []) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'UMKM Sheets';

  // 1. Cara Pakai
  const help = wb.addWorksheet('Cara Pakai');
  help.getColumn(1).width = 100;
  [
    [p.name, { bold: true, size: 16 }],
    ['Cara pakai (5 menit):', { bold: true }],
    ['1. Buka tab "Transaksi". Setiap ada uang masuk atau keluar, isi 1 baris: Tanggal, Jenis, Kategori, Keterangan, Jumlah.'],
    ['2. Jenis dan Kategori dipilih dari daftar (ketuk sel, pilih). Kategori bisa diubah di tab "Kategori".'],
    ['3. Tab "Ringkasan" otomatis menghitung pemasukan, pengeluaran, dan laba setiap bulan. Ganti tahun di sel B1 kalau perlu.'],
    ['4. Tab "Per Kategori" menunjukkan ke mana uang paling banyak masuk dan keluar dalam setahun.'],
    [`5. Tab "${p.hpp.title}" membantu menentukan harga jual supaya tidak rugi. Isi hanya sel berwarna kuning.`],
    ['Tips:', { bold: true }],
    ['• Jangan mengetik di sel abu-abu/hijau atau sel berisi rumus — semua angka di sana dihitung otomatis.'],
    ['• Di HP: pakai aplikasi Google Sheets. Di laptop: Google Sheets atau Excel.'],
    ['• Catat setiap hari, walau cuma 1 menit. Ringkasan baru akurat kalau semua transaksi dicatat.'],
    ['• Uang pribadi dan uang usaha sebaiknya dipisah. Ambil gaji untuk diri sendiri sebagai "Pengeluaran lain" dengan keterangan "Gaji pemilik".'],
    ['Template ini alat bantu pencatatan, bukan nasihat pajak/keuangan resmi.', { italic: true }],
  ].forEach(([t, f]) => { const r = help.addRow([t]); if (f) r.getCell(1).font = f; r.getCell(1).alignment = { wrapText: true }; });

  // 2. Transaksi
  const tx = wb.addWorksheet('Transaksi', { views: [{ state: 'frozen', ySplit: 1 }] });
  header(tx, ['Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Jumlah (Rp)']);
  [14, 14, 30, 36, 16].forEach((w, i) => (tx.getColumn(i + 1).width = w));
  tx.getColumn(1).numFmt = 'dd/mm/yyyy';
  tx.getColumn(5).numFmt = RP;
  sample.forEach((s) => tx.addRow([s.date, s.jenis, s.kategori, s.ket ?? '', s.jumlah]));
  for (let r = 2; r <= LAST; r++) {
    tx.getCell(`A${r}`).dataValidation = { type: 'date', operator: 'greaterThan', allowBlank: true, formulae: [new Date(2000, 0, 1)], showErrorMessage: true, error: 'Isi tanggal, contoh 05/01/2027' };
    tx.getCell(`B${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Pemasukan,Pengeluaran"'] };
    tx.getCell(`C${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['Kategori!$A$2:$A$41'] };
    tx.getCell(`E${r}`).dataValidation = { type: 'decimal', operator: 'greaterThanOrEqual', allowBlank: true, formulae: [0], showErrorMessage: true, error: 'Isi angka tanpa titik, contoh 25000' };
  }

  // 3. Kategori (editable, up to 40)
  const kat = wb.addWorksheet('Kategori');
  header(kat, ['Kategori', 'Jenis']);
  kat.getColumn(1).width = 32; kat.getColumn(2).width = 14;
  p.income.forEach((k) => kat.addRow([k, 'Pemasukan']));
  p.expense.forEach((k) => kat.addRow([k, 'Pengeluaran']));
  for (let r = 2; r <= 41; r++) kat.getCell(`B${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Pemasukan,Pengeluaran"'] };

  // 4. Ringkasan bulanan
  const sum = wb.addWorksheet('Ringkasan');
  sum.getCell('A1').value = 'Tahun';
  sum.getCell('B1').value = { formula: 'YEAR(TODAY())' };
  Object.assign(sum.getCell('B1'), INPUT);
  sum.getCell('C1').value = '← ganti tahun di sini kalau perlu';
  sum.addRow([]);
  header(sum, ['Bulan', 'Pemasukan', 'Pengeluaran', 'Laba', 'Margin', 'Grafik laba']);
  [12, 16, 16, 16, 10, 24].forEach((w, i) => (sum.getColumn(i + 1).width = w));
  const T = `Transaksi!$A$2:$A$${LAST}`, J = `Transaksi!$B$2:$B$${LAST}`, K = `Transaksi!$C$2:$C$${LAST}`, E = `Transaksi!$E$2:$E$${LAST}`;
  const sumifs = (jenis, m) => `SUMIFS(${E},${J},"${jenis}",${T},">="&DATE($B$1,${m},1),${T},"<"&DATE($B$1,${m + 1},1))`;
  BULAN.forEach((b, i) => {
    const r = i + 4, m = i + 1;
    sum.addRow([b,
      { formula: sumifs('Pemasukan', m) },
      { formula: sumifs('Pengeluaran', m) },
      { formula: `B${r}-C${r}` },
      { formula: `IF(B${r}=0,"",D${r}/B${r})` },
      { formula: `REPT("█",ROUND(MAX(D${r},0)/MAX(MAX($D$4:$D$15),1)*20,0))` }]);
  });
  const tr = sum.addRow(['TOTAL', { formula: 'SUM(B4:B15)' }, { formula: 'SUM(C4:C15)' }, { formula: 'B16-C16' }, { formula: 'IF(B16=0,"",D16/B16)' }]);
  tr.font = { bold: true };
  ['B', 'C', 'D'].forEach((c) => (sum.getColumn(c).numFmt = RP));
  sum.getColumn('E').numFmt = '0%';
  sum.getColumn('F').font = { color: { argb: 'FF2E7D32' } };

  // 5. Per Kategori (yearly)
  const pk = wb.addWorksheet('Per Kategori');
  pk.getCell('A1').value = { formula: '"Tahun "&Ringkasan!B1' };
  pk.getCell('A1').font = { bold: true };
  pk.addRow([]);
  header(pk, ['Kategori', 'Jenis', 'Total setahun', '% dari jenisnya']);
  [32, 14, 18, 16].forEach((w, i) => (pk.getColumn(i + 1).width = w));
  for (let i = 0; i < 40; i++) {
    const r = i + 4, k = i + 2;
    pk.addRow([
      { formula: `IF(Kategori!A${k}="","",Kategori!A${k})` },
      { formula: `IF(Kategori!A${k}="","",Kategori!B${k})` },
      { formula: `IF(A${r}="","",SUMIFS(${E},${K},A${r},${J},B${r},${T},">="&DATE(Ringkasan!$B$1,1,1),${T},"<"&DATE(Ringkasan!$B$1+1,1,1)))` },
      { formula: `IF(A${r}="","",IF(SUMIFS($C$4:$C$43,$B$4:$B$43,B${r})=0,0,C${r}/SUMIFS($C$4:$C$43,$B$4:$B$43,B${r})))` },
    ]);
  }
  pk.getColumn('C').numFmt = RP;
  pk.getColumn('D').numFmt = '0%';

  // 6. HPP / harga jual
  const h = wb.addWorksheet(p.hpp.title.slice(0, 31));
  [40, 18, 14, 18, 18].forEach((w, i) => (h.getColumn(i + 1).width = w));
  if (p.hpp.unit === 'barang') {
    // per item: harga beli -> harga jual saran
    header(h, ['Barang', 'Harga beli /unit', 'Margin', 'Harga jual saran', 'Untung /unit']);
    for (let i = 0; i < 30; i++) {
      const r = i + 2, it = p.hpp.items[i];
      const row = h.addRow([it?.[0] ?? '', it?.[1] ?? null, it ? p.hpp.marginDefault : null,
        { formula: `IF(B${r}="","",CEILING(B${r}/(1-C${r}),500))` },
        { formula: `IF(B${r}="","",D${r}-B${r})` }]);
      [1, 2, 3].forEach((c) => Object.assign(row.getCell(c), INPUT));
    }
    h.getColumn('C').numFmt = '0%';
    ['B', 'D', 'E'].forEach((c) => (h.getColumn(c).numFmt = RP));
    h.addRow([]);
    h.addRow(['Margin = persen untung dari harga jual. Harga dibulatkan ke atas ke Rp500 terdekat.']).getCell(1).font = { italic: true };
  } else {
    // summed cost per unit -> price + volume needed for target
    header(h, [`Komponen biaya per ${p.hpp.unit}`, 'Biaya (Rp)']);
    const n = 15;
    for (let i = 0; i < n; i++) {
      const it = p.hpp.items[i];
      const row = h.addRow([it?.[0] ?? '', it?.[1] ?? null]);
      [1, 2].forEach((c) => Object.assign(row.getCell(c), INPUT));
    }
    // items rows 2..16; results rows 17..24 (test-templates.mjs checks B17, B19, B23)
    const rows = [
      [`HPP per ${p.hpp.unit}`, { formula: 'SUM(B2:B16)' }], // 17
      ['Margin yang diinginkan', p.hpp.marginDefault], // 18
      [`Harga jual saran per ${p.hpp.unit}`, { formula: 'CEILING(B17/(1-B18),500)' }], // 19
      [`Untung per ${p.hpp.unit}`, { formula: 'B19-B17' }], // 20
      ['Biaya tetap per bulan (sewa, gaji, dll)', 1500000], // 21
      ['Target laba bersih per bulan', 3000000], // 22
      [`${p.hpp.unit} yang harus terjual per bulan`, { formula: 'IF(B20<=0,"",ROUNDUP((B21+B22)/B20,0))' }], // 23
      [`${p.hpp.unit} per hari (26 hari kerja)`, { formula: 'IF(B23="","",ROUNDUP(B23/26,0))' }], // 24
    ];
    rows.forEach(([label, v]) => (h.addRow([label, v]).font = { bold: true }));
    ['B18', 'B21', 'B22'].forEach((a) => Object.assign(h.getCell(a), INPUT));
    h.getColumn('B').numFmt = RP;
    h.getCell('B18').numFmt = '0%';
    h.getCell('B23').numFmt = '0';
    h.getCell('B24').numFmt = '0';
  }
  return wb;
}

if (process.argv[1].endsWith('build-templates.mjs')) {
  mkdirSync('dist', { recursive: true });
  for (const p of products) {
    await (await buildWorkbook(p)).xlsx.writeFile(`dist/${p.slug}.xlsx`);
    console.log('built', `dist/${p.slug}.xlsx`);
  }
}
