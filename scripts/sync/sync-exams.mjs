import { DATA_FILES } from './config.mjs';
import {
  readJsonSafe,
  writeJsonAtomic,
  fetchWithRetry,
  stripHtml,
  validateExam,
  todayIso,
} from './utils.mjs';

const NOTIFICATION_HINT_RE =
  /\b(notification|notice|advt|advertisement|corrigendum|admit\s*card|result|exam\s*date|apply\s*online|schedule|202[6-9])\b/i;

function extractNoticeSignature(html) {
  const text = stripHtml(html);
  const matches = text.match(
    /[^.|\n]{0,40}\b(?:notification|notice|corrigendum|advt|admit\s*card|exam\s*schedule|apply\s*online)\b[^.|\n]{0,80}/gi
  );
  if (!matches || matches.length === 0) return '';
  return matches
    .filter(m => NOTIFICATION_HINT_RE.test(m))
    .slice(0, 3)
    .map(m => m.trim().slice(0, 100))
    .join(' | ');
}

/**
 * Pipeline 2: Govt Exams — Update ONLY when a new notification signature is detected.
 * Preserves 100% of curated upload_specs, bilingual copy, and preset links.
 * Never bumps `last_verified` blindly just because the date changed.
 */
export async function syncExams({ dryRun = false } = {}) {
  const today = todayIso();
  const report = {
    pipeline: 'exams',
    status: 'ok',
    checked: 0,
    verified: 0,
    unreachable: 0,
    updated: 0,
    errors: [],
    signatures: {},
  };

  const exams = readJsonSafe(DATA_FILES.exams, []);
  if (!Array.isArray(exams) || exams.length === 0) {
    throw new Error('exams.json is empty or invalid');
  }

  const prevMeta = readJsonSafe(DATA_FILES.syncMeta, {});
  const prevSignatures = prevMeta?.pipelines?.exams?.signatures || {};

  const updatedExams = [];
  for (const exam of exams) {
    report.checked++;
    const next = { ...exam };
    try {
      const res = await fetchWithRetry(exam.official_url, {
        method: 'GET',
        timeoutMs: 9000,
        retries: 0,
      });
      if (!res.ok) {
        report.unreachable++;
        report.errors.push(`${exam.slug} (${exam.official_url}): HTTP ${res.status}`);
      } else {
        report.verified++;
        const html = await res.text();
        const sig = extractNoticeSignature(html);
        if (sig) {
          report.signatures[exam.slug] = sig;
          const prevSig = prevSignatures[exam.slug];
          // Update ONLY when we have a baseline AND the notification snippet changed
          if (prevSig && prevSig !== sig) {
            next.last_verified = today;
            report.updated++;
          }
        }
      }
    } catch (err) {
      report.unreachable++;
      report.errors.push(`${exam.slug} (${exam.official_url}): ${err.message}`);
    }

    const vErrs = validateExam(next);
    if (vErrs.length > 0) {
      throw new Error(`Schema validation failed for exam ${exam.slug}: ${vErrs.join(', ')}`);
    }
    updatedExams.push(next);
  }

  if (report.unreachable === report.checked && report.checked > 0) {
    report.status = 'degraded';
  } else if (report.unreachable > 0) {
    report.status = 'partial';
  }

  if (!dryRun && report.updated > 0) {
    writeJsonAtomic(DATA_FILES.exams, updatedExams);
  }

  report.total = updatedExams.length;
  return report;
}
