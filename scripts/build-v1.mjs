import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const SITE_URL = (process.env.SITE_URL || 'https://formwaala.com').replace(/\/+$/, '');
const BRAND_SAME_AS = ['https://github.com/toyroom-media/FormWaala'];

// Load typed JSON seed data from /src/data/
const readJson = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data', name), 'utf8'));
const JOBS = readJson('jobs.json');
const EXAMS = readJson('exams.json');
const PRESETS = readJson('presets.json');
const SCHEMES = readJson('schemes.json');
const BLOG = fs.existsSync(path.join(ROOT, 'src/data/blog.json')) ? readJson('blog.json') : [];
const TOOL_SEO = fs.existsSync(path.join(ROOT, 'src/data/tool-seo.json')) ? readJson('tool-seo.json') : {};
const DEEP = fs.existsSync(path.join(ROOT, 'src/data/deep-details.json')) ? readJson('deep-details.json') : { jobs: {}, exams: {}, schemes: {} };
const COMPARE = fs.existsSync(path.join(ROOT, 'src/data/compare.json')) ? readJson('compare.json') : [];
const renderDeepTable = d => {
  if (!d || !d.rows || !d.rows.length) return '';
  return `<section class="fw-card" style="margin-bottom:1.25rem;">
    <h2 class="fw-h2" style="margin-bottom:0.75rem;">${esc(d.heading)}</h2>
    <div class="fw-table-wrap">
      <table class="fw-table">
        <thead><tr>${d.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${d.rows.map(r => `<tr>${r.map((c, i) => `<td>${i === 0 ? `<strong>${esc(c)}</strong>` : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    ${d.note ? `<p style="margin-top:0.75rem;">${esc(d.note)}</p>` : ''}
  </section>`;
};
const SYNC_META = fs.existsSync(path.join(ROOT, 'src/data/sync-meta.json')) ? readJson('sync-meta.json') : {};
const EN = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/i18n/en.json'), 'utf8'));
const HI = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/i18n/hi.json'), 'utf8'));
const UPDATED_DATE = (SYNC_META.finished_at || new Date().toISOString()).slice(0, 10);

// Load preserved 30 existing tools catalog from assets/data.js
const dataCode = fs.readFileSync(path.join(ROOT, 'assets/data.js'), 'utf8');
const sandbox = { window: {}, document: { createElement: () => ({}), head: { appendChild: () => {} } } };
vm.createContext(sandbox);
vm.runInContext(`${dataCode}\n;globalThis.__EX = { FW_TOOLS, FW_ICON_PATHS, FW_CAT_COLORS };`, sandbox);
const { FW_TOOLS } = sandbox.__EX;

// Map all 30 existing working tools into clean V1 filter groups
const TOOL_GROUP_MAP = {
  'photo-resizer-200kb': 'Photo & Sign',
  'signature-resizer': 'Photo & Sign',
  'background-remover': 'Photo & Sign',
  'logo-bg-remover': 'Photo & Sign',
  'whatsapp-dp-resizer': 'Photo & Sign',
  'metadata-remover': 'Photo & Sign',
  'pdf-scanner': 'PDF',
  'pdf-merge': 'PDF',
  'pdf-split': 'PDF',
  'pdf-compressor': 'PDF',
  'pdf-password': 'PDF',
  'pdf-to-image': 'PDF',
  'pdf-watermark': 'PDF',
  'assignment-pdf-maker': 'PDF',
  'passport-photo-maker': 'Print & ID',
  'resume-maker': 'Print & ID',
  'visiting-card-maker': 'Print & ID',
  'visiting-card-scanner': 'Print & ID',
  'poster-maker': 'Print & ID',
  'price-list-maker': 'Print & ID',
  'upi-qr-maker': 'Shop & Other',
  'invoice-maker': 'Shop & Other',
  'cash-bill-maker': 'Shop & Other',
  'barcode-generator': 'Shop & Other',
  'qr-scanner': 'Shop & Other',
  'file-converter': 'Shop & Other',
  'notes-ocr': 'Shop & Other',
  'hindi-ocr': 'Shop & Other',
  'audio-to-text': 'Shop & Other',
  'video-compressor': 'Shop & Other',
};

const TOOL_GROUP_HI = {
  'Photo & Sign': 'फोटो व साइन',
  PDF: 'PDF टूल्स',
  'Print & ID': 'प्रिंट व ID',
  'Shop & Other': 'दुकान व अन्य',
};

const esc = v =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const minifyHtml = (html) => {
  const saved = [];
  const masked = String(html).replace(/<(script|style|pre|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi, (m) => {
    saved.push(m);
    return `\u0000__SAVED_${saved.length - 1}__\u0000`;
  });
  return masked
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .trim()
    .replace(/\u0000__SAVED_(\d+)__\u0000/g, (_, i) => saved[Number(i)]);
};

const writeFile = (rel, content) => {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const out = rel.endsWith('.html') ? minifyHtml(content) : content;
  fs.writeFileSync(full, out, 'utf8');
};

// Bundle & minify the 3 M3/core stylesheets into one render-blocking request
const minifyCss = css =>
  String(css)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();

const bundledCss = ['assets/m3-tokens.css', 'assets/styles.css', 'assets/m3-components.css']
  .map(f => fs.readFileSync(path.join(ROOT, f), 'utf8'))
  .map(minifyCss)
  .join('\n');
writeFile('assets/bundle.min.css', bundledCss);

const bi = (en, hi, tag = 'span', extra = '') =>
  `<${tag}${extra ? ' ' + extra : ''} data-en="${esc(en)}" data-hi="${esc(hi)}">${esc(en)}</${tag}>`;

const SITEMAP_URLS = [];
const today = new Date().toISOString().slice(0, 10);
const isoOrToday = d => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : today);
const breadcrumbLd = items => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, route], idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name,
    item: `${SITE_URL}${route}`,
  })),
});
const trackUrl = (routePath, priority = '0.8', freq = 'weekly', lastmod = today, bucket = 'core') => {
  SITEMAP_URLS.push({ loc: `${SITE_URL}${routePath}`, priority, freq, lastmod: isoOrToday(lastmod), bucket });
};

// Build universal search index across ALL 4 pillars
const SEARCH_INDEX = [
  ...JOBS.map(j => ({
    t: j.title_en, th: j.title_hi, b: 'Job', bh: 'नौकरी', u: `/jobs/${j.slug}/`,
    s: `${j.title_en} ${j.title_hi} ${j.board} ${j.tag} ${j.qualification}`.toLowerCase(),
  })),
  ...EXAMS.map(e => ({
    t: e.title_en, th: e.title_hi, b: 'Exam', bh: 'परीक्षा', u: `/exams/${e.slug}/`,
    s: `${e.title_en} ${e.title_hi} ${e.short_code} ${e.category} ${e.sub_category || ''} ${e.state || ''} ${e.conducting_body}`.toLowerCase(),
  })),
  ...FW_TOOLS.map(t => ({
    t: t.en.title, th: t.hi.title, b: 'Tool', bh: 'टूल', u: `/tools/${t.id}/`,
    s: `${t.en.title} ${t.hi.title} ${t.en.desc} ${t.kw}`.toLowerCase(),
  })),
  ...SCHEMES.map(sc => ({
    t: sc.title_en, th: sc.title_hi, b: sc.kind === 'loan' ? 'Loan' : 'Scheme', bh: sc.kind === 'loan' ? 'लोन' : 'योजना', u: `/schemes/${sc.slug}/`,
    s: `${sc.title_en} ${sc.title_hi} ${sc.sector} ${sc.level || ''} ${sc.state || ''} ${sc.category || ''} ${sc.kind} ${sc.summary_en}`.toLowerCase(),
  })),
  ...BLOG.map(post => ({
    t: post.title_en, th: post.title_hi, b: 'Guide', bh: 'गाइड', u: `/blog/${post.slug}/`,
    s: `${post.title_en} ${post.title_hi} ${post.category} ${post.summary_en}`.toLowerCase(),
  })),
  ...COMPARE.map(c => ({
    t: c.title, th: c.title, b: 'Compare', bh: 'तुलना', u: `/compare/${c.slug}/`,
    s: `${c.title} ${c.type} ${c.summary}`.toLowerCase(),
  })),
];
writeFile('assets/search-index.js', `window.FW_SEARCH_INDEX = ${JSON.stringify(SEARCH_INDEX)};\n`);

function fmtDate(d) {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return d || '';
  const dt = new Date(`${d}T00:00:00Z`);
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

const JOB_TAG_HI = { all: 'सभी', Latest: 'ताज़ा', 'Admit Card': 'एडमिट कार्ड', Result: 'परिणाम' };
const QUAL_HI = { '10th': '10वीं पास', '12th': '12वीं पास', Graduate: 'स्नातक' };
const EXAM_CAT_HI = { all: 'सभी', SSC: 'SSC', UPSC: 'UPSC', Railways: 'रेलवे', Banking: 'बैंकिंग', NTA: 'NTA', State: 'राज्य' };
const SECTOR_HI = { all: 'सभी क्षेत्र', Students: 'छात्र', 'Business / MSME': 'व्यापार / MSME', Housing: 'आवास', Health: 'स्वास्थ्य', Farmers: 'किसान', Solar: 'सोलर' };

function statusBadge(status) {
  if (status === 'closed') return `<span class="fw-badge fw-badge-red" data-en="Applications Closed" data-hi="आवेदन बंद">Applications Closed</span>`;
  if (status === 'closing') return `<span class="fw-badge fw-badge-amber" data-en="Closing Soon" data-hi="जल्द समाप्त">Closing Soon</span>`;
  return `<span class="fw-badge fw-badge-green" data-en="Open" data-hi="सक्रिय">Open</span>`;
}

function pageShell({ route, nav, title, description, jsonLd, body, extraScripts = '', dataTool = '' }) {
  const canonical = `${SITE_URL}${route}`;
  const navCurr = key => (nav === key ? ' aria-current="page"' : '');
  const safeTitle = (() => {
    const raw = String(title || 'FormWaala').replace(/\s+/g, ' ').trim();
    if (raw.length <= 62) return raw;
    const brand = ' | FormWaala';
    const base = raw.endsWith(brand) ? raw.slice(0, -brand.length) : raw;
    const limit = 62 - brand.length - 1;
    // Keep distinguishing text after "—" when the base has a real identifier (e.g. "IDBI Jobs 2026 — 1100 JAM")
    const stripped = base.replace(/\s+[—–]\s+(?:Dates|Pattern|Benefits|Free).*$/i, '').trim();
    const candidates = [
      stripped,
      stripped.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim(),
      stripped.split(/\s+\/\s+/)[0].trim(),
    ].filter(c => c.length >= 12);
    const fit = candidates.find(c => c.length + brand.length <= 62);
    if (fit) return `${fit}${brand}`;
    const target = candidates[0] || base;
    const cut = target.slice(0, limit).replace(/\s+\S*$/, '').trim();
    return `${cut || target.slice(0, limit)}…${brand}`;
  })();
  const safeDesc = (() => {
    let raw = String(description || '').replace(/\s+/g, ' ').trim();
    if (raw.length < 110) {
      raw = `${raw} Free, fast, bilingual (EN/HI) utility on FormWaala — no login, no uploads, always linking official .gov.in portals.`.trim();
    }
    if (raw.length <= 155) return raw;
    const cut = raw.slice(0, 152).replace(/\s+\S*$/, '').trim();
    return `${cut}…`;
  })();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-5M22PHX5"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
  </script>
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2490106303259267"
     crossorigin="anonymous"></script>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#2563EB" />
  <title>${esc(safeTitle)}</title>
  <meta name="description" content="${esc(safeDesc)}" />
  <meta name="robots" content="index, follow" />
  ${route === '/' ? '<meta name="msvalidate.01" content="281FBE3A6F63B8A37F0A1A50ADAB821E" />' : ''}
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="icon" href="/favicon.ico" sizes="48x48" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/site.webmanifest" />
  <meta name="apple-mobile-web-app-title" content="FormWaala" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="FormWaala" />
  <meta property="og:title" content="${esc(safeTitle)}" />
  <meta property="og:description" content="${esc(safeDesc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${SITE_URL}/og-default.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="FormWaala — Indian Govt Jobs, Exams, Schemes & 30 Free On-Device Tools" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(safeTitle)}" />
  <meta name="twitter:description" content="${esc(safeDesc)}" />
  <meta name="twitter:image" content="${SITE_URL}/og-default.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/bundle.min.css?v=20261231n" />
  <script>try{if(localStorage.getItem('fw-theme')==='dark')document.documentElement.classList.add('dark');}catch(e){}</script>
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body${dataTool ? ` data-initial-tool="${esc(dataTool)}"` : ''} class="fw-v1 min-h-screen flex flex-col">
  <a href="#main-content" class="fw-skip-link" data-en="Skip to main content" data-hi="मुख्य सामग्री पर जाएं">Skip to main content</a>
  <header class="fw-header">
    <div class="fw-container fw-header-inner">
      <a href="/" class="fw-brand" aria-label="FormWaala Home">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
          <rect x="0" y="0" width="32" height="32" rx="8" fill="#2563EB"/>
          <path d="M9 6.5h9.5L23 11v14.5a1.5 1.5 0 0 1-1.5 1.5h-12.5a1.5 1.5 0 0 1-1.5-1.5v-17.5a1.5 1.5 0 0 1 1.5-1.5Z" fill="#FFFFFF"/>
          <path d="M18.5 6.5V11H23" fill="#DBEAFE"/>
          <rect x="10.5" y="13.5" width="9" height="2" rx="1" fill="#2563EB"/>
          <rect x="10.5" y="17.5" width="6.5" height="2" rx="1" fill="#93C5FD"/>
          <rect x="10.5" y="21.5" width="4.5" height="2" rx="1" fill="#93C5FD"/>
          <circle cx="22.5" cy="22.5" r="5.5" fill="#059669" stroke="#2563EB" stroke-width="1.5"/>
          <path d="M20 22.6l1.7 1.7 3.4-3.6" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span class="fw-wordmark"><span class="fw-wordmark-form">Form</span><span class="fw-wordmark-waala">Waala</span></span>
      </a>
      <nav class="fw-nav-desktop" aria-label="Primary navigation">
        <a href="/jobs/" class="fw-nav-link"${navCurr('jobs')} data-en="Jobs" data-hi="नौकरियाँ">Jobs</a>
        <a href="/exams/" class="fw-nav-link"${navCurr('exams')} data-en="Exams" data-hi="परीक्षाएं">Exams</a>
        <a href="/tools/" class="fw-nav-link"${navCurr('tools')} data-en="Tools" data-hi="टूल्स">Tools</a>
        <a href="/schemes/" class="fw-nav-link"${navCurr('schemes')} data-en="Schemes & Loans" data-hi="योजनाएं व लोन">Schemes &amp; Loans</a>
      </nav>
      <div class="fw-header-actions">
        <button type="button" id="fw-lang-toggle" onclick="toggleFwLang()" class="fw-lang-btn" aria-label="Switch to Hindi">हिं</button>
        ${nav === 'home' ? '' : `<button type="button" id="fw-header-search-btn" class="fw-icon-btn fw-header-search-desktop" aria-label="Search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </button>`}
        <button type="button" id="fw-theme-toggle" onclick="toggleFwTheme()" class="fw-icon-btn theme-toggle-btn" aria-label="Toggle dark theme" title="Toggle theme">
          <svg class="theme-icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
          <svg class="theme-icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
        </button>
      </div>
    </div>
  </header>

  <main id="main-content" class="flex-1 fw-container" style="padding-top:1.25rem;padding-bottom:2.5rem;">
    ${body}
  </main>

  <footer class="fw-footer">
    <div class="fw-container" style="display:flex;flex-direction:column;gap:0.875rem;">
      <div class="fw-disclaimer-box">
        <strong data-en="${esc(EN.chrome.disclaimer_title)}" data-hi="${esc(HI.chrome.disclaimer_title)}">${esc(EN.chrome.disclaimer_title)}</strong>
        <span data-en="${esc(EN.chrome.disclaimer_body)}" data-hi="${esc(HI.chrome.disclaimer_body)}">${esc(EN.chrome.disclaimer_body)}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem;">
          <span>© 2026 <strong>FormWaala</strong></span>
          <span class="fw-trust-pill" data-en="${esc(EN.chrome.privacy_badge)}" data-hi="${esc(HI.chrome.privacy_badge)}">${esc(EN.chrome.privacy_badge)}</span>
          <span style="font-size:0.75rem;color:#475569;"><span data-en="${esc(EN.chrome.updated_label)}" data-hi="${esc(HI.chrome.updated_label)}">${esc(EN.chrome.updated_label)}</span> ${esc(fmtDate(UPDATED_DATE))}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:1rem;font-weight:600;">
          <a href="/jobs/" class="hover:underline" data-en="${esc(EN.nav.jobs)}" data-hi="${esc(HI.nav.jobs)}">${esc(EN.nav.jobs)}</a>
          <a href="/exams/" class="hover:underline" data-en="${esc(EN.nav.exams)}" data-hi="${esc(HI.nav.exams)}">${esc(EN.nav.exams)}</a>
          <a href="/tools/" class="hover:underline" data-en="${esc(EN.nav.tools)}" data-hi="${esc(HI.nav.tools)}">${esc(EN.nav.tools)}</a>
          <a href="/schemes/" class="hover:underline" data-en="${esc(EN.nav.schemes_short)}" data-hi="${esc(HI.nav.schemes_short)}">${esc(EN.nav.schemes_short)}</a>
          <a href="/blog/" class="hover:underline" data-en="Guides" data-hi="गाइड">Guides</a>
          <a href="/compare/" class="hover:underline" data-en="Compare" data-hi="तुलना">Compare</a>
          <a href="/trust/" class="fw-link" data-en="${esc(EN.chrome.trust_link)}" data-hi="${esc(HI.chrome.trust_link)}">${esc(EN.chrome.trust_link)}</a>
        </div>
      </div>
    </div>
  </footer>

  <nav class="fw-mobile-nav" aria-label="Mobile navigation">
    <a href="/" class="fw-mnav-link"${navCurr('home')}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
      <span data-en="Home" data-hi="होम">Home</span>
    </a>
    <a href="/jobs/" class="fw-mnav-link"${navCurr('jobs')}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
      <span data-en="Jobs" data-hi="नौकरियाँ">Jobs</span>
    </a>
    <a href="/exams/" class="fw-mnav-link"${navCurr('exams')}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
      <span data-en="Exams" data-hi="परीक्षाएं">Exams</span>
    </a>
    <a href="/tools/" class="fw-mnav-link"${navCurr('tools')}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
      <span data-en="Tools" data-hi="टूल्स">Tools</span>
    </a>
    <a href="/schemes/" class="fw-mnav-link"${navCurr('schemes')}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>
      <span data-en="Schemes" data-hi="योजनाएं">Schemes</span>
    </a>
  </nav>

  <dialog id="fw-v1-popup" class="fw-v1-dialog" aria-labelledby="fw-v1-popup-title">
    <div style="display:flex;flex-direction:column;gap:0.75rem;">
      <span class="fw-badge fw-badge-blue" style="width:fit-content;" data-en="FormWaala V1 Live" data-hi="FormWaala V1 लाइव">FormWaala V1 Live</span>
      <h2 id="fw-v1-popup-title" class="fw-h2" data-en="Welcome to FormWaala V1" data-hi="FormWaala V1 में स्वागत है">Welcome to FormWaala V1</h2>
      <p style="font-size:0.9375rem;line-height:1.5;color:#334155;" data-en="Jobs, exams, schemes & 30 private on-device tools — free, no login, official .gov.in links." data-hi="नौकरी, परीक्षा, योजना व 30 फ्री ऑन-डिवाइस टूल्स — बिना लॉगिन, आधिकारिक लिंक।">Jobs, exams, schemes &amp; 30 private on-device tools — free, no login, official .gov.in links.</p>
      <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:0.25rem;">
        <button type="button" id="fw-v1-popup-close" class="fw-btn-primary" data-en="Got it" data-hi="समझ गया">Got it</button>
      </div>
    </div>
  </dialog>

  <div id="toast" role="status" aria-live="polite" class="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 hidden px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold shadow-xl"></div>
  <script src="/assets/data.js" defer></script>
  <script src="/assets/v1.js?v=20261231l" defer></script>
  ${extraScripts}
</body>
</html>`;
}

/* =========================================================================
   1. HOMEPAGE (/) — 5 Clean Sections Max
   ========================================================================= */
{
  const topJobs = JOBS.slice(0, 6);
  const topSchemes = SCHEMES.slice(0, 6);
  const quickChips = [
    { href: '/tools/photo-resizer-200kb/', en: 'Photo Resizer', hi: 'फोटो रिसाइज़र' },
    { href: '/tools/signature-resizer/', en: 'Signature Resizer', hi: 'सिग्नेचर रिसाइज़र' },
    { href: '/tools/pdf-compressor/', en: 'Compress PDF', hi: 'PDF कंप्रेस' },
    { href: '/tools/passport-photo-maker/', en: 'Passport 4×6 Sheet', hi: 'पासपोर्ट 4×6 शीट' },
    { href: '/tools/pdf-merge/', en: 'Merge PDF', hi: 'PDF जोड़ें' },
    { href: '/tools/pdf-scanner/', en: 'PDF Scanner', hi: 'PDF स्कैनर' },
    { href: '/tools/hindi-ocr/', en: 'Hindi OCR', hi: 'हिंदी OCR' },
    { href: '/tools/file-converter/', en: 'File Converter', hi: 'फाइल कन्वर्टर' },
  ];

  const body = `
    <!-- Section 1: Compact Hero + Instant Search -->
    <section class="fw-section-tight" style="border-bottom:1px solid #e2e8f0;padding-bottom:1.75rem;">
      <div style="max-width:720px;display:flex;flex-direction:column;gap:0.875rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <span class="fw-trust-pill" data-en="${esc(EN.home.tag)}" data-hi="${esc(HI.home.tag)}">${esc(EN.home.tag)}</span>
        </div>
        <h1 class="fw-h1" data-en="${esc(EN.home.h1)}" data-hi="${esc(HI.home.h1)}">${esc(EN.home.h1)}</h1>
        <p class="fw-sub" data-en="${esc(EN.home.sub)}" data-hi="${esc(HI.home.sub)}">${esc(EN.home.sub)}</p>
        <div class="fw-search-wrap" style="margin-top:0.25rem;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);pointer-events:none;" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <label for="fw-global-search" class="sr-only">Search jobs, exams, tools, schemes and loans</label>
          <input id="fw-global-search" type="search" role="combobox" aria-controls="fw-search-results" aria-expanded="false" aria-autocomplete="list" class="fw-search-input" placeholder="${esc(EN.chrome.search_ph)}" data-ph-en="${esc(EN.chrome.search_ph)}" data-ph-hi="${esc(HI.chrome.search_ph)}" autocomplete="off" />
          <div id="fw-search-results" class="fw-search-results hidden" role="listbox" aria-label="Search suggestions"></div>
        </div>
      </div>
    </section>

    <!-- Section 2: 4 Visual Pillar Cards (no numbers — icon + arrow + crisp label) -->
    <section class="fw-section">
      <div class="fw-pillar-grid">
        <a href="/jobs/" class="fw-card fw-pillar-card">
          <div class="fw-pillar-top">
            <span class="fw-pillar-icon fw-pillar-icon-green" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg></span>
            <span class="fw-pillar-arrow" aria-hidden="true">→</span>
          </div>
          <h2 class="fw-pillar-title" data-en="${esc(EN.home.pillars.jobs_title)}" data-hi="${esc(HI.home.pillars.jobs_title)}">${esc(EN.home.pillars.jobs_title)}</h2>
          <span class="fw-pillar-meta" data-en="${esc(EN.home.pillars.jobs_desc)}" data-hi="${esc(HI.home.pillars.jobs_desc)}">${esc(EN.home.pillars.jobs_desc)}</span>
        </a>
        <a href="/exams/" class="fw-card fw-pillar-card">
          <div class="fw-pillar-top">
            <span class="fw-pillar-icon fw-pillar-icon-blue" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg></span>
            <span class="fw-pillar-arrow" aria-hidden="true">→</span>
          </div>
          <h2 class="fw-pillar-title" data-en="${esc(EN.home.pillars.exams_title)}" data-hi="${esc(HI.home.pillars.exams_title)}">${esc(EN.home.pillars.exams_title)}</h2>
          <span class="fw-pillar-meta" data-en="${esc(EN.home.pillars.exams_desc)}" data-hi="${esc(HI.home.pillars.exams_desc)}">${esc(EN.home.pillars.exams_desc)}</span>
        </a>
        <a href="/tools/" class="fw-card fw-pillar-card">
          <div class="fw-pillar-top">
            <span class="fw-pillar-icon fw-pillar-icon-slate" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg></span>
            <span class="fw-pillar-arrow" aria-hidden="true">→</span>
          </div>
          <h2 class="fw-pillar-title" data-en="${esc(EN.home.pillars.tools_title)}" data-hi="${esc(HI.home.pillars.tools_title)}">${esc(EN.home.pillars.tools_title)}</h2>
          <span class="fw-pillar-meta" data-en="${esc(EN.home.pillars.tools_desc)}" data-hi="${esc(HI.home.pillars.tools_desc)}">${esc(EN.home.pillars.tools_desc)}</span>
        </a>
        <a href="/schemes/" class="fw-card fw-pillar-card">
          <div class="fw-pillar-top">
            <span class="fw-pillar-icon fw-pillar-icon-amber" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg></span>
            <span class="fw-pillar-arrow" aria-hidden="true">→</span>
          </div>
          <h2 class="fw-pillar-title" data-en="${esc(EN.home.pillars.schemes_title)}" data-hi="${esc(HI.home.pillars.schemes_title)}">${esc(EN.home.pillars.schemes_title)}</h2>
          <span class="fw-pillar-meta" data-en="${esc(EN.home.pillars.schemes_desc)}" data-hi="${esc(HI.home.pillars.schemes_desc)}">${esc(EN.home.pillars.schemes_desc)}</span>
        </a>
      </div>
    </section>

    <!-- Section 3: Active Jobs Strip -->
    <section class="fw-section" style="border-top:1px solid #e2e8f0;">
      <div class="fw-section-head">
        <h2 class="fw-h2" data-en="${esc(EN.home.jobs_strip_title)}" data-hi="${esc(HI.home.jobs_strip_title)}">${esc(EN.home.jobs_strip_title)}</h2>
        <a href="/jobs/" class="fw-link" style="font-size:0.875rem;" data-en="${esc(EN.home.jobs_strip_link)}" data-hi="${esc(HI.home.jobs_strip_link)}">${esc(EN.home.jobs_strip_link)}</a>
      </div>
      <div class="fw-grid-3">
        ${topJobs
          .map(
            j => `<a href="/jobs/${j.slug}/" class="fw-card fw-card-hub">
              <div class="fw-card-stack">
                <div class="fw-meta-row">
                  <span class="fw-badge fw-badge-slate">${esc(j.board)}</span>
                  ${statusBadge(j.status)}
                </div>
                <h3 class="fw-card-title fw-clamp-2" data-en="${esc(j.title_en)}" data-hi="${esc(j.title_hi)}">${esc(j.title_en)}</h3>
              </div>
              <div class="fw-card-foot">
                <span>${esc(j.qualification)}</span>
                <span class="fw-link" data-en="Open →" data-hi="खोलें →">Open →</span>
              </div>
            </a>`
          )
          .join('')}
      </div>
    </section>

    <!-- Section 4: Quick-Launch Tools -->
    <section class="fw-section" style="border-top:1px solid #e2e8f0;">
      <div class="fw-section-head">
        <h2 class="fw-h2" data-en="${esc(EN.home.tools_strip_title)}" data-hi="${esc(HI.home.tools_strip_title)}">${esc(EN.home.tools_strip_title)}</h2>
        <a href="/tools/" class="fw-link" style="font-size:0.875rem;" data-en="${esc(EN.home.tools_strip_link)}" data-hi="${esc(HI.home.tools_strip_link)}">${esc(EN.home.tools_strip_link)}</a>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.625rem;">
        ${quickChips.map(c => `<a href="${c.href}" class="fw-chip" data-en="${esc(c.en)}" data-hi="${esc(c.hi)}">${esc(c.en)}</a>`).join('')}
      </div>
    </section>

    <!-- Section 5: Popular Schemes & Govt Loans -->
    <section class="fw-section" style="border-top:1px solid #e2e8f0;">
      <div class="fw-section-head">
        <h2 class="fw-h2" data-en="${esc(EN.home.schemes_strip_title)}" data-hi="${esc(HI.home.schemes_strip_title)}">${esc(EN.home.schemes_strip_title)}</h2>
        <a href="/schemes/" class="fw-link" style="font-size:0.875rem;" data-en="${esc(EN.home.schemes_strip_link)}" data-hi="${esc(HI.home.schemes_strip_link)}">${esc(EN.home.schemes_strip_link)}</a>
      </div>
      <div class="fw-grid-3">
        ${topSchemes
          .map(
            sc => `<a href="/schemes/${sc.slug}/" class="fw-card fw-card-hub">
              <div class="fw-card-stack">
                <div class="fw-meta-row">
                  <span class="fw-badge ${sc.kind === 'loan' ? 'fw-badge-blue' : 'fw-badge-green'}" data-en="${sc.kind === 'loan' ? 'Govt Loan' : 'Scheme'}" data-hi="${sc.kind === 'loan' ? 'सरकारी लोन' : 'योजना'}">${sc.kind === 'loan' ? 'Govt Loan' : 'Scheme'}</span>
                  <span class="fw-badge fw-badge-slate" data-en="${esc(sc.sector)}" data-hi="${esc(SECTOR_HI[sc.sector] || sc.sector)}">${esc(sc.sector)}</span>
                </div>
                <h3 class="fw-card-title fw-clamp-2" data-en="${esc(sc.title_en)}" data-hi="${esc(sc.title_hi)}">${esc(sc.title_en)}</h3>
                <p class="fw-card-desc fw-clamp-2" data-en="${esc(sc.summary_en)}" data-hi="${esc(sc.summary_hi)}">${esc(sc.summary_en)}</p>
              </div>
              <div class="fw-card-foot">
                <span class="fw-link" data-en="Open →" data-hi="खोलें →">Open →</span>
              </div>
            </a>`
          )
          .join('')}
      </div>
    </section>
  `;

  writeFile(
    'index.html',
    pageShell({
      route: '/',
      nav: 'home',
      title: 'FormWaala — Govt Jobs, Exams, Schemes & Free Photo/PDF Tools',
      description: 'Check latest govt jobs, exam dates, and schemes. Resize photos, signatures, and PDFs to exact exam sizes free on your phone—no login.',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: 'FormWaala',
            alternateName: 'Formwaala',
            url: SITE_URL,
            logo: `${SITE_URL}/icon-512.png`,
            disambiguatingDescription: 'FormWaala (formwaala.com) is an independent pan-India bilingual (English and Hindi) government exam directory and on-device photo, signature, and PDF utility platform. It is not affiliated with any government ministry, recruitment board, or regional job portal of similar spelling.',
            sameAs: BRAND_SAME_AS,
          },
          {
            '@type': 'WebSite',
            name: 'FormWaala',
            url: SITE_URL,
            potentialAction: {
              '@type': 'SearchAction',
              target: `${SITE_URL}/?q={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
        ],
      },
      body,
    })
  );
  trackUrl('/', '1.0', 'daily');
}

/* =========================================================================
   2. /jobs/ & /jobs/{slug}/
   ========================================================================= */
{
  const body = `
    <section class="fw-section-tight" style="border-bottom:1px solid #e2e8f0;margin-bottom:1.25rem;">
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <strong data-en="Govt Jobs" data-hi="सरकारी नौकरियाँ">Govt Jobs</strong></nav>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem;">
        <div>
          <h1 class="fw-h1" data-en="${esc(EN.jobs.h1)}" data-hi="${esc(HI.jobs.h1)}">${esc(EN.jobs.h1)}</h1>
          <p class="fw-sub" data-en="${esc(EN.jobs.sub)}" data-hi="${esc(HI.jobs.sub)}">${esc(EN.jobs.sub)}</p>
        </div>
        <span id="fw-filter-count" class="fw-badge fw-badge-slate">${JOBS.length} shown</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;margin-top:1rem;">
        <div class="fw-pill-strip" role="group" aria-label="Job filters">
          ${['all', 'Latest', 'Admit Card', 'Result'].map((t, i) => `<button type="button" class="fw-chip" data-fgroup-btn="${t}" aria-pressed="${i === 0}" data-en="${t === 'all' ? 'All' : t}" data-hi="${esc(JOB_TAG_HI[t] || t)}">${t === 'all' ? 'All' : t}</button>`).join('')}
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
          <label for="job-qual-filter" class="sr-only">Filter by qualification</label>
          <select id="job-qual-filter" data-filter-select class="fw-chip" style="padding-right:0.75rem;">
            <option value="all" data-en="All Qualifications" data-hi="सभी योग्यताएं">All Qualifications</option>
            <option value="10th" data-en="10th Pass" data-hi="10वीं पास">10th Pass</option>
            <option value="12th" data-en="12th Pass" data-hi="12वीं पास">12th Pass</option>
            <option value="Graduate" data-en="Graduate" data-hi="स्नातक">Graduate</option>
          </select>
        </div>
      </div>
    </section>
    <div class="fw-grid-2">
      ${JOBS.map(
        j => `<a href="/jobs/${j.slug}/" data-filter-item data-fgroup="${esc(j.tag)}" data-fselect="${esc(j.qualification)}" data-fsearch="${esc(`${j.title_en} ${j.title_hi} ${j.board} ${j.tag} ${j.qualification}`)}" class="fw-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:0.875rem;">
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
              <div style="display:flex;gap:0.375rem;flex-wrap:wrap;">
                <span class="fw-badge fw-badge-blue">${esc(j.board)}</span>
                <span class="fw-badge fw-badge-slate" data-en="${esc(j.tag)}" data-hi="${esc(JOB_TAG_HI[j.tag] || j.tag)}">${esc(j.tag)}</span>
              </div>
              ${statusBadge(j.status)}
            </div>
            <h2 style="font-size:1.0625rem;font-weight:700;color:#0f172a;line-height:1.35;" data-en="${esc(j.title_en)}" data-hi="${esc(j.title_hi)}">${esc(j.title_en)}</h2>
            <p style="font-size:0.875rem;color:#475569;" data-en="${esc(j.summary_en)}" data-hi="${esc(j.summary_hi)}">${esc(j.summary_en)}</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;padding-top:0.625rem;border-top:1px solid #f1f5f9;font-size:0.8125rem;color:#475569;">
            <span><strong data-en="${esc(j.qualification)}" data-hi="${esc(QUAL_HI[j.qualification] || j.qualification)}">${esc(j.qualification)}</strong> • ${esc(j.vacancies)} <span data-en="posts" data-hi="पद">posts</span></span>
            <span style="font-weight:700;color:#0f172a;"><span data-en="Last Date:" data-hi="अंतिम तिथि:">Last Date:</span> ${esc(fmtDate(j.dates.last))}</span>
          </div>
        </a>`
      ).join('')}
    </div>
    <div id="fw-filter-empty" class="hidden" style="text-align:center;padding:2rem 0;color:#475569;display:flex;flex-direction:column;align-items:center;gap:0.75rem;">
      <p data-en="${esc(EN.jobs.empty)}" data-hi="${esc(HI.jobs.empty)}">${esc(EN.jobs.empty)}</p>
      <button type="button" data-clear-filters class="fw-btn-secondary" data-en="Clear filters" data-hi="फ़िल्टर साफ करें">Clear filters</button>
    </div>
  `;
  writeFile(
    'jobs/index.html',
    pageShell({
      route: '/jobs/',
      nav: 'jobs',
      title: 'Govt Jobs Hub — Vacancies, Admit Cards & Results | FormWaala',
      description: 'Browse Indian government jobs with key dates, eligibility, official .gov.in links, and pre-set photo/signature resizers.',
      jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'FormWaala Govt Jobs', url: `${SITE_URL}/jobs/` },
      body,
    })
  );
  trackUrl('/jobs/', '0.95', 'daily');

  for (let jobIdx = 0; jobIdx < JOBS.length; jobIdx++) {
    const j = JOBS[jobIdx];
    const preset = PRESETS.find(p => p.slug === j.preset_slug) || PRESETS[0];
    const exam = EXAMS.find(e => e.slug === j.exam_slug);
    const sameBoard = JOBS.filter(x => x.slug !== j.slug && x.board === j.board);
    const sameExam = JOBS.filter(x => x.slug !== j.slug && x.board !== j.board && x.exam_slug === j.exam_slug && x.tag === j.tag);
    const sameTier = JOBS.filter(x => x.slug !== j.slug && x.board !== j.board && x.tag === j.tag && x.qualification === j.qualification);
    const relatedSet = [];
    const seenRel = new Set([j.slug]);
    const pushRel = arr => { for (const item of arr) { if (relatedSet.length >= 4) break; if (!seenRel.has(item.slug)) { seenRel.add(item.slug); relatedSet.push(item); } } };
    pushRel(sameBoard);
    pushRel(sameExam);
    if (relatedSet.length < 4 && sameTier.length) {
      const start = (jobIdx * 3) % sameTier.length;
      const rotated = [...sameTier.slice(start), ...sameTier.slice(0, start)];
      pushRel(rotated);
    }
    const relatedJobs = relatedSet;
    const isSscJob = /ssc/i.test(`${j.board} ${j.title_en}`);
    const presetLabel = !isSscJob && /^ssc/i.test(preset.title_en) ? `Passport Photo & Sign Resizer (${preset.dims || 'JPG'})` : preset.title_en;
    const closedBanner =
      j.status === 'closed'
        ? `<div class="fw-disclaimer-box" style="margin-bottom:1.25rem;"><strong data-en="${esc(EN.jobs.closed_title)}" data-hi="${esc(HI.jobs.closed_title)}">${esc(EN.jobs.closed_title)}</strong> <span data-en="${esc(EN.jobs.closed_body)}" data-hi="${esc(HI.jobs.closed_body)}">${esc(EN.jobs.closed_body)}</span></div>`
        : '';

    const jobHost = (() => { try { return new URL(j.official_url).hostname.replace(/^www\./, ''); } catch { return j.official_url; } })();
    const jobFaqs = [
      {
        q_en: `What are the ${j.board} ${j.tag === 'Latest' ? 'application' : j.tag.toLowerCase()} dates for ${j.title_en}?`,
        a_en: `Start: ${j.dates.start} · Deadline: ${j.dates.last} · Exam/Cycle: ${j.dates.exam}. Confirm updates on ${jobHost}.`,
        q_hi: `${j.board} के लिए आवेदन की अंतिम तिथि क्या है?`,
        a_hi: `दर्ज अंतिम तिथि ${j.dates.last} है। कृपया ${jobHost} पर अंतिम तिथि की पुष्टि अवश्य करें।`,
      },
      {
        q_en: `Who can apply for ${j.title_en} (${j.qualification})?`,
        a_en: `${j.eligibility_en} Vacancies/Type: ${j.vacancies}. Fee: ${j.fee_en}.`,
        q_hi: `${j.board} भर्ती के लिए पात्रता क्या है?`,
        a_hi: j.eligibility_hi,
      },
      {
        q_en: `Where is the official ${j.board} link (${jobHost})?`,
        a_en: `${j.official_url} — verified ${j.last_verified}.`,
        q_hi: `${j.board} का आधिकारिक आवेदन लिंक कहाँ है?`,
        a_hi: `${j.official_url}`,
      },
    ];
    const jobSpecsHtml = j.tag === 'Result'
      ? `<section id="selection" class="fw-card" style="margin-bottom:1.25rem;">
          <h2 class="fw-h2" style="margin-bottom:0.5rem;">${esc(j.board)} Scorecard &amp; Merit Check</h2>
          <p style="font-size:0.9375rem;color:#334155;">Keep Roll Number / Registration ID and Date of Birth ready to download cut-offs, merit lists, or response sheets on <a href="${esc(j.official_url)}" target="_blank" rel="noopener noreferrer" class="fw-link">${esc(jobHost)} ↗</a>.</p>
        </section>`
      : j.tag === 'Admit Card'
        ? `<section id="selection" class="fw-card" style="margin-bottom:1.25rem;">
          <h2 class="fw-h2" style="margin-bottom:0.5rem;">${esc(j.board)} Hall Ticket Checklist</h2>
          <p style="font-size:0.9375rem;color:#334155;">Print the call letter on A4 paper, verify exam city/shift timing, and carry an original photo ID matching your ${esc(jobHost)} application.</p>
        </section>`
        : exam && Array.isArray(exam.upload_specs) && exam.upload_specs.length
          ? `<section id="selection" class="fw-card" style="margin-bottom:1.25rem;">
          <h2 class="fw-h2" style="margin-bottom:0.5rem;">${esc(exam.short_code)} — ${esc(exam.conducting_body)}</h2>
          <p style="font-size:0.875rem;color:#475569;margin-bottom:0.65rem;">${esc(j.title_en)} (${esc(j.vacancies)}) · ${esc(jobHost)}</p>
          <div class="fw-table-wrap">
            <table class="fw-table">
              <thead><tr><th>Document</th><th>Size</th><th>Dimensions</th></tr></thead>
              <tbody>${exam.upload_specs.map(sp => `<tr><td><strong>${esc(sp.doc_en)}</strong></td><td>${esc(sp.size)}</td><td>${esc(sp.dims)}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </section>`
          : `<section id="selection" class="fw-card" style="margin-bottom:1.25rem;">
          <h2 class="fw-h2" style="margin-bottom:0.5rem;">${esc(j.board)} — ${esc(j.qualification)} (${esc(j.tag)})</h2>
          <p style="font-size:0.9375rem;color:#334155;">${esc(j.eligibility_en)} ${esc(j.vacancies)} · ${esc(j.fee_en)} · ${esc(jobHost)}</p>
        </section>`;

    const detailBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/jobs/">Jobs</a> <span>/</span> <strong>${esc(j.board)}</strong></nav>
      ${closedBanner}
      <div class="fw-card" style="margin-bottom:1rem;display:flex;flex-direction:column;gap:0.875rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <span class="fw-badge fw-badge-blue">${esc(j.board)}</span>
          <span class="fw-badge fw-badge-slate">${esc(j.tag)}</span>
          <span class="fw-badge fw-badge-slate">${esc(j.qualification)}</span>
          ${statusBadge(j.status)}
        </div>
        <h1 class="fw-h1" data-en="${esc(j.title_en)}" data-hi="${esc(j.title_hi)}">${esc(j.title_en)}</h1>
        <p class="fw-sub" data-en="${esc(j.summary_en)}" data-hi="${esc(j.summary_hi)}">${esc(j.summary_en)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;margin-top:0.25rem;">
          <a href="${esc(j.official_url)}" target="_blank" rel="noopener noreferrer" class="fw-btn-primary" data-en="Apply on Official Portal ↗" data-hi="आधिकारिक पोर्टल पर आवेदन ↗">Apply on Official Portal ↗</a>
          ${exam ? `<a href="/exams/${exam.slug}/" class="fw-btn-secondary" data-en="View Exam Pattern & Specs" data-hi="परीक्षा नियम देखें">View Exam Pattern &amp; Specs</a>` : ''}
        </div>
      </div>

      <nav class="fw-pill-strip" style="margin-bottom:1.25rem;" aria-label="Jump to section">
        <a href="#dates" class="fw-chip" data-en="Important Dates" data-hi="प्रमुख तिथियाँ">Important Dates</a>
        <a href="#eligibility" class="fw-chip" data-en="Fee & Eligibility" data-hi="शुल्क व पात्रता">Fee &amp; Eligibility</a>
        <a href="#selection" class="fw-chip" data-en="Selection Process" data-hi="चयन प्रक्रिया">Selection Process</a>
        <a href="#how-to-apply" class="fw-chip" data-en="How to Apply" data-hi="आवेदन कैसे करें">How to Apply</a>
        <a href="#important-links" class="fw-chip" data-en="Important Links" data-hi="महत्वपूर्ण लिंक">Important Links</a>
        <a href="#faqs" class="fw-chip" data-en="FAQs" data-hi="सवाल-जवाब">FAQs</a>
      </nav>

      <div id="dates" class="fw-grid-2" style="margin-bottom:1.25rem;">
        <div class="fw-table-wrap">
          <table class="fw-table">
            <thead><tr><th colspan="2" data-en="Key Facts" data-hi="मुख्य विवरण">Key Facts</th></tr></thead>
            <tbody>
              <tr><th>Board</th><td>${esc(j.board)}</td></tr>
              <tr><th>Posts</th><td>${esc(j.vacancies)}</td></tr>
              <tr><th>Start</th><td>${esc(j.dates.start)}</td></tr>
              <tr><th>Last Date</th><td><strong>${esc(j.dates.last)}</strong></td></tr>
              <tr><th>Exam</th><td>${esc(j.dates.exam)}</td></tr>
              <tr><th>Verified</th><td>${esc(j.last_verified)}</td></tr>
            </tbody>
          </table>
        </div>
        <div id="eligibility" class="fw-card" style="display:flex;flex-direction:column;gap:0.75rem;">
          <h2 class="fw-h2" data-en="${esc(EN.jobs.eligibility_heading)}" data-hi="${esc(HI.jobs.eligibility_heading)}">${esc(EN.jobs.eligibility_heading)}</h2>
          <p data-en="${esc(j.eligibility_en)}" data-hi="${esc(j.eligibility_hi)}">${esc(j.eligibility_en)}</p>
          <p><strong data-en="Fee:" data-hi="शुल्क:">Fee:</strong> <span data-en="${esc(j.fee_en)}" data-hi="${esc(j.fee_hi)}">${esc(j.fee_en)}</span></p>
        </div>
      </div>

      <div id="important-links" class="fw-card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:1.25rem;">
        <div>
          <h2 class="fw-h2">${esc(presetLabel)}</h2>
          <p>${esc(!isSscJob && /^ssc/i.test(preset.title_en) ? `Prepare JPG photo and signature for ${j.board} online forms on your device.` : preset.summary_en)}</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          <a href="/tools/presets/${preset.slug}/" class="fw-btn-primary">Resize →</a>
          <a href="/tools/pdf-compressor/" class="fw-btn-secondary">PDF →</a>
        </div>
      </div>

      ${jobSpecsHtml}
      <section id="how-to-apply" class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;">${esc(j.board)} ${esc(j.tag === 'Latest' ? 'Steps' : j.tag)}</h2>
        <ol style="padding-left:1.25rem;list-style:decimal;display:flex;flex-direction:column;gap:0.35rem;font-size:0.9375rem;color:#334155;">
          <li>${esc(j.summary_en)}</li>
          <li>${esc(j.eligibility_en)} (${esc(j.fee_en)}).</li>
          <li><a href="${esc(j.official_url)}" target="_blank" rel="noopener noreferrer" class="fw-link">${esc(jobHost)} ↗</a> (${esc(j.dates.last)})</li>
        </ol>
      </section>
      ${renderDeepTable(DEEP.jobs?.[j.slug])}
      <section id="faqs" class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;" data-en="${esc(EN.jobs.faqs_heading)}" data-hi="${esc(HI.jobs.faqs_heading)}">${esc(EN.jobs.faqs_heading)}</h2>
        <div style="display:flex;flex-direction:column;gap:0.75rem;">
          ${jobFaqs.map(f => `<div style="border-bottom:1px solid #f1f5f9;padding-bottom:0.625rem;">
            <h3 style="font-size:0.9375rem;font-weight:700;color:#0f172a;margin-bottom:0.2rem;" data-en="${esc(f.q_en)}" data-hi="${esc(f.q_hi)}">${esc(f.q_en)}</h3>
            <p style="font-size:0.875rem;color:#475569;" data-en="${esc(f.a_en)}" data-hi="${esc(f.a_hi)}">${esc(f.a_en)}</p>
          </div>`).join('')}
        </div>
      </section>

      ${relatedJobs.length > 0 ? `<section style="margin-bottom:0.5rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;" data-en="Related Government Jobs" data-hi="संबंधित सरकारी नौकरियाँ">Related Government Jobs</h2>
        <div class="fw-grid-2">
          ${relatedJobs.map(rj => `<a href="/jobs/${rj.slug}/" class="fw-card" style="display:flex;flex-direction:column;gap:0.35rem;">
            <div style="display:flex;gap:0.4rem;flex-wrap:wrap;"><span class="fw-badge fw-badge-slate">${esc(rj.board)}</span>${statusBadge(rj.status)}</div>
            <h3 style="font-size:0.9375rem;font-weight:700;color:#0f172a;line-height:1.35;" data-en="${esc(rj.title_en)}" data-hi="${esc(rj.title_hi)}">${esc(rj.title_en)}</h3>
            <span style="font-size:0.8125rem;color:#475569;">${esc(rj.qualification)} • ${esc(rj.dates.last)}</span>
          </a>`).join('')}
        </div>
      </section>` : ''}
    `;

    writeFile(
      `jobs/${j.slug}/index.html`,
      pageShell({
        route: `/jobs/${j.slug}/`,
        nav: 'jobs',
        title: `${j.title_en} — Dates, Eligibility, Selection & Apply | FormWaala`,
        description: j.summary_en,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Jobs', '/jobs/'], [j.board, `/jobs/${j.slug}/`]]),
            {
              '@type': 'JobPosting',
              title: j.title_en,
              description: j.summary_en,
              datePosted: isoOrToday(j.dates?.start || j.last_verified),
              ...(j.dates?.last && /^\d{4}-\d{2}-\d{2}$/.test(j.dates.last) ? { validThrough: `${j.dates.last}T23:59:59+05:30` } : {}),
              employmentType: 'FULL_TIME',
              hiringOrganization: { '@type': 'Organization', name: j.board, sameAs: j.official_url },
              jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: 'IN' } },
              url: `${SITE_URL}/jobs/${j.slug}/`,
            },
            { '@type': 'FAQPage', mainEntity: jobFaqs.map(f => ({ '@type': 'Question', name: f.q_en, acceptedAnswer: { '@type': 'Answer', text: f.a_en } })) },
          ],
        },
        body: detailBody,
      })
    );
    trackUrl(`/jobs/${j.slug}/`, j.status === 'closed' ? '0.4' : '0.9', 'daily', j.last_verified, 'jobs');
  }
}

/* =========================================================================
   3. /exams/ & /exams/{slug}/
   ========================================================================= */
{
  const examSubs = Array.from(new Set(EXAMS.map(e => e.sub_category || e.category))).sort((a, b) => a.localeCompare(b));
  const body = `
    <section class="fw-section-tight" style="border-bottom:1px solid #e2e8f0;margin-bottom:1.25rem;">
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <strong data-en="Govt Exams" data-hi="सरकारी परीक्षाएं">Govt Exams</strong></nav>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem;">
        <div>
          <h1 class="fw-h1" data-en="${esc(EN.exams.h1)}" data-hi="${esc(HI.exams.h1)}">${esc(EN.exams.h1)}</h1>
          <p class="fw-sub" data-en="${esc(EN.exams.sub)}" data-hi="${esc(HI.exams.sub)}">${esc(EN.exams.sub)}</p>
        </div>
        <span id="fw-filter-count" class="fw-badge fw-badge-slate">${EXAMS.length} shown</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;margin-top:1rem;">
        <select data-filter-select aria-label="Filter by exam type" class="fw-chip" style="border-radius:10px;padding:0.5rem 0.75rem;font-weight:600;">
          <option value="all">All Types (${EXAMS.length})</option>
          ${examSubs.map(sc => `<option value="${esc(sc)}">${esc(sc)}</option>`).join('')}
        </select>
        <input type="search" data-filter-search placeholder="Search exams (SSC, TET, Defence, PSC)..." data-ph-en="Search exams (SSC, TET, Defence, PSC)..." data-ph-hi="परीक्षा खोजें (SSC, TET, पुलिस, PSC)..." aria-label="Search exams" class="fw-search-input" style="max-width:340px;min-height:44px;padding:0.5rem 0.85rem;font-size:1rem;" />
      </div>
      <div class="fw-pill-strip" style="margin-top:0.875rem;" role="group" aria-label="Exam categories">
        ${['all', 'SSC', 'UPSC', 'Railways', 'Banking', 'NTA', 'State'].map((c, i) => `<button type="button" class="fw-chip" data-fgroup-btn="${c}" aria-pressed="${i === 0}" data-en="${c === 'all' ? 'All' : c}" data-hi="${esc(EXAM_CAT_HI[c] || c)}">${c === 'all' ? 'All' : c}</button>`).join('')}
      </div>
    </section>
    <div class="fw-grid-3">
      ${EXAMS.map(
        e => `<a href="/exams/${e.slug}/" data-filter-item data-fgroup="${esc(e.category)}" data-fselect="${esc(e.sub_category || e.category)}" data-fsearch="${esc(`${e.title_en} ${e.title_hi} ${e.short_code} ${e.category} ${e.sub_category || ''} ${e.state || ''} ${e.conducting_body}`)}" class="fw-card fw-card-hub">
          <div class="fw-card-stack">
            <div class="fw-meta-row">
              <span class="fw-badge fw-badge-blue">${esc(e.sub_category || e.category)}</span>
              ${e.state && e.state !== 'All India' && e.state !== 'State' ? `<span class="fw-badge fw-badge-slate">${esc(e.state)}</span>` : ''}
            </div>
            <h2 class="fw-card-title" data-en="${esc(e.title_en)}" data-hi="${esc(e.title_hi)}">${esc(e.title_en)}</h2>
            <p class="fw-card-desc" data-en="${esc(e.summary_en)}" data-hi="${esc(e.summary_hi)}">${esc(e.summary_en)}</p>
          </div>
          <span class="fw-link" style="font-size:0.8125rem;">Specs &amp; Tool →</span>
        </a>`
      ).join('')}
    </div>
    <div id="fw-filter-empty" class="hidden" style="text-align:center;padding:2rem 0;color:#475569;display:flex;flex-direction:column;align-items:center;gap:0.75rem;">
      <p data-en="No exams match the selected category." data-hi="इस श्रेणी में कोई परीक्षा नहीं मिली।">No exams match the selected category.</p>
      <button type="button" data-clear-filters class="fw-btn-secondary" data-en="Clear filters" data-hi="फ़िल्टर साफ करें">Clear filters</button>
    </div>
  `;
  writeFile(
    'exams/index.html',
    pageShell({
      route: '/exams/',
      nav: 'exams',
      title: 'Govt Exams Guide — Specs, Pattern & Eligibility | FormWaala',
      description: 'Official upload specs, KB limits, exam pattern, selection stages, eligibility, and official portal links for major Indian exams.',
      jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'FormWaala Govt Exams', url: `${SITE_URL}/exams/` },
      body,
    })
  );
  trackUrl('/exams/', '0.95', 'weekly');

  const STAGE_BY_CAT = {
    SSC: [{ en: 'Tier-I CBT', hi: 'टियर-I CBT' }, { en: 'Tier-II / Skill Test', hi: 'टियर-II / कौशल परीक्षा' }, { en: 'Document Verification', hi: 'दस्तावेज़ सत्यापन' }, { en: 'Final Merit', hi: 'अंतिम मेरिट' }],
    UPSC: [{ en: 'Prelims (Objective)', hi: 'प्रारंभिक परीक्षा' }, { en: 'Mains (Written)', hi: 'मुख्य परीक्षा' }, { en: 'Interview / Personality Test', hi: 'साक्षात्कार' }, { en: 'Final Allocation', hi: 'अंतिम चयन' }],
    Railways: [{ en: 'CBT-1 Screening', hi: 'CBT-1 परीक्षा' }, { en: 'CBT-2 / PET / CBAT', hi: 'CBT-2 / PET / कौशल' }, { en: 'Document Verification', hi: 'दस्तावेज़ सत्यापन' }, { en: 'Medical Exam', hi: 'मेडिकल परीक्षा' }],
    Banking: [{ en: 'Prelims (CBT)', hi: 'प्रारंभिक परीक्षा' }, { en: 'Mains (CBT + Descriptive)', hi: 'मुख्य परीक्षा' }, { en: 'Interview / Language', hi: 'साक्षात्कार / भाषा' }, { en: 'Allotment', hi: 'अनंतिम आवंटन' }],
    NTA: [{ en: 'Online Registration', hi: 'ऑनलाइन पंजीकरण' }, { en: 'Entrance Exam (CBT/OMR)', hi: 'प्रवेश परीक्षा' }, { en: 'Answer Key & Scorecard', hi: 'उत्तर कुंजी व स्कोरकार्ड' }, { en: 'Counselling', hi: 'काउंसलिंग' }],
    State: [{ en: 'Prelims / Written', hi: 'प्रारंभिक / लिखित' }, { en: 'Mains / PET / Skill', hi: 'मुख्य / PET / कौशल' }, { en: 'Document Verification', hi: 'दस्तावेज़ सत्यापन' }, { en: 'Final Merit', hi: 'अंतिम मेरिट' }],
  };
  const PATTERN_BY_CAT = {
    SSC: { mode_en: 'Online CBT (Objective MCQs)', mode_hi: 'ऑनलाइन CBT (वस्तुनिष्ठ)', subj_en: 'Reasoning, Quantitative Aptitude, English, General Awareness', subj_hi: 'रीज़निंग, गणित, अंग्रेज़ी, सामान्य जागरूकता', neg_en: 'Negative marking applies (check official notification)', neg_hi: 'नेगेटिव मार्किंग लागू (आधिकारिक सूचना देखें)' },
    UPSC: { mode_en: 'Offline Pen & Paper / Descriptive Mains', mode_hi: 'ऑफलाइन / लिखित मुख्य परीक्षा', subj_en: 'General Studies, CSAT, Essay & Optional / Core Subjects', subj_hi: 'सामान्य अध्ययन, CSAT, निबंध व मुख्य विषय', neg_en: '1/3rd negative marking in Prelims objective papers', neg_hi: 'प्रारंभिक परीक्षा में 1/3 नेगेटिव मार्किंग' },
    Railways: { mode_en: 'Online CBT (Multi-language)', mode_hi: 'ऑनलाइन CBT (बहुभाषी)', subj_en: 'Mathematics, Reasoning, General Science & Current Affairs', subj_hi: 'गणित, रीज़निंग, सामान्य विज्ञान व करेंट अफेयर्स', neg_en: 'Typically 1/3rd mark deducted per wrong answer', neg_hi: 'सामान्यतः 1/3 नेगेटिव मार्किंग' },
    Banking: { mode_en: 'Online CBT with Sectional Timing', mode_hi: 'सेक्शनल टाइमिंग के साथ CBT', subj_en: 'English, Quant, Reasoning, Banking & General Awareness', subj_hi: 'अंग्रेज़ी, गणित, रीज़निंग व बैंकिंग जागरूकता', neg_en: 'Typically 0.25 mark deducted per wrong answer', neg_hi: 'सामान्यतः 0.25 नेगेटिव मार्किंग' },
    NTA: { mode_en: 'Online CBT / Offline OMR', mode_hi: 'ऑनलाइन CBT / ऑफलाइन OMR', subj_en: 'Domain / Core subjects as per latest exam bulletin', subj_hi: 'नवीनतम बुलेटिन के अनुसार मुख्य विषय', neg_en: 'Verify marking scheme in official NTA bulletin', neg_hi: 'आधिकारिक NTA बुलेटिन में पुष्टि करें' },
    State: { mode_en: 'Offline OMR / Online CBT', mode_hi: 'ऑफलाइन OMR / ऑनलाइन CBT', subj_en: 'State GK, General Studies, Hindi/Regional Language, Reasoning & Math', subj_hi: 'राज्य GK, सामान्य अध्ययन, भाषा, रीज़निंग व गणित', neg_en: 'Per respective state commission notification', neg_hi: 'राज्य आयोग की सूचना के अनुसार' },
  };

  for (const e of EXAMS) {
    const preset = PRESETS.find(p => p.slug === e.preset_slug) || PRESETS[0];
    const stages = STAGE_BY_CAT[e.category] || STAGE_BY_CAT.State;
    const pat = PATTERN_BY_CAT[e.category] || PATTERN_BY_CAT.State;
    const relatedExams = EXAMS.filter(x => x.slug !== e.slug && x.category === e.category).slice(0, 4);
    const examJobs = JOBS.filter(j => j.exam_slug === e.slug).slice(0, 4);
    const examFaqs = [
      {
        q_en: `What is the photo and signature size for ${e.short_code}?`,
        a_en: e.upload_specs.map(s => `${s.doc_en}: ${s.size} (${s.dims})`).join(' • '),
        q_hi: `${e.short_code} के लिए फोटो और हस्ताक्षर का साइज क्या है?`,
        a_hi: e.upload_specs.map(s => `${s.doc_hi}: ${s.size} (${s.dims})`).join(' • '),
      },
      {
        q_en: `Who conducts ${e.title_en}?`,
        a_en: `${e.title_en} is conducted by ${e.conducting_body}. Always check notifications at ${e.official_url}.`,
        q_hi: `${e.short_code} परीक्षा कौन आयोजित करता है?`,
        a_hi: `${e.conducting_body}। आधिकारिक सूचना हमेशा ${e.official_url} पर जांचें।`,
      },
      {
        q_en: `What is the minimum eligibility for ${e.short_code}?`,
        a_en: e.eligibility_en,
        q_hi: `${e.short_code} के लिए न्यूनतम पात्रता क्या है?`,
        a_hi: e.eligibility_hi,
      },
    ];

    const detailBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/exams/">Exams</a> <span>/</span> <strong>${esc(e.short_code)}</strong></nav>
      <div class="fw-card" style="margin-bottom:1rem;display:flex;flex-direction:column;gap:0.75rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          <span class="fw-badge fw-badge-blue">${esc(e.category)}</span>
          <span class="fw-badge fw-badge-slate">${esc(e.conducting_body)}</span>
        </div>
        <h1 class="fw-h1" data-en="${esc(e.title_en)}" data-hi="${esc(e.title_hi)}">${esc(e.title_en)}</h1>
        <p class="fw-sub" data-en="${esc(e.summary_en)}" data-hi="${esc(e.summary_hi)}">${esc(e.summary_en)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
          <a href="/tools/presets/${preset.slug}/" class="fw-btn-primary" data-en="Prepare Photo / Sign →" data-hi="फोटो / साइन तैयार करें →">Prepare Photo / Sign →</a>
          <a href="${esc(e.official_url)}" target="_blank" rel="noopener noreferrer" class="fw-btn-secondary" data-en="Official Portal ↗" data-hi="आधिकारिक पोर्टल ↗">Official Portal ↗</a>
        </div>
      </div>

      <div id="overview" class="fw-grid-2" style="margin-bottom:1.25rem;">
        <div class="fw-table-wrap">
          <table class="fw-table">
            <tbody>
              <tr><th>Body</th><td>${esc(e.conducting_body)}</td></tr>
              <tr><th>Track</th><td>${esc(e.category)}</td></tr>
              <tr><th>Mode</th><td data-en="${esc(pat.mode_en)}" data-hi="${esc(pat.mode_hi)}">${esc(pat.mode_en)}</td></tr>
              <tr><th>Checked</th><td>${esc(e.last_verified)}</td></tr>
            </tbody>
          </table>
        </div>
        <div class="fw-card" style="display:flex;flex-direction:column;gap:0.5rem;">
          <h2 class="fw-h2" data-en="${esc(EN.exams.eligibility_heading)}" data-hi="${esc(HI.exams.eligibility_heading)}">${esc(EN.exams.eligibility_heading)}</h2>
          <p data-en="${esc(e.eligibility_en)}" data-hi="${esc(e.eligibility_hi)}">${esc(e.eligibility_en)}</p>
        </div>
      </div>

      <section id="upload-specs" class="fw-table-wrap" style="margin-bottom:1.25rem;">
        <table class="fw-table">
          <thead>
            <tr>
              <th data-en="Document" data-hi="दस्तावेज़">Document</th>
              <th data-en="File Size" data-hi="फाइल साइज">File Size</th>
              <th data-en="Dimensions / Format" data-hi="आयाम / फॉर्मेट">Dimensions / Format</th>
              <th data-en="Notes" data-hi="नियम">Notes</th>
            </tr>
          </thead>
          <tbody>
            ${e.upload_specs
              .map(
                sp => `<tr>
                  <td><strong data-en="${esc(sp.doc_en)}" data-hi="${esc(sp.doc_hi)}">${esc(sp.doc_en)}</strong></td>
                  <td style="font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;">${esc(sp.size)}</td>
                  <td style="white-space:nowrap;">${esc(sp.dims)}</td>
                  <td data-en="${esc(sp.notes_en)}" data-hi="${esc(sp.notes_hi)}">${esc(sp.notes_en)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </section>

      <section id="pattern" class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.625rem;" data-en="Exam Pattern Overview" data-hi="परीक्षा पैटर्न अवलोकन">Exam Pattern Overview</h2>
        <div style="display:flex;flex-direction:column;gap:0.45rem;font-size:0.9375rem;color:#334155;">
          <p><strong data-en="Subjects Covered:" data-hi="प्रमुख विषय:">Subjects Covered:</strong> <span data-en="${esc(pat.subj_en)}" data-hi="${esc(pat.subj_hi)}">${esc(pat.subj_en)}</span></p>
          <p><strong data-en="Negative Marking:" data-hi="नेगेटिव मार्किंग:">Negative Marking:</strong> <span data-en="${esc(pat.neg_en)}" data-hi="${esc(pat.neg_hi)}">${esc(pat.neg_en)}</span></p>
        </div>
      </section>

      <section id="stages" class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;" data-en="Selection Stages" data-hi="चयन के चरण">Selection Stages</h2>
        <div class="fw-grid-4">
          ${stages.map((st, idx) => `<div style="padding:0.75rem;border:1px solid #e2e8f0;border-radius:0.625rem;background:#f8fafc;">
            <span class="fw-badge fw-badge-blue" style="margin-bottom:0.35rem;">Stage ${idx + 1}</span>
            <div style="font-size:0.875rem;font-weight:700;color:#0f172a;" data-en="${esc(st.en)}" data-hi="${esc(st.hi)}">${esc(st.en)}</div>
          </div>`).join('')}
        </div>
      </section>

      ${renderDeepTable(DEEP.exams?.[e.slug])}
      <section id="faqs" class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;" data-en="${esc(EN.jobs.faqs_heading)}" data-hi="${esc(HI.jobs.faqs_heading)}">${esc(EN.jobs.faqs_heading)}</h2>
        <div style="display:flex;flex-direction:column;gap:0.75rem;">
          ${examFaqs.map(f => `<div style="border-bottom:1px solid #f1f5f9;padding-bottom:0.625rem;">
            <h3 style="font-size:0.9375rem;font-weight:700;color:#0f172a;margin-bottom:0.2rem;" data-en="${esc(f.q_en)}" data-hi="${esc(f.q_hi)}">${esc(f.q_en)}</h3>
            <p style="font-size:0.875rem;color:#475569;" data-en="${esc(f.a_en)}" data-hi="${esc(f.a_hi)}">${esc(f.a_en)}</p>
          </div>`).join('')}
        </div>
      </section>

      ${examJobs.length > 0 ? `<section style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;" data-en="Active & Recent Jobs for ${esc(e.short_code)}" data-hi="${esc(e.short_code)} की संबंधित भर्तियाँ">Active &amp; Recent Jobs for ${esc(e.short_code)}</h2>
        <div class="fw-grid-2">
          ${examJobs.map(ej => `<a href="/jobs/${ej.slug}/" class="fw-card" style="display:flex;flex-direction:column;gap:0.35rem;">
            <div style="display:flex;gap:0.4rem;">${statusBadge(ej.status)}<span class="fw-badge fw-badge-slate">${esc(ej.qualification)}</span></div>
            <h3 style="font-size:0.9375rem;font-weight:700;color:#0f172a;" data-en="${esc(ej.title_en)}" data-hi="${esc(ej.title_hi)}">${esc(ej.title_en)}</h3>
            <span style="font-size:0.8125rem;color:#475569;">${esc(ej.dates.last)}</span>
          </a>`).join('')}
        </div>
      </section>` : ''}

      ${relatedExams.length > 0 ? `<section>
        <h2 class="fw-h2" style="margin-bottom:0.75rem;" data-en="More ${esc(e.category)} Exams" data-hi="अन्य ${esc(e.category)} परीक्षाएं">More ${esc(e.category)} Exams</h2>
        <div class="fw-grid-2">
          ${relatedExams.map(re => `<a href="/exams/${re.slug}/" class="fw-card" style="display:flex;flex-direction:column;gap:0.35rem;">
            <span class="fw-badge fw-badge-blue" style="width:fit-content;">${esc(re.short_code)}</span>
            <h3 style="font-size:0.9375rem;font-weight:700;color:#0f172a;" data-en="${esc(re.title_en)}" data-hi="${esc(re.title_hi)}">${esc(re.title_en)}</h3>
            <span class="fw-link" style="font-size:0.8125rem;">View guide →</span>
          </a>`).join('')}
        </div>
      </section>` : ''}
    `;

    writeFile(
      `exams/${e.slug}/index.html`,
      pageShell({
        route: `/exams/${e.slug}/`,
        nav: 'exams',
        title: `${e.title_en} — Pattern, Eligibility & Upload Specs | FormWaala`,
        description: e.summary_en,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Exams', '/exams/'], [e.short_code, `/exams/${e.slug}/`]]),
            { '@type': 'WebPage', name: e.title_en, url: `${SITE_URL}/exams/${e.slug}/`, description: e.summary_en },
            { '@type': 'FAQPage', mainEntity: examFaqs.map(f => ({ '@type': 'Question', name: f.q_en, acceptedAnswer: { '@type': 'Answer', text: f.a_en } })) },
          ],
        },
        body: detailBody,
      })
    );
    trackUrl(`/exams/${e.slug}/`, '0.9', 'weekly', e.last_verified, 'exams');
  }
}

/* =========================================================================
   4. /tools/, /tools/{slug}/ (all 30 preserved tools!), & /tools/presets/{slug}/
   ========================================================================= */
{
  const body = `
    <section class="fw-section-tight" style="border-bottom:1px solid #e2e8f0;">
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <strong data-en="Tools" data-hi="टूल्स">Tools</strong></nav>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem;">
        <div>
          <h1 class="fw-h1" data-en="${esc(EN.tools.h1)}" data-hi="${esc(HI.tools.h1)}">${esc(EN.tools.h1)}</h1>
          <p class="fw-sub" data-en="${esc(EN.tools.sub)}" data-hi="${esc(HI.tools.sub)}">${esc(EN.tools.sub)}</p>
        </div>
        <span class="fw-trust-pill" data-en="${esc(EN.chrome.privacy_short)}" data-hi="${esc(HI.chrome.privacy_short)}">${esc(EN.chrome.privacy_short)}</span>
      </div>
    </section>

    <!-- All 30 Working Tools -->
    <section class="fw-section">
      <div class="fw-section-head">
        <div class="fw-pill-strip" role="group" aria-label="Tool groups">
          ${['all', 'Photo & Sign', 'PDF', 'Print & ID', 'Shop & Other'].map((g, i) => `<button type="button" class="fw-chip" data-fgroup-btn="${g}" aria-pressed="${i === 0}" data-en="${g === 'all' ? 'All (30)' : g}" data-hi="${g === 'all' ? 'सभी (30)' : esc(TOOL_GROUP_HI[g] || g)}">${g === 'all' ? 'All (30)' : g}</button>`).join('')}
        </div>
        <span id="fw-filter-count" class="fw-badge fw-badge-slate">${FW_TOOLS.length} shown</span>
      </div>
      <div class="fw-grid-3">
        ${FW_TOOLS.map(t => {
          const grp = TOOL_GROUP_MAP[t.id] || 'Shop & Other';
          return `<a href="/tools/${t.id}/" data-filter-item data-fgroup="${esc(grp)}" data-fsearch="${esc(`${t.en.title} ${t.hi.title} ${t.en.desc} ${t.kw} ${grp}`)}" class="fw-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:0.75rem;">
            <div style="display:flex;flex-direction:column;gap:0.4rem;">
              <span class="fw-badge fw-badge-slate" style="width:fit-content;" data-en="${esc(grp)}" data-hi="${esc(TOOL_GROUP_HI[grp] || grp)}">${esc(grp)}</span>
              <h2 style="font-size:0.9375rem;font-weight:700;color:#0f172a;line-height:1.35;" data-en="${esc(t.en.title)}" data-hi="${esc(t.hi.title)}">${esc(t.en.title)}</h2>
              <p style="font-size:0.8125rem;color:#475569;line-height:1.45;" data-en="${esc(t.en.desc)}" data-hi="${esc(t.hi.desc)}">${esc(t.en.desc)}</p>
            </div>
            <span class="fw-link" style="font-size:0.8125rem;" data-en="Open tool →" data-hi="टूल खोलें →">Open tool →</span>
          </a>`;
        }).join('')}
      </div>
      <div id="fw-filter-empty" class="hidden" style="text-align:center;padding:2rem 0;color:#475569;display:flex;flex-direction:column;align-items:center;gap:0.75rem;">
        <p data-en="No tools match this filter. Clear filters to see all 30 tools." data-hi="इस फ़िल्टर से कोई टूल नहीं मिला। सभी 30 टूल्स देखने के लिए फ़िल्टर साफ करें।">No tools match this filter. Clear filters to see all 30 tools.</p>
        <button type="button" data-clear-filters class="fw-btn-secondary" data-en="Clear filters" data-hi="फ़िल्टर साफ करें">Clear filters</button>
      </div>
    </section>

    <section class="fw-section" style="margin-top:1.5rem;">
      <div class="fw-section-head">
        <h2 class="fw-h2" data-en="Quick Exam & ID Resizers" data-hi="प्रमुख परीक्षा एवं आईडी साइज़">Quick Exam &amp; ID Resizers</h2>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
        ${PRESETS.map(p => `<a href="/tools/presets/${p.slug}/" class="fw-chip" style="text-decoration:none;" data-en="${esc(p.short_label || p.title_en)}" data-hi="${esc(p.title_hi || p.title_en)}">${esc(p.short_label || p.title_en)}</a>`).join('')}
      </div>
    </section>
  `;
  writeFile(
    'tools/index.html',
    pageShell({
      route: '/tools/',
      nav: 'tools',
      title: '30 Free On-Device Tools | FormWaala',
      description: 'Resize exam photos, signatures, compress/merge PDFs, OCR, resumes, UPI QR & GST invoices directly in your browser.',
      jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'FormWaala Tools', url: `${SITE_URL}/tools/` },
      body,
    })
  );
  trackUrl('/tools/', '0.95', 'weekly');

  // All 30 preserved tool pages (above-the-fold interactive UI!)
  for (const t of FW_TOOLS) {
    const grp = TOOL_GROUP_MAP[t.id] || 'Shop & Other';
    const related = FW_TOOLS.filter(x => x.id !== t.id && (TOOL_GROUP_MAP[x.id] || 'Shop & Other') === grp).slice(0, 6);
    const toolBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/tools/">Tools</a> <span>/</span> <strong data-en="${esc(t.en.title)}" data-hi="${esc(t.hi.title)}">${esc(t.en.title)}</strong></nav>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:0.75rem;margin-bottom:1rem;">
        <div>
          <h1 class="fw-h1" data-en="${esc(t.en.title)}" data-hi="${esc(t.hi.title)}">${esc(t.en.title)}</h1>
          <p class="fw-sub" data-en="${esc(t.en.desc)}" data-hi="${esc(t.hi.desc)}">${esc(t.en.desc)}</p>
        </div>
        <span class="fw-trust-pill" data-en="${esc(EN.chrome.privacy_short)}" data-hi="${esc(HI.chrome.privacy_short)}">${esc(EN.chrome.privacy_short)}</span>
      </div>

      <!-- Interactive tool immediately above the fold -->
      <section id="tool-workspace" class="fw-card" style="padding:1.25rem;margin-bottom:1.5rem;"></section>

      <!-- Unique per-tool tip & FAQs (below the fold) -->
      ${(() => {
        const ts = TOOL_SEO[t.id] || {};
        const tFaqs = ts.faqs || [];
        return `<section class="fw-card" style="margin-bottom:1.5rem;display:grid;gap:1rem;">
          ${ts.tip ? `<div><h2 class="fw-h2" style="margin-bottom:0.35rem;">Quick Tip</h2><p style="font-size:0.9rem;line-height:1.6;">${esc(ts.tip)}</p></div>` : ''}
          ${tFaqs.length ? `<div style="display:grid;gap:0.5rem;">
            <h2 class="fw-h2" style="margin-bottom:0.25rem;">FAQs</h2>
            ${tFaqs.map(f => `<details style="border:1px solid #e2e8f0;border-radius:10px;padding:0.75rem 1rem;"><summary style="font-weight:700;font-size:0.9rem;cursor:pointer;">${esc(f.q)}</summary><p style="font-size:0.875rem;margin-top:0.45rem;line-height:1.6;">${esc(f.a)}</p></details>`).join('')}
          </div>` : ''}
        </section>`;
      })()}

      <!-- Related tools -->
      <section style="margin-top:1.5rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;" data-en="Related Tools" data-hi="संबंधित टूल्स">Related Tools</h2>
        <div class="fw-grid-3">
          ${related.map(r => `<a href="/tools/${r.id}/" class="fw-card" style="padding:0.875rem 1rem;display:flex;align-items:center;justify-content:space-between;gap:0.5rem;font-size:0.875rem;font-weight:700;"><span data-en="${esc(r.en.title)}" data-hi="${esc(r.hi.title)}">${esc(r.en.title)}</span><span class="fw-link">→</span></a>`).join('')}
        </div>
      </section>
    `;
    const extraScripts = `
      <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js" crossorigin="anonymous" defer></script>
      <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js" crossorigin="anonymous" defer></script>
      <script src="/assets/tools.js" defer></script>
    `;
    writeFile(
      `tools/${t.id}/index.html`,
      pageShell({
        route: `/tools/${t.id}/`,
        nav: 'tools',
        title: `${t.en.title} — Free On-Device Tool | FormWaala`,
        description: t.en.desc,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Tools', '/tools/'], [t.en.title, `/tools/${t.id}/`]]),
            {
              '@type': 'WebApplication',
              name: `${t.en.title} — FormWaala`,
              url: `${SITE_URL}/tools/${t.id}/`,
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'All',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
            },
            {
              '@type': 'FAQPage',
              mainEntity: ((TOOL_SEO[t.id] || {}).faqs || []).map(f => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
          ],
        },
        body: toolBody,
        extraScripts,
        dataTool: t.id,
      })
    );
    trackUrl(`/tools/${t.id}/`, '0.85', 'monthly', today, 'tools');
  }

  // All 8 Preset Pages (/tools/presets/{slug}/)
  for (const p of PRESETS) {
    const isPassportSheet = p.tool_mode === 'passport-photo-maker';
    const isPhoto = p.kind === 'photo';
    const cfg = JSON.stringify({
      photoMaxKb: isPhoto ? p.max_kb : 50,
      photoMinKb: isPhoto ? p.min_kb : null,
      photoWidthPx: isPhoto ? p.width_px : null,
      photoHeightPx: isPhoto ? p.height_px : null,
      signMaxKb: isPhoto ? 20 : p.max_kb,
      signMinKb: isPhoto ? null : p.min_kb,
      signWidthPx: isPhoto ? null : p.width_px,
      signHeightPx: isPhoto ? null : p.height_px,
      defaultTab: isPhoto ? 'photo' : 'sign',
      dateStampRecommended: p.date_stamp,
      slug: p.slug,
    }).replace(/'/g, '&#39;');

    const interactiveBlock = isPassportSheet
      ? `<section id="tool-workspace" class="fw-card" style="padding:1.25rem;margin-bottom:1.5rem;"></section>`
      : `<section class="fw-card" style="padding:1.25rem;margin-bottom:1.5rem;">
          <div role="tablist" aria-label="Resizer mode" style="display:flex;gap:0.5rem;margin-bottom:1rem;flex-wrap:wrap;">
            <button type="button" role="tab" data-jtab="photo" aria-selected="${isPhoto}" aria-controls="fw-job-tool-root" class="fw-jtab" data-en="Photo Resizer" data-hi="फोटो रिसाइज़र">Photo Resizer</button>
            <button type="button" role="tab" data-jtab="sign" aria-selected="${!isPhoto}" aria-controls="fw-job-tool-root" class="fw-jtab" data-en="Signature Resizer" data-hi="सिग्नेचर रिसाइज़र">Signature Resizer</button>
          </div>
          <div id="fw-job-tool-root" role="tabpanel" data-config='${cfg}'></div>
        </section>`;

    const dims = [
      p.width_px && p.height_px ? `${p.width_px}×${p.height_px} px` : '',
      p.width_cm && p.height_cm ? `${p.width_cm}×${p.height_cm} cm` : '',
      p.dpi ? `${p.dpi} DPI` : '',
    ].filter(Boolean).join(' • ') || 'Standard ratio';

    const presetBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/tools/">Tools</a> <span>/</span> <strong>${esc(p.short_en)}</strong></nav>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:0.75rem;margin-bottom:1rem;">
        <div>
          <h1 class="fw-h1" data-en="${esc(p.title_en)}" data-hi="${esc(p.title_hi)}">${esc(p.title_en)}</h1>
          <p class="fw-sub" data-en="${esc(p.summary_en)}" data-hi="${esc(p.summary_hi)}">${esc(p.summary_en)}</p>
        </div>
        <span class="fw-trust-pill" data-en="${esc(EN.chrome.privacy_short)}" data-hi="${esc(HI.chrome.privacy_short)}">${esc(EN.chrome.privacy_short)}</span>
      </div>

      ${interactiveBlock}

      <div class="fw-grid-2" style="margin-bottom:1.5rem;">
        <div class="fw-table-wrap">
          <table class="fw-table">
            <thead><tr><th colspan="2" data-en="Official Specs Table" data-hi="आधिकारिक स्पेक्स तालिका">Official Specs Table</th></tr></thead>
            <tbody>
              <tr><th data-en="File Size" data-hi="फाइल साइज">File Size</th><td style="font-weight:700;">${p.min_kb}–${p.max_kb} KB</td></tr>
              <tr><th data-en="Dimensions" data-hi="आयाम">Dimensions</th><td>${esc(dims)}</td></tr>
              <tr><th data-en="Format" data-hi="फॉर्मेट">Format</th><td>${esc(p.format)}</td></tr>
              <tr><th data-en="Background" data-hi="बैकग्राउंड">Background</th><td data-en="${esc(p.background_en)}" data-hi="${esc(p.background_hi)}">${esc(p.background_en)}</td></tr>
              <tr><th data-en="Official Portal" data-hi="आधिकारिक पोर्टल">Official Portal</th><td><a href="${esc(p.official_url)}" target="_blank" rel="noopener noreferrer" class="fw-link">Open ↗</a></td></tr>
            </tbody>
          </table>
        </div>
        <div class="fw-card" style="display:flex;flex-direction:column;gap:0.625rem;">
          <h2 class="fw-h2" data-en="3 Rejection Tips" data-hi="अस्वीकृति से बचने के 3 टिप्स">3 Rejection Tips</h2>
          <ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.5rem;font-size:0.9375rem;color:#334155;">
            ${p.tips_en.map((tip, i) => `<li data-en="${esc(tip)}" data-hi="${esc(p.tips_hi[i] || tip)}">${esc(tip)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <section class="fw-card">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="${esc(EN.jobs.faqs_heading)}" data-hi="${esc(HI.jobs.faqs_heading)}">${esc(EN.jobs.faqs_heading)}</h2>
        <div class="divide-y divide-slate-200">
          ${p.faqs.map(f => `<details style="padding:0.75rem 0;"><summary style="font-weight:700;cursor:pointer;font-size:0.9375rem;" data-en="${esc(f.q_en)}" data-hi="${esc(f.q_hi)}">${esc(f.q_en)}</summary><p style="margin-top:0.4rem;font-size:0.875rem;color:#475569;" data-en="${esc(f.a_en)}" data-hi="${esc(f.a_hi)}">${esc(f.a_en)}</p></details>`).join('')}
        </div>
      </section>
    `;

    writeFile(
      `tools/presets/${p.slug}/index.html`,
      pageShell({
        route: `/tools/presets/${p.slug}/`,
        nav: 'tools',
        title: `${p.title_en} — Free Resizer | FormWaala`,
        description: p.summary_en,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Tools', '/tools/'], [p.short_en, `/tools/presets/${p.slug}/`]]),
            {
              '@type': 'WebApplication',
              name: p.title_en,
              url: `${SITE_URL}/tools/presets/${p.slug}/`,
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'All',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
            },
            { '@type': 'FAQPage', mainEntity: p.faqs.map(f => ({ '@type': 'Question', name: f.q_en, acceptedAnswer: { '@type': 'Answer', text: f.a_en } })) },
          ],
        },
        body: presetBody,
        extraScripts: isPassportSheet
          ? `<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js" crossorigin="anonymous" defer></script><script src="/assets/tools.js" defer></script>`
          : `<script src="/assets/jobs-tools.js" defer></script>`,
        dataTool: isPassportSheet ? 'passport-photo-maker' : '',
      })
    );
    trackUrl(`/tools/presets/${p.slug}/`, '0.92', 'monthly', p.last_verified, 'tools');
  }
}

/* =========================================================================
   5. /schemes/ & /schemes/{slug}/
   ========================================================================= */
{
  const sectors = ['all', 'Students', 'Business / MSME', 'Housing', 'Health', 'Farmers', 'Solar'];
  const schemeStates = Array.from(new Set(SCHEMES.map(s => s.state || 'All India'))).sort((a, b) =>
    a === 'All India' ? -1 : b === 'All India' ? 1 : a.localeCompare(b)
  );
  const body = `
    <section class="fw-section-tight" style="border-bottom:1px solid #e2e8f0;margin-bottom:1.25rem;">
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <strong data-en="Schemes & Loans" data-hi="योजनाएं व लोन">Schemes &amp; Loans</strong></nav>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem;">
        <div>
          <h1 class="fw-h1" data-en="${esc(EN.schemes.h1)}" data-hi="${esc(HI.schemes.h1)}">${esc(EN.schemes.h1)}</h1>
          <p class="fw-sub" data-en="${esc(EN.schemes.sub)}" data-hi="${esc(HI.schemes.sub)}">${esc(EN.schemes.sub)}</p>
        </div>
        <span id="fw-filter-count" class="fw-badge fw-badge-slate">${SCHEMES.length} shown</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.75rem;margin-top:1rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;">
          <div class="fw-seg" role="group" aria-label="Scheme or loan filter">
            <button type="button" class="fw-seg-btn" data-fkind-btn="all" aria-pressed="true" data-en="All" data-hi="सभी">All</button>
            <button type="button" class="fw-seg-btn" data-fkind-btn="scheme" aria-pressed="false" data-en="Welfare Schemes" data-hi="कल्याण योजनाएं">Welfare Schemes</button>
            <button type="button" class="fw-seg-btn" data-fkind-btn="loan" aria-pressed="false" data-en="Govt Loans" data-hi="सरकारी लोन">Govt Loans</button>
          </div>
          <select data-filter-select aria-label="Filter by state" class="fw-chip" style="border-radius:10px;padding:0.5rem 0.75rem;font-weight:600;">
            <option value="all">All States &amp; Central (${SCHEMES.length})</option>
            ${schemeStates.map(st => `<option value="${esc(st)}">${esc(st === 'All India' ? 'Central (All India)' : st)}</option>`).join('')}
          </select>
          <input type="search" data-filter-search placeholder="Search schemes, states, or loans..." data-ph-en="Search schemes, states, or loans..." data-ph-hi="योजना, राज्य या लोन खोजें..." aria-label="Search schemes and loans" class="fw-search-input" style="max-width:300px;min-height:44px;padding:0.5rem 0.85rem;font-size:1rem;" />
        </div>
        <div class="fw-pill-strip" role="group" aria-label="Sector filter">
          ${sectors.map((sec, i) => `<button type="button" class="fw-chip" data-fgroup-btn="${sec}" aria-pressed="${i === 0}" data-en="${sec === 'all' ? 'All Sectors' : sec}" data-hi="${esc(SECTOR_HI[sec] || sec)}">${sec === 'all' ? 'All Sectors' : sec}</button>`).join('')}
        </div>
      </div>
    </section>

    <div class="fw-grid-2">
      ${SCHEMES.map(
        sc => `<a href="/schemes/${sc.slug}/" data-filter-item data-fkind="${sc.kind}" data-fgroup="${esc(sc.sector)}" data-fselect="${esc(sc.state || 'All India')}" data-fsearch="${esc(`${sc.title_en} ${sc.title_hi} ${sc.sector} ${sc.state || ''} ${sc.level || ''} ${sc.category || ''} ${sc.kind} ${sc.summary_en}`)}" class="fw-card fw-card-hub">
          <div class="fw-card-stack">
            <div class="fw-meta-row">
              <span class="fw-badge ${sc.kind === 'loan' ? 'fw-badge-blue' : 'fw-badge-green'}">${sc.kind === 'loan' ? 'Govt Loan' : 'Scheme'}</span>
              <span class="fw-badge fw-badge-slate">${esc(sc.state && sc.state !== 'All India' ? sc.state : 'Central')}</span>
              ${sc.category ? `<span class="fw-badge fw-badge-slate">${esc(sc.category)}</span>` : ''}
            </div>
            <h2 class="fw-card-title" data-en="${esc(sc.title_en)}" data-hi="${esc(sc.title_hi)}">${esc(sc.title_en)}</h2>
            <p class="fw-card-desc" data-en="${esc(sc.summary_en)}" data-hi="${esc(sc.summary_hi)}">${esc(sc.summary_en)}</p>
          </div>
          <div class="fw-card-foot">
            <span class="fw-link">Eligibility &amp; Docs →</span>
            <span>${esc(fmtDate(sc.last_verified))}</span>
          </div>
        </a>`
      ).join('')}
    </div>
    <div id="fw-filter-empty" class="hidden" style="text-align:center;padding:2rem 0;color:#475569;display:flex;flex-direction:column;align-items:center;gap:0.75rem;">
      <p data-en="No schemes or loans match these filters. Clear filters to see all entries." data-hi="इन फ़िल्टर से कोई योजना या लोन नहीं मिला। सभी विकल्प देखने के लिए फ़िल्टर साफ करें।">No schemes or loans match these filters. Clear filters to see all entries.</p>
      <button type="button" data-clear-filters class="fw-btn-secondary" data-en="Clear filters" data-hi="फ़िल्टर साफ करें">Clear filters</button>
    </div>
  `;
  writeFile(
    'schemes/index.html',
    pageShell({
      route: '/schemes/',
      nav: 'schemes',
      title: 'Govt Schemes & Loans — Mudra, PMAY, NSP | FormWaala',
      description: 'Plain-language eligibility, documents needed, and official .gov.in links for Indian welfare schemes and government loans.',
      jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'FormWaala Schemes & Loans', url: `${SITE_URL}/schemes/` },
      body,
    })
  );
  trackUrl('/schemes/', '0.95', 'weekly');

  for (const sc of SCHEMES) {
    const relatedSchemes = SCHEMES.filter(x => x.slug !== sc.slug && x.sector === sc.sector).slice(0, 4);
    const scHost = (() => { try { return new URL(sc.official_url).hostname.replace(/^www\./, ''); } catch { return sc.official_url; } })();
    const schemeFaqs = [
      {
        q_en: `Where do I apply for ${sc.title_en}?`,
        a_en: `${sc.official_url} (${sc.level || 'Central'} · ${sc.state || 'All India'} · ${sc.category || sc.sector}).`,
        q_hi: `${sc.title_hi} के लिए आवेदन कैसे करें?`,
        a_hi: `${sc.official_url}`,
      },
      {
        q_en: `What does ${sc.title_en} provide?`,
        a_en: sc.benefits_en.slice(0, 2).join(' '),
        q_hi: `${sc.title_hi} का क्षेत्र व कवरेज क्या है?`,
        a_hi: sc.benefits_hi.slice(0, 2).join(' '),
      },
      {
        q_en: `Who qualifies for ${sc.title_en}?`,
        a_en: `${sc.eligibility_en[0] || ''} Keep ${sc.docs_en.length} required papers ready for ${scHost}.`,
        q_hi: `${sc.title_hi} के लिए कौन पात्र है?`,
        a_hi: sc.eligibility_hi[0] || sc.docs_hi.join(', '),
      },
    ];
    const schemeMetaBlock = `<section class="fw-card" style="margin-bottom:1.25rem;">
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
        <span class="fw-badge fw-badge-blue">${esc(sc.category || sc.sector)}</span>
        <span class="fw-badge fw-badge-slate">${esc(sc.level || 'Central')} · ${esc(sc.state || 'All India')}</span>
        <a href="${esc(sc.official_url)}" target="_blank" rel="noopener noreferrer" class="fw-link" style="font-size:0.875rem;">${esc(scHost)} ↗</a>
      </div>
    </section>`;

    const detailBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/schemes/">Schemes &amp; Loans</a> <span>/</span> <strong>${esc(sc.title_en)}</strong></nav>
      <div class="fw-card" style="margin-bottom:1rem;display:flex;flex-direction:column;gap:0.75rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <span class="fw-badge ${sc.kind === 'loan' ? 'fw-badge-blue' : 'fw-badge-green'}">${sc.kind === 'loan' ? 'Govt Loan' : 'Welfare Scheme'}</span>
          <span class="fw-badge fw-badge-slate">${esc(sc.sector)}</span>
          <span style="font-size:0.75rem;color:#475569;">Last verified: ${esc(sc.last_verified)}</span>
        </div>
        <h1 class="fw-h1" data-en="${esc(sc.title_en)}" data-hi="${esc(sc.title_hi)}">${esc(sc.title_en)}</h1>
        <p class="fw-sub" data-en="${esc(sc.summary_en)}" data-hi="${esc(sc.summary_hi)}">${esc(sc.summary_en)}</p>
        <a href="${esc(sc.official_url)}" target="_blank" rel="noopener noreferrer" class="fw-btn-primary" style="width:fit-content;" data-en="Visit Official Portal ↗" data-hi="आधिकारिक पोर्टल खोलें ↗">Visit Official Portal ↗</a>
      </div>

      <div id="benefits" class="fw-grid-2" style="margin-bottom:1.25rem;">
        <div class="fw-card">
          <h2 class="fw-h2" style="margin-bottom:0.625rem;" data-en="${esc(EN.schemes.benefits_heading)}" data-hi="${esc(HI.schemes.benefits_heading)}">${esc(EN.schemes.benefits_heading)}</h2>
          <ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.45rem;font-size:0.9375rem;color:#334155;">
            ${sc.benefits_en.map((b, i) => `<li data-en="${esc(b)}" data-hi="${esc(sc.benefits_hi[i] || b)}">${esc(b)}</li>`).join('')}
          </ul>
        </div>
        <div id="eligibility" class="fw-card">
          <h2 class="fw-h2" style="margin-bottom:0.625rem;" data-en="${esc(EN.schemes.eligibility_heading)}" data-hi="${esc(HI.schemes.eligibility_heading)}">${esc(EN.schemes.eligibility_heading)}</h2>
          <ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.45rem;font-size:0.9375rem;color:#334155;">
            ${sc.eligibility_en.map((el, i) => `<li data-en="${esc(el)}" data-hi="${esc(sc.eligibility_hi[i] || el)}">${esc(el)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div id="documents" class="fw-grid-2" style="margin-bottom:1.25rem;">
        <div class="fw-card">
          <h2 class="fw-h2" style="margin-bottom:0.625rem;" data-en="${esc(EN.schemes.docs_heading)}" data-hi="${esc(HI.schemes.docs_heading)}">${esc(EN.schemes.docs_heading)}</h2>
          <ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.375rem;font-size:0.9375rem;color:#334155;">
            ${sc.docs_en.map((d, i) => `<li data-en="${esc(d)}" data-hi="${esc(sc.docs_hi[i] || d)}">${esc(d)}</li>`).join('')}
          </ul>
        </div>
        <div class="fw-card" style="background-color:#eff6ff;border-color:#bfdbfe;display:flex;flex-direction:column;gap:0.625rem;">
          <h2 class="fw-h2" data-en="${esc(EN.schemes.prep_heading)}" data-hi="${esc(HI.schemes.prep_heading)}">${esc(EN.schemes.prep_heading)}</h2>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
            ${sc.prep_tools.map(pt => `<a href="/tools/${pt.slug}/" class="fw-btn-secondary" data-en="${esc(pt.en)} →" data-hi="${esc(pt.hi)} →">${esc(pt.en)} →</a>`).join('')}
          </div>
        </div>
      </div>

      ${schemeMetaBlock}
      ${renderDeepTable(DEEP.schemes?.[sc.slug])}
      <section id="faqs" class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;" data-en="${esc(EN.jobs.faqs_heading)}" data-hi="${esc(HI.jobs.faqs_heading)}">${esc(EN.jobs.faqs_heading)}</h2>
        <div style="display:flex;flex-direction:column;gap:0.75rem;">
          ${schemeFaqs.map(f => `<div style="border-bottom:1px solid #f1f5f9;padding-bottom:0.625rem;">
            <h3 style="font-size:0.9375rem;font-weight:700;color:#0f172a;margin-bottom:0.2rem;" data-en="${esc(f.q_en)}" data-hi="${esc(f.q_hi)}">${esc(f.q_en)}</h3>
            <p style="font-size:0.875rem;color:#475569;" data-en="${esc(f.a_en)}" data-hi="${esc(f.a_hi)}">${esc(f.a_en)}</p>
          </div>`).join('')}
        </div>
      </section>

      ${relatedSchemes.length > 0 ? `<section>
        <h2 class="fw-h2" style="margin-bottom:0.75rem;">${esc(sc.sector)}</h2>
        <div class="fw-grid-2">
          ${relatedSchemes.map(rs => `<a href="/schemes/${rs.slug}/" class="fw-card fw-card-hub">
            <h3 class="fw-card-title" data-en="${esc(rs.title_en)}" data-hi="${esc(rs.title_hi)}">${esc(rs.title_en)}</h3>
            <span class="fw-link">→</span>
          </a>`).join('')}
        </div>
      </section>` : ''}
    `;
    writeFile(
      `schemes/${sc.slug}/index.html`,
      pageShell({
        route: `/schemes/${sc.slug}/`,
        nav: 'schemes',
        title: `${sc.title_en} — Benefits, Eligibility, Docs & Apply | FormWaala`,
        description: sc.summary_en,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Schemes & Loans', '/schemes/'], [sc.title_en, `/schemes/${sc.slug}/`]]),
            {
              '@type': 'GovernmentService',
              name: sc.title_en,
              description: sc.summary_en,
              serviceType: sc.kind === 'loan' ? 'Government Loan' : 'Welfare Scheme',
              areaServed: { '@type': 'Country', name: sc.state && sc.state !== 'All India' ? `${sc.state}, India` : 'India' },
              provider: { '@type': 'GovernmentOrganization', name: sc.state && sc.state !== 'All India' ? `Government of ${sc.state}` : 'Government of India', url: sc.official_url },
              url: `${SITE_URL}/schemes/${sc.slug}/`,
            },
            { '@type': 'FAQPage', mainEntity: schemeFaqs.map(f => ({ '@type': 'Question', name: f.q_en, acceptedAnswer: { '@type': 'Answer', text: f.a_en } })) },
          ],
        },
        body: detailBody,
      })
    );
    trackUrl(`/schemes/${sc.slug}/`, '0.9', 'weekly', sc.last_verified, 'schemes');
  }
}

/* =========================================================================
   6. /trust/ (About, Disclaimer, Official Portals, Privacy, Contact)
   ========================================================================= */
{
  const portals = [
    ['SSC', 'https://ssc.gov.in/'],
    ['UPSC', 'https://upsconline.nic.in/'],
    ['RRB (Railways)', 'https://www.rrbapply.gov.in/'],
    ['IBPS (Banking)', 'https://www.ibps.in/'],
    ['NTA NEET UG', 'https://exams.nta.ac.in/NEET/'],
    ['UP Police (UPPRPB)', 'https://uppbpb.gov.in/'],
    ['UIIC Careers', 'https://uiic.co.in/careers'],
    ['Indian Navy', 'https://www.joinindiannavy.gov.in/'],
    ['JanSamarth / Mudra', 'https://www.jansamarth.in/'],
    ['PMEGP e-Portal', 'https://www.kviconline.gov.in/pmegpeportal/'],
    ['PM-Vidyalaxmi', 'https://pmvidyalaxmi.co.in/'],
    ['PMAY-Urban 2.0', 'https://pmay-urban.gov.in/'],
    ['PM Surya Ghar', 'https://pmsuryaghar.gov.in/'],
    ['Ayushman Bharat (NHA)', 'https://beneficiary.nha.gov.in/'],
    ['National Scholarship Portal', 'https://scholarships.gov.in/'],
    ['PM Vishwakarma', 'https://pmvishwakarma.gov.in/'],
  ];

  const body = `
    <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <strong data-en="Trust & Privacy" data-hi="ट्रस्ट व प्राइवेसी">Trust &amp; Privacy</strong></nav>
    <h1 class="fw-h1" style="margin-bottom:0.5rem;" data-en="Trust, Disclaimer & Privacy" data-hi="ट्रस्ट, अस्वीकरण व प्राइवेसी">Trust, Disclaimer &amp; Privacy</h1>
    <p class="fw-sub" style="margin-bottom:1.25rem;" data-en="How FormWaala works, why it is safe for private documents, and where every official government link leads." data-hi="FormWaala कैसे काम करता है, दस्तावेज़ कैसे सुरक्षित रहते हैं, और आधिकारिक सरकारी पोर्टल सूची।">How FormWaala works, why it is safe for private documents, and where every official government link leads.</p>

    <div class="fw-pill-strip" style="margin-bottom:1.5rem;">
      <a href="#about" class="fw-chip" data-en="About" data-hi="परिचय">About</a>
      <a href="#disclaimer" class="fw-chip" data-en="Disclaimer" data-hi="अस्वीकरण">Disclaimer</a>
      <a href="#portals" class="fw-chip" data-en="Official Portals" data-hi="आधिकारिक पोर्टल">Official Portals</a>
      <a href="#privacy" class="fw-chip" data-en="Privacy Policy" data-hi="प्राइवेसी नीति">Privacy Policy</a>
      <a href="#cookies-ads" class="fw-chip" data-en="Cookies &amp; Ads" data-hi="कुकीज़ व विज्ञापन">Cookies &amp; Ads</a>
      <a href="#terms" class="fw-chip" data-en="Terms" data-hi="शर्तें">Terms</a>
      <a href="#contact" class="fw-chip" data-en="Contact" data-hi="संपर्क">Contact</a>
    </div>

    <div style="display:flex;flex-direction:column;gap:1.25rem;">
      <section id="about" class="fw-card">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="${esc(EN.trust.about_h2)}" data-hi="${esc(HI.trust.about_h2)}">${esc(EN.trust.about_h2)}</h2>
        <p style="font-size:0.9375rem;color:#334155;" data-en="${esc(EN.trust.about_p)}" data-hi="${esc(HI.trust.about_p)}">${esc(EN.trust.about_p)}</p>
      </section>

      <section id="disclaimer" class="fw-card" style="border-color:#fecaca;background-color:#fef2f2;">
        <h2 class="fw-h2" style="color:#991b1b;margin-bottom:0.5rem;" data-en="Non-Government Disclaimer" data-hi="गैर-सरकारी अस्वीकरण">Non-Government Disclaimer</h2>
        <p style="font-size:0.9375rem;color:#7f1d1d;" data-en="FormWaala is an independent platform and is not affiliated with, endorsed by, or connected to any Government of India ministry, state department, or recruitment board. Always verify eligibility, fees, and deadlines directly on the official .gov.in or .nic.in notification before applying." data-hi="FormWaala एक स्वतंत्र प्लेटफॉर्म है और यह भारत सरकार के किसी मंत्रालय, राज्य विभाग या भर्ती बोर्ड से संबद्ध नहीं है। आवेदन करने से पहले हमेशा आधिकारिक .gov.in या .nic.in पोर्टल पर पात्रता, शुल्क और तिथियों की पुष्टि करें।">FormWaala is an independent platform and is <strong>not affiliated with, endorsed by, or connected to any Government of India ministry, state department, or recruitment board</strong>. Always verify eligibility, fees, and deadlines directly on the official <code>.gov.in</code> or <code>.nic.in</code> notification before applying.</p>
      </section>

      <section id="portals" class="fw-card">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;" data-en="Official Government Portal Directory" data-hi="आधिकारिक सरकारी पोर्टल सूची">Official Government Portal Directory</h2>
        <div class="fw-table-wrap">
          <table class="fw-table">
            <thead><tr><th data-en="Authority / Scheme" data-hi="प्राधिकरण / योजना">Authority / Scheme</th><th data-en="Official URL" data-hi="आधिकारिक लिंक">Official URL</th></tr></thead>
            <tbody>
              ${portals.map(([name, url]) => `<tr><td><strong>${esc(name)}</strong></td><td><a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="fw-link">${esc(url)} ↗</a></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section id="privacy" class="fw-card">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="100% On-Device Privacy Policy" data-hi="100% ऑन-डिवाइस प्राइवेसी नीति">100% On-Device Privacy Policy</h2>
        <ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.4rem;font-size:0.9375rem;color:#334155;">
          <li data-en="All photos, signatures, PDFs, resumes, QR codes, and bills are processed locally in your web browser." data-hi="सभी फोटो, हस्ताक्षर, PDF, रिज्यूमे, QR कोड और बिल सीधे आपके ब्राउज़र में प्रोसेस होते हैं।">All photos, signatures, PDFs, resumes, QR codes, and bills are processed locally in your web browser.</li>
          <li data-en="No files are ever uploaded to FormWaala servers." data-hi="कोई भी फाइल FormWaala के सर्वर पर अपलोड नहीं होती।">No files are ever uploaded to FormWaala servers.</li>
          <li data-en="No login, signup, phone number, or OTP is required to use any tool." data-hi="किसी भी टूल का उपयोग करने के लिए लॉगिन, फोन नंबर या OTP की ज़रूरत नहीं है।">No login, signup, phone number, or OTP is required to use any tool.</li>
        </ul>
      </section>

      <section id="cookies-ads" class="fw-card">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="Cookies, Analytics &amp; Third-Party Advertising" data-hi="कुकीज़, एनालिटिक्स व विज्ञापन नीति">Cookies, Analytics &amp; Third-Party Advertising</h2>
        <ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.4rem;font-size:0.9375rem;color:#334155;">
          <li data-en="FormWaala uses Google Tag Manager / Analytics to understand aggregate page traffic and improve site speed." data-hi="FormWaala ट्रैफिक समझने और वेबसाइट की गति सुधारने के लिए Google Tag Manager / Analytics का उपयोग करता है।">FormWaala uses Google Tag Manager / Analytics to understand aggregate page traffic and improve site speed.</li>
          <li data-en="Third-party vendors, including Google (AdSense), may use cookies to serve ads based on a user’s prior visits to this website or other websites." data-hi="तीसरे पक्ष के विक्रेता, जिनमें Google (AdSense) शामिल है, पिछली विज़िट के आधार पर विज्ञापन दिखाने हेतु कुकीज़ का उपयोग कर सकते हैं।">Third-party vendors, including Google (AdSense), may use cookies to serve ads based on a user’s prior visits to this website or other websites.</li>
          <li>Google’s use of advertising cookies enables it and its partners to serve ads based on your visit to FormWaala and/or other sites on the Internet. You may opt out of personalized advertising by visiting <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" class="fw-link">Google Ads Settings ↗</a> or review <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" class="fw-link">How Google uses information ↗</a>.</li>
          <li data-en="Advertising and analytics cookies never have access to photos, signatures, or PDFs processed inside our local browser tools." data-hi="विज्ञापन या एनालिटिक्स कुकीज़ की पहुंच आपके स्थानीय ब्राउज़र टूल्स में प्रोसेस हुई किसी भी फोटो या PDF तक नहीं होती।">Advertising and analytics cookies never have access to photos, signatures, or PDFs processed inside our local browser tools.</li>
        </ul>
      </section>

      <section id="terms" class="fw-card">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="Terms of Use" data-hi="उपयोग की शर्तें">Terms of Use</h2>
        <p style="font-size:0.9375rem;color:#334155;" data-en="FormWaala is provided free as an informational and document-utility aid. Dates, vacancies, fees, and scheme rules can change at any time by the issuing authority — always verify final details on the linked official .gov.in or .nic.in portal before submitting an application or making a payment." data-hi="FormWaala सूचना और दस्तावेज़ सहायता के रूप में निःशुल्क उपलब्ध है। तिथियाँ, रिक्तियाँ, शुल्क और योजना नियम कभी भी बदल सकते हैं — आवेदन या भुगतान से पहले हमेशा आधिकारिक .gov.in या .nic.in पोर्टल पर अंतिम पुष्टि करें।">FormWaala is provided free as an informational and document-utility aid. Dates, vacancies, fees, and scheme rules can change at any time by the issuing authority — always verify final details on the linked official <code>.gov.in</code> or <code>.nic.in</code> portal before submitting an application or making a payment.</p>
      </section>

      <section id="contact" class="fw-card">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="Contact & Corrections" data-hi="संपर्क व सुधार">Contact &amp; Corrections</h2>
        <p style="font-size:0.9375rem;color:#334155;" data-en="Found an outdated date, broken official link, or exam spec change? Write to support@formwaala.com. FormWaala never asks users for fees, OTPs, or personal documents." data-hi="यदि कोई तिथि, आधिकारिक लिंक या परीक्षा नियम बदला हो, तो support@formwaala.com पर लिखें। FormWaala कभी भी शुल्क, OTP या व्यक्तिगत दस्तावेज़ नहीं मांगता।">Found an outdated date, broken official link, or exam spec change? Write to <a href="mailto:support@formwaala.com" class="fw-link">support@formwaala.com</a>. FormWaala never asks users for fees, OTPs, or personal documents.</p>
      </section>
    </div>
  `;

  writeFile(
    'trust/index.html',
    pageShell({
      route: '/trust/',
      nav: 'trust',
      title: 'Trust, Non-Government Disclaimer & Privacy | FormWaala',
      description: 'FormWaala non-government disclaimer, official .gov.in portal directory, and 100% on-device privacy policy.',
      jsonLd: { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'FormWaala Trust & Privacy', url: `${SITE_URL}/trust/` },
      body,
    })
  );
  trackUrl('/trust/', '0.6', 'monthly');
}

/* =========================================================================
   6a. PROGRAMMATIC HUB-AND-SPOKE PAGES (Job Qual/Tag + State Scheme Hubs)
   ========================================================================= */
{
  const jobHubs = [
    { slug: '10th-pass', title: '10th Pass Govt Jobs', desc: 'Latest matriculation-level vacancies, admit cards & results.', filter: j => j.qualification === '10th' },
    { slug: '12th-pass', title: '12th Pass Govt Jobs', desc: 'SSC CHSL, Defence, Police, Railway & State 12th-level jobs.', filter: j => j.qualification === '12th' },
    { slug: 'graduate', title: 'Graduate Govt Jobs', desc: 'UPSC, SSC CGL, Banking, Railways, State PSC & PSU openings.', filter: j => j.qualification === 'Graduate' },
    { slug: 'admit-cards', title: 'Govt Exam Admit Cards', desc: 'Download official hall tickets & exam city slips.', filter: j => j.tag === 'Admit Card' },
    { slug: 'results', title: 'Govt Exam Results & Keys', desc: 'Official merit lists, cut-offs, scorecards & answer keys.', filter: j => j.tag === 'Result' },
  ];
  for (const h of jobHubs) {
    const items = JOBS.filter(h.filter);
    const hubBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/jobs/">Jobs</a> <span>/</span> <strong>${esc(h.title)}</strong></nav>
      <div style="margin-bottom:1.25rem;">
        <h1 class="fw-h1">${esc(h.title)}</h1>
        <p class="fw-sub">${esc(h.desc)}</p>
      </div>
      <div class="fw-pill-strip" style="margin-bottom:1.25rem;">
        <a href="/jobs/" class="fw-chip">All Jobs</a>
        ${jobHubs.map(x => `<a href="/jobs/${x.slug}/" class="fw-chip"${x.slug === h.slug ? ' aria-pressed="true"' : ''}>${esc(x.title.replace(' Govt Jobs', '').replace('Govt Exam ', ''))}</a>`).join('')}
      </div>
      <div class="fw-grid-2">
        ${items.map(j => `<a href="/jobs/${j.slug}/" class="fw-card fw-card-hub">
          <div class="fw-card-stack">
            <div class="fw-meta-row">
              <span class="fw-badge fw-badge-blue">${esc(j.board)}</span>
              <span class="fw-badge fw-badge-slate">${esc(j.tag)}</span>
              ${statusBadge(j.status)}
            </div>
            <h2 class="fw-card-title">${esc(j.title_en)}</h2>
            <p class="fw-card-desc fw-clamp-2">${esc(j.summary_en)}</p>
          </div>
          <div class="fw-card-foot">
            <span>${esc(j.qualification)}</span>
            <span class="fw-link">Open →</span>
          </div>
        </a>`).join('')}
      </div>
    `;
    writeFile(
      `jobs/${h.slug}/index.html`,
      pageShell({
        route: `/jobs/${h.slug}/`,
        nav: 'jobs',
        title: `${h.title} — Official Portals & Links | FormWaala`,
        description: `${h.desc} Updated official .gov.in & .nic.in links.`,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Jobs', '/jobs/'], [h.title, `/jobs/${h.slug}/`]]),
            { '@type': 'CollectionPage', name: h.title, url: `${SITE_URL}/jobs/${h.slug}/` },
          ],
        },
        body: hubBody,
      })
    );
    trackUrl(`/jobs/${h.slug}/`, '0.85', 'weekly', today, 'jobs');
  }

  // State Scheme Hubs (/schemes/state/{slug}/)
  const slugifyState = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const byState = new Map();
  for (const sc of SCHEMES) {
    const st = (sc.state || 'All India').trim();
    if (!byState.has(st)) byState.set(st, []);
    byState.get(st).push(sc);
  }
  const stateList = [...byState.entries()].filter(([, arr]) => arr.length >= 2).sort((a, b) => b[1].length - a[1].length);
  for (const [stName, items] of stateList) {
    const stSlug = slugifyState(stName);
    const label = stName === 'All India' ? 'Central Govt Schemes & Loans' : `${stName} Govt Schemes`;
    const stBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/schemes/">Schemes</a> <span>/</span> <strong>${esc(stName)}</strong></nav>
      <div style="margin-bottom:1.25rem;">
        <h1 class="fw-h1">${esc(label)}</h1>
        <p class="fw-sub">Official ${esc(stName)} welfare schemes, subsidies &amp; loans.</p>
      </div>
      <div class="fw-pill-strip" style="margin-bottom:1.25rem;">
        <a href="/schemes/" class="fw-chip">All Schemes</a>
        ${stateList.slice(0, 12).map(([sn]) => `<a href="/schemes/state/${slugifyState(sn)}/" class="fw-chip"${sn === stName ? ' aria-pressed="true"' : ''}>${esc(sn)}</a>`).join('')}
      </div>
      <div class="fw-grid-3">
        ${items.map(sc => `<a href="/schemes/${sc.slug}/" class="fw-card fw-card-hub">
          <div class="fw-card-stack">
            <div class="fw-meta-row">
              <span class="fw-badge ${sc.kind === 'loan' ? 'fw-badge-blue' : 'fw-badge-green'}">${sc.kind === 'loan' ? 'Loan' : 'Scheme'}</span>
              <span class="fw-badge fw-badge-slate">${esc(sc.sector)}</span>
            </div>
            <h2 class="fw-card-title">${esc(sc.title_en)}</h2>
            <p class="fw-card-desc fw-clamp-2">${esc(sc.summary_en)}</p>
          </div>
          <div class="fw-card-foot">
            <span class="fw-link">Open →</span>
          </div>
        </a>`).join('')}
      </div>
    `;
    writeFile(
      `schemes/state/${stSlug}/index.html`,
      pageShell({
        route: `/schemes/state/${stSlug}/`,
        nav: 'schemes',
        title: `${label} — Eligibility & Official Links | FormWaala`,
        description: `Browse ${items.length} official ${stName} welfare schemes, subsidies & government loans with documents and .gov.in links.`,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Schemes', '/schemes/'], [stName, `/schemes/state/${stSlug}/`]]),
            { '@type': 'CollectionPage', name: label, url: `${SITE_URL}/schemes/state/${stSlug}/` },
          ],
        },
        body: stBody,
      })
    );
    trackUrl(`/schemes/state/${stSlug}/`, '0.85', 'weekly', today, 'schemes');
  }

  // Sector Scheme Hubs (/schemes/students/, /schemes/farmers/, /schemes/business/)
  const sectorHubs = [
    { slug: 'students', sector: 'Students', title: 'Student Scholarships & Education Loans', desc: 'Central & State scholarships, fee waivers, laptops, and education loans.' },
    { slug: 'farmers', sector: 'Farmers', title: 'Farmer Subsidies, Insurance & Loans', desc: 'PM-KISAN, crop insurance, KCC, solar pumps & state agriculture schemes.' },
    { slug: 'business', sector: 'Business / MSME', title: 'Business & MSME Govt Loans & Subsidies', desc: 'Mudra, PMEGP, Stand-Up India, Udyam & collateral-free MSME guarantees.' },
  ];
  for (const sh of sectorHubs) {
    const items = SCHEMES.filter(s => s.sector === sh.sector);
    const shBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/schemes/">Schemes</a> <span>/</span> <strong>${esc(sh.sector)}</strong></nav>
      <div style="margin-bottom:1.25rem;">
        <h1 class="fw-h1">${esc(sh.title)}</h1>
        <p class="fw-sub">${esc(sh.desc)}</p>
      </div>
      <div class="fw-pill-strip" style="margin-bottom:1.25rem;">
        <a href="/schemes/" class="fw-chip">All Schemes</a>
        ${sectorHubs.map(x => `<a href="/schemes/${x.slug}/" class="fw-chip"${x.slug === sh.slug ? ' aria-pressed="true"' : ''}>${esc(x.sector)}</a>`).join('')}
      </div>
      <div class="fw-grid-3">
        ${items.map(sc => `<a href="/schemes/${sc.slug}/" class="fw-card fw-card-hub">
          <div class="fw-card-stack">
            <div class="fw-meta-row">
              <span class="fw-badge ${sc.kind === 'loan' ? 'fw-badge-blue' : 'fw-badge-green'}">${sc.kind === 'loan' ? 'Loan' : 'Scheme'}</span>
              <span class="fw-badge fw-badge-slate">${esc(sc.state || 'All India')}</span>
            </div>
            <h2 class="fw-card-title">${esc(sc.title_en)}</h2>
            <p class="fw-card-desc fw-clamp-2">${esc(sc.summary_en)}</p>
          </div>
          <div class="fw-card-foot"><span class="fw-link">Open →</span></div>
        </a>`).join('')}
      </div>
    `;
    writeFile(
      `schemes/${sh.slug}/index.html`,
      pageShell({
        route: `/schemes/${sh.slug}/`,
        nav: 'schemes',
        title: `${sh.title} | FormWaala`,
        description: `${sh.desc} Official .gov.in links, eligibility & papers needed.`,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Schemes', '/schemes/'], [sh.sector, `/schemes/${sh.slug}/`]]),
            { '@type': 'CollectionPage', name: sh.title, url: `${SITE_URL}/schemes/${sh.slug}/` },
          ],
        },
        body: shBody,
      })
    );
    trackUrl(`/schemes/${sh.slug}/`, '0.88', 'weekly', today, 'schemes');
  }
}

/* =========================================================================
   6b. BLOG / VISUAL GUIDES (/blog/ & /blog/{slug}/)
   ========================================================================= */
if (BLOG.length > 0) {
  const cats = ['all', 'Photo & PDF', 'Jobs & Exams', 'Schemes & Loans', 'Safety'];
  const catHi = { all: 'सभी', 'Photo & PDF': 'फोटो व PDF', 'Jobs & Exams': 'नौकरी व परीक्षा', 'Schemes & Loans': 'योजनाएं व लोन', Safety: 'सुरक्षा' };
  const blogHubBody = `
    <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <strong>Guides</strong></nav>
    <div style="margin-bottom:1.25rem;">
      <h1 class="fw-h1" data-en="Visual Guides" data-hi="आसान गाइड">Visual Guides</h1>
      <p class="fw-sub" data-en="Specs tables · Checklists · Official links" data-hi="साइज़ टेबल · चेकलिस्ट · आधिकारिक लिंक">Specs tables · Checklists · Official links</p>
    </div>
    <div class="fw-section-head">
      <div class="fw-pill-strip" role="group" aria-label="Guide categories">
        ${cats.map((c, i) => `<button type="button" class="fw-chip" data-fgroup-btn="${esc(c)}" aria-pressed="${i === 0}" data-en="${c === 'all' ? `All (${BLOG.length})` : esc(c)}" data-hi="${c === 'all' ? `सभी (${BLOG.length})` : esc(catHi[c] || c)}">${c === 'all' ? `All (${BLOG.length})` : esc(c)}</button>`).join('')}
      </div>
      <span id="fw-filter-count" class="fw-badge fw-badge-slate">${BLOG.length} shown</span>
    </div>
    <div class="fw-grid-3">
      ${BLOG.map(post => `<a href="/blog/${post.slug}/" data-filter-item data-fgroup="${esc(post.category)}" data-fsearch="${esc(`${post.title_en} ${post.title_hi} ${post.category} ${post.summary_en}`)}" class="fw-card fw-card-hub">
        <div class="fw-card-stack">
          <div class="fw-meta-row">
            <span class="fw-badge fw-badge-blue" data-en="${esc(post.category)}" data-hi="${esc(post.category_hi || post.category)}">${esc(post.category)}</span>
            <span class="fw-badge fw-badge-slate">${esc(post.read_time)}</span>
          </div>
          <h2 class="fw-card-title" data-en="${esc(post.title_en)}" data-hi="${esc(post.title_hi || post.title_en)}">${esc(post.title_en)}</h2>
          <p class="fw-card-desc">${esc(post.summary_en)}</p>
        </div>
        <div class="fw-card-foot">
          <span>${esc(fmtDate(post.published))}</span>
          <span class="fw-link">Read →</span>
        </div>
      </a>`).join('')}
    </div>
  `;
  writeFile(
    'blog/index.html',
    pageShell({
      route: '/blog/',
      nav: 'blog',
      title: 'Visual Guides — Photo Size, Jobs & Schemes | FormWaala',
      description: 'Quick visual guides for Indian govt exam photo sizes, PDF compression, 10th/12th govt jobs, PM Mudra, PMAY, NSP & safety checklists.',
      jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'FormWaala Guides', url: `${SITE_URL}/blog/` },
      body: blogHubBody,
    })
  );
  trackUrl('/blog/', '0.9', 'weekly', today, 'blog');

  for (let bi = 0; bi < BLOG.length; bi++) {
    const post = BLOG[bi];
    const sameCat = BLOG.filter(p => p.slug !== post.slug && p.category === post.category);
    const otherCat = BLOG.filter(p => p.slug !== post.slug && p.category !== post.category);
    const relPool = [...sameCat, ...otherCat];
    const rotStart = (bi * 2) % Math.max(1, relPool.length);
    const more = [...relPool.slice(rotStart), ...relPool.slice(0, rotStart)].slice(0, 3);
    const wordText = [
      post.title_en,
      post.summary_en,
      post.key_takeaway || '',
      ...(post.sections || []).flatMap(s => [s.heading, s.body, ...(s.bullets || [])]),
      ...(post.steps || []),
      ...(post.tips || []),
      ...(post.mistakes || []),
      ...(post.faqs || []).flatMap(f => [f.q, f.a]),
    ].join(' ');
    const wordCount = (wordText.match(/\S+/g) || []).length;
    const shareText = encodeURIComponent(`${post.title_en} — ${SITE_URL}/blog/${post.slug}/`);
    const postBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/blog/">Guides</a> <span>/</span> <strong>${esc(post.category)}</strong></nav>
      <header style="margin-bottom:1.25rem;">
        <div class="fw-meta-row" style="margin-bottom:0.5rem;">
          <span class="fw-badge fw-badge-blue" data-en="${esc(post.category)}" data-hi="${esc(post.category_hi || post.category)}">${esc(post.category)}</span>
          <span class="fw-badge fw-badge-slate">${esc(post.read_time)} read</span>
          <span class="fw-badge fw-badge-green">Updated ${esc(fmtDate(post.published))}</span>
        </div>
        <h1 class="fw-h1" data-en="${esc(post.title_en)}" data-hi="${esc(post.title_hi || post.title_en)}">${esc(post.title_en)}</h1>
        <p class="fw-sub">${esc(post.summary_en)}</p>
      </header>

      ${post.key_takeaway ? `<aside class="fw-card" aria-label="Key takeaway" style="margin-bottom:1.25rem;background-color:#eff6ff;border-color:#bfdbfe;">
        <p style="font-size:0.75rem;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#1d4ed8;margin-bottom:0.35rem;">Quick Answer</p>
        <p style="font-size:0.9375rem;line-height:1.6;color:#0f172a;margin:0;">${esc(post.key_takeaway)}</p>
      </aside>` : ''}

      <nav class="fw-pill-strip" aria-label="On this page" style="margin-bottom:1rem;">
        ${post.table ? `<a href="#summary-table" class="fw-chip">Table</a>` : ''}
        ${(post.sections || []).length ? `<a href="#details" class="fw-chip">Guide</a>` : ''}
        <a href="#steps-tips" class="fw-chip">Steps &amp; Tips</a>
        ${(post.mistakes || []).length ? `<a href="#mistakes" class="fw-chip">Mistakes</a>` : ''}
        ${(post.official_links || []).length ? `<a href="#official-links" class="fw-chip">Official Links</a>` : ''}
        <a href="#faqs" class="fw-chip">FAQs</a>
      </nav>

      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1.25rem;">
        ${(post.quick_facts || []).map(f => `<span class="fw-trust-pill">${esc(f)}</span>`).join('')}
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:0.625rem;margin-bottom:1.5rem;">
        ${(post.cta_links || []).map(l => `<a href="${esc(l.href)}" class="${l.primary ? 'fw-btn-primary' : 'fw-btn-secondary'}">${esc(l.label)}</a>`).join('')}
        <a href="https://wa.me/?text=${shareText}" target="_blank" rel="noopener noreferrer" class="fw-btn-secondary">Share on WhatsApp</a>
      </div>

      ${post.table ? `<section id="summary-table" class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;">${esc(post.table.caption)}</h2>
        <div class="fw-table-wrap">
          <table class="fw-table">
            <thead><tr>${post.table.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${post.table.rows.map(r => `<tr>${r.map((c, ci) => `<td>${ci === 0 ? `<strong>${esc(c)}</strong>` : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      </section>` : ''}

      ${(post.sections || []).length ? `<div id="details" style="display:flex;flex-direction:column;gap:1.25rem;margin-bottom:1.25rem;">
        ${post.sections.map(sec => `<section class="fw-card">
          <h2 class="fw-h2" style="margin-bottom:0.5rem;">${esc(sec.heading)}</h2>
          <p style="font-size:0.9375rem;line-height:1.65;color:#334155;margin-bottom:0.65rem;">${esc(sec.body)}</p>
          ${(sec.bullets || []).length ? `<ul style="margin:0;padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.45rem;font-size:0.9rem;line-height:1.6;color:#334155;">
            ${sec.bullets.map(b => `<li>${esc(b)}</li>`).join('')}
          </ul>` : ''}
        </section>`).join('')}
      </div>` : ''}

      <section id="steps-tips" class="fw-grid-2" style="margin-bottom:1.25rem;">
        <div class="fw-card">
          <h2 class="fw-h2" style="margin-bottom:0.75rem;">3 Steps</h2>
          <ol style="margin:0;padding-left:1.25rem;display:flex;flex-direction:column;gap:0.5rem;font-size:0.9rem;line-height:1.6;color:#334155;">
            ${(post.steps || []).map(s => `<li>${esc(s)}</li>`).join('')}
          </ol>
        </div>
        <div class="fw-card">
          <h2 class="fw-h2" style="margin-bottom:0.75rem;">Quick Tips</h2>
          <ul style="margin:0;padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.5rem;font-size:0.9rem;line-height:1.6;color:#334155;">
            ${(post.tips || []).map(t => `<li>${esc(t)}</li>`).join('')}
          </ul>
        </div>
      </section>

      ${(post.mistakes || []).length ? `<section id="mistakes" class="fw-card" style="margin-bottom:1.25rem;background-color:#fffbeb;border-color:#fde68a;">
        <h2 class="fw-h2" style="color:#92400e;margin-bottom:0.65rem;">Avoid These Mistakes</h2>
        <ul style="margin:0;padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.45rem;font-size:0.9rem;line-height:1.6;color:#78350f;">
          ${post.mistakes.map(m => `<li>${esc(m)}</li>`).join('')}
        </ul>
      </section>` : ''}

      ${(post.official_links || []).length ? `<section id="official-links" class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;">Official References</h2>
        <div style="display:flex;flex-wrap:wrap;gap:0.625rem;margin-bottom:0.75rem;">
          ${post.official_links.map(ol => `<a href="${esc(ol.url)}"${/^https?:\/\/(?!formwaala\.com)/.test(ol.url) ? ' target="_blank" rel="noopener noreferrer"' : ''} class="fw-btn-secondary">${esc(ol.label)}${/^https?:\/\/(?!formwaala\.com)/.test(ol.url) ? ' ↗' : ' →'}</a>`).join('')}
        </div>
        <p style="font-size:0.8125rem;color:#475569;margin:0;">Reviewed by FormWaala Editorial · Updated ${esc(fmtDate(post.published))}. Independent guide — always confirm final dates, fees, and PDFs directly on official government portals.</p>
      </section>` : ''}

      <section id="faqs" class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;">FAQs</h2>
        <div style="display:grid;gap:0.5rem;">
          ${(post.faqs || []).map(f => `<details style="border:1px solid #e2e8f0;border-radius:10px;padding:0.75rem 1rem;"><summary style="font-weight:700;font-size:0.9rem;cursor:pointer;">${esc(f.q)}</summary><p style="font-size:0.875rem;color:#475569;margin-top:0.5rem;line-height:1.6;">${esc(f.a)}</p></details>`).join('')}
        </div>
      </section>

      <nav aria-label="More guides">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;">More Guides</h2>
        <div class="fw-grid-3">
          ${more.map(r => `<a href="/blog/${r.slug}/" class="fw-card fw-card-hub">
            <span class="fw-badge fw-badge-blue" style="width:fit-content;">${esc(r.category)}</span>
            <h3 class="fw-card-title">${esc(r.short_label || r.title_en)}</h3>
            <span class="fw-link" style="font-size:0.8125rem;">Read →</span>
          </a>`).join('')}
        </div>
      </nav>
    `;
    writeFile(
      `blog/${post.slug}/index.html`,
      pageShell({
        route: `/blog/${post.slug}/`,
        nav: 'blog',
        title: `${post.seo_title || post.title_en} | FormWaala`,
        description: post.summary_en,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Guides', '/blog/'], [post.short_label || post.title_en, `/blog/${post.slug}/`]]),
            {
              '@type': 'Article',
              headline: post.title_en,
              description: post.summary_en,
              articleSection: post.category,
              inLanguage: 'en-IN',
              wordCount,
              datePublished: isoOrToday(post.published),
              dateModified: isoOrToday(post.published),
              author: { '@type': 'Organization', name: 'FormWaala', url: SITE_URL },
              publisher: { '@type': 'Organization', name: 'FormWaala', logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png` } },
              mainEntityOfPage: `${SITE_URL}/blog/${post.slug}/`,
              image: `${SITE_URL}/og-default.png`,
            },
            {
              '@type': 'FAQPage',
              mainEntity: (post.faqs || []).map(f => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
          ],
        },
        body: postBody,
      })
    );
    trackUrl(`/blog/${post.slug}/`, '0.8', 'monthly', post.published, 'blog');
  }
}

/* =========================================================================
   6c. COMPETITOR COMPARISONS (/compare/ & /compare/{slug}/)
   ========================================================================= */
if (COMPARE.length > 0) {
  const cmpHubBody = `
    <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <strong>Compare</strong></nav>
    <div style="margin-bottom:1.25rem;">
      <h1 class="fw-h1">Comparisons &amp; Alternatives</h1>
      <p class="fw-sub">Fair, side-by-side reviews of privacy-first tools &amp; govt job portals.</p>
    </div>
    <div class="fw-grid-2">
      ${COMPARE.map(c => `<a href="/compare/${c.slug}/" class="fw-card fw-card-hub">
        <div class="fw-card-stack">
          <div class="fw-meta-row">
            <span class="fw-badge fw-badge-blue">${esc(c.type)}</span>
            <span class="fw-badge fw-badge-slate">Updated ${esc(fmtDate(c.updated))}</span>
          </div>
          <h2 class="fw-card-title">${esc(c.title)}</h2>
          <p class="fw-card-desc">${esc(c.summary)}</p>
        </div>
        <div class="fw-card-foot">
          <span class="fw-link">Compare →</span>
        </div>
      </a>`).join('')}
    </div>
  `;
  writeFile(
    'compare/index.html',
    pageShell({
      route: '/compare/',
      nav: 'compare',
      title: 'Comparisons & Alternatives | FormWaala',
      description: 'Compare on-device PDF & photo tools vs cloud suites and modern govt job portals vs legacy link farms.',
      jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'FormWaala Comparisons', url: `${SITE_URL}/compare/` },
      body: cmpHubBody,
    })
  );
  trackUrl('/compare/', '0.85', 'monthly', today, 'compare');

  for (const c of COMPARE) {
    const others = COMPARE.filter(x => x.slug !== c.slug);
    const cmpBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/compare/">Compare</a> <span>/</span> <strong>${esc(c.type)}</strong></nav>
      <header style="margin-bottom:1.25rem;">
        <div class="fw-meta-row" style="margin-bottom:0.5rem;">
          <span class="fw-badge fw-badge-blue">${esc(c.type)}</span>
          <span class="fw-badge fw-badge-green">Updated ${esc(fmtDate(c.updated))}</span>
        </div>
        <h1 class="fw-h1">${esc(c.title)}</h1>
        <p class="fw-sub">${esc(c.summary)}</p>
      </header>

      <div style="display:flex;flex-wrap:wrap;gap:0.625rem;margin-bottom:1.25rem;">
        ${(c.ctas || []).map(l => `<a href="${esc(l.href)}" class="${l.primary ? 'fw-btn-primary' : 'fw-btn-secondary'}">${esc(l.label)}</a>`).join('')}
      </div>

      <section class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;">Verdict</h2>
        <p>${esc(c.verdict)}</p>
        ${c.caveat ? `<p style="margin-top:0.5rem;">${esc(c.caveat)}</p>` : ''}
        ${Array.isArray(c.decision_guide) && c.decision_guide.length ? `<ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.35rem;margin-top:0.75rem;font-size:0.9375rem;">${c.decision_guide.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}
        <p style="margin-top:0.5rem;font-size:0.8125rem;"><em>${esc(c.disclosure)}</em></p>
      </section>

      <section class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;">${esc(c.matrix.caption)}</h2>
        <div class="fw-table-wrap">
          <table class="fw-table">
            <thead><tr>${c.matrix.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${c.matrix.rows.map(r => `<tr>${r.map((cell, ci) => `<td>${ci === 0 ? `<strong>${esc(cell)}</strong>` : esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      </section>

      <section class="fw-grid-3" style="margin-bottom:1.25rem;">
        ${(c.items || []).map(it => `<div class="fw-card fw-card-hub">
          <div class="fw-card-stack">
            <h3 class="fw-card-title">${esc(it.name)}</h3>
            <span class="fw-badge fw-badge-slate" style="width:fit-content;">${esc(it.best_for)}</span>
            <p class="fw-card-desc">${esc(it.note)}</p>
          </div>
          <a href="${esc(it.url)}"${/^https?:/.test(it.url) ? ' target="_blank" rel="noopener noreferrer"' : ''} class="fw-link">Open ${/^https?:/.test(it.url) ? '↗' : '→'}</a>
        </div>`).join('')}
      </section>

      <section class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;">FAQs</h2>
        <div style="display:grid;gap:0.5rem;">
          ${(c.faqs || []).map(f => `<details style="border:1px solid #e2e8f0;border-radius:10px;padding:0.75rem 1rem;"><summary style="font-weight:700;cursor:pointer;">${esc(f.q)}</summary><p style="margin-top:0.45rem;">${esc(f.a)}</p></details>`).join('')}
        </div>
      </section>

      <nav aria-label="More comparisons">
        <h2 class="fw-h2" style="margin-bottom:0.75rem;">More Guides</h2>
        <div class="fw-grid-3">
          ${others.map(o => `<a href="/compare/${o.slug}/" class="fw-card fw-card-hub">
            <h3 class="fw-card-title">${esc(o.short_label || o.title)}</h3>
            <span class="fw-link">Open →</span>
          </a>`).join('')}
        </div>
      </nav>
    `;
    writeFile(
      `compare/${c.slug}/index.html`,
      pageShell({
        route: `/compare/${c.slug}/`,
        nav: 'compare',
        title: `${c.seo_title || c.title} | FormWaala`,
        description: c.summary,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            breadcrumbLd([['Home', '/'], ['Compare', '/compare/'], [c.title, `/compare/${c.slug}/`]]),
            {
              '@type': 'ItemList',
              name: c.title,
              numberOfItems: (c.items || []).length,
              itemListElement: (c.items || []).map((it, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: it.name,
                url: /^https?:/.test(it.url) ? it.url : `${SITE_URL}${it.url}`,
              })),
            },
            {
              '@type': 'FAQPage',
              mainEntity: (c.faqs || []).map(f => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
          ],
        },
        body: cmpBody,
      })
    );
    trackUrl(`/compare/${c.slug}/`, '0.8', 'monthly', c.updated, 'compare');
  }
}

/* =========================================================================
   7. robots.txt, Split Sitemaps + sitemap-index.xml + sitemap.xml & _redirects
   ========================================================================= */
writeFile(
  'robots.txt',
  `User-agent: *\nAllow: /\nDisallow: /*?q=*\nDisallow: /*?search=*\n\nSitemap: ${SITE_URL}/sitemap-index.xml\nSitemap: ${SITE_URL}/sitemap.xml\n`
);

const buildUrlset = urls =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(u => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`)
    .join('\n')}\n</urlset>\n`;

// Combined sitemap.xml (backwards compatible)
writeFile('sitemap.xml', buildUrlset(SITEMAP_URLS));

// Split sitemaps + sitemap-index.xml (since total URLs > 100)
const buckets = ['core', 'jobs', 'exams', 'tools', 'schemes', 'blog', 'compare'];
for (const b of buckets) {
  writeFile(`sitemap-${b}.xml`, buildUrlset(SITEMAP_URLS.filter(u => u.bucket === b)));
}
const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${buckets
  .map(b => `  <sitemap><loc>${SITE_URL}/sitemap-${b}.xml</loc><lastmod>${today}</lastmod></sitemap>`)
  .join('\n')}\n</sitemapindex>\n`;
writeFile('sitemap-index.xml', sitemapIndexXml);

// Keep legacy /{tool}/ redirects clean for Cloudflare Pages
const redirects = [];
for (const t of FW_TOOLS) {
  redirects.push(`/${t.id} /tools/${t.id}/ 301`);
  redirects.push(`/${t.id}/ /tools/${t.id}/ 301`);
}
writeFile('_redirects', redirects.join('\n') + '\n');

console.log(`FormWaala V1 build complete: ${SITEMAP_URLS.length} static pages generated (${JOBS.length} jobs, ${EXAMS.length} exams, ${FW_TOOLS.length} tools, ${PRESETS.length} presets, ${SCHEMES.length} schemes & loans).`);
