/* FormWaala V1 — Unified Client Runtime (EN/HI Toggle, Accessible Search, Filters, Tool Helpers) */
(function () {
  var LANG_KEY = 'fw-v1-lang';
  var THEME_KEY = 'fw-theme';
  var V1_POPUP_KEY = 'fw-v1-popup-seen';

  function applyTheme(theme) {
    var isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    var btn = document.getElementById('fw-theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
      btn.title = isDark ? 'Light mode' : 'Dark mode';
    }
  }

  window.toggleFwTheme = function () {
    var next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    applyTheme(next);
  };

  function initV1LaunchPopup() {
    var dialog = document.getElementById('fw-v1-popup');
    var closeBtn = document.getElementById('fw-v1-popup-close');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    var seen = false;
    try { seen = localStorage.getItem(V1_POPUP_KEY) === '1'; } catch (e) {}
    if (seen) return;

    function markSeenAndClose() {
      try { localStorage.setItem(V1_POPUP_KEY, '1'); } catch (e) {}
      if (dialog.open) dialog.close();
    }

    if (closeBtn) closeBtn.addEventListener('click', markSeenAndClose);
    dialog.addEventListener('cancel', function () {
      try { localStorage.setItem(V1_POPUP_KEY, '1'); } catch (e) {}
    });
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) markSeenAndClose();
    });

    setTimeout(function () {
      if (!dialog.open) dialog.showModal();
    }, 300);
  }

  function getLang() {
    try {
      var v = localStorage.getItem(LANG_KEY);
      if (v === 'hi' || v === 'en') return v;
    } catch (e) {}
    return 'en';
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  window.fwState = {
    lang: getLang(),
    view: document.body && document.body.dataset.initialTool ? 'tool' : 'home',
    activeToolId: (document.body && document.body.dataset.initialTool) || null,
    plan: 'free',
    rewardUnlockedOnce: true,
    usage: {},
    recents: [],
  };

  /* Helpers required by preserved assets/tools.js (100% untouched tool logic) */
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

  function refreshFilterCount() {
    var countEl = document.getElementById('fw-filter-count');
    var items = document.querySelectorAll('[data-filter-item]');
    if (!countEl || !items.length) return;
    var shown = 0;
    items.forEach(function (el) { if (!el.classList.contains('hidden')) shown++; });
    countEl.textContent = window.fwState.lang === 'hi' ? (shown + ' परिणाम') : (shown + ' shown');
  }

  /* Instant EN / हिंदी UI Toggle (preserves current URL/route) */
  function applyLang(lang) {
    var isHi = lang === 'hi';
    window.fwState.lang = lang;
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-en][data-hi]').forEach(function (el) {
      el.textContent = isHi ? el.getAttribute('data-hi') : el.getAttribute('data-en');
    });
    document.querySelectorAll('[data-ph-en][data-ph-hi]').forEach(function (el) {
      el.setAttribute('placeholder', isHi ? el.getAttribute('data-ph-hi') : el.getAttribute('data-ph-en'));
    });
    var btn = document.getElementById('fw-lang-toggle');
    if (btn) {
      btn.textContent = isHi ? 'EN' : 'हिं';
      btn.setAttribute('aria-label', isHi ? 'Switch to English' : 'हिंदी में बदलें');
    }
    refreshFilterCount();
    window.dispatchEvent(new CustomEvent('fw:langchange', { detail: lang }));
  }

  window.toggleFwLang = function () {
    var next = window.fwState.lang === 'hi' ? 'en' : 'hi';
    try { localStorage.setItem(LANG_KEY, next); } catch (e) {}
    applyLang(next);
    window.showToast(next === 'hi' ? 'भाषा हिंदी में बदल गई' : 'Switched to English');
  };

  /* Lazy-load search-index.js (329 KB) only when user actually focuses search */
  var _searchIndexLoading = null;
  function ensureSearchIndex(cb) {
    if (Array.isArray(window.FW_SEARCH_INDEX)) { cb(); return; }
    if (_searchIndexLoading) { _searchIndexLoading.push(cb); return; }
    _searchIndexLoading = [cb];
    var s = document.createElement('script');
    s.src = '/assets/search-index.js';
    s.async = true;
    s.onload = function () {
      var queue = _searchIndexLoading || [];
      _searchIndexLoading = null;
      queue.forEach(function (fn) { fn(); });
    };
    s.onerror = function () { _searchIndexLoading = null; };
    document.head.appendChild(s);
  }

  /* Accessible Universal Search Combobox (Keyboard ArrowUp/Down/Enter/Escape) */
  function initGlobalSearch() {
    var input = document.getElementById('fw-global-search');
    var results = document.getElementById('fw-search-results');
    if (!input || !results) return;
    var activeIdx = -1;
    var currentMatches = [];

    function close() {
      results.classList.add('hidden');
      results.innerHTML = '';
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      activeIdx = -1;
      currentMatches = [];
    }

    function setActive(idx) {
      activeIdx = idx;
      var opts = results.querySelectorAll('[role="option"]');
      opts.forEach(function (opt, i) {
        var isAct = i === activeIdx;
        opt.setAttribute('aria-selected', String(isAct));
        opt.classList.toggle('is-active', isAct);
        if (isAct) {
          input.setAttribute('aria-activedescendant', opt.id);
          opt.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    function render(q) {
      var term = (q || '').trim().toLowerCase();
      if (!term) { close(); return; }
      var isHi = window.fwState.lang === 'hi';
      currentMatches = window.FW_SEARCH_INDEX.filter(function (item) {
        return item.s.indexOf(term) !== -1;
      }).slice(0, 10);
      activeIdx = -1;

      if (!currentMatches.length) {
        results.innerHTML = '<div class="fw-search-item" role="status">' + (isHi ? 'कोई परिणाम नहीं मिला।' : 'No matching results found.') + '</div>';
      } else {
        results.innerHTML = currentMatches.map(function (m, i) {
          var title = isHi ? (m.th || m.t) : m.t;
          var badge = isHi ? (m.bh || m.b) : m.b;
          return '<a id="fw-sopt-' + i + '" role="option" aria-selected="false" class="fw-search-item" href="' + escHtml(m.u) + '">' +
            '<span class="fw-search-title">' + escHtml(title) + '</span>' +
            '<span class="fw-badge fw-badge-slate">' + escHtml(badge) + '</span>' +
          '</a>';
        }).join('');
      }
      results.classList.remove('hidden');
      input.setAttribute('aria-expanded', 'true');
    }

    input.addEventListener('input', function () {
      var val = input.value;
      ensureSearchIndex(function () { render(val); });
    });
    input.addEventListener('focus', function () {
      ensureSearchIndex(function () {
        if (input.value.trim()) render(input.value);
      });
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); return; }
      if (!currentMatches.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((activeIdx + 1) % currentMatches.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive(activeIdx <= 0 ? currentMatches.length - 1 : activeIdx - 1);
      } else if (e.key === 'Enter' && activeIdx >= 0 && currentMatches[activeIdx]) {
        e.preventDefault();
        window.location.href = currentMatches[activeIdx].u;
      }
    });
    document.addEventListener('click', function (e) {
      if (!input.contains(e.target) && !results.contains(e.target)) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== input && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) {
        e.preventDefault();
        input.focus();
      }
    });
  }

  function initHeaderSearchBtn() {
    var btn = document.getElementById('fw-header-search-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var target = document.getElementById('fw-global-search') || document.querySelector('[data-filter-search]');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () { target.focus(); }, 200);
      } else {
        window.location.href = '/#fw-global-search';
      }
    });
  }

  function initHubFilters() {
    var items = Array.from(document.querySelectorAll('[data-filter-item]'));
    if (!items.length) return;
    var activeGroup = 'all';
    var activeKind = 'all';
    var activeSelect = 'all';
    var query = '';
    var emptyEl = document.getElementById('fw-filter-empty');
    var selectEl = document.querySelector('[data-filter-select]');
    var searchEl = document.querySelector('[data-filter-search]');

    function update() {
      var shown = 0;
      items.forEach(function (el) {
        var g = el.getAttribute('data-fgroup') || '';
        var k = el.getAttribute('data-fkind') || '';
        var sel = el.getAttribute('data-fselect') || '';
        var hay = (el.getAttribute('data-fsearch') || '').toLowerCase();
        var show =
          (activeGroup === 'all' || g === activeGroup) &&
          (activeKind === 'all' || k === activeKind) &&
          (activeSelect === 'all' || sel === activeSelect) &&
          (!query || hay.indexOf(query) !== -1);
        el.classList.toggle('hidden', !show);
        if (show) shown++;
      });
      refreshFilterCount();
      if (emptyEl) emptyEl.classList.toggle('hidden', shown !== 0);
    }

    function resetAll() {
      activeGroup = 'all';
      activeKind = 'all';
      activeSelect = 'all';
      query = '';
      if (selectEl) selectEl.value = 'all';
      if (searchEl) searchEl.value = '';
      document.querySelectorAll('[data-fgroup-btn]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-fgroup-btn') === 'all'));
      });
      document.querySelectorAll('[data-fkind-btn]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-fkind-btn') === 'all'));
      });
      update();
    }

    document.querySelectorAll('[data-fgroup-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeGroup = btn.getAttribute('data-fgroup-btn') || 'all';
        document.querySelectorAll('[data-fgroup-btn]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        update();
      });
    });

    document.querySelectorAll('[data-fkind-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeKind = btn.getAttribute('data-fkind-btn') || 'all';
        document.querySelectorAll('[data-fkind-btn]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        update();
      });
    });

    document.querySelectorAll('[data-clear-filters]').forEach(function (btn) {
      btn.addEventListener('click', resetAll);
    });

    if (selectEl) {
      selectEl.addEventListener('change', function () {
        activeSelect = selectEl.value || 'all';
        update();
      });
    }
    if (searchEl) {
      var filterTimer;
      searchEl.addEventListener('input', function () {
        clearTimeout(filterTimer);
        var val = searchEl.value;
        filterTimer = setTimeout(function () {
          query = String(val || '').trim().toLowerCase();
          update();
        }, 120);
      });
    }
    refreshFilterCount();
  }

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
      var s = document.getElementById('fw-global-search');
      if (s) {
        e.preventDefault();
        s.focus();
        s.select();
      } else {
        e.preventDefault();
        window.location.href = '/#fw-global-search';
      }
    }
  });

  function initRotatingPlaceholder() {
    var input = document.getElementById('fw-global-search');
    if (!input) return;

    var phrasesEn = [
      'Search SSC CGL, 20KB signature...',
      'Search PM Mudra Loan, PMEGP...',
      'Search UPSC CSE photo specs...',
      'Search Compress PDF, Passport 4×6...',
      'Search Majhi Ladki Bahin, Ladli Behna...',
      'Search RRB NTPC, IBPS PO, NEET UG...',
    ];
    var phrasesHi = [
      'खोजें: SSC CGL, 20KB सिग्नेचर...',
      'खोजें: पीएम मुद्रा लोन, PMEGP...',
      'खोजें: UPSC फोटो साइज नियम...',
      'खोजें: PDF कंप्रेस, पासपोर्ट शीट...',
      'खोजें: माझी लाडकी बहीण, लाड़ली बहना...',
      'खोजें: RRB NTPC, IBPS PO, NEET UG...',
    ];

    var motionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var pIdx = 0;
    var charIdx = 0;
    var deleting = false;
    var timer = null;
    var running = false;

    function currentList() {
      return window.fwState && window.fwState.lang === 'hi' ? phrasesHi : phrasesEn;
    }
    function clearTimer() {
      if (timer) { clearTimeout(timer); timer = null; }
    }
    function setStatic() {
      input.setAttribute('placeholder', currentList()[0]);
    }
    function stop() {
      clearTimer();
      running = false;
      setStatic();
    }
    function tick() {
      if (!running || document.hidden || document.activeElement === input || input.value.length > 0) {
        running = false;
        return;
      }
      var list = currentList();
      var phrase = list[pIdx % list.length];
      if (!deleting) {
        charIdx++;
        input.setAttribute('placeholder', phrase.slice(0, charIdx));
        if (charIdx >= phrase.length) {
          deleting = true;
          timer = setTimeout(tick, 1800);
          return;
        }
        timer = setTimeout(tick, 48);
      } else {
        charIdx--;
        input.setAttribute('placeholder', phrase.slice(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          pIdx = (pIdx + 1) % list.length;
          timer = setTimeout(tick, 320);
          return;
        }
        timer = setTimeout(tick, 24);
      }
    }
    function start() {
      if (motionQuery && motionQuery.matches) { setStatic(); return; }
      if (running || document.hidden || document.activeElement === input || input.value.length > 0) return;
      running = true;
      tick();
    }

    input.addEventListener('focus', stop);
    input.addEventListener('blur', function () {
      if (!input.value.trim()) { charIdx = 0; deleting = false; start(); }
      else { setStatic(); }
    });
    input.addEventListener('input', function () {
      if (input.value.length > 0) stop();
      else if (document.activeElement !== input) start();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { clearTimer(); running = false; }
      else if (document.activeElement !== input && !input.value.trim()) { start(); }
    });
    document.addEventListener('fw:langchange', function () {
      charIdx = 0;
      deleting = false;
      clearTimer();
      running = false;
      if (document.activeElement !== input && !input.value.trim()) start();
      else setStatic();
    });
    if (motionQuery && motionQuery.addEventListener) {
      motionQuery.addEventListener('change', function () {
        if (motionQuery.matches) stop();
        else if (document.activeElement !== input && !input.value.trim()) start();
      });
    }

    start();
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    applyLang(window.fwState.lang);
    initGlobalSearch();
    initHeaderSearchBtn();
    initHubFilters();
    initV1LaunchPopup();
    initRotatingPlaceholder();
    if (window.fwState.activeToolId && typeof window.mountTool === 'function') {
      window.mountTool(window.fwState.activeToolId);
    }
    if (window.location.hash === '#fw-global-search') {
      var s = document.getElementById('fw-global-search');
      if (s) setTimeout(function () { s.focus(); }, 100);
    }
  });
})();
