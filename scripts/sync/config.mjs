import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..', '..');
export const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');

export const DATA_FILES = {
  jobs: path.join(DATA_DIR, 'jobs.json'),
  exams: path.join(DATA_DIR, 'exams.json'),
  schemes: path.join(DATA_DIR, 'schemes.json'),
  presets: path.join(DATA_DIR, 'presets.json'),
  syncMeta: path.join(DATA_DIR, 'sync-meta.json'),
};

export const HTTP_CONFIG = {
  timeoutMs: 12000,
  retries: 2,
  retryDelayMs: 800,
  userAgent:
    'FormWaalaBot/1.0 (+https://formwaala.pages.dev/trust/; civic utility data sync)',
};

export const PIPELINE_LIMITS = {
  maxNewJobsPerRun: 12,
  maxTotalJobs: 50,
  closingSoonDays: 7,
  minValidTitleLength: 10,
};

/**
 * Exclude blog roundup posts, listicles, and non-government promotional articles from RSS feeds.
 */
export const SKIP_TITLE_PATTERN =
  /\b(earn\s*money|work\s*from\s*home|without\s*investment|closing\s*govt\s*jobs|latest\s*government\s*jobs\s*on|latest\s*fresher\s*govt\s*jobs|government\s*jobs\s*without\s*exam|scientist\s*govt\s*jobs\s*20\d{2}|all\s*india\s*vacancies\s*open\s*now)\b/i;

/**
 * Job ingestion sources (RSS feeds from existing worker/src/types.ts + curated HTML index).
 * Each source is fetched independently; failure in one never breaks the others.
 */
export const JOB_SOURCES = [
  {
    id: 'indgovtjobs-rss',
    type: 'rss',
    url: 'https://www.indgovtjobs.in/feeds/posts/default?alt=rss',
    enabled: true,
  },
  {
    id: 'govtjobsblog-rss',
    type: 'rss',
    url: 'https://govtjobsblog.in/feed',
    enabled: true,
  },
  {
    id: 'govtjobsdiary-rss',
    type: 'rss',
    url: 'https://govtjobsdiary.com/feed',
    enabled: true,
  },
  {
    id: 'indgovtjobs-table',
    type: 'html-table',
    url: 'https://www.indgovtjobs.in/2015/10/Government-Jobs.html',
    enabled: true,
  },
];

/**
 * Additional official exam/scheme portals monitored for reachability & notice updates.
 */
export const OFFICIAL_HOST_PATTERN =
  /\.(gov\.in|nic\.in|ac\.in|res\.in|edu\.in|org\.in|co\.in|ibps\.in|sbi\.co\.in|upsc\.gov\.in|ssc\.gov\.in)$/i;

export const ALLOWED_JOB_TAGS = ['Latest', 'Admit Card', 'Result'];
export const ALLOWED_QUALIFICATIONS = ['10th', '12th', 'Graduate'];
export const ALLOWED_JOB_STATUSES = ['open', 'closing', 'closed'];
export const ALLOWED_EXAM_CATEGORIES = ['SSC', 'UPSC', 'Railways', 'Banking', 'NTA', 'State'];
export const ALLOWED_SCHEME_KINDS = ['scheme', 'loan'];
export const ALLOWED_SCHEME_SECTORS = [
  'Students',
  'Business / MSME',
  'Housing',
  'Health',
  'Farmers',
  'Solar',
];

/**
 * Keyword rules for auto-classifying jobs into tag, qualification, board, exam_slug, and preset_slug.
 */
export const TAG_RULES = [
  { tag: 'Result', pattern: /\b(result|score\s*card|scorecard|merit\s*list|cut\s*off|cutoff|final\s*list|answer\s*key)\b/i },
  { tag: 'Admit Card', pattern: /\b(admit\s*card|hall\s*ticket|call\s*letter|exam\s*city|city\s*intimation)\b/i },
  { tag: 'Latest', pattern: /.*/ },
];

export const QUALIFICATION_RULES = [
  { qual: '10th', pattern: /\b(10th|matric|sslc|high\s*school|mts|gd\s*constable|helper|peon|safai)\b/i },
  { qual: '12th', pattern: /\b(12th|10\+2|intermediate|hsc|chsl|stenographer|constable|ldc|clerk|typist|agniveer)\b/i },
  { qual: 'Graduate', pattern: /\b(graduate|degree|b\.?tech|b\.?e\.?|b\.?sc|b\.?com|b\.?a\.?|m\.?sc|mba|officer|po\b|so\b|cgl|ias|ips|upsc|pcs|engineer|scientist|assistant|professor|medical|mbbs|nurse)\b/i },
];

export const PRESET_AUTO_MAP = [
  {
    pattern: /\b(ssc\s*cgl|ssc\s*chsl|staff\s*selection.*signature|cgl|chsl)\b/i,
    preset_slug: 'ssc-cgl-signature',
    exam_slug: 'ssc-cgl',
    board: 'SSC',
    fallbackUrl: 'https://ssc.gov.in/',
  },
  {
    pattern: /\b(ssc\s*gd|ssc\s*mts|ssc\s*cpo|ssc\b)\b/i,
    preset_slug: 'ssc-gd-photo',
    exam_slug: 'ssc-cgl',
    board: 'SSC',
    fallbackUrl: 'https://ssc.gov.in/',
  },
  {
    pattern: /\b(rrb|railway|ntpc|alp\b|group\s*d|rpf\b|rrc\b|je\s*railway)\b/i,
    preset_slug: 'rrb-ntpc-photo',
    exam_slug: 'rrb-ntpc',
    board: 'RRB',
    fallbackUrl: 'https://www.rrbapply.gov.in/',
  },
  {
    pattern: /\b(ibps|sbi|rbi|nabard|bank|uiic|lic|niacl|oicl|insurance|po\b|clerk)\b/i,
    preset_slug: 'ibps-po-photo',
    exam_slug: 'ibps-po',
    board: 'Banking / Insurance',
    fallbackUrl: 'https://www.ibps.in/',
  },
  {
    pattern: /\b(upsc|ias|ips|ifs|nda|cds|capf|epfo|cse)\b/i,
    preset_slug: 'upsc-cse-photo',
    exam_slug: 'upsc-cse',
    board: 'UPSC',
    fallbackUrl: 'https://upsconline.nic.in/',
  },
  {
    pattern: /\b(neet|nta|jee|cuet|ugc\s*net|csir)\b/i,
    preset_slug: 'neet-ug-photo',
    exam_slug: 'neet-ug',
    board: 'NTA',
    fallbackUrl: 'https://exams.nta.ac.in/',
  },
  {
    pattern: /\b(police|constable|si\b|upprpb|uppbpb|csbc|bssc|mppsc|rpsc|bpsc|uppsc|hssc|jkssb|wbpsc|tnpsc|kpsc|state\s*psc)\b/i,
    preset_slug: 'ssc-gd-photo',
    exam_slug: 'state-police-psc',
    board: 'State Board',
    fallbackUrl: 'https://uppbpb.gov.in/',
  },
  {
    pattern: /\b(navy|army|air\s*force|afcat|drdo|isro|hal\b|bel\b|bhel|ongc|ntpc|iocl|gail|coal\s*india|aiims|esic)\b/i,
    preset_slug: 'passport-4x6-sheet',
    exam_slug: 'upsc-cse',
    board: 'Central Govt / PSU',
    fallbackUrl: 'https://www.india.gov.in/',
  },
];

export const DEFAULT_PRESET_MATCH = {
  preset_slug: 'ssc-gd-photo',
  exam_slug: 'state-police-psc',
  board: 'Govt Board',
  fallbackUrl: 'https://www.india.gov.in/',
};
