import { hydrateJobRow } from '../../../worker/src/db';
import type { Env } from '../../../worker/src/types';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '20', 10) || 20));
  const offset = (page - 1) * limit;

  const q = (url.searchParams.get('q') || '').trim();
  const category = (url.searchParams.get('category') || '').trim();
  const state = (url.searchParams.get('state') || '').trim();
  const qualification = (url.searchParams.get('qualification') || '').trim();
  const closingSoon = url.searchParams.get('closingSoon') === 'true';
  const status = (url.searchParams.get('status') || 'active').trim();

  const where: string[] = [];
  const binds: unknown[] = [];

  if (status === 'active' || status === 'expired') {
    binds.push(status);
    where.push(`status = ?${binds.length}`);
  }
  if (category) {
    binds.push(category);
    where.push(`category = ?${binds.length}`);
  }
  if (state) {
    binds.push(state);
    where.push(`state = ?${binds.length}`);
  }
  if (qualification) {
    binds.push(`%${qualification}%`);
    where.push(`qualification LIKE ?${binds.length}`);
  }
  if (closingSoon) {
    where.push(`last_date IS NOT NULL AND last_date >= date('now') AND last_date <= date('now', '+7 days')`);
  }
  if (q) {
    const like = `%${q}%`;
    binds.push(like, like, like);
    const i = binds.length;
    where.push(`(title_en LIKE ?${i - 2} OR title_hi LIKE ?${i - 1} OR board LIKE ?${i})`);
  }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const countRes = await env.DB.prepare(`SELECT COUNT(*) as total FROM jobs ${clause}`)
    .bind(...binds)
    .first<{ total: number }>();

  const rows = await env.DB.prepare(
    `SELECT * FROM jobs ${clause}
     ORDER BY CASE WHEN last_date IS NULL THEN 1 ELSE 0 END, last_date ASC, created_at DESC
     LIMIT ?${binds.length + 1} OFFSET ?${binds.length + 2}`
  )
    .bind(...binds, limit, offset)
    .all<Record<string, unknown>>();

  const items = (rows.results || []).map(hydrateJobRow);
  const total = Number(countRes?.total || 0);

  return new Response(
    JSON.stringify({
      page,
      limit,
      total,
      total_pages: Math.max(1, Math.ceil(total / limit)),
      items,
    }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    }
  );
};
