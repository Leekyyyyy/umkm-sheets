// Fills each template with sample transactions, evaluates every formula with HyperFormula,
// and checks totals against sums computed in JS. Exit code 1 on any mismatch.
import { HyperFormula } from 'hyperformula';
import assert from 'node:assert/strict';
import { buildWorkbook } from './build-templates.mjs';
import { products } from '../products/catalog.mjs';

const Y = new Date().getFullYear(); // template defaults to YEAR(TODAY())
const serial = (d) => (d.getTime() - Date.UTC(1899, 11, 30)) / 86400000;

function toHF(wb) {
  const sheets = {};
  wb.eachSheet((ws) => {
    const rows = [];
    ws.eachRow({ includeEmpty: true }, (row, r) => {
      const arr = [];
      row.eachCell({ includeEmpty: true }, (c, col) => {
        const v = c.value;
        arr[col - 1] = v?.formula ? '=' + v.formula : v instanceof Date ? serial(v) : v ?? null;
      });
      rows[r - 1] = arr;
    });
    sheets[ws.name] = Array.from(rows, (r) => r ?? []);
  });
  return HyperFormula.buildFromSheets(sheets, { licenseKey: 'gpl-v3' });
}

let failures = 0;
for (const p of products) {
  // deterministic sample: 3 income + 2 expense per month, plus one row from last year (must be excluded)
  const sample = [];
  for (let m = 0; m < 12; m++) {
    p.income.slice(0, 3).forEach((k, i) => sample.push({ date: new Date(Date.UTC(Y, m, 3 + i)), jenis: 'Pemasukan', kategori: k, jumlah: 100000 * (m + 1) + i * 1000 }));
    p.expense.slice(0, 2).forEach((k, i) => sample.push({ date: new Date(Date.UTC(Y, m, 28)), jenis: 'Pengeluaran', kategori: k, jumlah: 50000 * (m + 1) + i * 500 }));
  }
  sample.push({ date: new Date(Date.UTC(Y - 1, 11, 31)), jenis: 'Pemasukan', kategori: p.income[0], jumlah: 999999 });

  const hf = toHF(await buildWorkbook(p, sample));
  const sid = (n) => hf.getSheetId(n);
  const val = (sheet, a1) => hf.getCellValue(hf.simpleCellAddressFromString(a1, sid(sheet)));
  try {
    assert.equal(val('Ringkasan', 'B1'), Y);
    for (let m = 0; m < 12; m++) {
      const inc = sample.filter((s) => s.jenis === 'Pemasukan' && s.date.getUTCFullYear() === Y && s.date.getUTCMonth() === m).reduce((a, s) => a + s.jumlah, 0);
      const exp = sample.filter((s) => s.jenis === 'Pengeluaran' && s.date.getUTCMonth() === m).reduce((a, s) => a + s.jumlah, 0);
      const r = m + 4;
      assert.equal(val('Ringkasan', `B${r}`), inc, `${p.slug} income month ${m + 1}`);
      assert.equal(val('Ringkasan', `C${r}`), exp, `${p.slug} expense month ${m + 1}`);
      assert.equal(val('Ringkasan', `D${r}`), inc - exp);
    }
    const totInc = sample.filter((s) => s.jenis === 'Pemasukan' && s.date.getUTCFullYear() === Y).reduce((a, s) => a + s.jumlah, 0);
    assert.equal(val('Ringkasan', 'B16'), totInc, `${p.slug} yearly income excludes last year`);
    assert.equal(val('Ringkasan', 'F15').length, 20, 'best month gets full bar');
    // per kategori: first income category, and shares per jenis sum to 1
    const k0 = sample.filter((s) => s.kategori === p.income[0] && s.date.getUTCFullYear() === Y).reduce((a, s) => a + s.jumlah, 0);
    assert.equal(val('Per Kategori', 'C4'), k0, `${p.slug} per-kategori`);
    let share = 0;
    for (let r = 4; r < 4 + p.income.length; r++) share += val('Per Kategori', `D${r}`);
    assert.ok(Math.abs(share - 1) < 1e-9, `${p.slug} income shares sum to 1 (got ${share})`);
    // no formula errors anywhere
    for (const name of hf.getSheetNames()) {
      hf.getSheetValues(sid(name)).flat().forEach((v, i) => assert.ok(!(v && typeof v === 'object' && v.type), `${p.slug} error in ${name} cell#${i}: ${v?.value}`));
    }
    // HPP sheet
    const hn = p.hpp.title.slice(0, 31);
    if (p.hpp.unit === 'barang') {
      const [, cost] = p.hpp.items[0];
      assert.equal(val(hn, 'D2'), Math.ceil(cost / (1 - p.hpp.marginDefault) / 500) * 500);
    } else {
      const hpp = p.hpp.items.reduce((a, [, c]) => a + c, 0);
      const price = Math.ceil(hpp / (1 - p.hpp.marginDefault) / 500) * 500;
      assert.equal(val(hn, 'B17'), hpp, `${p.slug} HPP`);
      assert.equal(val(hn, 'B19'), price, `${p.slug} price`);
      assert.equal(val(hn, 'B23'), Math.ceil(4500000 / (price - hpp)), `${p.slug} volume`);
    }
    console.log('ok', p.slug);
  } catch (e) {
    failures++;
    console.error('FAIL', p.slug, e.message);
  }
}
process.exit(failures ? 1 : 0);
