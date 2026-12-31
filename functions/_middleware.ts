/**
 * Cloudflare Pages Middleware
 * 301-redirects the legacy formwaala.pages.dev production host
 * to the canonical custom domain https://formwaala.com,
 * preserving pathname and query string.
 */
export async function onRequest(context: EventContext<unknown, string, unknown>) {
  const url = new URL(context.request.url);
  if (url.hostname.toLowerCase() === 'formwaala.pages.dev') {
    const target = `https://formwaala.com${url.pathname}${url.search}`;
    return new Response(null, {
      status: 301,
      headers: {
        Location: target,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }
  return context.next();
}
