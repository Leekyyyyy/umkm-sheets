// Generates site/ from products/catalog.mjs and content/artikel/*.html.
// Article file format: first line `<!-- title: ... | description: ... | product: <slug> -->`, rest = body HTML.
// Cloudflare Pages: build command `node scripts/build-site.mjs`, output dir `site`.
import { mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { products, site, rupiah } from '../products/catalog.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const gc = site.goatcounter ? `<script data-goatcounter="https://${site.goatcounter}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>` : '';

const css = `*{box-sizing:border-box}body{margin:0;font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1b1b1b;background:#fafaf7}
main,header,footer{max-width:760px;margin:auto;padding:0 18px}header{padding-top:14px}header a{color:#2e7d32;font-weight:700;text-decoration:none}
h1{font-size:1.7rem;line-height:1.25;margin:.6em 0 .3em}h2{font-size:1.25rem;margin-top:1.8em}a{color:#1b5e20}
.card{background:#fff;border:1px solid #e3e3dc;border-radius:10px;padding:16px;margin:14px 0}
.btn{display:inline-block;background:#2e7d32;color:#fff;padding:12px 20px;border-radius:8px;font-weight:700;text-decoration:none}
.btn.off{background:#9e9e9e;pointer-events:none}.price{font-size:1.4rem;font-weight:800}
table{border-collapse:collapse;width:100%;font-size:.92rem}th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}th{background:#2e7d32;color:#fff}
td.n{text-align:right}input{font:inherit;padding:6px;width:100%;max-width:180px;border:1px solid #bbb;border-radius:6px;background:#fff8e1}
label{display:block;margin:8px 0 2px;font-weight:600}.out{font-size:1.2rem;font-weight:800;color:#1b5e20}footer{color:#666;font-size:.85rem;padding:30px 18px}`;

function page({ title, description, path, body }) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${site.url}${path}">
<link rel="stylesheet" href="/style.css">${gc}</head><body>
<header><a href="/">${esc(site.name)}</a></header><main>${body}</main>
<footer>${esc(site.name)} — template Google Sheets untuk usaha kecil. Alat bantu pencatatan, bukan nasihat pajak/keuangan resmi.${site.supportEmail ? ` Bantuan: <a href="mailto:${esc(site.supportEmail)}">${esc(site.supportEmail)}</a>` : ''}</footer>
</body></html>`;
}

const buy = (p) => p.mayarUrl
  ? `<a class="btn" href="${esc(p.mayarUrl)}" data-goatcounter-click="beli-${p.slug}" rel="nofollow">Beli ${rupiah(p.price)} — file langsung dikirim</a>`
  : `<span class="btn off">Segera hadir</span>`;

// HPP calculator, prefilled from catalog; plain JS, no libraries
function calc(p) {
  const id = `c-${p.slug}`;
  if (p.hpp.unit === 'barang') {
    return `<div class="card" id="${id}"><b>Kalkulator harga jual (gratis)</b>
<label>Harga beli per barang (Rp)</label><input type="number" min="0" value="${p.hpp.items[0][1]}">
<label>Margin untung (%)</label><input type="number" min="0" max="95" value="${p.hpp.marginDefault * 100}">
<p>Harga jual saran: <span class="out">-</span></p></div>
<script>(()=>{const c=document.getElementById('${id}'),[b,m]=c.querySelectorAll('input'),o=c.querySelector('.out');
const f=()=>{const v=Math.ceil(+b.value/(1-Math.min(+m.value,95)/100)/500)*500;o.textContent='Rp'+v.toLocaleString('id-ID')+' (untung Rp'+(v-b.value).toLocaleString('id-ID')+')'};
c.oninput=f;f()})()</script>`;
  }
  const rows = p.hpp.items.map(([n, v]) => `<label>${esc(n)} (Rp)</label><input type="number" min="0" value="${v}">`).join('');
  return `<div class="card" id="${id}"><b>Kalkulator HPP per ${p.hpp.unit} (gratis)</b>${rows}
<label>Margin untung (%)</label><input type="number" min="0" max="95" value="${p.hpp.marginDefault * 100}" data-m>
<p>HPP per ${p.hpp.unit}: <span class="out" data-h>-</span><br>Harga jual saran: <span class="out" data-p>-</span></p></div>
<script>(()=>{const c=document.getElementById('${id}'),R=n=>'Rp'+Math.round(n).toLocaleString('id-ID');
const f=()=>{let h=0;c.querySelectorAll('input:not([data-m])').forEach(i=>h+=+i.value||0);const m=Math.min(+c.querySelector('[data-m]').value,95)/100;
c.querySelector('[data-h]').textContent=R(h);c.querySelector('[data-p]').textContent=R(Math.ceil(h/(1-m)/500)*500)};c.oninput=f;f()})()</script>`;
}

function productPage(p) {
  const months = ['Januari', 'Februari', 'Maret'];
  const demo = months.map((b, i) => { const inc = 6200000 + i * 450000, exp = 4100000 + i * 150000; return `<tr><td>${b}</td><td class="n">${rupiah(inc)}</td><td class="n">${rupiah(exp)}</td><td class="n">${rupiah(inc - exp)}</td></tr>`; }).join('');
  const body = `<h1>Template ${esc(p.name)} (Google Sheets)</h1><p>${esc(p.short)}</p>
<div class="card"><div class="price">${rupiah(p.price)}</div><p>Sekali bayar. Bayar lewat QRIS, e-wallet, atau transfer bank. File dikirim otomatis ke email setelah pembayaran.</p>${buy(p)}</div>
<h2>Isi template</h2><ul>
<li><b>Transaksi</b> — catat uang masuk/keluar, kategori tinggal pilih dari daftar. Bisa diisi dari HP.</li>
<li><b>Ringkasan</b> — pemasukan, pengeluaran, laba, dan margin tiap bulan, dihitung otomatis.</li>
<li><b>Per Kategori</b> — lihat pos mana yang paling besar dalam setahun.</li>
<li><b>${esc(p.hpp.title)}</b> — tentukan harga jual supaya tidak rugi.</li>
<li><b>Cara Pakai</b> — panduan 5 menit dalam Bahasa Indonesia.</li></ul>
<h2>Kategori sudah disiapkan untuk usaha ini</h2>
<p><b>Pemasukan:</b> ${p.income.map(esc).join(', ')}.<br><b>Pengeluaran:</b> ${p.expense.map(esc).join(', ')}.<br>Bisa diubah sesuai usaha Anda.</p>
<h2>Contoh tampilan Ringkasan</h2><p><small>Angka contoh, bukan data asli.</small></p>
<table><tr><th>Bulan</th><th>Pemasukan</th><th>Pengeluaran</th><th>Laba</th></tr>${demo}</table>
<h2>Coba hitung dulu, gratis</h2>${calc(p)}
<h2>Pertanyaan</h2>
<p><b>Bisa dipakai di HP?</b> Bisa, lewat aplikasi Google Sheets (gratis). Di laptop bisa Google Sheets atau Excel.</p>
<p><b>Perlu install aplikasi khusus?</b> Tidak. Tidak ada makro atau script, hanya rumus biasa.</p>
<p><b>Bagaimana cara terima filenya?</b> Setelah bayar, link unduhan dan link "buat salinan" Google Sheets dikirim ke email Anda.</p>
<div class="card">${buy(p)}</div>`;
  return page({ title: `${p.name} — Template Google Sheets`, description: p.short, path: `/p/${p.slug}.html`, body });
}

function readArticles() {
  const dir = 'content/artikel';
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.html')).sort().map((f) => {
    const raw = readFileSync(`${dir}/${f}`, 'utf8');
    const meta = Object.fromEntries((raw.match(/^<!--(.*?)-->/s)?.[1] ?? '').split('|').map((kv) => kv.split(':').map((s) => s.trim())).filter((a) => a.length >= 2).map(([k, ...v]) => [k, v.join(':')]));
    if (!meta.title || !meta.description) throw new Error(`${f}: first line must be <!-- title: ... | description: ... -->`);
    return { slug: f.replace(/\.html$/, ''), ...meta, body: raw.replace(/^<!--.*?-->/s, '') };
  });
}

rmSync('site', { recursive: true, force: true });
mkdirSync('site/p', { recursive: true });
mkdirSync('site/artikel', { recursive: true });
writeFileSync('site/style.css', css);
const articles = readArticles();
for (const p of products) writeFileSync(`site/p/${p.slug}.html`, productPage(p));
for (const a of articles) {
  const p = products.find((x) => x.slug === a.product);
  const cta = p ? `<div class="card"><b>Mau lebih praktis?</b> ${esc(p.short)} <a href="/p/${p.slug}.html">Lihat template ${esc(p.name)} →</a></div>` : '';
  writeFileSync(`site/artikel/${a.slug}.html`, page({ title: a.title, description: a.description, path: `/artikel/${a.slug}.html`, body: `<article><h1>${esc(a.title)}</h1>${a.body}</article>${cta}` }));
}
const index = `<h1>Pembukuan usaha kecil di HP, laba langsung kelihatan</h1>
<p>Template Google Sheets yang sudah disiapkan untuk jenis usaha Anda. Catat 1 menit sehari, ringkasan bulanan dihitung otomatis.</p>
${products.map((p) => `<div class="card"><h2 style="margin-top:0"><a href="/p/${p.slug}.html">${esc(p.name)}</a></h2><p>${esc(p.short)}</p><a href="/p/${p.slug}.html">Lihat isi &amp; kalkulator gratis →</a></div>`).join('')}
${articles.length ? `<h2>Panduan</h2><ul>${articles.map((a) => `<li><a href="/artikel/${a.slug}.html">${esc(a.title)}</a></li>`).join('')}</ul>` : ''}`;
writeFileSync('site/index.html', page({ title: `${site.name} — Template Pembukuan Usaha Kecil (Google Sheets)`, description: 'Template pembukuan Google Sheets untuk warung, laundry, catering. Pakai di HP, laba bulanan otomatis.', path: '/', body: index }));
const urls = ['/', ...products.map((p) => `/p/${p.slug}.html`), ...articles.map((a) => `/artikel/${a.slug}.html`)];
writeFileSync('site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${site.url}${u}</loc></url>`).join('')}</urlset>`);
writeFileSync('site/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
console.log(`site/: ${products.length} products, ${articles.length} articles`);
