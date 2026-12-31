/* FormWaala — Hardened Embedded On-Page Job & Preset Tools (EN/HI, minKb Validation, Race-Safe) */
(function () {
  var root = document.getElementById('fw-job-tool-root');
  if (!root) return;

  var cfg = {
    photoMaxKb: 50,
    photoMinKb: null,
    photoWidthPx: null,
    photoHeightPx: null,
    signMaxKb: 20,
    signMinKb: null,
    signWidthPx: null,
    signHeightPx: null,
    defaultTab: 'photo',
    dateStampRecommended: false,
    ageMin: null,
    ageMax: null,
    ageCutoffDate: null,
    slug: 'preset',
  };
  try {
    cfg = Object.assign(cfg, JSON.parse(root.dataset.config || '{}'));
  } catch (e) {}

  var activeTab = cfg.defaultTab || 'photo';
  var previewUrl = null;
  var runSeq = 0;

  function isHi() {
    return (window.fwState && window.fwState.lang === 'hi') || document.documentElement.lang === 'hi';
  }

  function revokePreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
  }

  function formatKB(bytes) {
    return (bytes / 1024).toFixed(1) + ' KB';
  }

  function drawCover(ctx, img, dx, dy, dw, dh) {
    var srcRatio = img.width / img.height;
    var dstRatio = dw / dh;
    var sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (srcRatio > dstRatio) {
      sw = Math.round(img.height * dstRatio);
      sx = Math.round((img.width - sw) / 2);
    } else if (srcRatio < dstRatio) {
      sh = Math.round(img.width / dstRatio);
      sy = Math.round((img.height - sh) / 2);
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function compressToSpec(file, opts) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('read_failed')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('decode_failed')); };
        img.onload = async function () {
          try {
            var targetBytes = opts.maxKb * 1024;
            var canvas = document.createElement('canvas');
            var ctx = canvas.getContext('2d');
            if (!ctx) { reject(new Error('canvas_failed')); return; }
            var hasExactPx = Boolean(opts.widthPx && opts.heightPx);
            var scale = 1.0;
            var best = null;

            for (var attempt = 0; attempt < 5; attempt++) {
              var cw = hasExactPx ? opts.widthPx : Math.max(120, Math.round(img.width * scale));
              var ch = hasExactPx ? opts.heightPx : Math.max(60, Math.round(img.height * scale));
              canvas.width = cw;
              canvas.height = ch;
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, cw, ch);

              var addStrip = opts.stripEnabled && (opts.stripName || opts.stripDate);
              var stripH = addStrip ? Math.max(32, Math.round(ch * 0.16)) : 0;
              var imgH = Math.max(40, ch - stripH);

              if (hasExactPx) drawCover(ctx, img, 0, 0, cw, imgH);
              else ctx.drawImage(img, 0, 0, cw, imgH);

              if (addStrip) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, imgH, cw, stripH);
                ctx.strokeStyle = '#cbd5e1';
                ctx.lineWidth = Math.max(1, Math.round(cw / 350));
                ctx.beginPath();
                ctx.moveTo(0, imgH);
                ctx.lineTo(cw, imgH);
                ctx.stroke();

                ctx.fillStyle = '#0f172a';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                var hasBoth = opts.stripName && opts.stripDate;
                var fontPx = Math.max(10, Math.round(stripH * (hasBoth ? 0.34 : 0.42)));
                ctx.font = '700 ' + fontPx + 'px Arial, sans-serif';
                if (hasBoth) {
                  ctx.fillText(opts.stripName.slice(0, 32), cw / 2, imgH + stripH * 0.32);
                  ctx.font = '600 ' + Math.max(9, Math.round(fontPx * 0.9)) + 'px Arial, sans-serif';
                  ctx.fillText(opts.stripDate, cw / 2, imgH + stripH * 0.72);
                } else {
                  ctx.fillText((opts.stripName || opts.stripDate).slice(0, 32), cw / 2, imgH + stripH * 0.5);
                }
              }

              var lo = 0.08, hi = 0.96;
              for (var i = 0; i < 8; i++) {
                var mid = (lo + hi) / 2;
                var blob = await new Promise(function (r) { canvas.toBlob(r, 'image/jpeg', mid); });
                if (blob && blob.size <= targetBytes) {
                  best = blob;
                  lo = mid;
                } else {
                  hi = mid;
                }
              }
              if (best || hasExactPx) break;
              scale *= 0.72;
            }
            var out = best || (await new Promise(function (r) { canvas.toBlob(r, 'image/jpeg', 0.08); }));
            if (!out) { reject(new Error('encode_failed')); return; }
            resolve(out);
          } catch (err) {
            reject(err);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderCompressor(kind, maxKb) {
    revokePreview();
    var hi = isHi();
    var isPhoto = kind === 'photo';
    var minKb = isPhoto ? cfg.photoMinKb : cfg.signMinKb;
    var widthPx = isPhoto ? cfg.photoWidthPx : cfg.signWidthPx;
    var heightPx = isPhoto ? cfg.photoHeightPx : cfg.signHeightPx;
    var pxText = widthPx && heightPx ? ' • ' + widthPx + '×' + heightPx + 'px' : '';
    var rangeText = minKb ? minKb + '–' + maxKb + ' KB' : '≤ ' + maxKb + ' KB';
    var today = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');

    var stripControls = isPhoto
      ? '<div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">' +
          '<label class="flex items-center justify-between gap-2 cursor-pointer text-xs sm:text-sm font-semibold text-slate-800">' +
            '<span>' + (hi ? 'फोटो पर नाम व तारीख (DOP) पट्टी जोड़ें' : 'Add Name & Date of Photo strip') + '</span>' +
            '<input id="fw-jt-strip" type="checkbox" ' + (cfg.dateStampRecommended ? 'checked' : '') + ' class="w-4 h-4 shrink-0" />' +
          '</label>' +
          '<div id="fw-jt-strip-fields" class="' + (cfg.dateStampRecommended ? '' : 'hidden') + ' grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">' +
            '<div>' +
              '<label for="fw-jt-name" class="block text-[11px] font-semibold text-slate-600 mb-1">' + (hi ? 'पूरा नाम' : 'Full Name') + '</label>' +
              '<input id="fw-jt-name" type="text" placeholder="' + (hi ? 'जैसे: RAHUL KUMAR' : 'e.g. RAHUL KUMAR') + '" class="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs sm:text-sm" />' +
            '</div>' +
            '<div>' +
              '<label for="fw-jt-date" class="block text-[11px] font-semibold text-slate-600 mb-1">' + (hi ? 'फोटो की तारीख (DOP)' : 'Date of Photo (DOP)') + '</label>' +
              '<input id="fw-jt-date" type="text" value="DOP: ' + today + '" class="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs sm:text-sm tabular-nums" />' +
            '</div>' +
          '</div>' +
        '</div>'
      : '';

    root.innerHTML =
      '<div class="space-y-4">' +
        '<div class="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">' +
          '<span class="font-bold text-slate-900">' + (isPhoto ? (hi ? 'फोटो रिसाइज़र' : 'Photo Resizer') : (hi ? 'सिग्नेचर रिसाइज़र' : 'Signature Resizer')) + ' — ' + (hi ? 'लक्ष्य ' : 'Target ') + '<span class="text-brand-600 tabular-nums">' + rangeText + pxText + '</span></span>' +
          '<span class="text-xs text-slate-600">' + (hi ? '100% प्राइवेट • बिना अपलोड' : '100% private • No upload') + '</span>' +
        '</div>' +
        stripControls +
        '<label class="dropzone-label block border-2 border-dashed border-slate-300 hover:border-brand-500 rounded-xl p-5 text-center cursor-pointer bg-slate-50 transition">' +
          '<input id="fw-jt-file" type="file" accept="image/*" aria-label="' + (hi ? 'रिसाइज़ करने के लिए फाइल चुनें' : 'Upload ' + kind + ' to compress to ' + rangeText) + '" class="sr-only" />' +
          '<p class="font-semibold text-sm text-slate-900">' + (isPhoto ? (hi ? 'परीक्षा फोटो चुनें (JPG / PNG / WEBP)' : 'Upload Exam Photo (JPG / PNG / WEBP)') : (hi ? 'सफेद कागज़ पर हस्ताक्षर अपलोड करें' : 'Upload Signature on White Paper')) + '</p>' +
          '<p class="text-xs text-slate-600 mt-1">' + (hi ? rangeText + pxText + ' JPG में तुरंत तैयार' : 'Auto-resized to fit ' + rangeText + pxText + ' as JPG') + '</p>' +
        '</label>' +
        '<div id="fw-jt-status" role="status" aria-live="polite" class="hidden rounded-xl p-3 text-xs sm:text-sm font-semibold border"></div>' +
        '<div id="fw-jt-out" class="hidden space-y-3">' +
          '<div class="flex items-center justify-between text-xs font-bold border-y border-slate-200 py-2">' +
            '<span>' + (hi ? 'मूल: ' : 'Original: ') + '<span id="fw-jt-orig" class="tabular-nums">--</span></span>' +
            '<span id="fw-jt-new-wrap">' + (hi ? 'तैयार: ' : 'Output: ') + '<span id="fw-jt-new" class="tabular-nums">--</span></span>' +
          '</div>' +
          '<div class="flex justify-center bg-slate-50 rounded-xl p-3">' +
            '<img id="fw-jt-img" alt="' + (hi ? 'कंप्रेस्ड प्रीव्यू' : 'Compressed preview') + '" class="max-h-48 rounded-lg object-contain" />' +
          '</div>' +
          '<div class="flex flex-wrap gap-2">' +
            '<button id="fw-jt-dl" type="button" class="flex-1 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white font-bold text-sm transition">' + (hi ? 'डाउनलोड करें (' + rangeText + ')' : 'Download ' + (isPhoto ? 'Photo' : 'Signature') + ' (' + rangeText + ')') + '</button>' +
            '<button id="fw-jt-reset" type="button" class="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition">' + (hi ? 'हटाएं' : 'Reset') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var lastFile = null;
    var lastBlob = null;

    function setStatus(kindCls, msg) {
      var st = document.getElementById('fw-jt-status');
      if (!st) return;
      if (!msg) { st.classList.add('hidden'); return; }
      st.className = 'rounded-xl p-3 text-xs sm:text-sm font-semibold border ' + kindCls;
      st.textContent = msg;
    }

    async function run() {
      if (!lastFile) return;
      var seq = ++runSeq;
      var dlBtn = document.getElementById('fw-jt-dl');
      if (dlBtn) dlBtn.disabled = true;
      setStatus('border-slate-200 bg-slate-50 text-slate-700', isHi() ? 'प्रोसेस हो रहा है…' : 'Processing image on your device…');

      try {
        var stripEl = document.getElementById('fw-jt-strip');
        var nameEl = document.getElementById('fw-jt-name');
        var dateEl = document.getElementById('fw-jt-date');
        var blob = await compressToSpec(lastFile, {
          maxKb: maxKb,
          minKb: minKb,
          widthPx: widthPx,
          heightPx: heightPx,
          stripEnabled: Boolean(stripEl && stripEl.checked),
          stripName: nameEl ? nameEl.value.trim().toUpperCase() : '',
          stripDate: dateEl ? dateEl.value.trim() : '',
        });
        if (seq !== runSeq) return; // stale async result ignored

        lastBlob = blob;
        revokePreview();
        previewUrl = URL.createObjectURL(lastBlob);
        var kb = lastBlob.size / 1024;
        var origEl = document.getElementById('fw-jt-orig');
        var newEl = document.getElementById('fw-jt-new');
        var newWrap = document.getElementById('fw-jt-new-wrap');
        var imgEl = document.getElementById('fw-jt-img');
        var outEl = document.getElementById('fw-jt-out');

        if (origEl) origEl.textContent = formatKB(lastFile.size);
        if (newEl) newEl.textContent = formatKB(lastBlob.size);
        if (imgEl) imgEl.src = previewUrl;
        if (outEl) outEl.classList.remove('hidden');
        if (dlBtn) dlBtn.disabled = false;

        var tooSmall = minKb != null && kb < minKb;
        var tooLarge = kb > maxKb;
        if (tooSmall) {
          if (newWrap) newWrap.className = 'text-amber-700';
          setStatus(
            'border-amber-200 bg-amber-50 text-amber-800',
            isHi()
              ? 'चेतावनी: फाइल ' + kb.toFixed(1) + ' KB है जो न्यूनतम ' + minKb + ' KB से कम है। उच्च रिज़ॉल्यूशन फोटो अपलोड करें।'
              : 'Heads up: output is ' + kb.toFixed(1) + ' KB, below the ' + minKb + ' KB minimum. Try a higher-resolution photo to avoid rejection.'
          );
        } else if (tooLarge) {
          if (newWrap) newWrap.className = 'text-rose-700';
          setStatus(
            'border-rose-200 bg-rose-50 text-rose-700',
            isHi()
              ? 'चेतावनी: फाइल ' + kb.toFixed(1) + ' KB है (' + maxKb + ' KB से अधिक)।'
              : 'Warning: output is ' + kb.toFixed(1) + ' KB (above ' + maxKb + ' KB). Crop tighter and retry.'
          );
        } else {
          if (newWrap) newWrap.className = 'text-emerald-700';
          setStatus(
            'border-emerald-200 bg-emerald-50 text-emerald-700',
            isHi()
              ? '✓ तैयार! फाइल ' + kb.toFixed(1) + ' KB है (' + rangeText + ' सीमा के अंदर)।'
              : '✓ Ready! Output is ' + kb.toFixed(1) + ' KB — fits inside ' + rangeText + '.'
          );
        }
      } catch (err) {
        if (seq !== runSeq) return;
        if (dlBtn) dlBtn.disabled = true;
        setStatus(
          'border-rose-200 bg-rose-50 text-rose-700',
          isHi()
            ? 'यह फाइल प्रोसेस नहीं हो सकी। कृपया मान्य JPG, PNG या WEBP इमेज चुनें।'
            : 'Could not process this file. Please choose a valid JPG, PNG, or WEBP image.'
        );
      }
    }

    document.getElementById('fw-jt-file').onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      lastFile = f;
      run();
    };

    var stripToggle = document.getElementById('fw-jt-strip');
    if (stripToggle) {
      stripToggle.onchange = function () {
        document.getElementById('fw-jt-strip-fields').classList.toggle('hidden', !stripToggle.checked);
        run();
      };
      var debounceTimer = null;
      var debouncedRun = function () {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(run, 180);
      };
      document.getElementById('fw-jt-name').addEventListener('input', debouncedRun);
      document.getElementById('fw-jt-date').addEventListener('input', debouncedRun);
    }

    document.getElementById('fw-jt-reset').onclick = function () {
      lastFile = null;
      lastBlob = null;
      runSeq++;
      revokePreview();
      document.getElementById('fw-jt-file').value = '';
      document.getElementById('fw-jt-out').classList.add('hidden');
      setStatus('', '');
    };

    document.getElementById('fw-jt-dl').onclick = function () {
      if (!lastBlob) return;
      var a = document.createElement('a');
      var u = URL.createObjectURL(lastBlob);
      a.href = u;
      a.download = 'FormWaala_' + cfg.slug + '_' + kind + '_' + maxKb + 'KB.jpg';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(u); }, 3000);
      if (window.showToast) {
        window.showToast((isHi() ? 'डाउनलोड हो गया: ' : 'Downloaded: ') + a.download);
      }
    };
  }

  function renderAgeCalc() {
    revokePreview();
    var hi = isHi();
    var today = new Date().toISOString().slice(0, 10);
    var cutoff = cfg.ageCutoffDate || today;
    root.innerHTML =
      '<div class="space-y-4 max-w-lg">' +
        '<p class="text-xs sm:text-sm font-bold text-slate-900">' + (hi ? 'आयु सीमा: ' : 'Age Limit: ') + (cfg.ageMin != null ? cfg.ageMin : '--') + ' – ' + (cfg.ageMax != null ? cfg.ageMax : '--') + (hi ? ' वर्ष' : ' years') + ' (<span class="tabular-nums">' + cutoff + '</span>)</p>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          '<div><label for="fw-age-dob" class="block text-xs font-semibold mb-1">' + (hi ? 'आपकी जन्म तिथि' : 'Your Date of Birth') + '</label><input id="fw-age-dob" type="date" class="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm" /></div>' +
          '<div><label for="fw-age-cut" class="block text-xs font-semibold mb-1">' + (hi ? 'कट-ऑफ तिथि' : 'Cutoff Date') + '</label><input id="fw-age-cut" type="date" value="' + cutoff + '" class="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm" /></div>' +
        '</div>' +
        '<button id="fw-age-btn" type="button" class="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm">' + (hi ? 'पात्रता जांचें' : 'Check Eligibility') + '</button>' +
        '<div id="fw-age-res" role="status" aria-live="polite" class="hidden rounded-xl p-4 text-sm font-semibold border"></div>' +
      '</div>';

    document.getElementById('fw-age-btn').onclick = function () {
      var dobVal = document.getElementById('fw-age-dob').value;
      var cutVal = document.getElementById('fw-age-cut').value;
      var out = document.getElementById('fw-age-res');
      if (!dobVal || !cutVal) {
        out.className = 'rounded-xl p-4 text-sm font-semibold border border-rose-200 bg-rose-50 text-rose-700';
        out.textContent = isHi() ? 'कृपया जन्म तिथि और कट-ऑफ तिथि दोनों चुनें।' : 'Please enter both your Date of Birth and Cutoff Date.';
        return;
      }
      var dob = new Date(dobVal + 'T00:00:00');
      var cut = new Date(cutVal + 'T00:00:00');
      if (dob > cut) {
        out.className = 'rounded-xl p-4 text-sm font-semibold border border-rose-200 bg-rose-50 text-rose-700';
        out.textContent = isHi() ? 'जन्म तिथि कट-ऑफ तिथि के बाद नहीं हो सकती।' : 'Date of birth cannot be after the cutoff date.';
        return;
      }
      var y = cut.getFullYear() - dob.getFullYear();
      var m = cut.getMonth() - dob.getMonth();
      var d = cut.getDate() - dob.getDate();
      if (d < 0) { m -= 1; d += new Date(cut.getFullYear(), cut.getMonth(), 0).getDate(); }
      if (m < 0) { y -= 1; m += 12; }
      var tooYoung = cfg.ageMin != null && y < cfg.ageMin;
      var tooOld = cfg.ageMax != null && (y > cfg.ageMax || (y === cfg.ageMax && (m > 0 || d > 0)));
      var hasRange = cfg.ageMin != null || cfg.ageMax != null;
      var eligible = hasRange ? !(tooYoung || tooOld) : true;
      if (eligible) {
        out.className = 'rounded-xl p-4 text-sm font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700';
        out.textContent = isHi() ? 'पात्र — आपकी आयु ' + y + ' वर्ष, ' + m + ' माह, ' + d + ' दिन है।' : 'Eligible — Your age is ' + y + ' years, ' + m + ' months, ' + d + ' days as on ' + cutVal + '.';
      } else {
        out.className = 'rounded-xl p-4 text-sm font-semibold border border-rose-200 bg-rose-50 text-rose-700';
        out.textContent = isHi() ? 'अपात्र (बिना छूट) — आयु ' + y + ' वर्ष, ' + m + ' माह, ' + d + ' दिन। सीमा: ' + cfg.ageMin + '–' + cfg.ageMax + ' वर्ष।' : 'Not Eligible (without relaxation) — Your age is ' + y + ' years, ' + m + ' months, ' + d + ' days. Allowed: ' + cfg.ageMin + '–' + cfg.ageMax + ' years.';
      }
    };
  }

  function render() {
    document.querySelectorAll('.fw-jtab').forEach(function (btn) {
      var act = btn.dataset.jtab === activeTab;
      btn.setAttribute('aria-selected', String(act));
    });
    if (activeTab === 'photo') renderCompressor('photo', cfg.photoMaxKb);
    else if (activeTab === 'sign') renderCompressor('sign', cfg.signMaxKb);
    else renderAgeCalc();
  }

  document.querySelectorAll('.fw-jtab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeTab = btn.dataset.jtab;
      render();
    });
  });

  window.addEventListener('fw:langchange', render);
  render();
})();
