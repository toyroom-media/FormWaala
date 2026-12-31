import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const SITE_URL = 'https://formwaala.pages.dev';

// Load typed JSON seed data from /src/data/
const readJson = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data', name), 'utf8'));
const JOBS = readJson('jobs.json');
const EXAMS = readJson('exams.json');
const PRESETS = readJson('presets.json');
const SCHEMES = readJson('schemes.json');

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

const writeFile = (rel, content) => {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
};

const bi = (en, hi, tag = 'span', extra = '') =>
  `<${tag}${extra ? ' ' + extra : ''} data-en="${esc(en)}" data-hi="${esc(hi)}">${esc(en)}</${tag}>`;

const SITEMAP_URLS = [];
const trackUrl = (routePath, priority = '0.8', freq = 'weekly') => {
  SITEMAP_URLS.push({ loc: `${SITE_URL}${routePath}`, priority, freq });
};

// Build universal search index across ALL 4 pillars + Presets
const SEARCH_INDEX = [
  ...JOBS.map(j => ({
    t: j.title_en, th: j.title_hi, b: 'Job', bh: 'नौकरी', u: `/jobs/${j.slug}/`,
    s: `${j.title_en} ${j.title_hi} ${j.board} ${j.tag} ${j.qualification}`.toLowerCase(),
  })),
  ...EXAMS.map(e => ({
    t: e.title_en, th: e.title_hi, b: 'Exam', bh: 'परीक्षा', u: `/exams/${e.slug}/`,
    s: `${e.title_en} ${e.title_hi} ${e.short_code} ${e.category} ${e.conducting_body}`.toLowerCase(),
  })),
  ...PRESETS.map(p => ({
    t: p.title_en, th: p.title_hi, b: 'Preset', bh: 'प्रीसेट', u: `/tools/presets/${p.slug}/`,
    s: `${p.title_en} ${p.title_hi} ${p.short_en} ${p.min_kb}kb ${p.max_kb}kb ${p.kind}`.toLowerCase(),
  })),
  ...FW_TOOLS.map(t => ({
    t: t.en.title, th: t.hi.title, b: 'Tool', bh: 'टूल', u: `/tools/${t.id}/`,
    s: `${t.en.title} ${t.hi.title} ${t.en.desc} ${t.kw}`.toLowerCase(),
  })),
  ...SCHEMES.map(sc => ({
    t: sc.title_en, th: sc.title_hi, b: sc.kind === 'loan' ? 'Loan' : 'Scheme', bh: sc.kind === 'loan' ? 'लोन' : 'योजना', u: `/schemes/${sc.slug}/`,
    s: `${sc.title_en} ${sc.title_hi} ${sc.sector} ${sc.kind} ${sc.summary_en}`.toLowerCase(),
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
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="theme-color" content="#1D4ED8" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="manifest" href="/manifest.json" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="FormWaala" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Devanagari:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/styles.css" />
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body${dataTool ? ` data-initial-tool="${esc(dataTool)}"` : ''} class="fw-v1 min-h-screen flex flex-col">
  <a href="#main-content" class="fw-skip-link" data-en="Skip to main content" data-hi="मुख्य सामग्री पर जाएं">Skip to main content</a>
  <header class="fw-header">
    <div class="fw-container fw-header-inner">
      <a href="/" class="fw-brand">
        <span class="fw-brand-mark">FW</span>
        <span>FormWaala</span>
      </a>
      <nav class="fw-nav-desktop" aria-label="Primary navigation">
        <a href="/jobs/" class="fw-nav-link"${navCurr('jobs')} data-en="Jobs" data-hi="नौकरियाँ">Jobs</a>
        <a href="/exams/" class="fw-nav-link"${navCurr('exams')} data-en="Exams" data-hi="परीक्षाएं">Exams</a>
        <a href="/tools/" class="fw-nav-link"${navCurr('tools')} data-en="Tools" data-hi="टूल्स">Tools</a>
        <a href="/schemes/" class="fw-nav-link"${navCurr('schemes')} data-en="Schemes & Loans" data-hi="योजनाएं व लोन">Schemes &amp; Loans</a>
      </nav>
      <div class="fw-header-actions">
        <button type="button" id="fw-lang-toggle" onclick="toggleFwLang()" class="fw-lang-btn" aria-label="Switch to Hindi">हिंदी</button>
        <button type="button" id="fw-header-search-btn" class="fw-icon-btn" aria-label="Search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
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
        <strong data-en="Non-Government Disclaimer:" data-hi="गैर-सरकारी अस्वीकरण:">Non-Government Disclaimer:</strong>
        <span data-en=" Independent platform — always apply only on official .gov.in / .nic.in portals." data-hi=" स्वतंत्र प्लेटफॉर्म — हमेशा केवल आधिकारिक .gov.in / .nic.in पोर्टल पर ही आवेदन करें।"> Independent platform — always apply only on official .gov.in / .nic.in portals.</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem;">
          <span>© 2026 <strong>FormWaala</strong></span>
          <span class="fw-trust-pill" data-en="100% On-Device Privacy" data-hi="100% ऑन-डिवाइस प्राइवेसी">100% On-Device Privacy</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:1rem;font-weight:600;">
          <a href="/jobs/" class="hover:underline" data-en="Jobs" data-hi="नौकरियाँ">Jobs</a>
          <a href="/exams/" class="hover:underline" data-en="Exams" data-hi="परीक्षाएं">Exams</a>
          <a href="/tools/" class="hover:underline" data-en="Tools" data-hi="टूल्स">Tools</a>
          <a href="/schemes/" class="hover:underline" data-en="Schemes" data-hi="योजनाएं">Schemes</a>
          <a href="/trust/" class="fw-link" data-en="Trust & Privacy" data-hi="ट्रस्ट व प्राइवेसी">Trust &amp; Privacy</a>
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

  <div id="toast" role="status" aria-live="polite" class="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 hidden px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold shadow-xl"></div>
  <script src="/assets/data.js"></script>
  <script src="/assets/search-index.js"></script>
  <script src="/assets/v1.js"></script>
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
    { href: '/tools/presets/ssc-cgl-signature/', en: '20KB Signature', hi: '20KB हस्ताक्षर' },
    { href: '/tools/pdf-compressor/', en: 'Compress PDF', hi: 'PDF कंप्रेस' },
    { href: '/tools/presets/passport-4x6-sheet/', en: 'Passport 4×6 Sheet', hi: 'पासपोर्ट 4×6 शीट' },
    { href: '/tools/presets/ssc-gd-photo/', en: 'SSC Preset', hi: 'SSC प्रीसेट' },
    { href: '/tools/presets/upsc-cse-photo/', en: 'UPSC Preset', hi: 'UPSC प्रीसेट' },
    { href: '/tools/presets/ibps-po-photo/', en: 'IBPS Photo', hi: 'IBPS फोटो' },
    { href: '/tools/presets/neet-ug-photo/', en: 'NEET UG Photo', hi: 'NEET UG फोटो' },
  ];

  const body = `
    <!-- Section 1: Compact Hero + Instant Search -->
    <section class="fw-section-tight" style="border-bottom:1px solid #e2e8f0;padding-bottom:1.75rem;">
      <div style="max-width:720px;display:flex;flex-direction:column;gap:0.875rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <span class="fw-trust-pill" data-en="Files stay on your device • Zero login" data-hi="फाइलें आपके डिवाइस पर सुरक्षित • बिना लॉगिन">Files stay on your device • Zero login</span>
        </div>
        <h1 class="fw-h1" data-en="Simple Indian Govt Jobs, Exams, Schemes & Free Form Tools" data-hi="सरकारी नौकरी, परीक्षाएं, योजनाएं और फ्री फॉर्म टूल्स — एक जगह">Simple Indian Govt Jobs, Exams, Schemes &amp; Free Form Tools</h1>
        <p class="fw-sub" data-en="Search across active jobs, official exam upload rules, 30 private on-device tools, welfare schemes, and government loans." data-hi="सक्रिय नौकरियाँ, परीक्षा नियम, 30 ऑन-डिवाइस टूल्स, सरकारी योजनाएं और लोन तुरंत खोजें।">Search across active jobs, official exam upload rules, 30 private on-device tools, welfare schemes, and government loans.</p>
        <div class="fw-search-wrap" style="margin-top:0.25rem;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);pointer-events:none;" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <label for="fw-global-search" class="sr-only">Search jobs, exams, tools, presets, schemes and loans</label>
          <input id="fw-global-search" type="search" role="combobox" aria-controls="fw-search-results" aria-expanded="false" aria-autocomplete="list" class="fw-search-input" placeholder="Search SSC, 20KB photo, Mudra..." data-ph-en="Search SSC, 20KB photo, Mudra..." data-ph-hi="खोजें: SSC, 20KB फोटो, मुद्रा..." autocomplete="off" />
          <div id="fw-search-results" class="fw-search-results hidden" role="listbox" aria-label="Search suggestions"></div>
        </div>
      </div>
    </section>

    <!-- Section 2: 4 Pillar Cards -->
    <section class="fw-section">
      <div class="fw-grid-4">
        <a href="/jobs/" class="fw-card" style="display:flex;flex-direction:column;gap:0.5rem;">
          <span class="fw-badge fw-badge-green" style="width:fit-content;">${JOBS.length} <span data-en="Jobs" data-hi="भर्तियाँ">Jobs</span></span>
          <h2 class="fw-h2" data-en="Govt Jobs" data-hi="सरकारी नौकरियाँ">Govt Jobs</h2>
          <p style="font-size:0.875rem;color:#475569;" data-en="Latest vacancies, admit cards, results & form prep kits." data-hi="ताज़ा भर्तियाँ, एडमिट कार्ड, परिणाम व फॉर्म किट।">Latest vacancies, admit cards, results &amp; form prep kits.</p>
        </a>
        <a href="/exams/" class="fw-card" style="display:flex;flex-direction:column;gap:0.5rem;">
          <span class="fw-badge fw-badge-blue" style="width:fit-content;">${EXAMS.length} <span data-en="Exams" data-hi="परीक्षाएं">Exams</span></span>
          <h2 class="fw-h2" data-en="Govt Exams" data-hi="सरकारी परीक्षाएं">Govt Exams</h2>
          <p style="font-size:0.875rem;color:#475569;" data-en="Official eligibility & photo/signature KB upload specs." data-hi="पात्रता और आधिकारिक फोटो/हस्ताक्षर KB नियम।">Official eligibility &amp; photo/signature KB upload specs.</p>
        </a>
        <a href="/tools/" class="fw-card" style="display:flex;flex-direction:column;gap:0.5rem;">
          <span class="fw-badge fw-badge-slate" style="width:fit-content;">${FW_TOOLS.length + PRESETS.length} <span data-en="Tools & Presets" data-hi="टूल्स व प्रीसेट">Tools &amp; Presets</span></span>
          <h2 class="fw-h2" data-en="Free Tools" data-hi="फ्री टूल्स">Free Tools</h2>
          <p style="font-size:0.875rem;color:#475569;" data-en="Photo, signature, PDF, OCR, QR & shop utilities." data-hi="फोटो, साइन, PDF, OCR, QR व दुकान टूल्स।">Photo, signature, PDF, OCR, QR &amp; shop utilities.</p>
        </a>
        <a href="/schemes/" class="fw-card" style="display:flex;flex-direction:column;gap:0.5rem;">
          <span class="fw-badge fw-badge-amber" style="width:fit-content;">${SCHEMES.length} <span data-en="Schemes & Loans" data-hi="योजनाएं व लोन">Schemes &amp; Loans</span></span>
          <h2 class="fw-h2" data-en="Schemes & Loans" data-hi="योजनाएं व लोन">Schemes &amp; Loans</h2>
          <p style="font-size:0.875rem;color:#475569;" data-en="Welfare schemes, Mudra loans, housing & scholarships." data-hi="कल्याण योजनाएं, मुद्रा लोन, आवास व छात्रवृत्ति।">Welfare schemes, Mudra loans, housing &amp; scholarships.</p>
        </a>
      </div>
    </section>

    <!-- Section 3: Active Jobs Strip -->
    <section class="fw-section" style="border-top:1px solid #e2e8f0;">
      <div class="fw-section-head">
        <h2 class="fw-h2" data-en="Active Govt Jobs" data-hi="सक्रिय सरकारी नौकरियाँ">Active Govt Jobs</h2>
        <a href="/jobs/" class="fw-link" style="font-size:0.875rem;" data-en="View all jobs →" data-hi="सभी नौकरियाँ देखें →">View all jobs →</a>
      </div>
      <div class="fw-grid-3">
        ${topJobs
          .map(
            j => `<a href="/jobs/${j.slug}/" class="fw-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:0.75rem;">
              <div style="display:flex;flex-direction:column;gap:0.45rem;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
                  <span class="fw-badge fw-badge-slate">${esc(j.board)}</span>
                  ${statusBadge(j.status)}
                </div>
                <h3 style="font-size:0.9375rem;font-weight:700;line-height:1.35;color:#0f172a;" data-en="${esc(j.title_en)}" data-hi="${esc(j.title_hi)}">${esc(j.title_en)}</h3>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.75rem;color:#475569;padding-top:0.5rem;border-top:1px solid #f1f5f9;">
                <span>${esc(j.qualification)}</span>
                <span style="font-weight:700;font-variant-numeric:tabular-nums;">${esc(fmtDate(j.dates.last))}</span>
              </div>
            </a>`
          )
          .join('')}
      </div>
    </section>

    <!-- Section 4: Quick-Launch Tools -->
    <section class="fw-section" style="border-top:1px solid #e2e8f0;">
      <div class="fw-section-head">
        <h2 class="fw-h2" data-en="Quick-Launch Form Tools" data-hi="तुरंत खोलें: फॉर्म टूल्स">Quick-Launch Form Tools</h2>
        <a href="/tools/" class="fw-link" style="font-size:0.875rem;" data-en="All 30 tools →" data-hi="सभी 30 टूल्स →">All 30 tools →</a>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.625rem;">
        ${quickChips.map(c => `<a href="${c.href}" class="fw-chip" data-en="${esc(c.en)}" data-hi="${esc(c.hi)}">${esc(c.en)}</a>`).join('')}
      </div>
    </section>

    <!-- Section 5: Popular Schemes & Govt Loans -->
    <section class="fw-section" style="border-top:1px solid #e2e8f0;">
      <div class="fw-section-head">
        <h2 class="fw-h2" data-en="Popular Schemes & Govt Loans" data-hi="प्रमुख योजनाएं व सरकारी लोन">Popular Schemes &amp; Govt Loans</h2>
        <a href="/schemes/" class="fw-link" style="font-size:0.875rem;" data-en="View all →" data-hi="सभी देखें →">View all →</a>
      </div>
      <div class="fw-grid-3">
        ${topSchemes
          .map(
            sc => `<a href="/schemes/${sc.slug}/" class="fw-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:0.75rem;">
              <div style="display:flex;flex-direction:column;gap:0.45rem;">
                <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                  <span class="fw-badge ${sc.kind === 'loan' ? 'fw-badge-blue' : 'fw-badge-green'}" data-en="${sc.kind === 'loan' ? 'Govt Loan' : 'Scheme'}" data-hi="${sc.kind === 'loan' ? 'सरकारी लोन' : 'योजना'}">${sc.kind === 'loan' ? 'Govt Loan' : 'Scheme'}</span>
                  <span class="fw-badge fw-badge-slate" data-en="${esc(sc.sector)}" data-hi="${esc(SECTOR_HI[sc.sector] || sc.sector)}">${esc(sc.sector)}</span>
                </div>
                <h3 style="font-size:0.9375rem;font-weight:700;line-height:1.35;color:#0f172a;" data-en="${esc(sc.title_en)}" data-hi="${esc(sc.title_hi)}">${esc(sc.title_en)}</h3>
                <p style="font-size:0.8125rem;color:#475569;line-height:1.45;" data-en="${esc(sc.summary_en)}" data-hi="${esc(sc.summary_hi)}">${esc(sc.summary_en)}</p>
              </div>
              <span class="fw-link" style="font-size:0.8125rem;" data-en="Check eligibility →" data-hi="पात्रता देखें →">Check eligibility →</span>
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
      title: 'FormWaala — Govt Jobs, Exams, Schemes & Form Tools',
      description: 'Simple civic utility hub for Indian Govt Jobs, Exam Upload Specs, 30 private on-device Photo/PDF/Shop tools, Welfare Schemes & Govt Loans.',
      jsonLd: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'FormWaala', url: SITE_URL },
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
          <h1 class="fw-h1" data-en="Govt Jobs Hub" data-hi="सरकारी नौकरी केंद्र">Govt Jobs Hub</h1>
          <p class="fw-sub" data-en="Verified recruitment links with key dates, eligibility, and pre-set photo/signature prep kits." data-hi="तिथियाँ, पात्रता व तैयार फोटो/हस्ताक्षर किट सहित सरकारी भर्तियाँ।">Verified recruitment links with key dates, eligibility, and pre-set photo/signature prep kits.</p>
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
      <p data-en="No jobs match the selected filter." data-hi="इस फ़िल्टर से कोई नौकरी मेल नहीं खाती।">No jobs match the selected filter.</p>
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

  for (const j of JOBS) {
    const preset = PRESETS.find(p => p.slug === j.preset_slug) || PRESETS[0];
    const exam = EXAMS.find(e => e.slug === j.exam_slug);
    const closedBanner =
      j.status === 'closed'
        ? `<div class="fw-disclaimer-box" style="margin-bottom:1.25rem;"><strong data-en="Applications Closed:" data-hi="आवेदन बंद:">Applications Closed:</strong> <span data-en=" This recruitment cycle has ended. Kept live as a reference for eligibility and photo/signature sizing." data-hi=" इस भर्ती की आवेदन तिथि समाप्त हो चुकी है। जानकारी के लिए यह पेज सुरक्षित है।">This recruitment cycle has ended. Kept live as a reference for eligibility and photo/signature sizing.</span></div>`
        : '';

    const detailBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/jobs/">Jobs</a> <span>/</span> <strong>${esc(j.board)}</strong></nav>
      ${closedBanner}
      <div class="fw-card" style="margin-bottom:1.25rem;display:flex;flex-direction:column;gap:0.875rem;">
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

      <div class="fw-grid-2" style="margin-bottom:1.25rem;">
        <div class="fw-table-wrap">
          <table class="fw-table">
            <thead><tr><th colspan="2" data-en="Key Dates" data-hi="प्रमुख तिथियाँ">Key Dates</th></tr></thead>
            <tbody>
              <tr><th data-en="Start Date" data-hi="प्रारंभ तिथि">Start Date</th><td>${esc(j.dates.start)}</td></tr>
              <tr><th data-en="Last Date" data-hi="अंतिम तिथि">Last Date</th><td><strong>${esc(j.dates.last)}</strong></td></tr>
              <tr><th data-en="Exam Date" data-hi="परीक्षा तिथि">Exam Date</th><td>${esc(j.dates.exam)}</td></tr>
              <tr><th data-en="Last Verified" data-hi="अंतिम सत्यापन">Last Verified</th><td>${esc(j.last_verified)}</td></tr>
            </tbody>
          </table>
        </div>
        <div class="fw-card" style="display:flex;flex-direction:column;gap:0.75rem;">
          <h2 class="fw-h2" data-en="Eligibility & Fee" data-hi="पात्रता व आवेदन शुल्क">Eligibility &amp; Fee</h2>
          <p style="font-size:0.9375rem;color:#334155;" data-en="${esc(j.eligibility_en)}" data-hi="${esc(j.eligibility_hi)}">${esc(j.eligibility_en)}</p>
          <p style="font-size:0.875rem;color:#475569;"><strong data-en="Application Fee:" data-hi="आवेदन शुल्क:">Application Fee:</strong> <span data-en="${esc(j.fee_en)}" data-hi="${esc(j.fee_hi)}">${esc(j.fee_en)}</span></p>
        </div>
      </div>

      <div class="fw-card" style="background-color:#eff6ff;border-color:#bfdbfe;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;">
        <div>
          <span class="fw-badge fw-badge-blue" style="margin-bottom:0.375rem;" data-en="Form Prep Kit" data-hi="फॉर्म तैयारी किट">Form Prep Kit</span>
          <h2 class="fw-h2" data-en="Prepare ${esc(preset.title_en)}" data-hi="${esc(preset.title_hi)} तैयार करें">Prepare ${esc(preset.title_en)}</h2>
          <p style="font-size:0.875rem;color:#334155;" data-en="${esc(preset.summary_en)}" data-hi="${esc(preset.summary_hi)}">${esc(preset.summary_en)}</p>
        </div>
        <a href="/tools/presets/${preset.slug}/" class="fw-btn-primary" data-en="Open Pre-Set Tool →" data-hi="प्री-सेट टूल खोलें →">Open Pre-Set Tool →</a>
      </div>
    `;

    writeFile(
      `jobs/${j.slug}/index.html`,
      pageShell({
        route: `/jobs/${j.slug}/`,
        nav: 'jobs',
        title: `${j.title_en} — Dates, Eligibility & Form Tool | FormWaala`,
        description: j.summary_en,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: j.title_en,
          url: `${SITE_URL}/jobs/${j.slug}/`,
          description: j.summary_en,
        },
        body: detailBody,
      })
    );
    trackUrl(`/jobs/${j.slug}/`, j.status === 'closed' ? '0.4' : '0.9', 'daily');
  }
}

/* =========================================================================
   3. /exams/ & /exams/{slug}/
   ========================================================================= */
{
  const body = `
    <section class="fw-section-tight" style="border-bottom:1px solid #e2e8f0;margin-bottom:1.25rem;">
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <strong data-en="Govt Exams" data-hi="सरकारी परीक्षाएं">Govt Exams</strong></nav>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem;">
        <div>
          <h1 class="fw-h1" data-en="Govt Exams Guide" data-hi="सरकारी परीक्षा मार्गदर्शिका">Govt Exams Guide</h1>
          <p class="fw-sub" data-en="Official eligibility, upload KB/pixel specifications, and direct pre-configured resizers for major Indian exams." data-hi="प्रमुख भारतीय परीक्षाओं की पात्रता, फोटो/हस्ताक्षर KB नियम व सीधे टूल्स।">Official eligibility, upload KB/pixel specifications, and direct pre-configured resizers for major Indian exams.</p>
        </div>
        <span id="fw-filter-count" class="fw-badge fw-badge-slate">${EXAMS.length} shown</span>
      </div>
      <div class="fw-pill-strip" style="margin-top:1rem;" role="group" aria-label="Exam categories">
        ${['all', 'SSC', 'UPSC', 'Railways', 'Banking', 'NTA', 'State'].map((c, i) => `<button type="button" class="fw-chip" data-fgroup-btn="${c}" aria-pressed="${i === 0}" data-en="${c === 'all' ? 'All' : c}" data-hi="${esc(EXAM_CAT_HI[c] || c)}">${c === 'all' ? 'All' : c}</button>`).join('')}
      </div>
    </section>
    <div class="fw-grid-3">
      ${EXAMS.map(
        e => `<a href="/exams/${e.slug}/" data-filter-item data-fgroup="${esc(e.category)}" data-fsearch="${esc(`${e.title_en} ${e.title_hi} ${e.short_code} ${e.category} ${e.conducting_body}`)}" class="fw-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:0.75rem;">
          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            <span class="fw-badge fw-badge-blue" style="width:fit-content;">${esc(e.category)}</span>
            <h2 style="font-size:1rem;font-weight:700;color:#0f172a;line-height:1.35;" data-en="${esc(e.title_en)}" data-hi="${esc(e.title_hi)}">${esc(e.title_en)}</h2>
            <p style="font-size:0.8125rem;color:#475569;" data-en="${esc(e.summary_en)}" data-hi="${esc(e.summary_hi)}">${esc(e.summary_en)}</p>
          </div>
          <span class="fw-link" style="font-size:0.8125rem;" data-en="Specs & Tool →" data-hi="नियम व टूल →">Specs &amp; Tool →</span>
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
      title: 'Govt Exams Guide — Specs & Eligibility | FormWaala',
      description: 'Official upload specs, KB limits, eligibility, and official portal links for SSC CGL, RRB NTPC, IBPS PO, UPSC CSE, NEET UG & State PSC.',
      jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'FormWaala Govt Exams', url: `${SITE_URL}/exams/` },
      body,
    })
  );
  trackUrl('/exams/', '0.95', 'weekly');

  for (const e of EXAMS) {
    const preset = PRESETS.find(p => p.slug === e.preset_slug) || PRESETS[0];
    const detailBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/exams/">Exams</a> <span>/</span> <strong>${esc(e.short_code)}</strong></nav>
      <div class="fw-card" style="margin-bottom:1.25rem;display:flex;flex-direction:column;gap:0.75rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          <span class="fw-badge fw-badge-blue">${esc(e.category)}</span>
          <span class="fw-badge fw-badge-slate">${esc(e.conducting_body)}</span>
        </div>
        <h1 class="fw-h1" data-en="${esc(e.title_en)}" data-hi="${esc(e.title_hi)}">${esc(e.title_en)}</h1>
        <p class="fw-sub" data-en="${esc(e.summary_en)}" data-hi="${esc(e.summary_hi)}">${esc(e.summary_en)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
          <a href="/tools/presets/${preset.slug}/" class="fw-btn-primary" data-en="Open Pre-Set Tool →" data-hi="प्री-सेट टूल खोलें →">Open Pre-Set Tool →</a>
          <a href="${esc(e.official_url)}" target="_blank" rel="noopener noreferrer" class="fw-btn-secondary" data-en="Official Portal ↗" data-hi="आधिकारिक पोर्टल ↗">Official Portal ↗</a>
        </div>
      </div>

      <div class="fw-card" style="margin-bottom:1.25rem;">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="Eligibility" data-hi="पात्रता">Eligibility</h2>
        <p style="font-size:0.9375rem;color:#334155;" data-en="${esc(e.eligibility_en)}" data-hi="${esc(e.eligibility_hi)}">${esc(e.eligibility_en)}</p>
      </div>

      <div class="fw-table-wrap" style="margin-bottom:1.25rem;">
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
      </div>
      <p style="font-size:0.8125rem;color:#475569;">Last verified: <strong>${esc(e.last_verified)}</strong></p>
    `;

    writeFile(
      `exams/${e.slug}/index.html`,
      pageShell({
        route: `/exams/${e.slug}/`,
        nav: 'exams',
        title: `${e.title_en} — Upload Specs & Official Portal | FormWaala`,
        description: e.summary_en,
        jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: e.title_en, url: `${SITE_URL}/exams/${e.slug}/` },
        body: detailBody,
      })
    );
    trackUrl(`/exams/${e.slug}/`, '0.9', 'weekly');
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
          <h1 class="fw-h1" data-en="Free On-Device Tools & Exam Presets" data-hi="फ्री ऑन-डिवाइस टूल्स व परीक्षा प्रीसेट">Free On-Device Tools &amp; Exam Presets</h1>
          <p class="fw-sub" data-en="All 30 tools run 100% inside your browser. Zero login, zero server upload." data-hi="सभी 30 टूल्स सीधे आपके ब्राउज़र में चलते हैं — बिना लॉगिन, बिना अपलोड।">All 30 tools run 100% inside your browser. Zero login, zero server upload.</p>
        </div>
        <span class="fw-trust-pill" data-en="Files stay on your device" data-hi="फाइलें आपके डिवाइस पर रहती हैं">Files stay on your device</span>
      </div>
    </section>

    <!-- Dedicated Exam Presets Row -->
    <section class="fw-section" style="border-bottom:1px solid #e2e8f0;">
      <h2 class="fw-h2" style="margin-bottom:0.875rem;" data-en="Exam Presets (One-Tap Exact Limits)" data-hi="एग्जाम प्रीसेट (एक टैप में सटीक साइज)">Exam Presets (One-Tap Exact Limits)</h2>
      <div class="fw-grid-4">
        ${PRESETS.map(
          p => `<a href="/tools/presets/${p.slug}/" class="fw-card" style="display:flex;flex-direction:column;gap:0.4rem;">
            <span class="fw-badge fw-badge-blue" style="width:fit-content;">${p.min_kb}–${p.max_kb} KB</span>
            <h3 style="font-size:0.9375rem;font-weight:700;color:#0f172a;line-height:1.3;" data-en="${esc(p.short_en)}" data-hi="${esc(p.short_hi)}">${esc(p.short_en)}</h3>
            <span style="font-size:0.75rem;color:#475569;">${p.width_px && p.height_px ? `${p.width_px}×${p.height_px} px` : p.format}</span>
          </a>`
        ).join('')}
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
              <h3 style="font-size:0.9375rem;font-weight:700;color:#0f172a;line-height:1.35;" data-en="${esc(t.en.title)}" data-hi="${esc(t.hi.title)}">${esc(t.en.title)}</h3>
              <p style="font-size:0.8125rem;color:#475569;line-height:1.45;" data-en="${esc(t.en.desc)}" data-hi="${esc(t.hi.desc)}">${esc(t.en.desc)}</p>
            </div>
            <span class="fw-link" style="font-size:0.8125rem;" data-en="Open tool →" data-hi="टूल खोलें →">Open tool →</span>
          </a>`;
        }).join('')}
      </div>
      <div id="fw-filter-empty" class="hidden" style="text-align:center;padding:2rem 0;color:#475569;display:flex;flex-direction:column;align-items:center;gap:0.75rem;">
        <p data-en="No tools match your filter." data-hi="इस फ़िल्टर से कोई टूल नहीं मिला।">No tools match your filter.</p>
        <button type="button" data-clear-filters class="fw-btn-secondary" data-en="Clear filters" data-hi="फ़िल्टर साफ करें">Clear filters</button>
      </div>
    </section>
  `;
  writeFile(
    'tools/index.html',
    pageShell({
      route: '/tools/',
      nav: 'tools',
      title: '30 Free On-Device Tools & Exam Presets | FormWaala',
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
        <span class="fw-trust-pill" data-en="Files stay on your device" data-hi="फाइलें आपके डिवाइस पर रहती हैं">Files stay on your device</span>
      </div>

      <!-- Interactive tool immediately above the fold -->
      <section id="tool-workspace" class="fw-card" style="padding:1.25rem;margin-bottom:1.5rem;"></section>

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
          '@type': 'WebApplication',
          name: `${t.en.title} — FormWaala`,
          url: `${SITE_URL}/tools/${t.id}/`,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Web, Android',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        },
        body: toolBody,
        extraScripts,
        dataTool: t.id,
      })
    );
    trackUrl(`/tools/${t.id}/`, '0.85', 'monthly');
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
        <span class="fw-trust-pill" data-en="Files stay on your device" data-hi="फाइलें आपके डिवाइस पर रहती हैं">Files stay on your device</span>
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
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="Frequently Asked Questions" data-hi="अक्सर पूछे जाने वाले सवाल">Frequently Asked Questions</h2>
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
            { '@type': 'WebApplication', name: p.title_en, url: `${SITE_URL}/tools/presets/${p.slug}/`, applicationCategory: 'UtilitiesApplication', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } },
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
    trackUrl(`/tools/presets/${p.slug}/`, '0.92', 'monthly');
  }
}

/* =========================================================================
   5. /schemes/ & /schemes/{slug}/
   ========================================================================= */
{
  const sectors = ['all', 'Students', 'Business / MSME', 'Housing', 'Health', 'Farmers', 'Solar'];
  const body = `
    <section class="fw-section-tight" style="border-bottom:1px solid #e2e8f0;margin-bottom:1.25rem;">
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <strong data-en="Schemes & Loans" data-hi="योजनाएं व लोन">Schemes &amp; Loans</strong></nav>
      <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem;">
        <div>
          <h1 class="fw-h1" data-en="Govt Schemes & Loans" data-hi="सरकारी योजनाएं व लोन">Govt Schemes &amp; Loans</h1>
          <p class="fw-sub" data-en="Plain-language guides for Indian welfare schemes, subsidies, education loans & MSME credit — always linking to official portals." data-hi="कल्याण योजनाओं, सब्सिडी, शिक्षा ऋण व बिजनेस लोन की सरल जानकारी और आधिकारिक लिंक।">Plain-language guides for Indian welfare schemes, subsidies, education loans &amp; MSME credit — always linking to official portals.</p>
        </div>
        <span id="fw-filter-count" class="fw-badge fw-badge-slate">${SCHEMES.length} shown</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.75rem;margin-top:1rem;">
        <div class="fw-seg" role="group" aria-label="Scheme or loan filter">
          <button type="button" class="fw-seg-btn" data-fkind-btn="all" aria-pressed="true" data-en="All" data-hi="सभी">All</button>
          <button type="button" class="fw-seg-btn" data-fkind-btn="scheme" aria-pressed="false" data-en="Welfare Schemes" data-hi="कल्याण योजनाएं">Welfare Schemes</button>
          <button type="button" class="fw-seg-btn" data-fkind-btn="loan" aria-pressed="false" data-en="Govt Loans" data-hi="सरकारी लोन">Govt Loans</button>
        </div>
        <div class="fw-pill-strip" role="group" aria-label="Sector filter">
          ${sectors.map((sec, i) => `<button type="button" class="fw-chip" data-fgroup-btn="${sec}" aria-pressed="${i === 0}" data-en="${sec === 'all' ? 'All Sectors' : sec}" data-hi="${esc(SECTOR_HI[sec] || sec)}">${sec === 'all' ? 'All Sectors' : sec}</button>`).join('')}
        </div>
      </div>
    </section>

    <div class="fw-grid-2">
      ${SCHEMES.map(
        sc => `<a href="/schemes/${sc.slug}/" data-filter-item data-fkind="${sc.kind}" data-fgroup="${esc(sc.sector)}" data-fsearch="${esc(`${sc.title_en} ${sc.title_hi} ${sc.sector} ${sc.kind} ${sc.summary_en}`)}" class="fw-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:0.75rem;">
          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
              <span class="fw-badge ${sc.kind === 'loan' ? 'fw-badge-blue' : 'fw-badge-green'}" data-en="${sc.kind === 'loan' ? 'Govt Loan' : 'Scheme'}" data-hi="${sc.kind === 'loan' ? 'सरकारी लोन' : 'योजना'}">${sc.kind === 'loan' ? 'Govt Loan' : 'Scheme'}</span>
              <span class="fw-badge fw-badge-slate" data-en="${esc(sc.sector)}" data-hi="${esc(SECTOR_HI[sc.sector] || sc.sector)}">${esc(sc.sector)}</span>
            </div>
            <h2 style="font-size:1.0625rem;font-weight:700;color:#0f172a;line-height:1.35;" data-en="${esc(sc.title_en)}" data-hi="${esc(sc.title_hi)}">${esc(sc.title_en)}</h2>
            <p style="font-size:0.875rem;color:#475569;" data-en="${esc(sc.summary_en)}" data-hi="${esc(sc.summary_hi)}">${esc(sc.summary_en)}</p>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.8125rem;padding-top:0.5rem;border-top:1px solid #f1f5f9;">
            <span class="fw-link" data-en="Eligibility & Docs →" data-hi="पात्रता व दस्तावेज़ →">Eligibility &amp; Docs →</span>
            <span style="color:#475569;"><span data-en="Verified:" data-hi="सत्यापित:">Verified:</span> ${esc(fmtDate(sc.last_verified))}</span>
          </div>
        </a>`
      ).join('')}
    </div>
    <div id="fw-filter-empty" class="hidden" style="text-align:center;padding:2rem 0;color:#475569;display:flex;flex-direction:column;align-items:center;gap:0.75rem;">
      <p data-en="No schemes or loans match the selected filters." data-hi="इस फ़िल्टर से कोई योजना या लोन नहीं मिला।">No schemes or loans match the selected filters.</p>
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
    const detailBody = `
      <nav class="fw-breadcrumb" aria-label="Breadcrumb"><a href="/">FormWaala</a> <span>/</span> <a href="/schemes/">Schemes &amp; Loans</a> <span>/</span> <strong>${esc(sc.title_en)}</strong></nav>
      <div class="fw-card" style="margin-bottom:1.25rem;display:flex;flex-direction:column;gap:0.75rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
          <span class="fw-badge ${sc.kind === 'loan' ? 'fw-badge-blue' : 'fw-badge-green'}">${sc.kind === 'loan' ? 'Govt Loan' : 'Welfare Scheme'}</span>
          <span class="fw-badge fw-badge-slate">${esc(sc.sector)}</span>
          <span style="font-size:0.75rem;color:#475569;">Last verified: ${esc(sc.last_verified)}</span>
        </div>
        <h1 class="fw-h1" data-en="${esc(sc.title_en)}" data-hi="${esc(sc.title_hi)}">${esc(sc.title_en)}</h1>
        <p class="fw-sub" data-en="${esc(sc.summary_en)}" data-hi="${esc(sc.summary_hi)}">${esc(sc.summary_en)}</p>
        <a href="${esc(sc.official_url)}" target="_blank" rel="noopener noreferrer" class="fw-btn-primary" style="width:fit-content;" data-en="Visit Official Portal ↗" data-hi="आधिकारिक पोर्टल खोलें ↗">Visit Official Portal ↗</a>
      </div>

      <div class="fw-grid-2" style="margin-bottom:1.25rem;">
        <div class="fw-card">
          <h2 class="fw-h2" style="margin-bottom:0.625rem;" data-en="Benefits" data-hi="मुख्य लाभ">Benefits</h2>
          <ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.45rem;font-size:0.9375rem;color:#334155;">
            ${sc.benefits_en.map((b, i) => `<li data-en="${esc(b)}" data-hi="${esc(sc.benefits_hi[i] || b)}">${esc(b)}</li>`).join('')}
          </ul>
        </div>
        <div class="fw-card">
          <h2 class="fw-h2" style="margin-bottom:0.625rem;" data-en="Who Can Apply" data-hi="कौन आवेदन कर सकता है">Who Can Apply</h2>
          <ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.45rem;font-size:0.9375rem;color:#334155;">
            ${sc.eligibility_en.map((el, i) => `<li data-en="${esc(el)}" data-hi="${esc(sc.eligibility_hi[i] || el)}">${esc(el)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="fw-grid-2" style="margin-bottom:1.25rem;">
        <div class="fw-card">
          <h2 class="fw-h2" style="margin-bottom:0.625rem;" data-en="Documents Needed" data-hi="आवश्यक दस्तावेज़">Documents Needed</h2>
          <ul style="padding-left:1.25rem;list-style:disc;display:flex;flex-direction:column;gap:0.375rem;font-size:0.9375rem;color:#334155;">
            ${sc.docs_en.map((d, i) => `<li data-en="${esc(d)}" data-hi="${esc(sc.docs_hi[i] || d)}">${esc(d)}</li>`).join('')}
          </ul>
        </div>
        <div class="fw-card" style="background-color:#eff6ff;border-color:#bfdbfe;display:flex;flex-direction:column;gap:0.625rem;">
          <h2 class="fw-h2" data-en="Prep Documents Free" data-hi="दस्तावेज़ फ्री तैयार करें">Prep Documents Free</h2>
          <p style="font-size:0.875rem;color:#334155;" data-en="Use FormWaala on-device tools to resize or merge files privately before uploading." data-hi="अपलोड से पहले ऑन-डिवाइस टूल्स से दस्तावेज़ तैयार करें।">Use FormWaala on-device tools to resize or merge files privately before uploading.</p>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
            ${sc.prep_tools.map(pt => `<a href="/tools/${pt.slug}/" class="fw-btn-secondary" data-en="${esc(pt.en)} →" data-hi="${esc(pt.hi)} →">${esc(pt.en)} →</a>`).join('')}
          </div>
        </div>
      </div>

      <div class="fw-disclaimer-box">
        <strong data-en="OTP & Scam Safety Reminder:" data-hi="OTP व ठगी से सुरक्षा चेतावनी:">OTP &amp; Scam Safety Reminder:</strong>
        <span data-en=" Never share your bank OTP, Aadhaar OTP, or pay any agent for government schemes. Always apply directly on the official .gov.in portal above." data-hi=" किसी भी अनजान व्यक्ति को बैंक/आधार OTP न बताएं और न ही किसी एजेंट को पैसे दें। हमेशा ऊपर दिए आधिकारिक सरकारी पोर्टल से ही आवेदन करें।"> Never share your bank OTP, Aadhaar OTP, or pay any agent for government schemes. Always apply directly on the official .gov.in portal above.</span>
      </div>
    `;
    writeFile(
      `schemes/${sc.slug}/index.html`,
      pageShell({
        route: `/schemes/${sc.slug}/`,
        nav: 'schemes',
        title: `${sc.title_en} — Benefits, Eligibility & Portal | FormWaala`,
        description: sc.summary_en,
        jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: sc.title_en, url: `${SITE_URL}/schemes/${sc.slug}/` },
        body: detailBody,
      })
    );
    trackUrl(`/schemes/${sc.slug}/`, '0.9', 'weekly');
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
      <a href="#contact" class="fw-chip" data-en="Contact" data-hi="संपर्क">Contact</a>
    </div>

    <div style="display:flex;flex-direction:column;gap:1.25rem;">
      <section id="about" class="fw-card">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="About FormWaala" data-hi="FormWaala के बारे में">About FormWaala</h2>
        <p style="font-size:0.9375rem;color:#334155;" data-en="FormWaala is a simple, free civic utility platform built for Indian job seekers, students, families, and small shopkeepers. It brings together official exam/job pointers, welfare scheme guides, and 30 fast browser-based document tools in one clean interface." data-hi="FormWaala भारतीय नौकरी खोजने वालों, छात्रों, परिवारों और छोटे दुकानदारों के लिए बनाया गया एक सरल, नि:शुल्क प्लेटफॉर्म है। यहाँ आधिकारिक परीक्षा/नौकरी लिंक, सरकारी योजनाएं और 30 तेज ब्राउज़र-आधारित टूल एक ही जगह उपलब्ध हैं।">FormWaala is a simple, free civic utility platform built for Indian job seekers, students, families, and small shopkeepers. It brings together official exam/job pointers, welfare scheme guides, and 30 fast browser-based document tools in one clean interface.</p>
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

      <section id="contact" class="fw-card">
        <h2 class="fw-h2" style="margin-bottom:0.5rem;" data-en="Contact & Corrections" data-hi="संपर्क व सुधार">Contact &amp; Corrections</h2>
        <p style="font-size:0.9375rem;color:#334155;" data-en="Found an outdated date, broken official link, or exam spec change? Write to support@formwaala.pages.dev. FormWaala never asks users for fees, OTPs, or personal documents." data-hi="यदि कोई तिथि, आधिकारिक लिंक या परीक्षा नियम बदला हो, तो support@formwaala.pages.dev पर लिखें। FormWaala कभी भी शुल्क, OTP या व्यक्तिगत दस्तावेज़ नहीं मांगता।">Found an outdated date, broken official link, or exam spec change? Write to <a href="mailto:support@formwaala.pages.dev" class="fw-link">support@formwaala.pages.dev</a>. FormWaala never asks users for fees, OTPs, or personal documents.</p>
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
   7. robots.txt, sitemap.xml & _redirects
   ========================================================================= */
writeFile(
  'robots.txt',
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
);

const today = new Date().toISOString().slice(0, 10);
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SITEMAP_URLS.map(
  u => `  <url><loc>${esc(u.loc)}</loc><lastmod>${today}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`
).join('\n')}\n</urlset>\n`;
writeFile('sitemap.xml', sitemapXml);

// Keep legacy /{tool}/ redirects clean for Cloudflare Pages
const redirects = [];
for (const t of FW_TOOLS) {
  redirects.push(`/${t.id} /tools/${t.id}/ 301`);
  redirects.push(`/${t.id}/ /tools/${t.id}/ 301`);
}
writeFile('_redirects', redirects.join('\n') + '\n');

console.log(`FormWaala V1 build complete: ${SITEMAP_URLS.length} static pages generated (${JOBS.length} jobs, ${EXAMS.length} exams, ${FW_TOOLS.length} tools, ${PRESETS.length} presets, ${SCHEMES.length} schemes & loans).`);
