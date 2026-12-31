import { DATA_FILES } from './config.mjs';
import {
  readJsonSafe,
  writeJsonAtomic,
  fetchWithRetry,
  stripHtml,
  validateScheme,
  todayIso,
} from './utils.mjs';

const SCHEME_NOTICE_RE =
  /\b(notification|notice|update|circular|guideline|phase\s*\d|apply\s*now|registration|new\s*scheme|launch|202[6-9])\b/i;

function extractNoticeSignature(html) {
  const text = stripHtml(html);
  const matches = text.match(
    /[^.|\n]{0,40}\b(?:notification|notice|circular|guideline|new\s*scheme|phase\s*\d|registration\s*open)\b[^.|\n]{0,80}/gi
  );
  if (!matches || matches.length === 0) return '';
  return matches
    .filter(m => SCHEME_NOTICE_RE.test(m))
    .slice(0, 3)
    .map(m => m.trim().slice(0, 100))
    .join(' | ');
}

/**
 * Pipeline 3: Govt Welfare Schemes & Loans — Update ONLY when a new notification is detected.
 * Preserves 100% of curated benefits, eligibility, docs checklist, and prep_tools links.
 * Never bumps `last_verified` blindly just because the date changed.
 */
export async function syncSchemes({ dryRun = false } = {}) {
  const today = todayIso();
  const report = {
    pipeline: 'schemes',
    status: 'ok',
    checked: 0,
    verified: 0,
    unreachable: 0,
    updated: 0,
    errors: [],
    signatures: {},
  };

  const schemes = readJsonSafe(DATA_FILES.schemes, []);
  if (!Array.isArray(schemes) || schemes.length === 0) {
    throw new Error('schemes.json is empty or invalid');
  }

  const prevMeta = readJsonSafe(DATA_FILES.syncMeta, {});
  const prevSignatures = prevMeta?.pipelines?.schemes?.signatures || {};

  const updatedSchemes = [];
  for (const scheme of schemes) {
    report.checked++;
    const next = { ...scheme };
    try {
      const res = await fetchWithRetry(scheme.official_url, {
        method: 'GET',
        timeoutMs: 9000,
        retries: 0,
      });
      if (!res.ok) {
        report.unreachable++;
        report.errors.push(`${scheme.slug} (${scheme.official_url}): HTTP ${res.status}`);
      } else {
        report.verified++;
        const html = await res.text();
        const sig = extractNoticeSignature(html);
        if (sig) {
          report.signatures[scheme.slug] = sig;
          const prevSig = prevSignatures[scheme.slug];
          // Update ONLY when we have a baseline AND the notification snippet changed
          if (prevSig && prevSig !== sig) {
            next.last_verified = today;
            report.updated++;
          }
        }
      }
    } catch (err) {
      report.unreachable++;
      report.errors.push(`${scheme.slug} (${scheme.official_url}): ${err.message}`);
    }

    const vErrs = validateScheme(next);
    if (vErrs.length > 0) {
      throw new Error(`Schema validation failed for scheme ${scheme.slug}: ${vErrs.join(', ')}`);
    }
    updatedSchemes.push(next);
  }

  if (report.unreachable === report.checked && report.checked > 0) {
    report.status = 'degraded';
  } else if (report.unreachable > 0) {
    report.status = 'partial';
  }

  if (!dryRun && report.updated > 0) {
    writeJsonAtomic(DATA_FILES.schemes, updatedSchemes);
  }

  report.total = updatedSchemes.length;
  return report;
}
