// Local dry-run against the 3 real RSS feeds (zero D1 writes).
// Usage: node worker/scripts/dry-run.mjs

const FEEDS = [
  'https://www.indgovtjobs.in/feeds/posts/default?alt=rss',
  'https://govtjobsblog.in/feed',
  'https://govtjobsdiary.com/feed',
];

function decodeEntities(input) {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ');
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? decodeEntities(m[1]).trim() : '';
}

function parseXml(xml, limit = 15) {
  const rss = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const atom = rss.length ? [] : (xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || []);
  return (rss.length ? rss : atom).slice(0, limit).map(block => {
    const title = stripTags(extractTag(block, 'title'));
    const link = extractTag(block, 'link') || (block.match(/<link[^>]*href=["']([^"']+)["']/i)?.[1] || '');
    const body = extractTag(block, 'content:encoded') || extractTag(block, 'description') || '';
    const govLinks = [...new Set((body.match(/https?:\/\/[^\s"'<>)]+/gi) || []).filter(u => /\.(gov|nic|ac)\.in\b/i.test(u)))];
    return { title, link, bodyText: stripTags(body).slice(0, 300), govLinks };
  }).filter(i => i.title && i.link);
}

(async () => {
  let totalItems = 0;
  for (const feed of FEEDS) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(feed, {
        headers: { 'User-Agent': 'FormWaalaJobBot/1.0 (+https://formwaala.pages.dev/jobs)' },
        signal: controller.signal,
      });
      clearTimeout(t);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const items = parseXml(xml, 15);
      totalItems += items.length;
      console.log(`✅ ${feed} → ${items.length} items parsed`);
      if (items[0]) {
        console.log(`   Sample: "${items[0].title.slice(0, 75)}" | govLinks=${items[0].govLinks.length}`);
      }
    } catch (err) {
      console.log(`⚠️ ${feed} → ERROR: ${err.message}`);
    }
  }
  console.log(`\nDry-run complete. Total parsed items: ${totalItems}`);
})();
