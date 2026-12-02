// Daily stats -> reports/YYYY-MM-DD.md. Runs in GitHub Actions (report.yml).
// Env: MAYAR_API_KEY (Read Only key), GOATCOUNTER_CODE, GOATCOUNTER_TOKEN. Missing ones are reported as "not configured".
// Read-only: never creates or changes anything at Mayar.
import { mkdirSync, writeFileSync } from 'node:fs';

const now = new Date();
const day = new Date(now.getTime() - 24 * 3600e3);
const iso = (d) => d.toISOString().slice(0, 10);
const lines = [`# Report ${iso(now)}`, `Window: last 24 h before ${now.toISOString()}`, ''];
let failed = false;

async function getJson(url, token) {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error(`${r.status} ${url.split('?')[0]}`);
  return r.json();
}

// Mayar: paid transactions (balance history). Paged with startingAfter, max 50 per page.
if (process.env.MAYAR_API_KEY) {
  try {
    const rows = [];
    let after = '';
    do {
      const q = new URLSearchParams({ startAt: String(day.getTime()), endAt: String(now.getTime()), limit: '50', ...(after && { startingAfter: after }) });
      const j = await getJson(`https://api.mayar.id/hl/v2/transactions?${q}`, process.env.MAYAR_API_KEY);
      rows.push(...(j.data ?? []));
      after = j.hasMore ? j.nextStartingAfter : '';
    } while (after);
    const gross = rows.reduce((a, t) => a + (t.amount ?? t.credit ?? 0), 0);
    const byProduct = {};
    rows.forEach((t) => { const n = t.paymentLink?.name ?? '(unknown)'; byProduct[n] = (byProduct[n] ?? 0) + 1; });
    lines.push('## Sales (Mayar)', `- Transactions: ${rows.length}`, `- Amount credited: Rp${gross.toLocaleString('id-ID')}`);
    Object.entries(byProduct).forEach(([n, c]) => lines.push(`  - ${n}: ${c}`));
    // No customer names/emails are written: this repo may be public.
  } catch (e) { failed = true; lines.push('## Sales (Mayar)', `- ERROR: ${e.message}`); }
} else lines.push('## Sales (Mayar)', '- not configured (MAYAR_API_KEY secret missing)');
lines.push('');

// GoatCounter: visitors per path + Beli clicks (event paths start with "beli-")
if (process.env.GOATCOUNTER_TOKEN && process.env.GOATCOUNTER_CODE) {
  try {
    const hour = (d) => { const x = new Date(d); x.setUTCMinutes(0, 0, 0); return x.toISOString(); };
    const q = new URLSearchParams({ start: hour(day), end: hour(now), limit: '100' });
    const j = await getJson(`https://${process.env.GOATCOUNTER_CODE}.goatcounter.com/api/v0/stats/hits?${q}`, process.env.GOATCOUNTER_TOKEN);
    const hits = j.hits ?? [];
    const clicks = hits.filter((h) => h.path.startsWith('beli-'));
    const pages = hits.filter((h) => !h.path.startsWith('beli-'));
    lines.push('## Traffic (GoatCounter, visitors)', `- Page visitors total: ${pages.reduce((a, h) => a + h.count, 0)}`);
    pages.slice(0, 15).forEach((h) => lines.push(`  - ${h.path}: ${h.count}`));
    lines.push(`- Beli clicks: ${clicks.reduce((a, h) => a + h.count, 0)}`);
    clicks.forEach((h) => lines.push(`  - ${h.path}: ${h.count}`));
  } catch (e) { failed = true; lines.push('## Traffic (GoatCounter)', `- ERROR: ${e.message}`); }
} else lines.push('## Traffic (GoatCounter)', '- not configured (GOATCOUNTER_CODE / GOATCOUNTER_TOKEN missing)');

mkdirSync('reports', { recursive: true });
writeFileSync(`reports/${iso(now)}.md`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
process.exit(failed ? 1 : 0); // a failed run makes GitHub email the repo owner
