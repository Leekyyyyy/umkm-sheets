# umkm-sheets — rules for Claude (sessions and the daily routine)

Business: Google Sheets bookkeeping templates for Indonesian small businesses, sold via Mayar (guardian-owned account). Site on Cloudflare Pages, built by `node scripts/build-site.mjs` from `products/catalog.mjs` + `content/artikel/*.html`.

## Commands
- `node scripts/test-templates.mjs` — formula tests for every template (must pass).
- `node scripts/build-templates.mjs` — writes `dist/<slug>.xlsx` (not committed; guardian uploads to Mayar).
- `node scripts/build-site.mjs && node scripts/check.mjs` — build + quality gate (must pass before any push).

## Daily routine (06:00 WIB)
1. Read the newest file in `reports/` and `reports/errors.md` if present.
2. Write ONE new article in `content/artikel/<slug>.html` (Bahasa Indonesia, >= 400 words, practical how-to for one business type in the catalog: pencatatan, HPP, harga jual, stok, arus kas). First line: `<!-- title: ... | description: 50-170 chars | product: <slug> -->`. Body uses `<p> <h2> <ul> <ol> <table>` only. If the slug already exists, pick another topic — never overwrite.
3. Write `social/YYYY-MM-DD.md`: 3 short post scripts (TikTok slideshow 5-7 slides, Threads post, one hook variant) pointing to the site, each tied to a real tip from an article. The human posts these manually.
4. Run `node scripts/build-site.mjs && node scripts/check.mjs`. Only if it passes: commit `content/` + `social/` and push to `main`. If it fails twice: don't push; append the error to `reports/errors.md`, commit only that file, stop.

## Weekly (Monday)
Read the last 7 reports. Write `reports/week-YYYY-WW.md`: visitors, Beli clicks, sales, best pages/posts, and at most 3 proposals in `reports/proposals.md` (new business type, price test, page fix) — each with the numbers that justify it.

## Hard limits
- MAY edit: `content/`, `social/`, `reports/`. Small fixes to `scripts/build-site.mjs` page copy only in an interactive session with the user.
- MUST NOT: change prices or `mayarUrl` in `products/catalog.mjs`, touch `.github/`, secrets, Mayar/Cloudflare/GoatCounter settings, or create products. Propose instead.
- No invented statistics, testimonials, reviews, buyer counts, or "pasti untung" promises. Example numbers must be labelled as examples.
- Never write customer names, emails or phone numbers into the repo (it may be public).
- Spending money, account changes, publishing a new product, and payment settings always need the user + guardian's approval.
