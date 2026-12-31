/* FormWaala — Lightweight Multi-Page Runtime (Theme, Toast, Tool Helpers & Filters) */
(function () {
  var THEME_KEY = 'formwala-color-scheme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var initialLang = document.documentElement.lang === 'hi' ? 'hi' : 'en';

  window.fwState = {
    lang: initialLang,
    view: document.body && document.body.dataset.initialTool ? 'tool' : 'home',
    activeToolId: (document.body && document.body.dataset.initialTool) || null,
    plan: 'free',
    rewardUnlockedOnce: true,
    usage: {},
    recents: [],
  };

  window.isPaidUser = function () { return true; };
  window.canExportClean = function () { return true; };
  window.openRewardUnlock = function (cb) { if (typeof cb === 'function') cb(); };
  window.recordExport = function () {};

  window.showToast = function (msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(window._fwToastTimer);
    window._fwToastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2600);
  };

  window.formatBytes = function (bytes) {
    if (!bytes || bytes <= 0) return '--';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  window.triggerDownloadBlob = function (blob, fileName) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    window.showToast((window.fwState.lang === 'hi' ? 'डाउनलोड हो गया: ' : 'Downloaded: ') + fileName);
  };

  window.triggerDownloadDataUrl = function (dataUrl, fileName) {
    var a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    a.click();
    window.showToast((window.fwState.lang === 'hi' ? 'डाउनलोड हो गया: ' : 'Downloaded: ') + fileName);
  };

  window.bindDropzone = function (elId, onFiles) {
    var el = document.getElementById(elId);
    if (!el) return;
    ['dragenter', 'dragover'].forEach(function (evt) {
      el.addEventListener(evt, function (e) { e.preventDefault(); el.classList.add('dropzone-active'); });
    });
    ['dragleave', 'drop'].forEach(function (evt) {
      el.addEventListener(evt, function (e) { e.preventDefault(); el.classList.remove('dropzone-active'); });
    });
    el.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
    });
  };

  function getStoredTheme() {
    try {
      var v = localStorage.getItem(THEME_KEY);
      return (v === 'light' || v === 'dark' || v === 'system') ? v : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function applyTheme() {
    var stored = getStoredTheme();
    var eff = stored === 'dark' ? 'dark' : stored === 'system' ? (mq && mq.matches ? 'dark' : 'light') : 'light';
    var meta = document.querySelector('meta[name="color-scheme"]');
    var tc = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = stored === 'system' ? 'light dark' : eff;
    document.documentElement.classList.toggle('dark', eff === 'dark');
    document.documentElement.classList.toggle('light', eff !== 'dark');
    if (tc) tc.content = eff === 'dark' ? '#0f172a' : '#1A73E8';
    var btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      var isHi = window.fwState.lang === 'hi';
      var lbl = eff === 'dark' ? (isHi ? 'लाइट थीम पर बदलें' : 'Switch to light theme') : (isHi ? 'डार्क थीम पर बदलें' : 'Switch to dark theme');
      btn.setAttribute('aria-pressed', String(eff === 'dark'));
      btn.setAttribute('aria-label', lbl);
      btn.setAttribute('title', lbl);
    }
  }

  window.toggleColorScheme = function () {
    var cur = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    var next = cur === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    applyTheme();
  };

  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function () {
      if (getStoredTheme() === 'system') applyTheme();
    });
  }
  window.addEventListener('storage', function (e) {
    if (e.key === THEME_KEY) applyTheme();
  });

  function initHomeFilters() {
    var search = document.getElementById('tool-search');
    var chips = document.querySelectorAll('[data-tool-cat-btn]');
    var cards = document.querySelectorAll('[data-tool-card]');
    var empty = document.getElementById('tools-empty');
    var countEl = document.getElementById('visible-count');
    if (!cards.length) return;
    var activeCat = 'all';
    var q = '';
    var isHi = window.fwState.lang === 'hi';

    function filter() {
      var shown = 0;
      cards.forEach(function (card) {
        var catOk = activeCat === 'all' || card.getAttribute('data-tool-cat') === activeCat;
        var qOk = !q || (card.getAttribute('data-tool-search') || '').indexOf(q) !== -1;
        var show = catOk && qOk;
        card.classList.toggle('hidden', !show);
        if (show) shown++;
      });
      if (countEl) countEl.textContent = isHi ? (shown + ' टूल्स उपलब्ध') : (shown + ' tools shown');
      if (empty) empty.classList.toggle('hidden', shown !== 0);
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        activeCat = chip.getAttribute('data-tool-cat-btn') || 'all';
        chips.forEach(function (c) {
          var act = c === chip;
          c.setAttribute('aria-selected', String(act));
          c.className = act
            ? 'px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition bg-brand-500 text-white shadow-sm'
            : 'px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800';
        });
        filter();
      });
    });

    if (search) {
      search.addEventListener('input', function () {
        q = search.value.trim().toLowerCase();
        filter();
      });
    }
  }

  function initExamFilters() {
    var search = document.getElementById('exam-search');
    var chips = document.querySelectorAll('.exam-chip');
    var rows = document.querySelectorAll('.exam-row');
    var empty = document.getElementById('exam-empty');
    var countEl = document.getElementById('exam-count');
    if (!rows.length) return;
    var activeCat = 'all';
    var q = '';
    var isHi = window.fwState.lang === 'hi';

    function filter() {
      var shown = 0;
      rows.forEach(function (row) {
        var catOk = activeCat === 'all' || row.getAttribute('data-ecat') === activeCat;
        var qOk = !q || (row.getAttribute('data-esearch') || '').indexOf(q) !== -1;
        var show = catOk && qOk;
        row.classList.toggle('hidden', !show);
        if (show) shown++;
      });
      if (countEl) countEl.textContent = isHi ? (shown + ' परीक्षाएं') : ('Showing ' + shown + ' exams');
      if (empty) empty.classList.toggle('hidden', shown !== 0);
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        activeCat = chip.getAttribute('data-ecat') || 'all';
        chips.forEach(function (c) {
          var act = c === chip;
          c.setAttribute('aria-pressed', String(act));
          c.className = act
            ? 'exam-chip px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition bg-brand-500 text-white shadow-sm'
            : 'exam-chip px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800';
        });
        filter();
      });
    });

    if (search) {
      search.addEventListener('input', function () {
        q = search.value.trim().toLowerCase();
        filter();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme();
    initHomeFilters();
    initExamFilters();
    var toolId = window.fwState.activeToolId;
    if (toolId && typeof window.mountTool === 'function') {
      window.mountTool(toolId);
    }
  });
})();
