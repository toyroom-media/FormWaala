import { runSyncPipeline } from './pipeline';
import type { Env } from './types';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function isAuthorized(request: Request, env: Env): boolean {
  if (!env.ADMIN_SECRET) return false;
  const auth = request.headers.get('Authorization') || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const header = request.headers.get('X-Admin-Secret')?.trim() || '';
  return bearer === env.ADMIN_SECRET || header === env.ADMIN_SECRET;
}

export default {
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      runSyncPipeline(env).then(report => {
        console.log('[FormWaala Cron] Sync complete:', JSON.stringify(report));
      })
    );
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return json({ ok: true, service: 'formwaala-jobs-cron', time: new Date().toISOString() });
    }
    if (url.pathname === '/sync' && request.method === 'POST') {
      if (!isAuthorized(request, env)) {
        return json({ error: 'Unauthorized. Provide valid ADMIN_SECRET.' }, 401);
      }
      const dryRun = url.searchParams.get('dryRun') === 'true';
      const report = await runSyncPipeline(env, { dryRun, allowFallbackWithoutKey: dryRun });
      return json(report);
    }
    return json({ error: 'Not found' }, 404);
  },
};
