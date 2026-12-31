import type { RawFeedItem } from './types';

function decodeEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, n) => {
      const code = parseInt(n, 10);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    });
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(re);
  return m ? decodeEntities(m[1]).trim() : '';
}

function extractAtomLink(block: string): string {
  const alt = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (alt) return decodeEntities(alt[1]).trim();
  const any = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (any) return decodeEntities(any[1]).trim();
  return extractTag(block, 'link');
}

export function extractOfficialLinks(html: string): string[] {
  const found = new Set<string>();
  const re = /https?:\/\/[^\s"'<>)]+/gi;
  const matches = html.match(re) || [];
  for (const raw of matches) {
    const clean = raw.replace(/[.,;]+$/, '');
    try {
      const u = new URL(clean);
      const host = u.hostname.toLowerCase();
      if (host.endsWith('.gov.in') || host.endsWith('.nic.in') || host.endsWith('.ac.in')) {
        found.add(u.toString());
      }
    } catch {
      // ignore invalid URLs
    }
  }
  return Array.from(found).slice(0, 10);
}

export function parseFeedXml(xml: string, sourceFeed: string, limit = 15): RawFeedItem[] {
  const items: RawFeedItem[] = [];
  const rssMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const atomMatches = rssMatches.length ? [] : (xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || []);
  const blocks = (rssMatches.length ? rssMatches : atomMatches).slice(0, limit);

  for (const block of blocks) {
    const title = stripTags(extractTag(block, 'title')).slice(0, 260);
    const link = (rssMatches.length ? extractTag(block, 'link') : extractAtomLink(block)).trim();
    const pubDate =
      extractTag(block, 'pubDate') ||
      extractTag(block, 'updated') ||
      extractTag(block, 'published') ||
      new Date().toISOString();

    const rawBody =
      extractTag(block, 'content:encoded') ||
      extractTag(block, 'content') ||
      extractTag(block, 'description') ||
      extractTag(block, 'summary') ||
      '';

    if (!title || !link) continue;

    const officialLinks = extractOfficialLinks(rawBody);
    const contentText = stripTags(rawBody).slice(0, 6000);

    items.push({
      source_feed: sourceFeed,
      title,
      link,
      pubDate,
      contentHtml: rawBody.slice(0, 12000),
      contentText,
      officialLinks,
    });
  }

  return items;
}

export async function fetchAndParseFeed(feedUrl: string, limit = 15, timeoutMs = 12000): Promise<RawFeedItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(feedUrl, {
      headers: {
        'User-Agent': 'FormWaalaJobBot/1.0 (+https://formwaala.pages.dev/jobs)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${feedUrl}`);
    }
    const xml = await res.text();
    return parseFeedXml(xml, feedUrl, limit);
  } finally {
    clearTimeout(timer);
  }
}
