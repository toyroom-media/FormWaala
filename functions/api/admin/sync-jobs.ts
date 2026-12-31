import { runSyncPipeline } from '../../../worker/src/pipeline';
import type { Env } from '../../../worker/src/types';

function unauthorized(): Response {
  return new Response(JSON.stringify({ error: 'Unauthorized. Provide valid ADMIN_SECRET header.' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.ADMIN_SECRET) {
    return new Response(JSON.stringify({ error: 'ADMIN_SECRET secret is not configured.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const auth = request.headers.get('Authorization') || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const header = (request.headers.get('X-Admin-Secret') || '').trim();
  if (bearer !== env.ADMIN_SECRET && header !== env.ADMIN_SECRET) {
    return unauthorized();
  }

  const url = new URL(request.url);
  const dryRun = url.searchParams.get('dryRun') === 'true';
  const report = await runSyncPipeline(env, {
    dryRun,
    allowFallbackWithoutKey: dryRun,
  });

  return new Response(JSON.stringify(report, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
