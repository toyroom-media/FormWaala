import { DATA_FILES } from './config.mjs';
import {
  readJsonSafe,
  writeJsonAtomic,
  probePortal,
  validateScheme,
  todayIso,
} from './utils.mjs';

/**
 * Pipeline 3: Govt Welfare Schemes & Loans Portal Verification
 * Preserves 100% of curated benefits, eligibility, docs checklist, and prep_tools links.
 * Probes each official scheme/loan portal and refreshes `last_verified` only when reachable.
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
  };

  const schemes = readJsonSafe(DATA_FILES.schemes, []);
  if (!Array.isArray(schemes) || schemes.length === 0) {
    throw new Error('schemes.json is empty or invalid');
  }

  const updatedSchemes = [];
  for (const scheme of schemes) {
    report.checked++;
    const next = { ...scheme };
    const probe = await probePortal(scheme.official_url);

    if (probe.ok) {
      report.verified++;
      if (next.last_verified !== today) {
        next.last_verified = today;
        report.updated++;
      }
    } else {
      report.unreachable++;
      report.errors.push(
        `${scheme.slug} (${scheme.official_url}): ${probe.error || `HTTP ${probe.status}`}`
      );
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
