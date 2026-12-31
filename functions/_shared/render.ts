import type { JobRecord } from '../../worker/src/types';

export function esc(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function daysLeft(lastDate: string | null): number | null {
  if (!lastDate || !/^\d{4}-\d{2}-\d{2}$/.test(lastDate)) return null;
  const end = new Date(`${lastDate}T23:59:59+05:30`).getTime();
  return Math.ceil((end - Date.now()) / (1000 * 60 * 60 * 24));
}

function pageShell(opts: {
  lang: 'hi' | 'en';
  title: string;
  description: string;
  canonical: string;
  altEn?: string;
  altHi?: string;
  jsonLd?: Record<string, unknown>;
  body: string;
  extraScripts?: string;
}): string {
  const isHi = opts.lang === 'hi';
  return `<!DOCTYPE html>
<html lang="${opts.lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#1A73E8" />
  <title>${esc(opts.title)}</title>
  <meta name="description" content="${esc(opts.description)}" />
  <link rel="canonical" href="${esc(opts.canonical)}" />
  ${opts.altHi ? `<link rel="alternate" hreflang="hi-IN" href="${esc(opts.altHi)}" />` : ''}
  ${opts.altEn ? `<link rel="alternate" hreflang="en-IN" href="${esc(opts.altEn)}" />` : ''}
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="FormWaala" />
  <meta property="og:title" content="${esc(opts.title)}" />
  <meta property="og:description" content="${esc(opts.description)}" />
  <meta property="og:url" content="${esc(opts.canonical)}" />
  <link rel="manifest" href="/manifest.json" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700;800&family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/styles.css" />
  <script>
    try {
      var s = localStorage.getItem('formwala-color-scheme');
      var meta = document.querySelector('meta[name="color-scheme"]');
      var tc = document.querySelector('meta[name="theme-color"]');
      var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (s === 'dark') {
        meta.content = 'dark';
        document.documentElement.classList.add('dark');
        if (tc) tc.content = '#0f172a';
      } else if (s === 'system') {
        meta.content = 'light dark';
        document.documentElement.classList.add(prefersDark ? 'dark' : 'light');
        if (tc) tc.content = prefersDark ? '#0f172a' : '#1A73E8';
      } else {
        meta.content = 'light';
        document.documentElement.classList.add('light');
        if (tc) tc.content = '#1A73E8';
      }
    } catch (e) {}
  </script>
  ${opts.jsonLd ? `<script type="application/ld+json">${JSON.stringify(opts.jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="themed-scroll bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 min-h-screen flex flex-col">
  <header class="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
    <div class="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
      <!-- Brand -->
      <a href="/" class="flex items-center gap-2.5 text-left min-w-0 rounded-xl">
        <span class="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-brand-500 text-white flex items-center justify-center font-extrabold text-sm tracking-tight shadow-sm">FW</span>
        <span class="min-w-0">
          <span class="flex items-center gap-1.5">
            <span class="font-extrabold text-base sm:text-lg tracking-tight leading-none text-slate-900 dark:text-white">FormWaala</span>
          </span>
          <span class="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 whitespace-nowrap truncate">${isHi ? '30 टूल्स • 1 प्लेटफॉर्म • 30 सेकंड' : '30 Tools • 1 Platform • 30 Seconds'}</span>
        </span>
      </a>

      <!-- Desktop Navigation -->
      <nav class="hidden md:flex items-center gap-1" aria-label="Primary navigation">
        <a href="${isHi ? '/hi/' : '/'}" class="px-3.5 py-2 rounded-xl text-sm font-semibold transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap">${isHi ? 'होम' : 'Home'}</a>
        <a href="${isHi ? '/hi/tools/' : '/tools/'}" class="px-3.5 py-2 rounded-xl text-sm font-semibold transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap">${isHi ? 'टूल्स' : 'Tools'}</a>
        <a href="${isHi ? '/hi/jobs' : '/jobs'}" aria-current="page" class="px-3.5 py-2 rounded-xl text-sm font-semibold transition bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200 whitespace-nowrap">${isHi ? 'नौकरियाँ' : 'Jobs'}</a>
        <a href="${isHi ? '/hi/exams/' : '/exams/'}" class="px-3.5 py-2 rounded-xl text-sm font-semibold transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap">${isHi ? 'परीक्षाएं' : 'Exams'}</a>
      </nav>

      <!-- Right Actions: Theme Toggle + Language Switcher + Settings Gear -->
      <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button type="button" id="ssr-theme-toggle" class="theme-toggle-btn w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition" aria-label="Toggle color theme" title="Toggle theme">
          <svg class="theme-icon-moon w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
          <svg class="theme-icon-sun w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
        </button>
        <a href="${isHi ? '/jobs' : '/hi/jobs'}" class="px-2.5 py-2 sm:px-3 min-h-[36px] sm:min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold transition whitespace-nowrap inline-flex items-center" aria-label="Switch language">${isHi ? 'English' : 'हिंदी'}</a>
      </div>
    </div>
  </header>

  <main class="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-6 sm:py-8">
    ${opts.body}
  </main>

  <footer class="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 py-6 px-4 text-xs text-slate-600 dark:text-slate-400 pb-24 md:pb-6">
    <div class="max-w-6xl mx-auto space-y-2 text-center sm:text-left">
      <p><strong>${isHi ? 'अस्वीकरण:' : 'Disclaimer:'}</strong> FormWaala Lite is an independent utility platform and is not affiliated with any government agency. Always verify details on the official government portal. | FormWaala किसी सरकारी संस्था से संबद्ध नहीं है; कृपया आधिकारिक पोर्टल पर विवरण की पुष्टि करें।</p>
      <p>© 2026 FormWaala • <a href="${isHi ? '/hi/' : '/'}" class="hover:underline">Home</a> • <a href="${isHi ? '/hi/tools/' : '/tools/'}" class="hover:underline">Tools</a> • <a href="/jobs" class="hover:underline">Sarkari Jobs (EN)</a> • <a href="/hi/jobs" class="hover:underline">सरकारी नौकरी (HI)</a> • <a href="${isHi ? '/hi/exams/' : '/exams/'}" class="hover:underline">Exams</a> • <a href="/sitemap.xml" class="hover:underline">Sitemap</a></p>
    </div>
  </footer>

  <nav class="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 h-16" aria-label="Mobile navigation">
    <a href="/" class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
      <span>${isHi ? 'होम' : 'Home'}</span>
    </a>
    <a href="${isHi ? '/hi/jobs' : '/jobs'}" aria-current="page" class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-brand-600 dark:text-brand-200">
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
      <span>${isHi ? 'नौकरियाँ' : 'Jobs'}</span>
    </a>
    <a href="${isHi ? '/hi/exams/' : '/exams/'}" class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
      <span>${isHi ? 'परीक्षाएं' : 'Exams'}</span>
    </a>
    <a href="${isHi ? '/hi/tools/' : '/tools/'}" class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
      <span>${isHi ? 'टूल्स' : 'Tools'}</span>
    </a>
  </nav>
  <script>
    (function () {
      var KEY = 'formwala-color-scheme';
      var btn = document.getElementById('ssr-theme-toggle');
      var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
      function apply() {
        var stored = null;
        try { var v = localStorage.getItem(KEY); if (v === 'light' || v === 'dark' || v === 'system') stored = v; } catch (e) {}
        var eff = stored === 'dark' ? 'dark' : stored === 'system' ? (mq && mq.matches ? 'dark' : 'light') : 'light';
        var meta = document.querySelector('meta[name="color-scheme"]');
        var tc = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.content = stored === 'system' ? 'light dark' : eff;
        document.documentElement.classList.toggle('dark', eff === 'dark');
        document.documentElement.classList.toggle('light', eff !== 'dark');
        if (tc) tc.content = eff === 'dark' ? '#0f172a' : '#1A73E8';
        if (btn) btn.setAttribute('aria-pressed', String(eff === 'dark'));
      }
      if (btn) btn.addEventListener('click', function () {
        var cur = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
        var next = cur === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(KEY, next); } catch (e) {}
        apply();
      });
      if (mq && mq.addEventListener) mq.addEventListener('change', apply);
      window.addEventListener('storage', function (e) { if (e.key === KEY) apply(); });
      apply();
    })();
  </script>
  ${opts.extraScripts || ''}
</body>
</html>`;
}

export function renderJobsDirectoryHtml(opts: {
  lang: 'hi' | 'en';
  siteUrl: string;
  jobs: JobRecord[];
  filters: { q: string; category: string; state: string; qualification: string; closingSoon: boolean };
}): string {
  const isHi = opts.lang === 'hi';
  const basePath = isHi ? '/hi/jobs' : '/jobs';
  const title = isHi
    ? 'सरकारी नौकरी 2026 (Sarkari Job Board) — फॉर्म टूल्स सहित | FormWaala'
    : 'Sarkari Job Board 2026 — Latest Govt Jobs with Form Tools | FormWaala';
  const description = isHi
    ? 'नवीनतम SSC, UPSC, रेलवे, बैंक और राज्य सरकारी नौकरियाँ — हर जॉब पेज पर फोटो/सिग्नेचर रिसाइज़र और आयु कैलकुलेटर।'
    : 'Latest SSC, UPSC, Railway, Banking & State Govt Jobs with auto-configured Photo/Signature resizers and Age Eligibility calculator.';

  const categories = [
    ['', isHi ? 'सभी' : 'All'],
    ['central', isHi ? 'केंद्रीय' : 'Central'],
    ['state', isHi ? 'राज्य' : 'State'],
    ['railway', isHi ? 'रेलवे' : 'Railway'],
    ['banking', isHi ? 'बैंकिंग' : 'Banking'],
    ['police', isHi ? 'पुलिस' : 'Police'],
    ['defence', isHi ? 'रक्षा' : 'Defence'],
    ['teaching', isHi ? 'शिक्षण' : 'Teaching'],
  ];

  const cards = opts.jobs.length
    ? opts.jobs
        .map(job => {
          const left = daysLeft(job.last_date);
          const badge =
            left == null
              ? ''
              : left <= 0
                ? `<span class="text-xs font-bold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300">${isHi ? 'समाप्त' : 'Expired'}</span>`
                : left <= 7
                  ? `<span class="text-xs font-bold px-2 py-0.5 rounded-md bg-accent-100 text-accent-700 dark:bg-accent-700/30 dark:text-orange-200 tabular-nums">${isHi ? `${left} दिन शेष` : `${left}d left`}</span>`
                  : `<span class="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">${esc(job.last_date)}</span>`;

          return `<a href="/jobs/${esc(job.slug)}" class="group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-brand-500 hover:shadow-md transition flex flex-col justify-between gap-4">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="text-xs font-bold px-2 py-0.5 rounded-md bg-brand-50 dark:bg-brand-900/40 text-brand-600 dark:text-brand-200">${esc(job.board)}</span>
                ${badge}
              </div>
              <h2 class="font-bold text-base text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-200 leading-snug">${esc(isHi ? job.title_hi : job.title_en)}</h2>
              <p class="text-xs text-slate-600 dark:text-slate-400">
                ${esc(job.qualification)} • ${esc(job.state)}${job.vacancies ? ` • ${esc(job.vacancies)} ${isHi ? 'पद' : 'Posts'}` : ''}
              </p>
            </div>
            <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-brand-600 dark:text-brand-200">
              <span>${isHi ? 'फॉर्म टूल्स तैयार' : 'Form Tools Ready'} →</span>
              <span class="text-slate-500 dark:text-slate-400 font-medium tabular-nums">${job.photo_spec.max_kb}KB / ${job.sign_spec.max_kb}KB</span>
            </div>
          </a>`;
        })
        .join('')
    : `<div class="col-span-full py-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
        ${isHi ? 'अभी कोई सक्रिय नौकरी इस फ़िल्टर से मेल नहीं खाती। कृपया जल्द दोबारा देखें या फ़िल्टर साफ करें।' : 'No active jobs match this filter yet. Check back soon or clear filters.'}
      </div>`;

  const body = `
    <div class="space-y-6">
      <div class="pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div class="space-y-1.5 max-w-2xl">
          <h1 class="font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white">
            ${isHi ? 'सरकारी नौकरी बोर्ड (Sarkari Jobs 2026)' : 'Sarkari Job Board 2026'}
          </h1>
          <p class="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            ${isHi ? 'हर भर्ती पेज पर सटीक फोटो/सिग्नेचर KB रिसाइज़र और आयु पात्रता कैलकुलेटर पहले से सेट।' : 'Every vacancy page comes with pre-set Photo/Signature KB resizers and an Age Eligibility Calculator.'}
          </p>
        </div>
        <form method="get" action="${basePath}" class="w-full lg:w-80 flex gap-2">
          <label for="job-q" class="sr-only">${isHi ? 'नौकरी खोजें' : 'Search jobs'}</label>
          <input id="job-q" name="q" type="search" value="${esc(opts.filters.q)}" placeholder="${isHi ? 'खोजें: SSC, Railway, पुलिस...' : 'Search: SSC, Railway, Bank...'}" class="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <button type="submit" class="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold">${isHi ? 'खोजें' : 'Go'}</button>
        </form>
      </div>

      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        ${categories
          .map(([id, label]) => {
            const active = opts.filters.category === id && !opts.filters.closingSoon;
            const href = id ? `${basePath}?category=${encodeURIComponent(id)}` : basePath;
            return `<a href="${href}" class="px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap ${
              active
                ? 'bg-brand-500 text-white'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
            }">${esc(label)}</a>`;
          })
          .join('')}
        <a href="${basePath}?closingSoon=true" class="px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap ${
          opts.filters.closingSoon
            ? 'bg-accent-500 text-white'
            : 'bg-accent-50 dark:bg-accent-700/30 text-accent-700 dark:text-orange-200'
        }">${isHi ? 'अंतिम 7 दिन' : 'Closing Soon'}</a>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${cards}</div>
    </div>`;

  return pageShell({
    lang: opts.lang,
    title,
    description,
    canonical: `${opts.siteUrl}${basePath}`,
    altEn: `${opts.siteUrl}/jobs`,
    altHi: `${opts.siteUrl}/hi/jobs`,
    body,
  });
}

export function renderJobDetailHtml(opts: {
  job: JobRecord;
  siteUrl: string;
  lang: 'hi' | 'en';
}): string {
  const { job } = opts;
  const isHi = opts.lang === 'hi';
  const titleText = isHi ? job.title_hi : job.title_en;
  const summaryText = isHi ? job.summary_hi : job.summary_en;
  const canonical = `${opts.siteUrl}/jobs/${job.slug}`;
  const isExpired = job.status === 'expired';
  const left = daysLeft(job.last_date);

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title_en,
    description: job.summary_en,
    datePosted: job.start_date || job.created_at.slice(0, 10),
    validThrough: job.last_date || undefined,
    employmentType: 'FULL_TIME',
    hiringOrganization: {
      '@type': 'Organization',
      name: job.board,
      sameAs: job.official_apply_url || undefined,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressRegion: job.state,
        addressCountry: 'IN',
      },
    },
    qualifications: job.qualification,
    directApply: Boolean(job.official_apply_url),
  };

  const embeddedConfig = JSON.stringify({
    photoMaxKb: job.photo_spec.max_kb,
    signMaxKb: job.sign_spec.max_kb,
    ageMin: job.age_min,
    ageMax: job.age_max,
    ageCutoffDate: job.age_cutoff_date,
    slug: job.slug,
  }).replace(/</g, '\\u003c');

  const body = `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <a href="${isHi ? '/hi/jobs' : '/jobs'}" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm font-semibold">← ${isHi ? 'सभी सरकारी नौकरियाँ' : 'All Sarkari Jobs'}</a>
        <div class="flex items-center gap-2">
          ${isExpired
            ? `<span class="px-3 py-1 rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 text-xs font-bold">${isHi ? 'आवेदन समाप्त (Expired)' : 'Expired'}</span>`
            : left != null && left >= 0
              ? `<span class="px-3 py-1 rounded-lg bg-accent-100 dark:bg-accent-700/30 text-accent-700 dark:text-orange-200 text-xs font-bold tabular-nums">${isHi ? `${left} दिन शेष` : `${left} days left`}</span>`
              : ''}
          <a href="${isHi ? `/jobs/${esc(job.slug)}?lang=en` : `/jobs/${esc(job.slug)}?lang=hi`}" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold">${isHi ? 'English' : 'हिंदी'}</a>
        </div>
      </div>

      <section class="space-y-3 pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 class="font-display text-2xl sm:text-3xl font-extrabold leading-tight text-slate-900 dark:text-white">${esc(titleText)}</h1>
        <p class="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-[70ch]">${esc(summaryText)}</p>
        <div class="flex flex-wrap gap-2.5 pt-2">
          ${job.official_apply_url ? `<a href="${esc(job.official_apply_url)}" target="_blank" rel="noopener noreferrer nofollow" class="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold">${isHi ? 'आधिकारिक आवेदन करें' : 'Apply Online (Official)'} ↗</a>` : ''}
          ${job.official_pdf_url ? `<a href="${esc(job.official_pdf_url)}" target="_blank" rel="noopener noreferrer nofollow" class="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-900 dark:text-white text-sm font-bold">${isHi ? 'आधिकारिक नोटिफिकेशन PDF' : 'Official Notification PDF'} ↗</a>` : ''}
          <a href="#form-tools" class="px-5 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-bold">${isHi ? 'फोटो और सिग्नेचर तैयार करें (30s)' : 'Prepare Photo & Sign (30s)'}</a>
        </div>
      </section>

      <section class="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
        <table class="w-full text-sm">
          <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
            <tr><th class="text-left p-3.5 bg-slate-50 dark:bg-slate-900 w-44 font-semibold">${isHi ? 'भर्ती बोर्ड' : 'Board'}</th><td class="p-3.5">${esc(job.board)}</td></tr>
            <tr><th class="text-left p-3.5 bg-slate-50 dark:bg-slate-900 font-semibold">${isHi ? 'कुल पद' : 'Vacancies'}</th><td class="p-3.5 tabular-nums">${esc(job.vacancies || (isHi ? 'नोटिफिकेशन देखें' : 'See notification'))}</td></tr>
            <tr><th class="text-left p-3.5 bg-slate-50 dark:bg-slate-900 font-semibold">${isHi ? 'योग्यता' : 'Qualification'}</th><td class="p-3.5">${esc(job.qualification)}</td></tr>
            <tr><th class="text-left p-3.5 bg-slate-50 dark:bg-slate-900 font-semibold">${isHi ? 'आवेदन शुल्क' : 'Application Fee'}</th><td class="p-3.5">${esc((isHi ? job.application_fee_hi : job.application_fee_en) || (isHi ? 'नोटिफिकेशन देखें' : 'See notification'))}</td></tr>
            <tr><th class="text-left p-3.5 bg-slate-50 dark:bg-slate-900 font-semibold">${isHi ? 'महत्वपूर्ण तिथियाँ' : 'Key Dates'}</th><td class="p-3.5 tabular-nums">${isHi ? 'शुरू' : 'Start'}: ${esc(job.start_date || '--')} • ${isHi ? 'अंतिम' : 'Last'}: <strong>${esc(job.last_date || '--')}</strong></td></tr>
            <tr><th class="text-left p-3.5 bg-slate-50 dark:bg-slate-900 font-semibold">${isHi ? 'आयु सीमा' : 'Age Limit'}</th><td class="p-3.5 tabular-nums">${esc(job.age_min ?? '--')} – ${esc(job.age_max ?? '--')} ${isHi ? 'वर्ष' : 'yrs'}${job.age_cutoff_date ? ` (${isHi ? 'कटऑफ' : 'as on'} ${esc(job.age_cutoff_date)})` : ''}</td></tr>
            <tr><th class="text-left p-3.5 bg-slate-50 dark:bg-slate-900 font-semibold">${isHi ? 'फोटो / सिग्नेचर नियम' : 'Photo / Sign Limit'}</th><td class="p-3.5 tabular-nums">Photo ≤ <strong>${job.photo_spec.max_kb} KB</strong> • Sign ≤ <strong>${job.sign_spec.max_kb} KB</strong></td></tr>
          </tbody>
        </table>
      </section>

      <section id="form-tools" class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div class="space-y-1">
          <h2 class="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">${isHi ? 'इस परीक्षा के लिए ऑटो-सेट FormWaala टूल्स' : 'Auto-Configured FormWaala Tools for This Exam'}</h2>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400">${isHi ? '100% आपके ब्राउज़र में — कोई फाइल सर्वर पर अपलोड नहीं होती।' : '100% on-device in your browser — your files are never uploaded.'}</p>
        </div>
        <div class="flex flex-wrap gap-2" role="tablist" aria-label="Embedded form tools">
          <button type="button" role="tab" aria-selected="true" data-jtab="photo" class="fw-jtab px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-brand-500 text-white">${isHi ? `फोटो रिसाइज़र (${job.photo_spec.max_kb}KB)` : `Photo Resizer (${job.photo_spec.max_kb}KB)`}</button>
          <button type="button" role="tab" aria-selected="false" data-jtab="sign" class="fw-jtab px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">${isHi ? `हस्ताक्षर रिसाइज़र (${job.sign_spec.max_kb}KB)` : `Sign Resizer (${job.sign_spec.max_kb}KB)`}</button>
          <button type="button" role="tab" aria-selected="false" data-jtab="age" class="fw-jtab px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">${isHi ? 'आयु पात्रता कैलकुलेटर' : 'Age Calculator'}</button>
        </div>
        <div id="fw-job-tool-root" data-config="${esc(embeddedConfig)}" class="bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5"></div>
      </section>

      <section class="space-y-2 pt-2">
        <h2 class="font-display text-lg font-bold text-slate-900 dark:text-white">${isHi ? 'अक्सर पूछे जाने वाले सवाल (FAQ)' : 'Frequently Asked Questions'}</h2>
        <div class="divide-y divide-slate-200 dark:divide-slate-800">
          <details class="py-3"><summary class="cursor-pointer font-semibold text-sm">${isHi ? 'आवेदन की अंतिम तिथि क्या है?' : 'What is the last date to apply?'}</summary><p class="mt-1.5 text-sm text-slate-600 dark:text-slate-400">${esc(job.last_date || (isHi ? 'कृपया आधिकारिक नोटिफिकेशन देखें।' : 'Please check the official notification PDF.'))}</p></details>
          <details class="py-3"><summary class="cursor-pointer font-semibold text-sm">${isHi ? 'आवश्यक योग्यता क्या है?' : 'Who is eligible to apply?'}</summary><p class="mt-1.5 text-sm text-slate-600 dark:text-slate-400">${esc(job.qualification)} (${esc(job.state)}).</p></details>
          <details class="py-3"><summary class="cursor-pointer font-semibold text-sm">${isHi ? 'फोटो और सिग्नेचर का साइज कितना होना चाहिए?' : 'What are the photo and signature size limits?'}</summary><p class="mt-1.5 text-sm text-slate-600 dark:text-slate-400">Photo ≤ ${job.photo_spec.max_kb} KB, Signature ≤ ${job.sign_spec.max_kb} KB. ${esc(isHi ? job.photo_spec.notes_hi : job.photo_spec.notes_en)}</p></details>
          <details class="py-3"><summary class="cursor-pointer font-semibold text-sm">${isHi ? 'ऑनलाइन आवेदन कैसे करें?' : 'How do I apply online?'}</summary><p class="mt-1.5 text-sm text-slate-600 dark:text-slate-400">${isHi ? 'ऊपर दिए गए आधिकारिक लिंक से पोर्टल खोलें, फॉर्म भरने से पहले नीचे दिए गए टूल्स से फोटो/सिग्नेचर तैयार करें।' : 'Open the official portal link above and verify every rule; prepare your resized photo and signature using the built-in tools on this page.'}</p></details>
        </div>
      </section>

      <section class="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span class="text-slate-600 dark:text-slate-400">${isHi ? 'अन्य उपयोगी परीक्षा टूल्स:' : 'More free exam tools:'}</span>
        <div class="flex flex-wrap gap-2">
          <a href="/passport-photo-maker/" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-brand-50">Passport Sheet</a>
          <a href="/pdf-compressor/" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-brand-50">PDF Compressor</a>
          <a href="/pdf-merge/" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-brand-50">PDF Merge</a>
          <a href="/resume-maker/" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-brand-50">Resume Maker</a>
        </div>
      </section>
    </div>`;

  return pageShell({
    lang: opts.lang,
    title: `${titleText} — ${job.board} | FormWaala`,
    description: `${summaryText} Photo ≤ ${job.photo_spec.max_kb}KB, Sign ≤ ${job.sign_spec.max_kb}KB.`,
    canonical,
    jsonLd,
    body,
    extraScripts: '<script src="/assets/jobs-tools.js" defer></script>',
  });
}
