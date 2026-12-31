import { hydrateJobRow } from '../../../worker/src/db';
import type { Env } from '../../../worker/src/types';

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const slug = String(params.slug || '').trim();
  if (!slug) {
    return new Response(JSON.stringify({ error: 'Missing slug' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const row = await env.DB.prepare('SELECT * FROM jobs WHERE slug = ?1 LIMIT 1')
    .bind(slug)
    .first<Record<string, unknown>>();

  if (!row) {
    return new Response(JSON.stringify({ error: 'Job not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  return new Response(JSON.stringify(hydrateJobRow(row)), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800',
    },
  });
};
