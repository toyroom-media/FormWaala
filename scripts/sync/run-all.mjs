import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_FILES, ROOT_DIR } from './config.mjs';
import { readJsonSafe, writeJsonAtomic } from './utils.mjs';
import { syncJobs } from './sync-jobs.mjs';
import { syncExams } from './sync-exams.mjs';
import { syncSchemes } from './sync-schemes.mjs';

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const skipBuild = args.has('--skip-build');
const strict = args.has('--strict');

async function runIsolated(name, fn) {
  const start = Date.now();
  try {
    const result = await fn({ dryRun });
    return {
      ...result,
      duration_ms: Date.now() - start,
    };
  } catch (err) {
    return {
      pipeline: name,
      status: 'failed',
      duration_ms: Date.now() - start,
      errors: [err.message || String(err)],
    };
  }
}

async function main() {
  const startedAt = new Date().toISOString();
  console.log(`[sync] Starting FormWaala 24h data sync (${dryRun ? 'DRY RUN' : 'LIVE'}) at ${startedAt}`);

  // Run all 3 pipelines in isolation — failure in one never stops the other two.
  const [jobs, exams, schemes] = await Promise.all([
    runIsolated('jobs', syncJobs),
    runIsolated('exams', syncExams),
    runIsolated('schemes', syncSchemes),
  ]);

  const finishedAt = new Date().toISOString();
  const pipelines = { jobs, exams, schemes };
  const statuses = Object.values(pipelines).map(p => p.status);
  const failedCount = statuses.filter(s => s === 'failed').length;

  let overall = 'ok';
  if (failedCount === 3) overall = 'failed';
  else if (failedCount > 0 || statuses.includes('degraded')) overall = 'degraded';
  else if (statuses.includes('partial')) overall = 'partial';

  const meta = {
    started_at: startedAt,
    finished_at: finishedAt,
    overall_status: overall,
    dry_run: dryRun,
    pipelines,
    build: { ran: false, ok: null },
  };

  const hasRealChanges =
    (jobs.added ?? 0) > 0 ||
    (jobs.updated ?? 0) > 0 ||
    (exams.updated ?? 0) > 0 ||
    (schemes.updated ?? 0) > 0;

  if (!dryRun && !skipBuild && hasRealChanges && failedCount < 3) {
    try {
      console.log('[sync] New notifications detected — rebuilding static site & sitemap via scripts/build-v1.mjs...');
      execFileSync(process.execPath, [path.join(ROOT_DIR, 'scripts', 'build-v1.mjs')], {
        cwd: ROOT_DIR,
        stdio: 'inherit',
      });
      meta.build = { ran: true, ok: true };
    } catch (err) {
      meta.build = { ran: true, ok: false, error: err.message };
      meta.overall_status = 'degraded';
    }
  } else if (!hasRealChanges) {
    console.log('[sync] No new notifications detected — skipping rebuild & commit.');
  }

  const prevMeta = readJsonSafe(DATA_FILES.syncMeta, {});
  const fsExistsMeta =
    fs.existsSync(DATA_FILES.syncMeta) &&
    (Object.keys(prevMeta?.pipelines?.exams?.signatures || {}).length > 0 ||
      Object.keys(prevMeta?.pipelines?.schemes?.signatures || {}).length > 0);

  // Check if we need to save an initial notification baseline without triggering a site rebuild
  const hasNewBaseline =
    Object.keys(exams.signatures || {}).length > 0 ||
    Object.keys(schemes.signatures || {}).length > 0;

  if (!dryRun && (hasRealChanges || (!fsExistsMeta && hasNewBaseline))) {
    writeJsonAtomic(DATA_FILES.syncMeta, meta);
  }

  console.log(
    `[sync] Finished with status="${meta.overall_status}" | ` +
      `jobs(add:${jobs.added ?? 0}, upd:${jobs.updated ?? 0}, cls:${jobs.closed ?? 0}, ${jobs.status}) | ` +
      `exams(ver:${exams.verified ?? 0}/${exams.checked ?? 0}, ${exams.status}) | ` +
      `schemes(ver:${schemes.verified ?? 0}/${schemes.checked ?? 0}, ${schemes.status})`
  );

  if (failedCount === 3 || (strict && meta.overall_status !== 'ok')) {
    process.exitCode = 1;
  }
}

main();
