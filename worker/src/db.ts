import { DEFAULT_PHOTO_SPEC, DEFAULT_SIGN_SPEC, type ExtractedJob, type JobRecord } from './types';

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function buildDedupHash(sourceUrl: string, title: string): Promise<string> {
  const normalizedUrl = sourceUrl.trim().toLowerCase().replace(/\/+$/, '');
  const normalizedTitle = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  return sha256Hex(`${normalizedUrl}|${normalizedTitle}`);
}

export async function isDuplicateJob(db: D1Database, sourceUrl: string, dedupHash: string): Promise<boolean> {
  const row = await db
    .prepare('SELECT id FROM jobs WHERE source_url = ?1 OR dedup_hash = ?2 LIMIT 1')
    .bind(sourceUrl, dedupHash)
    .first<{ id: number }>();
  return Boolean(row);
}

export async function ensureUniqueSlug(db: D1Database, baseSlug: string): Promise<string> {
  const existing = await db
    .prepare('SELECT slug FROM jobs WHERE slug = ?1 LIMIT 1')
    .bind(baseSlug)
    .first<{ slug: string }>();
  if (!existing) return baseSlug;
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${baseSlug.slice(0, 74)}-${suffix}`;
}

export async function insertJob(
  db: D1Database,
  job: ExtractedJob,
  sourceFeed: string,
  sourceUrl: string,
  dedupHash: string
): Promise<string> {
  const uniqueSlug = await ensureUniqueSlug(db, job.slug);
  await db
    .prepare(
      `INSERT INTO jobs (
        slug, source_feed, source_url, dedup_hash,
        title_en, title_hi, board, state, category, qualification, vacancies,
        application_fee_en, application_fee_hi,
        start_date, last_date, age_min, age_max, age_cutoff_date,
        official_apply_url, official_pdf_url,
        summary_en, summary_hi,
        photo_spec_json, sign_spec_json,
        status
      ) VALUES (
        ?1, ?2, ?3, ?4,
        ?5, ?6, ?7, ?8, ?9, ?10, ?11,
        ?12, ?13,
        ?14, ?15, ?16, ?17, ?18,
        ?19, ?20,
        ?21, ?22,
        ?23, ?24,
        'active'
      )`
    )
    .bind(
      uniqueSlug,
      sourceFeed,
      sourceUrl,
      dedupHash,
      job.title_en,
      job.title_hi,
      job.board,
      job.state,
      job.category,
      job.qualification,
      job.vacancies,
      job.application_fee_en,
      job.application_fee_hi,
      job.start_date,
      job.last_date,
      job.age_min,
      job.age_max,
      job.age_cutoff_date,
      job.official_apply_url,
      job.official_pdf_url,
      job.summary_en,
      job.summary_hi,
      JSON.stringify(job.photo_spec),
      JSON.stringify(job.sign_spec)
    )
    .run();
  return uniqueSlug;
}

export async function expireClosedJobs(db: D1Database): Promise<number> {
  const res = await db
    .prepare(
      `UPDATE jobs
       SET status = 'expired', updated_at = CURRENT_TIMESTAMP
       WHERE status = 'active'
         AND last_date IS NOT NULL
         AND last_date < date('now')`
    )
    .run();
  return res.meta?.changes ?? 0;
}

export function hydrateJobRow(row: Record<string, unknown>): JobRecord {
  let photo_spec = DEFAULT_PHOTO_SPEC;
  let sign_spec = DEFAULT_SIGN_SPEC;
  try {
    if (typeof row.photo_spec_json === 'string') {
      photo_spec = { ...DEFAULT_PHOTO_SPEC, ...JSON.parse(row.photo_spec_json) };
    }
  } catch {}
  try {
    if (typeof row.sign_spec_json === 'string') {
      sign_spec = { ...DEFAULT_SIGN_SPEC, ...JSON.parse(row.sign_spec_json) };
    }
  } catch {}

  return {
    id: Number(row.id),
    slug: String(row.slug),
    source_feed: String(row.source_feed),
    source_url: String(row.source_url),
    dedup_hash: String(row.dedup_hash),
    title_en: String(row.title_en),
    title_hi: String(row.title_hi),
    board: String(row.board),
    state: String(row.state),
    category: String(row.category) as JobRecord['category'],
    qualification: String(row.qualification),
    vacancies: row.vacancies ? String(row.vacancies) : null,
    application_fee_en: row.application_fee_en ? String(row.application_fee_en) : null,
    application_fee_hi: row.application_fee_hi ? String(row.application_fee_hi) : null,
    start_date: row.start_date ? String(row.start_date) : null,
    last_date: row.last_date ? String(row.last_date) : null,
    age_min: row.age_min != null ? Number(row.age_min) : null,
    age_max: row.age_max != null ? Number(row.age_max) : null,
    age_cutoff_date: row.age_cutoff_date ? String(row.age_cutoff_date) : null,
    official_apply_url: row.official_apply_url ? String(row.official_apply_url) : null,
    official_pdf_url: row.official_pdf_url ? String(row.official_pdf_url) : null,
    summary_en: String(row.summary_en),
    summary_hi: String(row.summary_hi),
    photo_spec,
    sign_spec,
    status: row.status === 'expired' ? 'expired' : 'active',
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}
