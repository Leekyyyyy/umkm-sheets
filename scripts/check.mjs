// Quality gate: run after build-site.mjs. Exit 1 on any problem. The daily routine must pass this before pushing.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); });
walk('site');
const problems = [];
for (const f of files.filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(f, 'utf8');
  const rel = f.replace(/\\/g, '/');
  if (!/<title>[^<]{10,70}<\/title>/.test(html)) problems.push(`${rel}: title missing or not 10-70 chars`);
  if (!/<meta name="description" content="[^"]{50,170}">/.test(html)) problems.push(`${rel}: meta description missing or not 50-170 chars`);
  for (const bad of ['undefined', 'NaN', 'TODO', '[object Object]', 'Lorem']) if (html.includes(bad)) problems.push(`${rel}: contains "${bad}"`);
  for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) {
    const target = join('site', href.endsWith('/') ? href + 'index.html' : href);
    if (!existsSync(target)) problems.push(`${rel}: broken link ${href}`);
  }
  if (rel.includes('/artikel/')) {
    const words = html.replace(/<script.*?<\/script>/gs, '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    if (words < 400) problems.push(`${rel}: only ${words} words, need >= 400`);
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`check ok: ${files.length} files`);
