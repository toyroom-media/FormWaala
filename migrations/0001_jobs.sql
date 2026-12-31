-- FormWaala Sarkari Job Board — Cloudflare D1 Schema
-- Run locally:  npx wrangler d1 migrations apply formwaala-jobs --local
-- Run remotely: npx wrangler d1 migrations apply formwaala-jobs --remote

CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  source_feed TEXT NOT NULL,
  source_url TEXT NOT NULL UNIQUE,
  dedup_hash TEXT NOT NULL,

  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL,
  board TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'All India',
  category TEXT NOT NULL DEFAULT 'central',
  qualification TEXT NOT NULL DEFAULT 'Graduate',
  vacancies TEXT,

  application_fee_en TEXT,
  application_fee_hi TEXT,

  start_date TEXT,
  last_date TEXT,
  age_min INTEGER,
  age_max INTEGER,
  age_cutoff_date TEXT,

  official_apply_url TEXT,
  official_pdf_url TEXT,

  summary_en TEXT NOT NULL,
  summary_hi TEXT NOT NULL,

  photo_spec_json TEXT NOT NULL DEFAULT '{"max_kb":50,"width_cm":3.5,"height_cm":4.5,"notes_en":"Upload clear passport photo on light background.","notes_hi":"हल्के बैकग्राउंड पर साफ पासपोर्ट फोटो अपलोड करें।"}',
  sign_spec_json TEXT NOT NULL DEFAULT '{"max_kb":20,"notes_en":"Signature on white paper with black/blue ink.","notes_hi":"सफेद कागज़ पर काली/नीली स्याही से हस्ताक्षर।"}',

  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_jobs_status_last_date ON jobs (status, last_date);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs (category);
CREATE INDEX IF NOT EXISTS idx_jobs_state ON jobs (state);
CREATE INDEX IF NOT EXISTS idx_jobs_slug ON jobs (slug);
CREATE INDEX IF NOT EXISTS idx_jobs_dedup_hash ON jobs (dedup_hash);
