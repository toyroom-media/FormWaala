import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const SITE_URL = 'https://formwaala.pages.dev';

// Load real FW_TOOLS, FW_ICON_PATHS, FW_CAT_COLORS, FW_I18N from assets/data.js
const dataCode = fs.readFileSync(path.join(ROOT, 'assets/data.js'), 'utf8');
const sandbox = { window: {}, document: { createElement: () => ({}), head: { appendChild: () => {} } } };
vm.createContext(sandbox);
vm.runInContext(
  `${dataCode}\n;globalThis.__EXPORTS = { FW_TOOLS, FW_ICON_PATHS, FW_CAT_COLORS, FW_I18N };`,
  sandbox
);
const { FW_TOOLS, FW_ICON_PATHS, FW_CAT_COLORS } = sandbox.__EXPORTS;

// Load EXAM_DIRECTORY & EXAM_CATEGORIES from functions/_shared/exams-data.ts (strip TS types cleanly)
const examsRaw = fs.readFileSync(path.join(ROOT, 'functions/_shared/exams-data.ts'), 'utf8');
const examsJs = examsRaw
  .replace(/export\s+type[\s\S]*?;/g, '')
  .replace(/export\s+interface[\s\S]*?\}/g, '')
  .replace(/export\s+const\s+EXAM_CATEGORIES[^=]*=\s*/, 'const EXAM_CATEGORIES = ')
  .replace(/export\s+const\s+EXAM_DIRECTORY[^=]*=\s*/, 'const EXAM_DIRECTORY = ');
const examSandbox = {};
vm.createContext(examSandbox);
vm.runInContext(`${examsJs}\n;globalThis.__EX = { EXAM_CATEGORIES, EXAM_DIRECTORY };`, examSandbox);
const { EXAM_CATEGORIES, EXAM_DIRECTORY } = examSandbox.__EX;

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function writeHtml(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function svg(d, cls = 'w-5 h-5') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}

const CAT_LABELS = {
  all: { en: 'All (30)', hi: 'सभी (30)' },
  jobs: { en: 'Job Seekers (10)', hi: 'नौकरी (10)' },
  students: { en: 'Students (10)', hi: 'छात्र (10)' },
  shopkeepers: { en: 'Shopkeepers (10)', hi: 'दुकानदार (10)' },
};

const CAT_NAME = {
  jobs: { en: 'Job Seekers', hi: 'नौकरी' },
  students: { en: 'Students', hi: 'छात्र' },
  shopkeepers: { en: 'Shopkeepers', hi: 'दुकानदार' },
};

// Per-tool specification table rows
function getToolSpecs(tool, lang) {
  const isHi = lang === 'hi';
  const base = [
    [isHi ? 'प्रोसेसिंग मोड' : 'Processing Mode', isHi ? '100% ब्राउज़र में (ऑन-डिवाइस)' : '100% On-Device (Client-side)'],
    [isHi ? 'प्राइवेसी' : 'Privacy', isHi ? 'जीरो सर्वर अपलोड' : 'Zero server uploads'],
    [isHi ? 'लॉगिन / अकाउंट' : 'Login Required', isHi ? 'नहीं (फ्री तुरंत उपयोग)' : 'No (Instant free access)'],
    [isHi ? 'डिवाइस सपोर्ट' : 'Device Support', isHi ? 'Android, iOS, डेस्कटॉप' : 'Android, iOS & Desktop'],
    [isHi ? 'श्रेणी' : 'Category', CAT_NAME[tool.cat][lang]],
  ];
  const specific = {
    'photo-resizer-200kb': [
      [isHi ? 'साइज प्रीसेट' : 'KB Presets', '20 KB / 50 KB / 100 KB / 200 KB (Slider: 10–500 KB)'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'JPG (JPEG)'],
      [isHi ? 'उपयुक्त परीक्षाएं' : 'Best For', 'SSC, UPSC, Railway, IBPS, PAN, Aadhaar'],
    ],
    'passport-photo-maker': [
      [isHi ? 'फोटो साइज' : 'Photo Size', '35×45 mm • 4×6" sheet (4, 6, or 8 copies)'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'Print-ready JPG / PNG'],
    ],
    'signature-resizer': [
      [isHi ? 'साइज प्रीसेट' : 'KB Presets', '10 KB / 15 KB / 20 KB / 50 KB'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'JPG (JPEG)'],
    ],
    'pdf-scanner': [
      [isHi ? 'फ़िल्टर' : 'Filters', 'Original, Magic High-Contrast, Crisp B&W'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'Multi-page PDF'],
    ],
    'pdf-compressor': [
      [isHi ? 'लक्ष्य' : 'Purpose', isHi ? 'सरकारी पोर्टल अपलोड लिमिट के लिए साइज घटाना' : 'Shrink PDFs for government portal upload limits'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'PDF'],
    ],
    'upi-qr-maker': [
      [isHi ? 'मोड' : 'Modes', 'UPI Scan & Pay, URL, Text, Wi-Fi'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'Printable 520×640 PNG Standee'],
    ],
    'invoice-maker': [
      [isHi ? 'GST स्लैब' : 'GST Slabs', '0%, 5%, 12%, 18%, 28%'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'PDF & Print'],
    ],
    'poster-maker': [
      [isHi ? 'टेम्पलेट्स' : 'Templates', '20 HD Templates (1080×1080 px)'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'PNG'],
    ],
    'visiting-card-maker': [
      [isHi ? 'टेम्पलेट्स' : 'Templates', '10 Business Card Templates'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'PNG & Print'],
    ],
    'resume-maker': [
      [isHi ? 'टेम्पलेट्स' : 'Templates', '5 ATS-Friendly Resume Templates'],
      [isHi ? 'आउटपुट फॉर्मेट' : 'Output Format', 'PDF & Print'],
    ],
  };
  return [...(specific[tool.id] || [[isHi ? 'आउटपुट' : 'Output', isHi ? 'तुरंत लोकल डाउनलोड' : 'Instant local download']]), ...base];
}

function layoutShell({ lang, activeNav, title, description, canonical, altEn, altHi, jsonLd, body, scripts = '', dataTool = '' }) {
  const isHi = lang === 'hi';
  const navHome = isHi ? '/hi/' : '/';
  const navJobs = isHi ? '/hi/jobs' : '/jobs';
  const navExams = isHi ? '/hi/exams/' : '/exams/';
  const navTools = isHi ? '/hi/tools/' : '/tools/';
  const switchHref = isHi ? altEn.replace(SITE_URL, '') : altHi.replace(SITE_URL, '');

  const dCls = key =>
    activeNav === key
      ? 'px-3.5 py-2 rounded-xl text-sm font-semibold transition bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200 whitespace-nowrap'
      : 'px-3.5 py-2 rounded-xl text-sm font-semibold transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap';

  const mCls = key =>
    activeNav === key
      ? 'flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-brand-600 dark:text-brand-200'
      : 'flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400';

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="theme-color" content="#1A73E8" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="en-IN" href="${esc(altEn)}" />
  <link rel="alternate" hreflang="hi-IN" href="${esc(altHi)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(altEn)}" />
  <link rel="manifest" href="/manifest.json" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="FormWaala" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:locale" content="${isHi ? 'hi_IN' : 'en_IN'}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <script>
    try {
      var s = localStorage.getItem('formwala-color-scheme');
      var meta = document.querySelector('meta[name="color-scheme"]');
      var tc = document.querySelector('meta[name="theme-color"]');
      var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (s === 'dark') { meta.content = 'dark'; document.documentElement.classList.add('dark'); if (tc) tc.content = '#0f172a'; }
      else if (s === 'system') { meta.content = 'light dark'; document.documentElement.classList.add(prefersDark ? 'dark' : 'light'); if (tc) tc.content = prefersDark ? '#0f172a' : '#1A73E8'; }
      else { meta.content = 'light'; document.documentElement.classList.add('light'); if (tc) tc.content = '#1A73E8'; }
    } catch (e) {}
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700;800&family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/styles.css" />
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
</head>
<body${dataTool ? ` data-initial-tool="${esc(dataTool)}"` : ''} class="themed-scroll bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 min-h-screen flex flex-col">
  <header class="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
    <div class="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
      <a href="${navHome}" class="flex items-center gap-2.5 text-left min-w-0 rounded-xl">
        <span class="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-brand-500 text-white flex items-center justify-center font-extrabold text-sm tracking-tight shadow-sm">FW</span>
        <span class="min-w-0">
          <span class="font-extrabold text-base sm:text-lg tracking-tight leading-none text-slate-900 dark:text-white block">FormWaala</span>
          <span class="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 whitespace-nowrap truncate">${isHi ? '30 टूल्स • 1 प्लेटफॉर्म • 30 सेकंड' : '30 Tools • 1 Platform • 30 Seconds'}</span>
        </span>
      </a>
      <nav class="hidden md:flex items-center gap-1" aria-label="Primary navigation">
        <a href="${navHome}"${activeNav === 'home' ? ' aria-current="page"' : ''} class="${dCls('home')}">${isHi ? 'होम' : 'Home'}</a>
        <a href="${navTools}"${activeNav === 'tools' ? ' aria-current="page"' : ''} class="${dCls('tools')}">${isHi ? 'टूल्स' : 'Tools'}</a>
        <a href="${navJobs}"${activeNav === 'jobs' ? ' aria-current="page"' : ''} class="${dCls('jobs')}">${isHi ? 'नौकरियाँ' : 'Jobs'}</a>
        <a href="${navExams}"${activeNav === 'exams' ? ' aria-current="page"' : ''} class="${dCls('exams')}">${isHi ? 'परीक्षाएं' : 'Exams'}</a>
      </nav>
      <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button type="button" id="theme-toggle-btn" onclick="toggleColorScheme()" class="theme-toggle-btn w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition" aria-label="Toggle color theme" title="Toggle theme">
          <svg class="theme-icon-moon w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
          <svg class="theme-icon-sun w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
        </button>
        <a href="${esc(switchHref)}" class="px-2.5 py-2 sm:px-3 min-h-[36px] sm:min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold transition whitespace-nowrap inline-flex items-center" aria-label="Switch language">${isHi ? 'English' : 'हिंदी'}</a>
      </div>
    </div>
  </header>

  <main class="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-6 sm:py-8">
    ${body}
  </main>

  <footer class="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 py-6 px-4 text-xs text-slate-600 dark:text-slate-400 pb-24 md:pb-6">
    <div class="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
      <p>© 2026 <strong class="text-slate-900 dark:text-white">FormWaala</strong> • ${isHi ? '100% ऑन-डिवाइस, बिना लॉगिन' : '100% On-Device, Zero Login'}</p>
      <div class="flex flex-wrap items-center gap-4">
        <a href="${navHome}" class="hover:text-brand-500 font-semibold">${isHi ? 'होम' : 'Home'}</a>
        <a href="${navTools}" class="hover:text-brand-500 font-semibold">${isHi ? 'सभी टूल्स' : 'All Tools'}</a>
        <a href="${navJobs}" class="hover:text-brand-500 font-semibold">${isHi ? 'सरकारी नौकरी' : 'Sarkari Jobs'}</a>
        <a href="${navExams}" class="hover:text-brand-500 font-semibold">${isHi ? 'परीक्षाएं' : 'Exams'}</a>
        <a href="/sitemap.xml" class="hover:text-brand-500 font-semibold">Sitemap</a>
      </div>
    </div>
  </footer>

  <nav class="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 h-16" aria-label="Mobile navigation">
    <a href="${navHome}"${activeNav === 'home' ? ' aria-current="page"' : ''} class="${mCls('home')}">${svg('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>')}<span>${isHi ? 'होम' : 'Home'}</span></a>
    <a href="${navTools}"${activeNav === 'tools' ? ' aria-current="page"' : ''} class="${mCls('tools')}">${svg('<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>')}<span>${isHi ? 'टूल्स' : 'Tools'}</span></a>
    <a href="${navJobs}"${activeNav === 'jobs' ? ' aria-current="page"' : ''} class="${mCls('jobs')}">${svg('<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>')}<span>${isHi ? 'नौकरियाँ' : 'Jobs'}</span></a>
    <a href="${navExams}"${activeNav === 'exams' ? ' aria-current="page"' : ''} class="${mCls('exams')}">${svg('<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>')}<span>${isHi ? 'परीक्षाएं' : 'Exams'}</span></a>
  </nav>

  <div id="toast" role="status" aria-live="polite" class="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 hidden px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs sm:text-sm font-semibold shadow-xl"></div>
  <script src="/assets/data.js"></script>
  <script src="/assets/site.js"></script>
  ${scripts}
</body>
</html>`;
}

function renderToolsCards(lang) {
  const isHi = lang === 'hi';
  const prefix = isHi ? '/hi/tools/' : '/tools/';
  return FW_TOOLS.map(t => {
    const hay = `${t.en.title} ${t.en.desc} ${t.hi.title} ${t.hi.desc} ${t.kw}`.toLowerCase();
    return `<a href="${prefix}${t.id}/" data-tool-card data-tool-cat="${t.cat}" data-tool-search="${esc(hay)}" class="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-brand-500 hover:shadow-md transition flex flex-col justify-between gap-4">
      <div class="w-full">
        <div class="flex items-start justify-between gap-3 mb-3">
          <span class="w-10 h-10 rounded-xl ${FW_CAT_COLORS[t.cat]} flex items-center justify-center shrink-0">${svg(FW_ICON_PATHS[t.icon] || FW_ICON_PATHS.doc, 'w-5 h-5')}</span>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">30s</span>
        </div>
        <h2 class="font-bold text-[15px] text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-200 leading-snug">${esc(t[lang].title)}</h2>
        <p class="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">${esc(t[lang].desc)}</p>
      </div>
      <div class="w-full pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-brand-600 dark:text-brand-200">
        <span>${isHi ? 'टूल खोलें →' : 'Open Tool →'}</span>
        <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">${esc(CAT_NAME[t.cat][lang])}</span>
      </div>
    </a>`;
  }).join('');
}

// 1. HOME HUBS (/index.html and /hi/index.html)
for (const lang of ['en', 'hi']) {
  const isHi = lang === 'hi';
  const rel = isHi ? 'hi/index.html' : 'index.html';
  const canonical = isHi ? `${SITE_URL}/hi/` : `${SITE_URL}/`;
  const title = isHi
    ? 'FormWaala — 30 भारतीय फॉर्म, PDF व दुकान टूल्स (बिना लॉगिन)'
    : 'FormWaala — 30 Free On-Device Indian Form, PDF & Shop Tools';
  const desc = isHi
    ? 'SSC, UPSC, रेलवे, छात्रों और दुकानदारों के लिए 30 तेज, सुरक्षित और बिना लॉगिन के टूल्स।'
    : '30 fast, private, zero-login utilities for Indian job seekers, students & shopkeepers — plus Sarkari Jobs and Exam Directory.';

  const tabs = ['all', 'jobs', 'students', 'shopkeepers']
    .map((id, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-tool-cat-btn="${id}" class="px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${i === 0 ? 'bg-brand-500 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'}">${esc(CAT_LABELS[id][lang])}</button>`)
    .join('');

  const body = `
    <div class="space-y-6">
      <div class="pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div class="max-w-2xl space-y-2">
          <h1 class="font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white">${isHi ? 'हर भारतीय फॉर्म, PDF और दुकान का टूल सिर्फ 30 सेकंड में' : 'Every Indian Form, PDF & Shop Tool in 30 Seconds'}</h1>
          <p class="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-[60ch]">${esc(desc)}</p>
        </div>
        <div class="w-full lg:w-80 shrink-0">
          <label for="tool-search" class="sr-only">${isHi ? 'टूल खोजें' : 'Search tools'}</label>
          <input id="tool-search" type="search" placeholder="${isHi ? 'खोजें: 200KB, PDF, GST, QR...' : 'Search: 200KB, PDF, GST, QR...'}" class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:border-brand-500 transition" />
        </div>
      </div>

      <div class="flex items-center justify-between gap-3 flex-wrap">
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Tool categories">${tabs}</div>
        <span id="visible-count" class="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">${isHi ? '30 टूल्स उपलब्ध' : '30 tools shown'}</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${renderToolsCards(lang)}</div>
      <div id="tools-empty" class="hidden py-12 text-center text-sm text-slate-500 dark:text-slate-400 border-y border-dashed border-slate-200 dark:border-slate-800">${isHi ? 'कोई टूल नहीं मिला।' : 'No tools match your search.'}</div>

      <div class="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
        <div><p class="font-bold text-slate-900 dark:text-white">${isHi ? '100% प्राइवेट और ऑन-डिवाइस' : '100% Private & On-Device'}</p><p>${isHi ? 'आपकी फाइलें कभी सर्वर पर नहीं जातीं।' : 'Your files never leave your phone or laptop.'}</p></div>
        <div><p class="font-bold text-slate-900 dark:text-white">${isHi ? 'ताज़ा सरकारी नौकरियाँ' : 'Live Sarkari Job Board'}</p><p><a href="${isHi ? '/hi/jobs' : '/jobs'}" class="text-brand-600 dark:text-brand-200 font-semibold hover:underline">${isHi ? '85+ सक्रिय भर्तियाँ देखें →' : 'Browse 85+ active vacancies →'}</a></p></div>
        <div><p class="font-bold text-slate-900 dark:text-white">${isHi ? 'भारतीय परीक्षा डायरेक्टरी' : 'Indian Exam Directory'}</p><p><a href="${isHi ? '/hi/exams/' : '/exams/'}" class="text-brand-600 dark:text-brand-200 font-semibold hover:underline">${isHi ? '98 आधिकारिक पोर्टल देखें →' : 'Explore 98 official portals →'}</a></p></div>
      </div>
    </div>`;

  writeHtml(rel, layoutShell({
    lang, activeNav: 'home', title, description: desc, canonical,
    altEn: `${SITE_URL}/`, altHi: `${SITE_URL}/hi/`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Organization', name: 'FormWaala', url: SITE_URL },
        { '@type': 'WebSite', name: 'FormWaala', url: SITE_URL, inLanguage: isHi ? 'hi-IN' : 'en-IN' },
      ],
    },
    body,
  }));
}

// 2. TOOLS DIRECTORY HUBS (/tools/index.html and /hi/tools/index.html)
for (const lang of ['en', 'hi']) {
  const isHi = lang === 'hi';
  const rel = isHi ? 'hi/tools/index.html' : 'tools/index.html';
  const canonical = isHi ? `${SITE_URL}/hi/tools/` : `${SITE_URL}/tools/`;
  const title = isHi ? 'सभी 30 टूल्स — FormWaala' : 'All 30 Free Form, PDF & Shop Tools — FormWaala';
  const desc = isHi
    ? 'फोटो रिसाइज़र, सिग्नेचर, पासपोर्ट शीट, PDF टूल्स, OCR, रिज्यूमे, UPI QR और GST इनवॉइस टूल्स।'
    : 'Complete directory of 30 client-side Indian form, photo, signature, PDF, OCR, resume, UPI QR and GST invoice tools.';

  const tabs = ['all', 'jobs', 'students', 'shopkeepers']
    .map((id, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-tool-cat-btn="${id}" class="px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${i === 0 ? 'bg-brand-500 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'}">${esc(CAT_LABELS[id][lang])}</button>`)
    .join('');

  const body = `
    <div class="space-y-6">
      <div class="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div class="space-y-1.5">
          <nav class="text-xs text-slate-500 dark:text-slate-400"><a href="${isHi ? '/hi/' : '/'}" class="hover:underline">FormWaala</a> / <span class="text-slate-900 dark:text-white font-semibold">${isHi ? 'टूल्स' : 'Tools'}</span></nav>
          <h1 class="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">${isHi ? 'सभी 30 फ्री टूल्स' : 'All 30 Free On-Device Tools'}</h1>
          <p class="text-sm text-slate-600 dark:text-slate-400">${esc(desc)}</p>
        </div>
        <div class="w-full lg:w-80"><input id="tool-search" type="search" aria-label="Search tools" placeholder="${isHi ? 'खोजें...' : 'Search tools...'}" class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" /></div>
      </div>
      <div class="flex items-center justify-between gap-3 flex-wrap">
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist">${tabs}</div>
        <span id="visible-count" class="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">${isHi ? '30 टूल्स उपलब्ध' : '30 tools shown'}</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${renderToolsCards(lang)}</div>
      <div id="tools-empty" class="hidden py-12 text-center text-sm text-slate-500 dark:text-slate-400">${isHi ? 'कोई टूल नहीं मिला।' : 'No tools found.'}</div>
    </div>`;

  writeHtml(rel, layoutShell({
    lang, activeNav: 'tools', title, description: desc, canonical,
    altEn: `${SITE_URL}/tools/`, altHi: `${SITE_URL}/hi/tools/`,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url: canonical, description: desc },
    body,
  }));
}

// 3. ALL 60 INDIVIDUAL TOOL PAGES (/tools/{slug}/index.html and /hi/tools/{slug}/index.html)
for (const tool of FW_TOOLS) {
  for (const lang of ['en', 'hi']) {
    const isHi = lang === 'hi';
    const rel = isHi ? `hi/tools/${tool.id}/index.html` : `tools/${tool.id}/index.html`;
    const enUrl = `${SITE_URL}/tools/${tool.id}/`;
    const hiUrl = `${SITE_URL}/hi/tools/${tool.id}/`;
    const canonical = isHi ? hiUrl : enUrl;
    const copy = tool[lang];
    const title = isHi ? `${copy.title} — फ्री ऑनलाइन टूल | FormWaala` : `${copy.title} — Free On-Device Tool | FormWaala`;
    const specs = getToolSpecs(tool, lang);
    const steps = isHi
      ? ['अपनी फाइल अपलोड करें या आवश्यक विवरण भरें।', 'प्रीसेट, साइज या टेम्पलेट चुनकर लाइव प्रीव्यू देखें।', 'डाउनलोड दबाएं — फाइल सीधे आपके डिवाइस में सेव होगी।']
      : ['Upload your file or enter the required details in Step 1.', 'Select a preset, size, or template and inspect the live preview.', 'Click Download — your file saves directly on your device.'];
    const faqs = isHi
      ? [
          { q: `क्या ${tool.hi.title} सुरक्षित है?`, a: 'हाँ। प्रोसेसिंग 100% आपके ब्राउज़र में होती है और कोई फाइल सर्वर पर अपलोड नहीं होती।' },
          { q: 'क्या लॉगिन जरूरी है?', a: 'नहीं। आप बिना अकाउंट बनाए तुरंत उपयोग व डाउनलोड कर सकते हैं।' },
          { q: 'क्या यह मोबाइल पर चलता है?', a: 'हाँ, Android फोन, टैबलेट और डेस्कटॉप ब्राउज़र सभी पर चलता है।' },
          { q: 'क्या हिंदी और अंग्रेज़ी उपलब्ध हैं?', a: 'हाँ, ऊपर दिए बटन से कभी भी भाषा बदलें।' },
        ]
      : [
          { q: `Is ${tool.en.title} private and safe?`, a: 'Yes. Processing happens 100% inside your browser; your files are never uploaded to any server.' },
          { q: 'Do I need to create an account?', a: 'No login or signup is required. Open the tool and download instantly.' },
          { q: 'Does it work on mobile phones?', a: 'Yes. FormWaala is built for fast use on Android phones, tablets, and desktops.' },
          { q: 'Can I switch between English and Hindi?', a: 'Yes, use the language button in the header to switch anytime.' },
        ];

    const related = FW_TOOLS.filter(x => x.id !== tool.id && x.cat === tool.cat).slice(0, 6);
    const relatedHtml = related
      .map(r => `<a href="${isHi ? '/hi/tools/' : '/tools/'}${r.id}/" class="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-3 hover:border-brand-500 transition flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold"><span class="truncate">${esc(r[lang].title)}</span><span class="text-brand-600 dark:text-brand-200 shrink-0">→</span></a>`)
      .join('');

    const specRows = specs
      .map(([k, v]) => `<tr><th class="text-left px-4 py-2.5 bg-slate-50 dark:bg-slate-900 font-semibold w-44">${esc(k)}</th><td class="px-4 py-2.5 text-slate-700 dark:text-slate-300">${esc(v)}</td></tr>`)
      .join('');

    const body = `
      <article class="space-y-8">
        <div class="space-y-2 pb-5 border-b border-slate-200 dark:border-slate-800">
          <nav class="text-xs text-slate-500 dark:text-slate-400" aria-label="Breadcrumb">
            <a href="${isHi ? '/hi/' : '/'}" class="hover:underline">FormWaala</a> /
            <a href="${isHi ? '/hi/tools/' : '/tools/'}" class="hover:underline">${isHi ? 'टूल्स' : 'Tools'}</a> /
            <span class="text-slate-900 dark:text-white font-semibold">${esc(copy.title)}</span>
          </nav>
          <h1 class="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">${esc(copy.title)}</h1>
          <p class="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-[70ch]">${esc(copy.desc)}</p>
        </div>

        <section id="tool-workspace" class="space-y-5"></section>

        <section class="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h2 class="font-display text-lg font-extrabold text-slate-900 dark:text-white">${isHi ? 'टूल स्पेसिफिकेशन' : 'Tool Specifications'}</h2>
          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <table class="w-full text-sm"><tbody class="divide-y divide-slate-200 dark:divide-slate-800">${specRows}</tbody></table>
          </div>
        </section>

        <div class="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section class="lg:col-span-5 space-y-3">
            <h2 class="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">${isHi ? 'कैसे इस्तेमाल करें (3 स्टेप)' : 'How to Use (3 Steps)'}</h2>
            <ol class="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
          </section>
          <section class="lg:col-span-7 space-y-2">
            <h2 class="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white mb-2">${isHi ? 'अक्सर पूछे जाने वाले सवाल' : 'Frequently Asked Questions'}</h2>
            <div class="divide-y divide-slate-200 dark:divide-slate-800">
              ${faqs.map(f => `<details class="py-3 group"><summary class="cursor-pointer font-semibold text-sm text-slate-900 dark:text-white list-none flex items-center justify-between gap-2"><span>${esc(f.q)}</span><span class="text-slate-400 group-open:rotate-45 transition text-lg leading-none">+</span></summary><p class="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">${esc(f.a)}</p></details>`).join('')}
            </div>
          </section>
        </div>

        <section class="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h2 class="font-display text-lg font-extrabold text-slate-900 dark:text-white">${isHi ? 'संबंधित टूल्स' : 'Related Tools'}</h2>
            <a href="${isHi ? '/hi/exams/' : '/exams/'}" class="text-xs font-bold text-brand-600 dark:text-brand-200 hover:underline">${isHi ? 'परीक्षा डायरेक्टरी देखें →' : 'Browse Exam Directory →'}</a>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${relatedHtml}</div>
        </section>
      </article>`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebApplication', name: `${copy.title} — FormWaala`, url: canonical, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Web, Android', inLanguage: isHi ? 'hi-IN' : 'en-IN', description: copy.desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } },
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'FormWaala', item: isHi ? `${SITE_URL}/hi/` : `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: isHi ? 'टूल्स' : 'Tools', item: isHi ? `${SITE_URL}/hi/tools/` : `${SITE_URL}/tools/` },
          { '@type': 'ListItem', position: 3, name: copy.title, item: canonical },
        ] },
        { '@type': 'HowTo', name: `${isHi ? 'कैसे उपयोग करें:' : 'How to use'} ${copy.title}`, step: steps.map((s, i) => ({ '@type': 'HowToStep', name: `Step ${i + 1}`, text: s })) },
        { '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
      ],
    };

    const scripts = `
      <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js" crossorigin="anonymous" defer></script>
      <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js" crossorigin="anonymous" defer></script>
      <script src="/assets/tools.js" defer></script>`;

    writeHtml(rel, layoutShell({
      lang, activeNav: 'tools', title, description: copy.desc, canonical,
      altEn: enUrl, altHi: hiUrl, jsonLd, body, scripts, dataTool: tool.id,
    }));
  }
}

// 4. PRE-RENDERED EXAMS DIRECTORY TABLE (/exams/index.html and /hi/exams/index.html)
for (const lang of ['en', 'hi']) {
  const isHi = lang === 'hi';
  const rel = isHi ? 'hi/exams/index.html' : 'exams/index.html';
  const enUrl = `${SITE_URL}/exams/`;
  const hiUrl = `${SITE_URL}/hi/exams/`;
  const canonical = isHi ? hiUrl : enUrl;
  const title = isHi
    ? `भारतीय परीक्षा डायरेक्टरी — ${EXAM_DIRECTORY.length} आधिकारिक वेबसाइट | FormWaala`
    : `Indian Exam Directory — ${EXAM_DIRECTORY.length} Official Websites | FormWaala`;
  const desc = isHi
    ? 'UPSC, SSC, रेलवे, बैंकिंग, रक्षा, राज्य PSC, इंजीनियरिंग, मेडिकल व बोर्ड परीक्षाओं की आधिकारिक वेबसाइट एक जगह।'
    : 'Complete directory table of 98 major Indian competitive and entrance exams with direct official portals.';

  const catMap = new Map(EXAM_CATEGORIES.map(c => [c.id, isHi ? c.hi : c.en]));
  const chips = EXAM_CATEGORIES.map((c, i) => `<button type="button" data-ecat="${c.id}" aria-pressed="${i === 0}" class="exam-chip px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${i === 0 ? 'bg-brand-500 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'}">${esc(isHi ? c.hi : c.en)}</button>`).join('');

  const rowsHtml = EXAM_DIRECTORY.map(item => {
    const name = isHi ? item.nameHi : item.nameEn;
    const catLabel = catMap.get(item.category) || item.category;
    const hay = `${item.code} ${item.nameEn} ${item.nameHi} ${item.body} ${catLabel}`.toLowerCase();
    return `<tr data-ecat="${item.category}" data-esearch="${esc(hay)}" class="exam-row hover:bg-slate-50 dark:hover:bg-slate-800/70 transition">
      <td class="px-4 py-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">${esc(item.code)}</td>
      <td class="px-4 py-3 text-slate-700 dark:text-slate-300">${esc(name)}</td>
      <td class="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">${esc(item.body)}</td>
      <td class="px-4 py-3 whitespace-nowrap"><span class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">${esc(catLabel)}</span></td>
      <td class="px-4 py-3 whitespace-nowrap"><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" class="text-xs font-bold text-brand-600 dark:text-brand-200 hover:underline">${isHi ? 'आधिकारिक साइट ↗' : 'Official Site ↗'}</a></td>
    </tr>`;
  }).join('');

  const body = `
    <div class="space-y-6">
      <div class="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div class="space-y-1.5 max-w-2xl">
          <nav class="text-xs text-slate-500 dark:text-slate-400"><a href="${isHi ? '/hi/' : '/'}" class="hover:underline">FormWaala</a> / <span class="text-slate-900 dark:text-white font-semibold">${isHi ? 'परीक्षाएं' : 'Exams'}</span></nav>
          <h1 class="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">${isHi ? 'भारतीय परीक्षा डायरेक्टरी' : 'Indian Exam Directory'}</h1>
          <p class="text-sm sm:text-base text-slate-600 dark:text-slate-400">${esc(desc)}</p>
        </div>
        <div class="w-full lg:w-80 shrink-0">
          <label for="exam-search" class="sr-only">${isHi ? 'परीक्षा खोजें' : 'Search exams'}</label>
          <input id="exam-search" type="search" placeholder="${isHi ? 'खोजें: UPSC, SSC, NEET, RRB...' : 'Search: UPSC, SSC, NEET, RRB...'}" class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:border-brand-500 transition" />
        </div>
      </div>

      <div class="flex items-center justify-between gap-3 flex-wrap">
        <div id="exam-chips" class="flex items-center md:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-1" role="group" aria-label="Exam categories">${chips}</div>
        <span id="exam-count" class="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">${isHi ? `${EXAM_DIRECTORY.length} परीक्षाएं` : `Showing ${EXAM_DIRECTORY.length} exams`}</span>
      </div>

      <div class="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto themed-scroll">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400">
            <tr>
              <th class="px-4 py-3 font-bold">${isHi ? 'परीक्षा' : 'Exam'}</th>
              <th class="px-4 py-3 font-bold">${isHi ? 'पूरा नाम' : 'Full Name'}</th>
              <th class="px-4 py-3 font-bold">${isHi ? 'बोर्ड' : 'Body'}</th>
              <th class="px-4 py-3 font-bold">${isHi ? 'श्रेणी' : 'Category'}</th>
              <th class="px-4 py-3 font-bold">${isHi ? 'पोर्टल' : 'Official Link'}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-800">${rowsHtml}</tbody>
        </table>
      </div>
      <div id="exam-empty" class="hidden py-10 text-center text-sm text-slate-500 dark:text-slate-400">${isHi ? 'इस खोज से मेल खाने वाली कोई परीक्षा नहीं मिली।' : 'No exams match this filter.'}</div>
    </div>`;

  writeHtml(rel, layoutShell({
    lang, activeNav: 'exams', title, description: desc, canonical,
    altEn: enUrl, altHi: hiUrl,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', name: title, url: canonical, description: desc, inLanguage: isHi ? 'hi-IN' : 'en-IN' },
        { '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'FormWaala', item: isHi ? `${SITE_URL}/hi/` : `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: isHi ? 'परीक्षाएं' : 'Exams', item: canonical },
        ] },
      ],
    },
    body,
  }));
}

// 5. _redirects (301 legacy /{slug}/ -> /tools/{slug}/ and /hi/{slug}/ -> /hi/tools/{slug}/)
const redirects = [];
for (const tool of FW_TOOLS) {
  redirects.push(`/${tool.id} /tools/${tool.id}/ 301`);
  redirects.push(`/${tool.id}/ /tools/${tool.id}/ 301`);
  redirects.push(`/hi/${tool.id} /hi/tools/${tool.id}/ 301`);
  redirects.push(`/hi/${tool.id}/ /hi/tools/${tool.id}/ 301`);
}
fs.writeFileSync(path.join(ROOT, '_redirects'), redirects.join('\n') + '\n', 'utf8');

console.log(`Built static multi-page hub: 2 homes + 2 tool hubs + ${FW_TOOLS.length * 2} tool pages + 2 exam tables (${EXAM_DIRECTORY.length} exams each) + ${redirects.length} 301 redirects.`);
