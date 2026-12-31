import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const HOST = 'formwaala.com';
const SITE_URL = `https://${HOST}`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const verifyOnly = args.has('--verify-only');

// Auto-discover the 32-char hex IndexNow key file at repo root
const keyFile = fs.readdirSync(ROOT).find(f => /^[a-f0-9]{32}\.txt$/i.test(f));
if (!keyFile) {
  console.error('Error: No 32-char hex IndexNow key file (<key>.txt) found in repo root.');
  process.exit(1);
}
const key = fs.readFileSync(path.join(ROOT, keyFile), 'utf8').trim();
const keyLocation = `${SITE_URL}/${keyFile}`;

async function verifyKeyLive() {
  const res = await fetch(keyLocation);
  const body = (await res.text()).trim();
  const ok = res.ok && body === key;
  console.log(JSON.stringify({ verifyKey: keyLocation, status: res.status, matched: ok }));
  return ok;
}

function loadSitemapUrls() {
  const xml = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)]
    .map(m => m[1].trim())
    .filter(u => u.startsWith(SITE_URL));
}

if (verifyOnly) {
  const ok = await verifyKeyLive();
  process.exit(ok ? 0 : 1);
}

const urlList = loadSitemapUrls();
console.log(`Prepared ${urlList.length} URLs for IndexNow (${HOST}).`);

if (dryRun) {
  console.log('Dry run — sample URLs:', urlList.slice(0, 5));
  process.exit(0);
}

const live = await verifyKeyLive();
if (!live) {
  console.error('Aborting submit: key file is not yet live or mismatched on production.');
  process.exit(1);
}

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key,
    keyLocation,
    urlList,
  }),
});

console.log(JSON.stringify({ endpoint: ENDPOINT, status: res.status, submitted: urlList.length }));
if (res.status !== 200 && res.status !== 202) {
  console.error(await res.text());
  process.exit(1);
}
