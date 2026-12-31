# 🚀 FormWaala V1 Is Live!

![FormWaala V1 Live Banner](https://img.shields.io/badge/FormWaala-V1%20LIVE-1D4ED8?style=for-the-badge)
![Live Site](https://img.shields.io/badge/Live-formwaala.pages.dev-0F766E?style=for-the-badge)
![Catalog](https://img.shields.io/badge/88%20Jobs%20%7C%2052%20Exams%20%7C%20443%20Schemes%20%7C%2030%20Tools-0F172A?style=for-the-badge)

> **FormWaala V1** is live at **[formwaala.pages.dev](https://formwaala.pages.dev)** — a clean, bilingual (**English / हिंदी**), light & dark theme Indian govt utility platform with **88+ Govt Jobs**, **52 Exams**, **443 Central & State Welfare Schemes & Loans**, and **30 free on-device tools**. Zero login, zero uploads, always linking to official `.gov.in` / `.nic.in` portals.

---

# FormWaala — Sarkari Job Board + 30 On-Device Tools

Bilingual (**Hindi default + English**) utility platform on **`https://formwaala.pages.dev/`** pairing 30 instant client-side tools with an automated **Sarkari Job Board** powered by **Cloudflare Workers + D1 + Pages Functions + Gemini Flash-Lite**.

## Architecture
- **Static Tools App (`index.html`, `assets/`)**: 30 client-side tools (Photo 200KB/50KB Resizer, Passport Sheet, Signature Resizer, PDF suite, OCR, Resume, UPI QR, GST Invoice, Poster Maker).
- **D1 Database (`migrations/0001_jobs.sql`)**: Stores structured bilingual jobs, official `.gov.in`/`.nic.in` links, photo/sign specs, and expiry status.
- **Cron Worker (`worker/`)**: Runs every 6 hours (`0 */6 * * *`) to poll 3 RSS feeds, deduplicate with SHA-256, rewrite strictly into EN+HI JSON via Gemini Flash-Lite, upsert to D1, and auto-expire closed jobs.
- **Pages Functions (`functions/`)**:
  - `GET /jobs` & `GET /hi/jobs` — Fast SSR bilingual Job Board Directory (search + filters + countdown badges)
  - `GET /jobs/[slug]` — Programmatic SEO job detail page (`JobPosting` JSON-LD, overview table, official links, **embedded Photo/Sign/Age tools**, 4 bilingual FAQs, mandatory disclaimer)
  - `GET /api/jobs` — Paginated JSON API with filters (`q`, `category`, `state`, `qualification`, `closingSoon`)
  - `GET /api/jobs/[slug]` — Single job JSON endpoint
  - `POST /api/admin/sync-jobs` — Protected manual RSS sync (`X-Admin-Secret` or `Authorization: Bearer`)
  - `GET /sitemap.xml` — Dynamic XML sitemap covering `/`, all 30 tools, `/jobs`, `/hi/jobs`, and all job slugs

## Exact Setup & Deploy Commands

### 1. Create the D1 Database
```bash
npx wrangler d1 create formwaala-jobs
```
Copy the returned `database_id` into both:
- `wrangler.toml` (root — for Pages Functions)
- `worker/wrangler.toml` (for the Cron Worker)

### 2. Apply Migrations (Local & Remote)
```bash
npx wrangler d1 migrations apply formwaala-jobs --local
npx wrangler d1 migrations apply formwaala-jobs --remote
```

### 3. Set Secrets
On the **Cron Worker** (`worker/`):
```bash
cd worker
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put ADMIN_SECRET
```
On the **Pages project** (`formwaala`):
```bash
npx wrangler pages secret put GEMINI_API_KEY --project-name=formwaala
npx wrangler pages secret put ADMIN_SECRET --project-name=formwaala
```

### 4. Test Locally
Dry-run the 3 RSS feeds (no D1 writes):
```bash
node worker/scripts/dry-run.mjs
```
Test the Cron Worker locally:
```bash
cd worker
npx wrangler dev --test-scheduled
```
Trigger scheduled sync manually while `wrangler dev` is running:
```bash
curl "http://127.0.0.1:8787/__scheduled?cron=0+*/6+*+*+*"
```
Or trigger via protected admin endpoint:
```bash
curl -X POST "https://formwaala.pages.dev/api/admin/sync-jobs" \
  -H "X-Admin-Secret: YOUR_ADMIN_SECRET"
```

### 5. Deploy
```bash
# Deploy Cron Worker
cd worker && npx wrangler deploy && cd ..

# Deploy Pages + Pages Functions
npx wrangler pages deploy . --project-name=formwaala --branch=main
```

## Notes
- `index.html` routes the existing "Job Seekers (10 tools)" category filter via `/?cat=jobs` so `/jobs` and `/hi/jobs` belong cleanly to the Sarkari Job Board.
- Expired jobs stay live at `/jobs/[slug]` with an **Expired / समाप्त** badge for SEO continuity while being hidden from active listings.
