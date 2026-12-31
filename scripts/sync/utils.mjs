import fs from 'node:fs';
import path from 'node:path';
import {
  HTTP_CONFIG,
  PIPELINE_LIMITS,
  ALLOWED_JOB_TAGS,
  ALLOWED_QUALIFICATIONS,
  ALLOWED_JOB_STATUSES,
  ALLOWED_EXAM_CATEGORIES,
  ALLOWED_SCHEME_KINDS,
  ALLOWED_SCHEME_SECTORS,
  OFFICIAL_HOST_PATTERN,
} from './config.mjs';

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function slugify(input, maxLen = 72) {
  const base = String(input ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!base) return 'item';
  return base.slice(0, maxLen).replace(/-+$/g, '');
}

const HTML_ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&ndash;': '–',
  '&mdash;': '—',
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&rdquo;': '”',
  '&ldquo;': '“',
};

export function decodeEntities(str) {
  return String(str ?? '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp|ndash|mdash|rsquo|lsquo|rdquo|ldquo);/gi, m =>
      HTML_ENTITIES[m.toLowerCase()] ?? m
    );
}

export function stripHtml(raw) {
  const unescaped = decodeEntities(
    String(raw ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  );
  const stripped = unescaped
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(stripped)
    .replace(/\s+/g, ' ')
    .trim();
}

export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function fetchWithRetry(url, options = {}) {
  const {
    timeoutMs = HTTP_CONFIG.timeoutMs,
    retries = HTTP_CONFIG.retries,
    retryDelayMs = HTTP_CONFIG.retryDelayMs,
    method = 'GET',
    headers = {},
  } = options;

  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': HTTP_CONFIG.userAgent,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          ...headers,
        },
      });
      clearTimeout(timer);
      if (!res.ok && res.status >= 500 && attempt < retries) {
        lastErr = new Error(`HTTP ${res.status} for ${url}`);
        await sleep(retryDelayMs * (attempt + 1));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < retries) {
        await sleep(retryDelayMs * (attempt + 1));
      }
    }
  }
  throw lastErr ?? new Error(`Failed to fetch ${url}`);
}

export function readJsonSafe(filePath, fallback = []) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`Failed reading JSON at ${filePath}: ${err.message}`);
  }
}

export function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmpPath, filePath);
}

/**
 * Parse common Indian date formats (DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, DD Mon YYYY) into YYYY-MM-DD.
 */
export function parseDateToIso(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return null;

  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;

  m = s.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})\b/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]);
    const year = Number(m[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  m = s.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})[.,]?\s+(20\d{2})\b/);
  if (m) {
    const parsed = new Date(`${m[1]} ${m[2]} ${m[3]} UTC`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }

  return null;
}

/**
 * Compute status ('open' | 'closing' | 'closed') based on ISO last date.
 */
export function computeJobStatus(lastDateRaw, currentStatus = 'open') {
  const iso = parseDateToIso(lastDateRaw);
  if (!iso) return ALLOWED_JOB_STATUSES.includes(currentStatus) ? currentStatus : 'open';

  const now = new Date(`${todayIso()}T00:00:00Z`).getTime();
  const target = new Date(`${iso}T00:00:00Z`).getTime();
  const diffDays = Math.floor((target - now) / (24 * 60 * 60 * 1000));

  if (diffDays < 0) return 'closed';
  if (diffDays <= PIPELINE_LIMITS.closingSoonDays) return 'closing';
  return 'open';
}

export function extractUrlsFromHtml(html) {
  const urls = new Set();
  const re = /href\s*=\s*["'](https?:\/\/[^"'#\s>]+)["']/gi;
  let m;
  while ((m = re.exec(String(html ?? ''))) !== null) {
    const clean = decodeEntities(m[1]).trim();
    if (clean) urls.add(clean);
  }
  return Array.from(urls);
}

export function pickOfficialUrl(urls, fallbackUrl) {
  for (const u of urls || []) {
    try {
      const host = new URL(u).hostname;
      if (OFFICIAL_HOST_PATTERN.test(host) && !/indgovtjobs|govtjobsblog|govtjobsdiary|blogspot|wordpress/i.test(host)) {
        return u;
      }
    } catch {
      // ignore malformed URL
    }
  }
  return fallbackUrl;
}

export function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

export function isValidHttpUrl(v) {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateJob(job) {
  const errors = [];
  if (!job || typeof job !== 'object') return ['job must be an object'];
  for (const field of [
    'slug',
    'title_en',
    'title_hi',
    'summary_en',
    'summary_hi',
    'board',
    'vacancies',
    'fee_en',
    'fee_hi',
    'eligibility_en',
    'eligibility_hi',
    'official_url',
    'preset_slug',
    'exam_slug',
    'last_verified',
  ]) {
    if (!isNonEmptyString(job[field])) errors.push(`missing/empty ${field}`);
  }
  if (!ALLOWED_JOB_TAGS.includes(job.tag)) errors.push(`invalid tag: ${job.tag}`);
  if (!ALLOWED_QUALIFICATIONS.includes(job.qualification)) errors.push(`invalid qualification: ${job.qualification}`);
  if (!ALLOWED_JOB_STATUSES.includes(job.status)) errors.push(`invalid status: ${job.status}`);
  if (!isValidHttpUrl(job.official_url)) errors.push(`invalid official_url: ${job.official_url}`);
  if (!job.dates || typeof job.dates !== 'object') {
    errors.push('missing dates object');
  } else {
    for (const dKey of ['start', 'last', 'exam']) {
      if (!isNonEmptyString(job.dates[dKey])) errors.push(`missing dates.${dKey}`);
    }
  }
  return errors;
}

export function validateExam(exam) {
  const errors = [];
  if (!exam || typeof exam !== 'object') return ['exam must be an object'];
  for (const field of [
    'slug',
    'title_en',
    'title_hi',
    'short_code',
    'conducting_body',
    'summary_en',
    'summary_hi',
    'eligibility_en',
    'eligibility_hi',
    'official_url',
    'preset_slug',
    'photo_preset_slug',
    'last_verified',
  ]) {
    if (!isNonEmptyString(exam[field])) errors.push(`missing/empty ${field}`);
  }
  if (!ALLOWED_EXAM_CATEGORIES.includes(exam.category)) errors.push(`invalid category: ${exam.category}`);
  if (!isValidHttpUrl(exam.official_url)) errors.push(`invalid official_url: ${exam.official_url}`);
  if (!Array.isArray(exam.upload_specs) || exam.upload_specs.length === 0) {
    errors.push('upload_specs must be a non-empty array');
  }
  return errors;
}

export function validateScheme(scheme) {
  const errors = [];
  if (!scheme || typeof scheme !== 'object') return ['scheme must be an object'];
  for (const field of [
    'slug',
    'title_en',
    'title_hi',
    'summary_en',
    'summary_hi',
    'official_url',
    'last_verified',
  ]) {
    if (!isNonEmptyString(scheme[field])) errors.push(`missing/empty ${field}`);
  }
  if (!ALLOWED_SCHEME_KINDS.includes(scheme.kind)) errors.push(`invalid kind: ${scheme.kind}`);
  if (!ALLOWED_SCHEME_SECTORS.includes(scheme.sector)) errors.push(`invalid sector: ${scheme.sector}`);
  if (!isValidHttpUrl(scheme.official_url)) errors.push(`invalid official_url: ${scheme.official_url}`);
  for (const arrField of ['benefits_en', 'benefits_hi', 'eligibility_en', 'eligibility_hi', 'docs_en', 'docs_hi', 'prep_tools']) {
    if (!Array.isArray(scheme[arrField]) || scheme[arrField].length === 0) {
      errors.push(`${arrField} must be a non-empty array`);
    }
  }
  return errors;
}

/**
 * Extract RSS/Atom entries without external XML dependencies.
 */
export function parseRssItems(xmlText) {
  const items = [];
  const itemBlocks = String(xmlText ?? '').match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || [];

  for (const block of itemBlocks) {
    const pick = tag => {
      const m = block.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return m ? m[1] : '';
    };
    const title = stripHtml(pick('title'));
    let link = stripHtml(pick('link'));
    if (!link) {
      const attrMatch = block.match(/<link\b[^>]*href=["']([^"']+)["']/i);
      if (attrMatch) link = decodeEntities(attrMatch[1]);
    }
    const pubDate = stripHtml(pick('pubDate') || pick('updated') || pick('published'));
    const rawContent = pick('content:encoded') || pick('content') || pick('description') || pick('summary');
    const contentText = stripHtml(rawContent);
    const officialLinks = extractUrlsFromHtml(decodeEntities(rawContent));

    if (title && link) {
      items.push({ title, link, pubDate, contentText, officialLinks });
    }
  }
  return items;
}

/**
 * Quick portal reachability probe. Tries HEAD first; falls back to GET on 403/405/501.
 */
export async function probePortal(url) {
  try {
    let res = await fetchWithRetry(url, { method: 'HEAD', timeoutMs: 9000, retries: 1 });
    if (res.status === 405 || res.status === 403 || res.status === 501) {
      res = await fetchWithRetry(url, { method: 'GET', timeoutMs: 9000, retries: 0 });
    }
    // Any 2xx/3xx response proves the official portal is live and resolving.
    return {
      ok: res.status >= 200 && res.status < 400,
      status: res.status,
      finalUrl: res.url || url,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err.message,
    };
  }
}
