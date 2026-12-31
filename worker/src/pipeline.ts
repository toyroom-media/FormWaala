import { buildDedupHash, expireClosedJobs, insertJob, isDuplicateJob } from './db';
import { extractJobHeuristicFallback, extractJobWithGemini } from './gemini';
import { fetchAndParseFeed } from './rss';
import { RSS_FEEDS, type Env, type SyncReport } from './types';

export interface SyncOptions {
  feeds?: readonly string[];
  limitPerFeed?: number;
  dryRun?: boolean;
  allowFallbackWithoutKey?: boolean;
}

export async function runSyncPipeline(env: Env, opts: SyncOptions = {}): Promise<SyncReport> {
  const startedAt = new Date().toISOString();
  const feeds = opts.feeds ?? RSS_FEEDS;
  const limit = opts.limitPerFeed ?? 15;
  const dryRun = Boolean(opts.dryRun);
  const report: SyncReport = {
    started_at: startedAt,
    finished_at: startedAt,
    feeds: [],
    total_fetched: 0,
    total_skipped: 0,
    total_inserted: 0,
    total_expired: 0,
    dry_run: dryRun,
  };

  const settled = await Promise.allSettled(
    feeds.map(async feed => {
      const stats = { feed, fetched: 0, skipped: 0, inserted: 0, errors: [] as string[] };
      try {
        const items = await fetchAndParseFeed(feed, limit);
        stats.fetched = items.length;

        for (const item of items) {
          try {
            const hash = await buildDedupHash(item.link, item.title);
            if (!dryRun && (await isDuplicateJob(env.DB, item.link, hash))) {
              stats.skipped++;
              continue;
            }

            let extracted;
            if (env.GEMINI_API_KEY) {
              extracted = await extractJobWithGemini(item, env.GEMINI_API_KEY);
            } else if (opts.allowFallbackWithoutKey) {
              extracted = extractJobHeuristicFallback(item);
            } else {
              throw new Error('GEMINI_API_KEY secret is not configured');
            }

            if (!dryRun) {
              await insertJob(env.DB, extracted, feed, item.link, hash);
            }
            stats.inserted++;
          } catch (itemErr) {
            stats.errors.push(`${item.title.slice(0, 50)}: ${itemErr instanceof Error ? itemErr.message : String(itemErr)}`);
          }
        }
      } catch (feedErr) {
        stats.errors.push(feedErr instanceof Error ? feedErr.message : String(feedErr));
      }
      return stats;
    })
  );

  for (const res of settled) {
    if (res.status === 'fulfilled') {
      report.feeds.push(res.value);
      report.total_fetched += res.value.fetched;
      report.total_skipped += res.value.skipped;
      report.total_inserted += res.value.inserted;
    }
  }

  if (!dryRun) {
    report.total_expired = await expireClosedJobs(env.DB);
  }

  report.finished_at = new Date().toISOString();
  return report;
}
