/* FormWaala — Core App Controller, Routing, Recents, Monetization & Admin */

const FW_STORAGE_KEY = 'formwala-state-v1';
const FW_LANG_CHOSEN_KEY = 'formwala-lang-chosen';

const fwState = {
  lang: 'en',
  view: 'home',
  category: 'all',
  search: '',
  activeToolId: null,
  plan: 'free', // 'free' | 'pass' | 'pro'
  bannerEnabled: true,
  downloadCount: 0,
  rewardUnlockedOnce: false,
  enabledTools: {},
  usage: {},
  recents: [],
  feedback: [
    { time: 'Today', msg: 'Please add SSC GD 20KB signature preset (Added!).' },
    { time: 'Yesterday', msg: 'Hindi UI is super easy for my parents.' }
  ]
};

// Initialize defaults for all 30 tools
FW_TOOLS.forEach((t, i) => {
  fwState.enabledTools[t.id] = true;
  fwState.usage[t.id] = (i % 5 + 1) * 3;
});

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(FW_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.lang === 'hi' || saved.lang === 'en') fwState.lang = saved.lang;
    if (['free', 'pass', 'pro'].includes(saved.plan)) fwState.plan = saved.plan;
    if (typeof saved.bannerEnabled === 'boolean') fwState.bannerEnabled = saved.bannerEnabled;
    if (typeof saved.downloadCount === 'number') fwState.downloadCount = saved.downloadCount;
    if (saved.enabledTools) Object.assign(fwState.enabledTools, saved.enabledTools);
    if (saved.usage) Object.assign(fwState.usage, saved.usage);
    if (Array.isArray(saved.recents)) fwState.recents = saved.recents.slice(0, 20);
    if (Array.isArray(saved.feedback)) fwState.feedback = saved.feedback;
  } catch (e) {}
}

function savePersistedState() {
  try {
    localStorage.setItem(FW_STORAGE_KEY, JSON.stringify({
      lang: fwState.lang,
      plan: fwState.plan,
      bannerEnabled: fwState.bannerEnabled,
      downloadCount: fwState.downloadCount,
      enabledTools: fwState.enabledTools,
      usage: fwState.usage,
      recents: fwState.recents.slice(0, 20),
      feedback: fwState.feedback
    }));
  } catch (e) {}
}

function isPaidUser() {
  return fwState.plan === 'pro' || fwState.plan === 'pass';
}

function canExportClean() {
  return isPaidUser() || fwState.rewardUnlockedOnce;
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(window._fwToastTimer);
  window._fwToastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '--';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function recordExport(toolId, fileName, sizeBytes) {
  fwState.usage[toolId] = (fwState.usage[toolId] || 0) + 1;
  fwState.downloadCount = (fwState.downloadCount || 0) + 1;
  fwState.rewardUnlockedOnce = false;
  const tool = FW_TOOLS.find(t => t.id === toolId);
  fwState.recents.unshift({
    toolId,
    toolName: tool ? tool[fwState.lang].title : toolId,
    fileName,
    sizeBytes: sizeBytes || 0,
    time: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  });
  fwState.recents = fwState.recents.slice(0, 20);
  savePersistedState();
  renderRecents();
  if (!isPaidUser() && fwState.downloadCount % 3 === 0) {
    showToast(fwState.lang === 'hi'
      ? 'डाउनलोड पूरा! (डेमो: हर 3रे डाउनलोड पर इंटरस्टिशियल एड स्लॉट)'
      : 'Downloaded! (Demo: interstitial ad slot every 3rd download)');
  }
}

function triggerDownloadBlob(blob, fileName, toolId) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  recordExport(toolId, fileName, blob.size);
  showToast((fwState.lang === 'hi' ? 'डाउनलोड हो गया: ' : 'Downloaded: ') + fileName);
}

function triggerDownloadDataUrl(dataUrl, fileName, toolId) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  a.click();
  const estBytes = Math.round((dataUrl.length * 3) / 4);
  recordExport(toolId, fileName, estBytes);
  showToast((fwState.lang === 'hi' ? 'डाउनलोड हो गया: ' : 'Downloaded: ') + fileName);
}

function bindDropzone(elId, onFiles) {
  const el = document.getElementById(elId);
  if (!el) return;
  ['dragenter', 'dragover'].forEach(evt => {
    el.addEventListener(evt, e => { e.preventDefault(); el.classList.add('dropzone-active'); });
  });
  ['dragleave', 'drop'].forEach(evt => {
    el.addEventListener(evt, e => { e.preventDefault(); el.classList.remove('dropzone-active'); });
  });
  el.addEventListener('drop', e => {
    if (e.dataTransfer?.files?.length) onFiles(e.dataTransfer.files);
  });
}

/* =========================================================================
   THEME & LANGUAGE
   ========================================================================= */
const FW_THEME_KEY = 'formwala-color-scheme';
const _fwDarkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

function getStoredColorScheme() {
  try {
    const v = localStorage.getItem(FW_THEME_KEY);
    return (v === 'light' || v === 'dark' || v === 'system') ? v : null;
  } catch (e) {
    return null;
  }
}

function getEffectiveColorScheme() {
  const stored = getStoredColorScheme();
  if (stored === 'dark') return 'dark';
  if (stored === 'system') return (_fwDarkMQ && _fwDarkMQ.matches) ? 'dark' : 'light';
  return 'light';
}

function applyResolvedColorScheme() {
  const stored = getStoredColorScheme() || 'light';
  const effective = getEffectiveColorScheme();
  const meta = document.querySelector('meta[name="color-scheme"]');
  const tc = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = stored === 'system' ? 'light dark' : effective;
  document.documentElement.classList.toggle('dark', effective === 'dark');
  document.documentElement.classList.toggle('light', effective !== 'dark');
  if (tc) tc.content = effective === 'dark' ? '#0f172a' : '#1A73E8';

  const isHi = fwState.lang === 'hi';
  const nextLabel = effective === 'dark'
    ? (isHi ? 'लाइट थीम पर बदलें' : 'Switch to light theme')
    : (isHi ? 'डार्क थीम पर बदलें' : 'Switch to dark theme');
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) {
    btn.setAttribute('aria-label', nextLabel);
    btn.setAttribute('title', nextLabel);
    btn.setAttribute('aria-pressed', String(effective === 'dark'));
  }
  const sr = document.getElementById('theme-toggle-sr');
  if (sr) sr.textContent = nextLabel;

  document.querySelectorAll('.theme-opt-btn').forEach(el => {
    const opt = el.getAttribute('data-theme-opt');
    const isActive = opt === stored;
    el.setAttribute('aria-pressed', String(isActive));
    el.className = isActive
      ? 'theme-opt-btn px-3 py-1.5 rounded-lg text-xs font-bold transition bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-200 shadow-sm'
      : 'theme-opt-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';
  });
}

function setColorScheme(scheme) {
  try {
    if (scheme === 'light' || scheme === 'dark' || scheme === 'system') {
      localStorage.setItem(FW_THEME_KEY, scheme);
    } else {
      localStorage.removeItem(FW_THEME_KEY);
    }
  } catch (e) {}
  applyResolvedColorScheme();
  const isHi = fwState.lang === 'hi';
  if (scheme === 'dark') showToast(isHi ? 'डार्क थीम सक्रिय' : 'Dark theme enabled');
  else if (scheme === 'system') showToast(isHi ? 'सिस्टम थीम सक्रिय' : 'Following system theme');
  else showToast(isHi ? 'लाइट थीम सक्रिय' : 'Light theme enabled');
}

function toggleColorScheme() {
  const current = getEffectiveColorScheme();
  const target = current === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(FW_THEME_KEY, target); } catch (e) {}
  applyResolvedColorScheme();
  const isHi = fwState.lang === 'hi';
  showToast(target === 'dark'
    ? (isHi ? 'डार्क थीम सक्रिय' : 'Dark theme enabled')
    : (isHi ? 'लाइट थीम सक्रिय' : 'Light theme enabled'));
}

if (_fwDarkMQ && _fwDarkMQ.addEventListener) {
  _fwDarkMQ.addEventListener('change', () => {
    if (getStoredColorScheme() === 'system') applyResolvedColorScheme();
  });
}
window.addEventListener('storage', e => {
  if (e.key === FW_THEME_KEY) applyResolvedColorScheme();
});

function toggleLanguage() {
  fwState.lang = fwState.lang === 'hi' ? 'en' : 'hi';
  document.documentElement.lang = fwState.lang;
  try { localStorage.setItem(FW_LANG_CHOSEN_KEY, '1'); } catch (e) {}
  savePersistedState();
  applyI18N();
  if (fwState.view === 'tool' && fwState.activeToolId) {
    renderToolHeaderAndSeo(fwState.activeToolId);
  }
  showToast(fwState.lang === 'hi' ? 'भाषा हिंदी में बदल गई' : 'Switched to English');
}

function selectLaunchLanguage(lang) {
  const next = lang === 'en' ? 'en' : 'hi';
  fwState.lang = next;
  document.documentElement.lang = next;
  try { localStorage.setItem(FW_LANG_CHOSEN_KEY, '1'); } catch (e) {}
  savePersistedState();
  applyI18N();
  if (fwState.view === 'tool' && fwState.activeToolId) {
    renderToolHeaderAndSeo(fwState.activeToolId);
  }
  document.getElementById('lang-dialog')?.close();
  showToast(next === 'hi' ? 'भाषा हिंदी में सेट हो गई' : 'Language set to English');
}

function maybeShowLanguagePopup() {
  try {
    if (localStorage.getItem(FW_LANG_CHOSEN_KEY) === '1') return;
  } catch (e) {
    return;
  }
  const dlg = document.getElementById('lang-dialog');
  if (!dlg || dlg.open) return;
  dlg.addEventListener('close', () => {
    try { localStorage.setItem(FW_LANG_CHOSEN_KEY, '1'); } catch (e) {}
  }, { once: true });
  dlg.showModal();
}

function applyI18N() {
  const d = FW_I18N[fwState.lang];
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  set('announcement-text', d.announcement);
  set('brand-tagline', d.tagline);
  set('hero-title', d.heroTitle);
  set('hero-subtitle', d.heroSubtitle);
  const search = document.getElementById('tool-search');
  if (search) search.placeholder = d.searchPlaceholder;

  set('trust-1-t', d.trust1t); set('trust-1-d', d.trust1d);
  set('trust-2-t', d.trust2t); set('trust-2-d', d.trust2d);
  set('trust-3-t', d.trust3t); set('trust-3-d', d.trust3d);

  set('back-to-home-label', d.backHome);

  set('recents-title', d.recentsTitle);
  set('recents-subtitle', d.recentsSubtitle);
  set('clear-recents-btn', d.clearRecents);

  set('premium-title', d.premiumTitle);
  set('premium-subtitle', d.premiumSubtitle);
  set('btn-activate-pass', d.activatePass);
  set('btn-activate-pro', d.activatePro);

  set('settings-title', d.settingsTitle);
  set('settings-subtitle', d.settingsSubtitle);
  set('set-lang-btn', d.switchLangBtn);
  set('lang-toggle-btn', fwState.lang === 'hi' ? 'English' : 'हिंदी');
  const isHi = fwState.lang === 'hi';
  set('set-lang-label', isHi ? 'भाषा (Language)' : 'Language / भाषा');
  set('set-lang-sub', isHi ? 'अंग्रेज़ी डिफ़ॉल्ट, कभी भी बदलें' : 'English default, switch anytime');
  set('set-theme-label', isHi ? 'थीम (Theme)' : 'Theme / थीम');
  set('set-theme-sub', isHi ? 'लाइट (डिफ़ॉल्ट), डार्क या सिस्टम चुनें' : 'Light (default), Dark, or System');
  set('set-recents-label', isHi ? 'रीसेंट फाइल हिस्ट्री' : 'Recent Files History');
  set('set-recents-sub', isHi ? 'केवल आपके डिवाइस में सेव (अंतिम 20 एक्सपोर्ट)' : 'Stored only on your device (last 20 exports)');
  set('set-clear-btn', isHi ? 'साफ करें' : 'Clear');
  set('set-admin-label', isHi ? 'एडमिन पैनल (डेमो)' : 'Admin Panel (Demo)');
  set('set-admin-sub', isHi ? 'एनालिटिक्स, टूल स्विच, एड्स और पुश नोटिफिकेशन' : 'Analytics, tool switches, ads, push notifications');
  set('set-admin-btn', isHi ? 'एडमिन खोलें' : 'Open Admin');
  set('set-fb-title', isHi ? 'सुझाव भेजें / Send Feedback' : 'Send Feedback / सुझाव भेजें');
  set('set-fb-btn', isHi ? 'सुझाव भेजें' : 'Submit Feedback');
  document.querySelectorAll('.theme-opt-btn').forEach(el => {
    const opt = el.getAttribute('data-theme-opt');
    if (opt === 'light') el.textContent = isHi ? 'लाइट' : 'Light';
    else if (opt === 'dark') el.textContent = isHi ? 'डार्क' : 'Dark';
    else if (opt === 'system') el.textContent = isHi ? 'सिस्टम' : 'System';
  });
  const fbInput = document.getElementById('feedback-input');
  if (fbInput) fbInput.placeholder = isHi ? 'अगला कौन सा टूल बेहतर करें?' : 'Which tool should we improve next?';
  applyResolvedColorScheme();

  // Plan label & badges (guarded since Pro header CTA was removed)
  const proBadge = document.getElementById('pro-header-badge');
  const proLabel = document.getElementById('pro-cta-label');
  const proShort = document.getElementById('pro-cta-short');
  const planText = document.getElementById('current-plan-label');
  const resetBtn = document.getElementById('btn-reset-free');
  if (fwState.plan === 'pro') {
    if (proBadge) { proBadge.classList.remove('hidden'); proBadge.textContent = 'PRO'; }
    if (proLabel) proLabel.textContent = d.proActive;
    if (proShort) proShort.textContent = isHi ? 'प्रो' : 'Pro';
    if (planText) planText.textContent = 'Annual Pro (₹299/yr)';
    if (resetBtn) resetBtn.classList.remove('hidden');
  } else if (fwState.plan === 'pass') {
    if (proBadge) { proBadge.classList.remove('hidden'); proBadge.textContent = 'PASS'; }
    if (proLabel) proLabel.textContent = d.passActive;
    if (proShort) proShort.textContent = isHi ? 'पास' : 'Pass';
    if (planText) planText.textContent = 'Exam Pass (7 Days)';
    if (resetBtn) resetBtn.classList.remove('hidden');
  } else {
    if (proBadge) proBadge.classList.add('hidden');
    if (proLabel) proLabel.textContent = d.proBtn;
    if (proShort) proShort.textContent = isHi ? 'प्रो' : 'Pro';
    if (planText) planText.textContent = 'Free';
    if (resetBtn) resetBtn.classList.add('hidden');
  }

  // Benefits lists
  const checkIcon = '<svg class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  document.getElementById('pass-benefits').innerHTML = d.passBenefits.map(b => `<li class="flex items-start gap-2">${checkIcon}<span>${fwEscape(b)}</span></li>`).join('');
  document.getElementById('pro-benefits').innerHTML = d.proBenefits.map(b => `<li class="flex items-start gap-2">${checkIcon}<span>${fwEscape(b)}</span></li>`).join('');

  // Nav buttons
  const navLabels = { home: d.navHome, recents: d.navRecents, premium: d.navPremium, settings: d.navSettings };
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const key = btn.getAttribute('data-nav');
    btn.textContent = navLabels[key];
    const active = fwState.view === key || (fwState.view === 'tool' && key === 'home');
    btn.setAttribute('aria-current', active ? 'page' : 'false');
    btn.className = active
      ? 'nav-btn px-3.5 py-2 rounded-xl text-sm font-semibold transition bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200'
      : 'nav-btn px-3.5 py-2 rounded-xl text-sm font-semibold transition text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800';
  });
  document.querySelectorAll('.mnav-btn').forEach(btn => {
    const key = btn.getAttribute('data-nav');
    const lbl = btn.querySelector(`[data-mnav="${key}"]`);
    if (lbl) lbl.textContent = navLabels[key];
    const active = fwState.view === key || (fwState.view === 'tool' && key === 'home');
    btn.setAttribute('aria-current', active ? 'page' : 'false');
    btn.className = active
      ? 'mnav-btn flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-brand-600 dark:text-brand-200'
      : 'mnav-btn flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400';
  });

  const gearBtn = document.getElementById('settings-gear-btn');
  if (gearBtn) {
    const active = fwState.view === 'settings';
    const lbl = isHi ? 'सेटिंग्स' : 'Settings';
    gearBtn.setAttribute('aria-label', lbl);
    gearBtn.setAttribute('title', lbl);
    gearBtn.setAttribute('aria-current', active ? 'page' : 'false');
    gearBtn.className = active
      ? 'w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200 flex items-center justify-center transition'
      : 'w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition';
  }
  renderCategoryTabs();
  renderToolsGrid();
  renderRecents();
  updateAdVisibility();
}

/* =========================================================================
   NAVIGATION, CLEAN STATIC URLS & HASH ROUTING
   ========================================================================= */
function isCleanHttpRouting() {
  return location.protocol === 'http:' || location.protocol === 'https:';
}

function getToolHref(toolId) {
  return isCleanHttpRouting() ? `/${toolId}/` : `#tool/${toolId}`;
}

function openToolLink(e, toolId) {
  if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1)) return true;
  if (e) e.preventDefault();
  navigate('tool', toolId);
  return false;
}

function fwScrollTop() {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
}

function openCatLink(e, cat) {
  if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1)) return true;
  if (e) e.preventDefault();
  fwState.category = cat;
  fwState.view = 'home';
  fwState.activeToolId = null;
  if (isCleanHttpRouting()) {
    try { history.pushState({}, '', `/?cat=${encodeURIComponent(cat)}`); } catch (err) {}
  } else {
    location.hash = 'home';
  }
  renderActiveView();
  fwScrollTop();
  return false;
}

function navigate(target, toolId) {
  if (target === 'tool' && toolId) {
    fwState.view = 'tool';
    fwState.activeToolId = toolId;
    if (isCleanHttpRouting()) {
      try { history.pushState({}, '', `/${toolId}/`); } catch (err) { location.hash = 'tool/' + toolId; }
    } else {
      location.hash = 'tool/' + toolId;
    }
  } else {
    fwState.view = target;
    fwState.activeToolId = null;
    if (isCleanHttpRouting()) {
      const nextUrl = target === 'home' ? '/' : `/#${target}`;
      try { history.pushState({}, '', nextUrl); } catch (err) { location.hash = target; }
    } else {
      location.hash = target;
    }
  }
  renderActiveView();
  fwScrollTop();
}

function renderActiveView() {
  ['home', 'tool', 'recents', 'premium', 'settings'].forEach(v => {
    const el = document.getElementById('view-' + v);
    if (el) el.classList.toggle('hidden', v !== fwState.view);
  });
  applyI18N();
  if (fwState.view === 'tool' && fwState.activeToolId) {
    renderToolHeaderAndSeo(fwState.activeToolId);
    if (typeof window.mountTool === 'function') {
      window.mountTool(fwState.activeToolId);
    }
  }
}

function handleHashRoute() {
  // Check hash first for in-app sections
  const hash = (location.hash || '').replace(/^#/, '');
  if (hash.startsWith('tool/')) {
    const slug = hash.slice(5);
    if (FW_TOOLS.some(t => t.id === slug)) {
      fwState.view = 'tool';
      fwState.activeToolId = slug;
      renderActiveView();
      return;
    }
  }
  if (['recents', 'premium', 'settings'].includes(hash)) {
    fwState.view = hash;
    fwState.activeToolId = null;
    renderActiveView();
    return;
  }

  // Check ?cat= query param for tool category filtering (keeps /jobs for Sarkari Job Board)
  const catParam = new URLSearchParams(location.search || '').get('cat') || '';

  // Check clean pathname or pre-rendered data attributes
  const rawPath = (location.pathname || '/').replace(/^\/+|\/+$/g, '');
  const isHiPrefix = rawPath.startsWith('hi/');
  const pathSlug = isHiPrefix ? rawPath.slice(3) : rawPath;
  const initTool = document.body?.dataset?.initialTool || '';
  const initCat = document.body?.dataset?.initialCategory || '';
  const initLang = document.body?.dataset?.initialLang || (isHiPrefix ? 'hi' : '');

  if (initLang === 'hi' || initLang === 'en') {
    fwState.lang = initLang;
    document.documentElement.lang = initLang;
  }

  if (pathSlug && FW_TOOLS.some(t => t.id === pathSlug)) {
    fwState.view = 'tool';
    fwState.activeToolId = pathSlug;
  } else if (['jobs', 'students', 'shopkeepers'].includes(catParam)) {
    fwState.view = 'home';
    fwState.activeToolId = null;
    fwState.category = catParam;
  } else if (['students', 'shopkeepers'].includes(pathSlug)) {
    fwState.view = 'home';
    fwState.activeToolId = null;
    fwState.category = pathSlug;
  } else if (initTool && FW_TOOLS.some(t => t.id === initTool)) {
    fwState.view = 'tool';
    fwState.activeToolId = initTool;
  } else if (!pathSlug && ['jobs', 'students', 'shopkeepers'].includes(initCat)) {
    fwState.view = 'home';
    fwState.activeToolId = null;
    fwState.category = initCat;
  } else {
    fwState.view = 'home';
    fwState.activeToolId = null;
  }
  renderActiveView();
}

/* =========================================================================
   HOME: CATEGORY TABS, SEARCH & 30-TOOL GRID
   ========================================================================= */
function setCategory(cat) {
  fwState.category = cat;
  renderCategoryTabs();
  renderToolsGrid();
}

function onSearchInput(val) {
  fwState.search = val.trim().toLowerCase();
  renderToolsGrid();
}

function renderCategoryTabs() {
  const d = FW_I18N[fwState.lang];
  const tabs = [
    { id: 'all', label: d.catAll },
    { id: 'jobs', label: d.catJobs },
    { id: 'students', label: d.catStudents },
    { id: 'shopkeepers', label: d.catShopkeepers }
  ];
  const wrap = document.getElementById('category-tabs');
  if (!wrap) return;
  wrap.innerHTML = tabs.map(tab => {
    const active = fwState.category === tab.id;
    return `<button type="button" role="tab" aria-selected="${active}" tabindex="${active ? '0' : '-1'}" data-cat="${tab.id}" onclick="setCategory('${tab.id}')" class="px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
      active
        ? 'bg-brand-500 text-white shadow-sm'
        : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
    }">${fwEscape(tab.label)}</button>`;
  }).join('');

  wrap.onkeydown = e => {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const buttons = Array.from(wrap.querySelectorAll('[role="tab"]'));
    const idx = Math.max(0, buttons.findIndex(b => b.getAttribute('aria-selected') === 'true'));
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % buttons.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + buttons.length) % buttons.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = buttons.length - 1;
    const target = buttons[next];
    if (target) {
      setCategory(target.dataset.cat);
      wrap.querySelector(`[data-cat="${target.dataset.cat}"]`)?.focus();
    }
  };
}

function renderToolsGrid() {
  const grid = document.getElementById('tools-grid');
  if (!grid) return;
  const q = fwState.search;
  const filtered = FW_TOOLS.filter(t => {
    if (!fwState.enabledTools[t.id]) return false;
    if (fwState.category !== 'all' && t.cat !== fwState.category) return false;
    if (!q) return true;
    const hay = `${t.en.title} ${t.en.desc} ${t.hi.title} ${t.hi.desc} ${t.kw}`.toLowerCase();
    return hay.includes(q);
  });

  const countEl = document.getElementById('visible-count');
  if (countEl) {
    countEl.textContent = fwState.lang === 'hi'
      ? `${filtered.length} टूल्स उपलब्ध`
      : `${filtered.length} tools shown`;
  }

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full py-12 text-center text-sm text-slate-500 dark:text-slate-400 border-y border-dashed border-slate-200 dark:border-slate-800">${fwEscape(FW_I18N[fwState.lang].noResults)}</div>`;
    return;
  }

  const openLbl = FW_I18N[fwState.lang].openTool;
  grid.innerHTML = filtered.map(tool => `
    <a href="${getToolHref(tool.id)}" onclick="return openToolLink(event,'${tool.id}')" class="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-brand-500 dark:hover:border-brand-500 hover:shadow-md transition flex flex-col justify-between gap-4">
      <div class="w-full">
        <div class="flex items-start justify-between gap-3 mb-3">
          <span class="w-10 h-10 rounded-xl ${FW_CAT_COLORS[tool.cat]} flex items-center justify-center shrink-0">
            ${fwSvg(FW_ICON_PATHS[tool.icon] || FW_ICON_PATHS.doc, 'w-5 h-5')}
          </span>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 tabular-nums">30s</span>
        </div>
        <h2 class="font-bold text-[15px] text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-200 leading-snug">${fwEscape(tool[fwState.lang].title)}</h2>
        <p class="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">${fwEscape(tool[fwState.lang].desc)}</p>
      </div>
      <div class="w-full pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-brand-600 dark:text-brand-200">
        <span class="inline-flex items-center gap-1">${fwEscape(openLbl)} ${fwSvg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 'w-3.5 h-3.5 group-hover:translate-x-0.5 transition')}</span>
        <span class="text-[11px] font-medium text-slate-400 tabular-nums">${fwState.usage[tool.id] || 0} uses</span>
      </div>
    </a>
  `).join('');
}

/* =========================================================================
   TOOL HEADER, AFFILIATE SLOT & DYNAMIC SEO GUIDE/FAQ
   ========================================================================= */
function renderToolHeaderAndSeo(toolId) {
  const tool = FW_TOOLS.find(t => t.id === toolId);
  if (!tool) return;
  const d = FW_I18N[fwState.lang];
  document.getElementById('active-tool-title').textContent = tool[fwState.lang].title;
  document.getElementById('active-tool-desc').textContent = tool[fwState.lang].desc;
  document.getElementById('active-tool-url').textContent = `${location.host || 'formwaala.pages.dev'}/${tool.id}/`;

  // Affiliate Slot (Contextual CPA)
  const aff = document.getElementById('affiliate-slot');
  if (isPaidUser()) {
    aff.classList.add('hidden');
  } else {
    aff.classList.remove('hidden');
    if (tool.cat === 'shopkeepers') {
      aff.innerHTML = `<span class="text-slate-600 dark:text-slate-300"><strong class="text-slate-900 dark:text-white">Recommended for Shopkeepers:</strong> Free QR Soundbox &amp; Zero-fee Business Account offers.</span><button type="button" onclick="showToast('Partner offer link opened (demo)')" class="font-bold text-brand-600 dark:text-brand-200 hover:underline whitespace-nowrap">View Offer →</button>`;
    } else {
      aff.innerHTML = `<span class="text-slate-600 dark:text-slate-300"><strong class="text-slate-900 dark:text-white">Exam Prep Partner:</strong> Practice SSC, Railway &amp; Banking mock tests in Hindi &amp; English.</span><button type="button" onclick="showToast('Mock test partner link opened (demo)')" class="font-bold text-brand-600 dark:text-brand-200 hover:underline whitespace-nowrap">Start Free Test →</button>`;
    }
  }

  // Dynamic SEO How-To & 4 FAQs
  document.getElementById('seo-howto-title').textContent = d.howToTitle;
  document.getElementById('seo-faq-title').textContent = d.faqTitle;
  const steps = fwState.lang === 'hi'
    ? [
        `अपनी फाइल अपलोड करें या आवश्यक विवरण भरें।`,
        `प्रीसेट, साइज या टेम्पलेट चुनकर लाइव प्रीव्यू देखें।`,
        `डाउनलोड बटन दबाएं — फाइल सीधे आपके डिवाइस में सेव हो जाएगी।`
      ]
    : [
        `Upload your file or enter the required details in Step 1.`,
        `Choose a preset, size, or template and inspect the live preview.`,
        `Click Download — your output saves directly on your device.`
      ];
  document.getElementById('seo-howto-list').innerHTML = steps.map(s => `<li>${fwEscape(s)}</li>`).join('');

  const faqs = fwState.lang === 'hi'
    ? [
        { q: `क्या ${tool.hi.title} बिल्कुल सुरक्षित है?`, a: 'हाँ। यह टूल 100% आपके ब्राउज़र में चलता है और कोई भी फाइल सर्वर पर अपलोड नहीं होती।' },
        { q: 'क्या इसके लिए लॉगिन या साइन-अप जरूरी है?', a: 'नहीं। आप बिना अकाउंट बनाए तुरंत इस्तेमाल और डाउनलोड कर सकते हैं।' },
        { q: 'क्या यह मोबाइल फोन पर काम करता है?', a: 'हाँ, FormWaala सभी Android फोन, टैबलेट और डेस्कटॉप ब्राउज़र के लिए बनाया गया है।' },
        { q: 'क्या मैं हिंदी और अंग्रेज़ी दोनों में उपयोग कर सकता हूँ?', a: 'हाँ, ऊपर दिए गए भाषा बटन से एक टैप में हिंदी और अंग्रेज़ी बदलें।' }
      ]
    : [
        { q: `Is ${tool.en.title} private and safe?`, a: 'Yes. Processing happens 100% inside your browser; your files are never uploaded to any server.' },
        { q: 'Do I need to create an account?', a: 'No login or signup is required. Open the tool and download instantly.' },
        { q: 'Does it work on mobile phones?', a: 'Yes. FormWaala is designed for fast 3-step use on Android phones, tablets, and desktops.' },
        { q: 'Can I switch between Hindi and English?', a: 'Yes, use the top language toggle to switch between Hindi (default) and English anytime.' }
      ];
  document.getElementById('seo-faq-list').innerHTML = faqs.map(f => `
    <details class="py-3 group">
      <summary class="cursor-pointer font-semibold text-sm text-slate-900 dark:text-white list-none flex items-center justify-between gap-2">
        <span>${fwEscape(f.q)}</span>
        <span class="text-slate-400 group-open:rotate-45 transition text-lg leading-none">+</span>
      </summary>
      <p class="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">${fwEscape(f.a)}</p>
    </details>
  `).join('');
}

/* =========================================================================
   RECENTS, PREMIUM, REWARDED AD, SETTINGS & ADMIN
   ========================================================================= */
function renderRecents() {
  const list = document.getElementById('recents-list');
  if (!list) return;
  if (!fwState.recents.length) {
    list.innerHTML = `<p class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">${fwEscape(FW_I18N[fwState.lang].recentsEmpty)}</p>`;
    return;
  }
  const openLbl = fwState.lang === 'hi' ? 'खोलें' : 'Open Tool';
  list.innerHTML = fwState.recents.map(r => `
    <div class="py-3.5 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="text-sm font-semibold text-slate-900 dark:text-white truncate">${fwEscape(r.fileName)}</p>
        <p class="text-xs text-slate-500 dark:text-slate-400">${fwEscape(r.toolName)} • ${fwEscape(r.time)} • <span class="tabular-nums">${formatBytes(r.sizeBytes)}</span></p>
      </div>
      <button type="button" onclick="navigate('tool','${r.toolId}')" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-brand-50 dark:hover:bg-slate-700 transition shrink-0">${openLbl}</button>
    </div>
  `).join('');
}

function clearRecentFiles() {
  fwState.recents = [];
  savePersistedState();
  renderRecents();
  showToast(fwState.lang === 'hi' ? 'रीसेंट हिस्ट्री साफ हो गई' : 'Recent history cleared');
}

function activatePlan(plan) {
  fwState.plan = plan;
  savePersistedState();
  applyI18N();
  if (fwState.view === 'tool' && fwState.activeToolId) {
    renderToolHeaderAndSeo(fwState.activeToolId);
  }
  showToast(plan === 'pro'
    ? 'Annual Pro activated (Demo)! Ads & watermarks removed.'
    : plan === 'pass'
      ? '7-Day Exam Pass activated (Demo)!'
      : 'Switched back to Free tier.');
}

function restorePlanDemo() {
  showToast(isPaidUser()
    ? 'Active plan restored from local device token.'
    : 'No prior purchase found on this device.');
}

function updateAdVisibility() {
  document.getElementById('announcement-banner')?.classList.toggle('hidden', !fwState.bannerEnabled);
}

let _pendingRewardCb = null;
let _rewardInterval = null;
function openRewardUnlock(onUnlocked) {
  if (isPaidUser()) { onUnlocked(); return; }
  _pendingRewardCb = onUnlocked;
  const dlg = document.getElementById('reward-dialog');
  const timerBox = document.getElementById('reward-timer-box');
  const claimBtn = document.getElementById('reward-claim-btn');
  let left = 5;
  timerBox.textContent = left + 's';
  claimBtn.disabled = true;
  clearInterval(_rewardInterval);
  dlg.showModal();
  _rewardInterval = setInterval(() => {
    left--;
    if (left <= 0) {
      clearInterval(_rewardInterval);
      timerBox.textContent = 'Ready';
      claimBtn.disabled = false;
    } else {
      timerBox.textContent = left + 's';
    }
  }, 1000);
}

function claimRewardUnlock() {
  fwState.rewardUnlockedOnce = true;
  document.getElementById('reward-dialog').close();
  if (typeof _pendingRewardCb === 'function') _pendingRewardCb();
  _pendingRewardCb = null;
}

function submitFeedback(e) {
  e.preventDefault();
  const inp = document.getElementById('feedback-input');
  const msg = inp.value.trim();
  if (!msg) return;
  fwState.feedback.unshift({ time: 'Just now', msg });
  inp.value = '';
  savePersistedState();
  showToast(fwState.lang === 'hi' ? 'सुझाव भेजने के लिए धन्यवाद!' : 'Thank you for your feedback!');
}

function openAdminModal() {
  document.getElementById('admin-banner-toggle').checked = fwState.bannerEnabled;
  const totalUses = Object.values(fwState.usage).reduce((a, b) => a + b, 0);
  document.getElementById('admin-total-uses').textContent = totalUses;

  document.getElementById('admin-tools-list').innerHTML = FW_TOOLS.map(t => `
    <div class="py-2 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="text-xs font-semibold text-slate-900 dark:text-white truncate">${fwEscape(t.en.title)}</p>
        <p class="text-[11px] text-slate-500 tabular-nums">${fwEscape(t.cat)} • ${fwState.usage[t.id] || 0} uses</p>
      </div>
      <input type="checkbox" aria-label="Toggle ${fwEscape(t.en.title)}" ${fwState.enabledTools[t.id] ? 'checked' : ''} onchange="adminToggleTool('${t.id}', this.checked)" class="w-4 h-4 shrink-0" />
    </div>
  `).join('');

  document.getElementById('admin-feedback-list').innerHTML = fwState.feedback.map(f =>
    `<div class="py-1.5 border-b border-slate-100 dark:border-slate-800"><strong class="text-slate-800 dark:text-slate-200">${fwEscape(f.time)}:</strong> ${fwEscape(f.msg)}</div>`
  ).join('');

  document.getElementById('admin-dialog').showModal();
}

function adminToggleTool(id, checked) {
  fwState.enabledTools[id] = checked;
  savePersistedState();
  renderToolsGrid();
}

function adminToggleBanner(checked) {
  fwState.bannerEnabled = checked;
  savePersistedState();
  updateAdVisibility();
}

function adminSendPush(e) {
  e.preventDefault();
  const seg = document.getElementById('push-segment').value;
  const msg = document.getElementById('push-msg').value.trim();
  if (!msg) return;
  document.getElementById('push-msg').value = '';
  showToast(`Push preview queued for [${seg}]: ${msg}`);
}

function initDialogFallbacks() {
  const rewardDlg = document.getElementById('reward-dialog');
  if (rewardDlg) {
    rewardDlg.addEventListener('close', () => {
      clearInterval(_rewardInterval);
      _rewardInterval = null;
    });
  }
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    }
  }
}

window.addEventListener('hashchange', handleHashRoute);
window.addEventListener('popstate', handleHashRoute);
window.addEventListener('DOMContentLoaded', () => {
  loadPersistedState();
  document.documentElement.lang = fwState.lang;
  initDialogFallbacks();
  handleHashRoute();
  maybeShowLanguagePopup();
});
