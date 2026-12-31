export type JobCategory =
  | 'central'
  | 'state'
  | 'banking'
  | 'railway'
  | 'defence'
  | 'teaching'
  | 'police';

export interface PhotoSpec {
  max_kb: number;
  width_cm: number | null;
  height_cm: number | null;
  notes_en: string;
  notes_hi: string;
}

export interface SignSpec {
  max_kb: number;
  notes_en: string;
  notes_hi: string;
}

export interface ExtractedJob {
  slug: string;
  title_en: string;
  title_hi: string;
  board: string;
  state: string;
  category: JobCategory;
  qualification: string;
  vacancies: string | null;
  application_fee_en: string | null;
  application_fee_hi: string | null;
  start_date: string | null;
  last_date: string | null;
  age_min: number | null;
  age_max: number | null;
  age_cutoff_date: string | null;
  official_apply_url: string | null;
  official_pdf_url: string | null;
  summary_en: string;
  summary_hi: string;
  photo_spec: PhotoSpec;
  sign_spec: SignSpec;
}

export interface JobRecord extends ExtractedJob {
  id: number;
  source_feed: string;
  source_url: string;
  dedup_hash: string;
  status: 'active' | 'expired';
  created_at: string;
  updated_at: string;
}

export interface RawFeedItem {
  source_feed: string;
  title: string;
  link: string;
  pubDate: string;
  contentHtml: string;
  contentText: string;
  officialLinks: string[];
}

export interface SyncReport {
  started_at: string;
  finished_at: string;
  feeds: Array<{
    feed: string;
    fetched: number;
    skipped: number;
    inserted: number;
    errors: string[];
  }>;
  total_fetched: number;
  total_skipped: number;
  total_inserted: number;
  total_expired: number;
  dry_run: boolean;
}

export interface Env {
  DB: D1Database;
  ASSETS?: Fetcher;
  GEMINI_API_KEY?: string;
  ADMIN_SECRET?: string;
  SITE_URL?: string;
}

export const RSS_FEEDS = [
  'https://www.indgovtjobs.in/feeds/posts/default?alt=rss',
  'https://govtjobsblog.in/feed',
  'https://govtjobsdiary.com/feed',
] as const;

export const DEFAULT_PHOTO_SPEC: PhotoSpec = {
  max_kb: 50,
  width_cm: 3.5,
  height_cm: 4.5,
  notes_en: 'Clear passport-size color photo on a light/white background.',
  notes_hi: 'हल्के या सफेद बैकग्राउंड पर साफ पासपोर्ट साइज रंगीन फोटो।',
};

export const DEFAULT_SIGN_SPEC: SignSpec = {
  max_kb: 20,
  notes_en: 'Clear signature on white paper in black or blue ink.',
  notes_hi: 'सफेद कागज़ पर काली या नीली स्याही से साफ हस्ताक्षर।',
};
