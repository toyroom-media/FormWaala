import { DATA_FILES } from './config.mjs';
import {
  readJsonSafe,
  writeJsonAtomic,
  probePortal,
  validateExam,
  todayIso,
} from './utils.mjs';

/**
 * Pipeline 2: Govt Exams & Official Portal Verification
 * Preserves 100% of curated upload_specs, bilingual copy, and preset links.
 * Probes each official exam portal and refreshes `last_verified` only when reachable.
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
  };

  const exams = readJsonSafe(DATA_FILES.exams, []);
  if (!Array.isArray(exams) || exams.length === 0) {
    throw new Error('exams.json is empty or invalid');
  }

  const updatedExams = [];
  for (const exam of exams) {
    report.checked++;
    const next = { ...exam };
    const probe = await probePortal(exam.official_url);

    if (probe.ok) {
      report.verified++;
      if (next.last_verified !== today) {
        next.last_verified = today;
        report.updated++;
      }
    } else {
      report.unreachable++;
      report.errors.push(
        `${exam.slug} (${exam.official_url}): ${probe.error || `HTTP ${probe.status}`}`
      );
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
