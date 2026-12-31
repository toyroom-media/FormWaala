/* FormWaala — All 30 Client-Side Tool Engines (Universal 3-Step UI) */

function stepLabel(n, text) {
  return `<div class="flex items-center gap-2 mb-3">
    <span class="w-6 h-6 rounded-full bg-brand-500 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">${n}</span>
    <h2 class="font-bold text-sm text-slate-900 dark:text-white">${fwEscape(text)}</h2>
  </div>`;
}

function fileToDataUrl(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}

async function compressImageToKB(img, targetKB, fixedW, fixedH, mime = 'image/jpeg') {
  const targetBytes = targetKB * 1024;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  let scale = 1.0;
  let best = null;

  for (let a = 0; a < 5; a++) {
    canvas.width = fixedW ? fixedW : Math.max(100, Math.round(img.width * scale));
    canvas.height = fixedH ? fixedH : Math.max(60, Math.round(img.height * scale));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (fixedW && fixedH) {
      // Cover-crop cleanly
      const tr = fixedW / fixedH;
      const sr = img.width / img.height;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (sr > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; }
      else { sh = img.width / tr; sy = (img.height - sh) / 2; }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, fixedW, fixedH);
    } else {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }

    let lo = 0.08, hi = 0.95;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      const blob = await new Promise(r => canvas.toBlob(r, mime, mid));
      if (blob.size <= targetBytes) { best = blob; lo = mid; } else { hi = mid; }
    }
    if (best || (fixedW && fixedH)) break;
    scale *= 0.72;
  }
  return best || await new Promise(r => canvas.toBlob(r, mime, 0.08));
}

async function ensurePdfJs() {
  if (!window.pdfjsLib) {
    await loadScriptOnce(FW_CDN.pdfJs);
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = FW_CDN.pdfJsWorker;
  }
  return window.pdfjsLib;
}

async function ensurePdfLib() {
  if (!window.PDFLib) await loadScriptOnce(FW_CDN.pdfLib);
  return window.PDFLib;
}

async function ensureJsPdf() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    await loadScriptOnce(FW_CDN.jsPdf);
  }
  if (!window.jspdf || !window.jspdf.jsPDF) {
    throw new Error('PDF generator library failed to load. Check your internet connection.');
  }
  return window.jspdf.jsPDF;
}

async function ensureQrCode() {
  if (!window.QRCode) {
    await loadScriptOnce(FW_CDN.qrCode);
  }
  if (!window.QRCode) {
    throw new Error('QR code library failed to load. Check your internet connection.');
  }
  return window.QRCode;
}

const _fwBlobUrls = {};
function fwCreateTrackedUrl(key, blob) {
  if (_fwBlobUrls[key]) {
    URL.revokeObjectURL(_fwBlobUrls[key]);
  }
  const url = URL.createObjectURL(blob);
  _fwBlobUrls[key] = url;
  return url;
}

function fwRevokeAllToolUrls() {
  Object.keys(_fwBlobUrls).forEach(k => {
    URL.revokeObjectURL(_fwBlobUrls[k]);
    delete _fwBlobUrls[k];
  });
}

function imageToJpegDataUrl(img, quality = 0.92) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0);
  return c.toDataURL('image/jpeg', quality);
}

const FW_PILL_ACTIVE = 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200 dark:border-brand-500';
const FW_PILL_IDLE = 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300';

function parsePageRanges(str, total) {
  const out = new Set();
  str.split(',').map(s => s.trim()).filter(Boolean).forEach(part => {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map(n => parseInt(n, 10));
      if (!isNaN(a) && !isNaN(b)) {
        for (let i = Math.max(1, a); i <= Math.min(total, b); i++) out.add(i - 1);
      }
    } else {
      const n = parseInt(part, 10);
      if (!isNaN(n) && n >= 1 && n <= total) out.add(n - 1);
    }
  });
  return Array.from(out).sort((a, b) => a - b);
}

/* =========================================================================
   MAIN TOOL ROUTER
   ========================================================================= */
window.mountTool = function(id) {
  fwRevokeAllToolUrls();
  const root = document.getElementById('tool-workspace');
  if (!root) return;
  const renderer = TOOL_RENDERERS[id];
  if (!renderer) {
    root.innerHTML = `<p class="text-sm text-slate-500">Tool not found.</p>`;
    return;
  }
  root.innerHTML = '';
  renderer(root, id);
};

const TOOL_RENDERERS = {};

/* -------------------------------------------------------------------------
   1. PHOTO RESIZER 200KB / 50KB
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['photo-resizer-200kb'] = (root, id) => {
  let img = null, origSize = 0, targetKB = 50, outBlob = null;
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-5">
        <div class="pb-5 border-b border-slate-200 dark:border-slate-800">
          ${stepLabel(1, fwState.lang === 'hi' ? 'फोटो अपलोड करें' : 'Upload Photo')}
          <label id="pr-drop" class="dropzone-label block border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 rounded-xl p-6 text-center cursor-pointer bg-slate-50 dark:bg-slate-900 transition">
            <input type="file" accept="image/*" aria-label="Upload photo to resize" class="sr-only" id="pr-file" />
            <p class="font-semibold text-sm">Tap or Drop JPG / PNG / WEBP</p>
            <p class="text-xs text-slate-500 mt-1">SSC, UPSC, Railway, PAN, Aadhaar</p>
          </label>
        </div>
        <div class="space-y-3">
          ${stepLabel(2, fwState.lang === 'hi' ? 'साइज चुनें (KB)' : 'Select Target KB')}
          <div class="grid grid-cols-2 gap-2">
            ${[20, 50, 100, 200].map(k => `<button type="button" data-k="${k}" class="pr-pre py-2.5 min-h-[40px] rounded-xl text-xs font-bold border ${k === 50 ? FW_PILL_ACTIVE : FW_PILL_IDLE} tabular-nums">${k} KB</button>`).join('')}
          </div>
          <div class="flex justify-between text-xs font-semibold"><span>Max KB</span><span id="pr-val" class="text-brand-600 dark:text-brand-200 tabular-nums">50 KB</span></div>
          <input type="range" id="pr-slider" aria-label="Target file size in kilobytes" min="10" max="500" step="5" value="50" class="w-full" />
        </div>
      </div>
      <div class="lg:col-span-7 space-y-4">
        ${stepLabel(3, fwState.lang === 'hi' ? 'प्रीव्यू और डाउनलोड' : 'Preview & Download')}
        <div class="grid grid-cols-3 gap-3 py-3 border-y border-slate-200 dark:border-slate-800 text-center">
          <div><p class="text-[11px] text-slate-500">Original</p><p id="pr-orig" class="font-bold tabular-nums">--</p></div>
          <div><p class="text-[11px] text-brand-600 dark:text-brand-200">New Size</p><p id="pr-new" class="font-bold text-brand-600 dark:text-brand-200 tabular-nums">--</p></div>
          <div><p class="text-[11px] text-slate-500 dark:text-slate-400">Saved</p><p id="pr-saved" class="font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">--</p></div>
        </div>
        <div id="pr-prev" class="min-h-[220px] flex items-center justify-center bg-slate-50 dark:bg-slate-900 rounded-xl p-3 text-sm text-slate-400">Upload a photo to preview</div>
        <button type="button" id="pr-dl" disabled class="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white font-bold text-sm">Download Compressed JPG</button>
      </div>
    </div>`;

  const run = async () => {
    if (!img) return;
    outBlob = await compressImageToKB(img, targetKB);
    const url = fwCreateTrackedUrl('pr-prev', outBlob);
    document.getElementById('pr-prev').innerHTML = `<img src="${url}" alt="Compressed preview" class="max-h-64 rounded-lg object-contain" />`;
    document.getElementById('pr-new').textContent = formatBytes(outBlob.size);
    document.getElementById('pr-saved').textContent = origSize ? `-${Math.max(0, Math.round((1 - outBlob.size / origSize) * 100))}%` : '0%';
    document.getElementById('pr-dl').disabled = false;
  };
  const onFile = async f => {
    if (!f) return;
    origSize = f.size;
    document.getElementById('pr-orig').textContent = formatBytes(f.size);
    img = await loadImage(await fileToDataUrl(f));
    run();
  };
  const setKB = k => {
    targetKB = parseInt(k, 10);
    document.getElementById('pr-val').textContent = targetKB + ' KB';
    document.getElementById('pr-slider').value = targetKB;
    document.querySelectorAll('.pr-pre').forEach(b => {
      const act = parseInt(b.dataset.k, 10) === targetKB;
      b.className = `pr-pre py-2.5 min-h-[40px] rounded-xl text-xs font-bold border tabular-nums ${act ? FW_PILL_ACTIVE : FW_PILL_IDLE}`;
    });
    run();
  };
  document.getElementById('pr-file').onchange = e => onFile(e.target.files[0]);
  bindDropzone('pr-drop', fs => onFile(fs[0]));
  document.getElementById('pr-slider').oninput = e => setKB(e.target.value);
  document.querySelectorAll('.pr-pre').forEach(b => b.onclick = () => setKB(b.dataset.k));
  document.getElementById('pr-dl').onclick = () => outBlob && triggerDownloadBlob(outBlob, `FormWaala_${targetKB}KB.jpg`, id);
};

/* -------------------------------------------------------------------------
   2. PASSPORT PHOTO MAKER (35x45mm on 4x6 Sheet @ 300 DPI)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['passport-photo-maker'] = (root, id) => {
  let img = null, copies = 8;
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-5">
        <div class="pb-5 border-b border-slate-200 dark:border-slate-800">
          ${stepLabel(1, 'Upload Portrait Photo')}
          <label id="pp-drop" class="dropzone-label block border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 rounded-xl p-6 text-center cursor-pointer bg-slate-50 dark:bg-slate-900">
            <input type="file" accept="image/*" aria-label="Upload portrait photo for passport sheet" class="sr-only" id="pp-file" />
            <p class="font-semibold text-sm">Tap or Drop Portrait Photo</p>
            <p class="text-xs text-slate-500 mt-1">Auto 35×45mm Indian Passport crop</p>
          </label>
        </div>
        <div class="space-y-3">
          ${stepLabel(2, 'Configure 4×6 Sheet')}
          <div class="grid grid-cols-3 gap-2">
            ${[4, 6, 8].map(n => `<button type="button" data-n="${n}" class="pp-n py-2.5 min-h-[40px] rounded-xl text-xs font-bold border tabular-nums ${n === 8 ? FW_PILL_ACTIVE : FW_PILL_IDLE}">${n} Photos</button>`).join('')}
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <select id="pp-border" aria-label="Border style" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"><option value="thin">Thin Border</option><option value="none">No Border</option></select>
            <select id="pp-bg" aria-label="Sheet background color" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"><option value="#ffffff">Pure White</option><option value="#e0f2fe">Sky Blue Tint</option><option value="#f1f5f9">Off-White</option></select>
          </div>
        </div>
      </div>
      <div class="lg:col-span-7 space-y-4">
        ${stepLabel(3, 'Preview & Download 4×6 Sheet')}
        <canvas id="pp-canvas" width="1800" height="1200" class="w-full max-h-[360px] object-contain rounded-xl border border-slate-200 dark:border-slate-700 bg-white"></canvas>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button type="button" id="pp-dl" disabled class="py-3 rounded-xl bg-brand-500 disabled:opacity-40 text-white font-bold text-sm">Download 4×6 PNG</button>
          <button type="button" id="pp-hd" disabled class="py-3 rounded-xl bg-accent-500 disabled:opacity-40 text-white font-bold text-sm">HD No-Watermark (Ad/Pro)</button>
        </div>
      </div>
    </div>`;

  const render = () => {
    const c = document.getElementById('pp-canvas'), ctx = c.getContext('2d');
    ctx.fillStyle = document.getElementById('pp-bg').value;
    ctx.fillRect(0, 0, c.width, c.height);
    if (!img) {
      ctx.fillStyle = '#64748b'; ctx.font = 'bold 42px Poppins, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Upload photo for 4×6 Passport Sheet', 900, 600);
      return;
    }
    const pw = 400, ph = 514, cols = copies === 4 ? 2 : (copies === 6 ? 3 : 4), rows = 2;
    const gx = (c.width - cols * pw) / (cols + 1), gy = (c.height - rows * ph) / (rows + 1);
    const tr = pw / ph, sr = img.width / img.height;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (sr > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; } else { sh = img.width / tr; sy = (img.height - sh) / 2; }
    const bdr = document.getElementById('pp-border').value;
    for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
      const x = gx + col * (pw + gx), y = gy + r * (ph + gy);
      ctx.drawImage(img, sx, sy, sw, sh, x, y, pw, ph);
      if (bdr === 'thin') { ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 4; ctx.strokeRect(x, y, pw, ph); }
    }
  };
  const onFile = async f => {
    if (!f) return;
    img = await loadImage(await fileToDataUrl(f));
    document.getElementById('pp-dl').disabled = false;
    document.getElementById('pp-hd').disabled = false;
    render();
  };
  render();
  document.getElementById('pp-file').onchange = e => onFile(e.target.files[0]);
  bindDropzone('pp-drop', fs => onFile(fs[0]));
  document.getElementById('pp-border').onchange = render;
  document.getElementById('pp-bg').onchange = render;
  document.querySelectorAll('.pp-n').forEach(b => b.onclick = () => {
    copies = parseInt(b.dataset.n, 10);
    document.querySelectorAll('.pp-n').forEach(x => {
      const act = parseInt(x.dataset.n, 10) === copies;
      x.className = `pp-n py-2.5 min-h-[40px] rounded-xl text-xs font-bold border tabular-nums ${act ? FW_PILL_ACTIVE : FW_PILL_IDLE}`;
    });
    render();
  });
  document.getElementById('pp-dl').onclick = () => img && triggerDownloadDataUrl(document.getElementById('pp-canvas').toDataURL('image/png'), `FormWaala_Passport_${copies}.png`, id);
  document.getElementById('pp-hd').onclick = () => img && openRewardUnlock(() => triggerDownloadDataUrl(document.getElementById('pp-canvas').toDataURL('image/png'), `FormWaala_Passport_${copies}_HD.png`, id));
};

/* -------------------------------------------------------------------------
   3. SIGNATURE RESIZER (10KB–20KB)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['signature-resizer'] = (root, id) => {
  let img = null, targetKB = 20, outBlob = null;
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-4">
        ${stepLabel(1, 'Upload Signature Image')}
        <label id="sg-drop" class="dropzone-label block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center cursor-pointer bg-slate-50 dark:bg-slate-900">
          <input type="file" accept="image/*" aria-label="Upload signature image" class="sr-only" id="sg-file" />
          <p class="font-semibold text-sm">Upload Signature on White Paper</p>
        </label>
        ${stepLabel(2, 'Preset Dimensions & Size')}
        <div class="grid grid-cols-2 gap-2 text-xs">
          <select id="sg-dim" aria-label="Signature dimensions" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <option value="200x80">200 × 80 px (SSC/UPSC)</option>
            <option value="140x60">140 × 60 px (IBPS/Bank)</option>
            <option value="0x0">Keep Original Ratio</option>
          </select>
          <select id="sg-kb" aria-label="Maximum signature file size" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <option value="10">Max 10 KB</option>
            <option value="15">Max 15 KB</option>
            <option value="20" selected>Max 20 KB</option>
            <option value="50">Max 50 KB</option>
          </select>
        </div>
      </div>
      <div class="lg:col-span-7 space-y-4">
        ${stepLabel(3, 'Preview & Download')}
        <div class="flex justify-between text-xs font-bold border-y border-slate-200 dark:border-slate-800 py-2.5">
          <span>Output Size: <span id="sg-out-kb" class="text-brand-600 dark:text-brand-200 tabular-nums">--</span></span>
          <span>Target: <span id="sg-tgt-kb" class="tabular-nums">20 KB</span></span>
        </div>
        <div id="sg-prev" class="min-h-[160px] flex items-center justify-center bg-slate-50 dark:bg-slate-900 rounded-xl p-4 text-sm text-slate-400">Preview appears here</div>
        <button type="button" id="sg-dl" disabled class="w-full py-3 rounded-xl bg-brand-500 disabled:opacity-40 text-white font-bold text-sm">Download Signature JPG</button>
      </div>
    </div>`;

  const run = async () => {
    if (!img) return;
    targetKB = parseInt(document.getElementById('sg-kb').value, 10);
    document.getElementById('sg-tgt-kb').textContent = targetKB + ' KB';
    const [w, h] = document.getElementById('sg-dim').value.split('x').map(Number);
    outBlob = await compressImageToKB(img, targetKB, w || 0, h || 0);
    document.getElementById('sg-prev').innerHTML = `<img src="${fwCreateTrackedUrl('sg-prev', outBlob)}" alt="Signature preview" class="max-h-36 border border-slate-200 bg-white p-2 rounded" />`;
    document.getElementById('sg-out-kb').textContent = formatBytes(outBlob.size);
    document.getElementById('sg-dl').disabled = false;
  };
  const onFile = async f => { if (!f) return; img = await loadImage(await fileToDataUrl(f)); run(); };
  document.getElementById('sg-file').onchange = e => onFile(e.target.files[0]);
  bindDropzone('sg-drop', fs => onFile(fs[0]));
  document.getElementById('sg-dim').onchange = run;
  document.getElementById('sg-kb').onchange = run;
  document.getElementById('sg-dl').onclick = () => outBlob && triggerDownloadBlob(outBlob, `FormWaala_Signature_${targetKB}KB.jpg`, id);
};

/* -------------------------------------------------------------------------
   4. PDF SCANNER (Magic B&W / High-Contrast Filter)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['pdf-scanner'] = (root, id) => {
  let pages = [], filter = 'bw';
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-4">
        ${stepLabel(1, 'Capture or Upload Document Photos')}
        <label class="dropzone-label block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center cursor-pointer bg-slate-50 dark:bg-slate-900">
          <input type="file" accept="image/*" capture="environment" multiple aria-label="Capture or upload document photos" class="sr-only" id="sc-file" />
          <p class="font-semibold text-sm">Camera / Gallery Upload</p>
        </label>
        ${stepLabel(2, 'Choose Scan Filter')}
        <div class="grid grid-cols-3 gap-2">
          <button type="button" data-f="orig" class="sc-f py-2 min-h-[40px] rounded-xl text-xs font-bold border ${FW_PILL_IDLE}">Original</button>
          <button type="button" data-f="magic" class="sc-f py-2 min-h-[40px] rounded-xl text-xs font-bold border ${FW_PILL_IDLE}">Magic Color</button>
          <button type="button" data-f="bw" class="sc-f py-2 min-h-[40px] rounded-xl text-xs font-bold border ${FW_PILL_ACTIVE}">B&amp;W Scan</button>
        </div>
        <button type="button" id="sc-dl" class="w-full py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Export Scanned PDF</button>
      </div>
      <div class="lg:col-span-7 space-y-3">
        ${stepLabel(3, 'Scanned Pages Preview')}
        <div id="sc-grid" class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-slate-400">No pages scanned yet.</div>
      </div>
    </div>`;

  const filterCache = new Map();
  const applyFilter = (img, mode) => {
    const key = `${pages.indexOf(img)}:${mode}`;
    if (filterCache.has(key)) return filterCache.get(key);
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d');
    if (mode === 'bw') ctx.filter = 'grayscale(100%) contrast(185%) brightness(112%)';
    else if (mode === 'magic') ctx.filter = 'contrast(135%) saturate(120%) brightness(106%)';
    ctx.drawImage(img, 0, 0);
    const dataUrl = c.toDataURL('image/jpeg', 0.85);
    filterCache.set(key, dataUrl);
    return dataUrl;
  };
  const render = () => {
    const g = document.getElementById('sc-grid');
    if (!pages.length) { g.textContent = 'No pages scanned yet.'; return; }
    g.innerHTML = pages.map((p, i) => `<div class="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700"><img src="${applyFilter(p, filter)}" alt="Scan ${i + 1}" class="w-full h-36 object-cover bg-white" /><div class="p-1.5 flex justify-between items-center text-xs bg-white dark:bg-slate-900"><span>Page ${i + 1}</span><button type="button" data-rm="${i}" aria-label="Remove scanned page ${i + 1}" class="sc-rm min-w-[36px] min-h-[36px] text-rose-600 dark:text-rose-300 font-bold rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/30">✕</button></div></div>`).join('');
    g.querySelectorAll('.sc-rm').forEach(b => b.onclick = () => { pages.splice(+b.dataset.rm, 1); filterCache.clear(); render(); });
  };
  document.getElementById('sc-file').onchange = async e => {
    for (const f of e.target.files) pages.push(await loadImage(await fileToDataUrl(f)));
    render();
  };
  document.querySelectorAll('.sc-f').forEach(b => b.onclick = () => {
    filter = b.dataset.f;
    document.querySelectorAll('.sc-f').forEach(x => x.className = `sc-f py-2 min-h-[40px] rounded-xl text-xs font-bold border ${x.dataset.f === filter ? FW_PILL_ACTIVE : FW_PILL_IDLE}`);
    render();
  });
  document.getElementById('sc-dl').onclick = async () => {
    if (!pages.length) return showToast('Add at least one document photo.');
    try {
      const JsPDF = await ensureJsPdf();
      const doc = new JsPDF('p', 'mm', 'a4');
      pages.forEach((im, idx) => {
        if (idx > 0) doc.addPage();
        const url = applyFilter(im, filter);
        const r = Math.min(190 / im.width, 277 / im.height);
        const w = im.width * r, h = im.height * r;
        doc.addImage(url, 'JPEG', (210 - w) / 2, (297 - h) / 2, w, h);
      });
      triggerDownloadBlob(doc.output('blob'), 'FormWaala_Scanned.pdf', id);
    } catch (e) { showToast('Could not generate PDF: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   5. PDF MERGE (Lazy pdf-lib)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['pdf-merge'] = (root, id) => {
  let files = [];
  root.innerHTML = `
    <div class="space-y-5">
      ${stepLabel(1, 'Upload Multiple PDF Files')}
      <label id="pm-drop" class="dropzone-label block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center cursor-pointer bg-slate-50 dark:bg-slate-900">
        <input type="file" accept="application/pdf" multiple aria-label="Upload multiple PDF files to merge" class="sr-only" id="pm-file" />
        <p class="font-semibold text-sm">Tap or Drop 2+ PDF files</p>
      </label>
      ${stepLabel(2, 'Reorder Files')}
      <div id="pm-list" class="divide-y divide-slate-200 dark:divide-slate-800 text-sm text-slate-500">No PDFs selected.</div>
      ${stepLabel(3, 'Merge & Download')}
      <button type="button" id="pm-dl" class="px-6 py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Merge PDFs &amp; Download</button>
    </div>`;

  const render = () => {
    const l = document.getElementById('pm-list');
    if (!files.length) { l.textContent = 'No PDFs selected.'; return; }
    l.innerHTML = files.map((f, i) => `<div class="py-2.5 flex items-center justify-between gap-2"><span class="truncate font-medium text-slate-900 dark:text-white">${i + 1}. ${fwEscape(f.name)} (${formatBytes(f.size)})</span><div class="flex gap-1 shrink-0"><button type="button" data-mv="${i}:-1" aria-label="Move file ${i + 1} up" class="pm-act min-w-[36px] min-h-[36px] rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold">↑</button><button type="button" data-mv="${i}:1" aria-label="Move file ${i + 1} down" class="pm-act min-w-[36px] min-h-[36px] rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold">↓</button><button type="button" data-rm="${i}" aria-label="Remove file ${i + 1}" class="pm-rm min-w-[36px] min-h-[36px] rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-300 text-xs font-bold">✕</button></div></div>`).join('');
    l.querySelectorAll('.pm-act').forEach(b => b.onclick = () => {
      const [idx, dir] = b.dataset.mv.split(':').map(Number);
      const t = idx + dir; if (t < 0 || t >= files.length) return;
      [files[idx], files[t]] = [files[t], files[idx]]; render();
    });
    l.querySelectorAll('.pm-rm').forEach(b => b.onclick = () => { files.splice(+b.dataset.rm, 1); render(); });
  };
  document.getElementById('pm-file').onchange = e => { files.push(...e.target.files); render(); };
  bindDropzone('pm-drop', fs => { files.push(...Array.from(fs).filter(x => x.type === 'application/pdf')); render(); });
  document.getElementById('pm-dl').onclick = async () => {
    if (files.length < 2) return showToast('Add at least 2 PDF files to merge.');
    showToast('Loading PDF engine...');
    try {
      const { PDFDocument } = await ensurePdfLib();
      const merged = await PDFDocument.create();
      for (const f of files) {
        const doc = await PDFDocument.load(await f.arrayBuffer());
        const copied = await merged.copyPages(doc, doc.getPageIndices());
        copied.forEach(p => merged.addPage(p));
      }
      const bytes = await merged.save();
      triggerDownloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'FormWaala_Merged.pdf', id);
    } catch (e) { showToast('Could not merge PDF: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   6. PDF SPLIT (Lazy pdf-lib)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['pdf-split'] = (root, id) => {
  let file = null, total = 0;
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Upload PDF File')}
      <input type="file" accept="application/pdf" id="ps-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      <p id="ps-info" class="text-xs text-slate-500">Select a PDF to see total page count.</p>
      ${stepLabel(2, 'Enter Page Range (e.g. 1-3, 5)')}
      <input type="text" id="ps-range" value="1" placeholder="1-2, 4" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
      ${stepLabel(3, 'Extract & Download')}
      <button type="button" id="ps-dl" class="px-6 py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Extract Selected Pages</button>
    </div>`;

  document.getElementById('ps-file').onchange = async e => {
    file = e.target.files[0]; if (!file) return;
    try {
      const { PDFDocument } = await ensurePdfLib();
      const doc = await PDFDocument.load(await file.arrayBuffer());
      total = doc.getPageCount();
      document.getElementById('ps-info').textContent = `Loaded: ${file.name} (${total} pages)`;
      document.getElementById('ps-range').value = total > 1 ? `1-${Math.min(2, total)}` : '1';
    } catch (err) { showToast('Failed to read PDF.'); }
  };
  document.getElementById('ps-dl').onclick = async () => {
    if (!file) return showToast('Upload a PDF first.');
    const indices = parsePageRanges(document.getElementById('ps-range').value, total);
    if (!indices.length) return showToast('Enter a valid page range.');
    const { PDFDocument } = await ensurePdfLib();
    const src = await PDFDocument.load(await file.arrayBuffer());
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, indices);
    copied.forEach(p => out.addPage(p));
    triggerDownloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), 'FormWaala_Split.pdf', id);
  };
};

/* -------------------------------------------------------------------------
   7. PDF COMPRESSOR (Lazy pdf.js + jsPDF)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['pdf-compressor'] = (root, id) => {
  let file = null;
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Upload PDF to Compress')}
      <input type="file" accept="application/pdf" id="pc-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      ${stepLabel(2, 'Compression Level')}
      <select id="pc-q" class="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
        <option value="0.45:1.1">Extreme (Smallest Size for Govt Portals)</option>
        <option value="0.65:1.4" selected>Recommended (Balanced Quality)</option>
        <option value="0.82:1.7">Light (High Readability)</option>
      </select>
      ${stepLabel(3, 'Compress & Download')}
      <p id="pc-status" class="text-xs text-slate-500">Original: --</p>
      <button type="button" id="pc-dl" class="px-6 py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Compress PDF Now</button>
    </div>`;

  document.getElementById('pc-file').onchange = e => {
    file = e.target.files[0];
    document.getElementById('pc-status').textContent = file ? `Original: ${formatBytes(file.size)}` : 'Original: --';
  };
  document.getElementById('pc-dl').onclick = async () => {
    if (!file) return showToast('Upload a PDF first.');
    const [qual, scale] = document.getElementById('pc-q').value.split(':').map(Number);
    document.getElementById('pc-status').textContent = 'Compressing pages locally...';
    try {
      const pdfjs = await ensurePdfJs();
      const JsPDF = await ensureJsPdf();
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const doc = new JsPDF('p', 'mm', 'a4');
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale });
        const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        if (i > 1) doc.addPage();
        doc.addImage(c.toDataURL('image/jpeg', qual), 'JPEG', 0, 0, 210, 297);
      }
      const blob = doc.output('blob');
      document.getElementById('pc-status').textContent = `Original: ${formatBytes(file.size)} → Compressed: ${formatBytes(blob.size)}`;
      triggerDownloadBlob(blob, 'FormWaala_Compressed.pdf', id);
    } catch (e) { showToast('Compression failed: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   8. PDF PASSWORD PROTECT (Native jsPDF Encryption + pdf.js)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['pdf-password'] = (root, id) => {
  let file = null;
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Upload PDF Document')}
      <input type="file" accept="application/pdf" id="pw-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      ${stepLabel(2, 'Set Password')}
      <input type="password" id="pw-pass" placeholder="Enter strong password" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
      ${stepLabel(3, 'Encrypt & Download')}
      <p id="pw-status" class="text-xs text-slate-500">Encrypted 100% locally using standard PDF encryption.</p>
      <button type="button" id="pw-dl" class="px-6 py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Lock PDF with Password</button>
    </div>`;

  document.getElementById('pw-file').onchange = e => { file = e.target.files[0]; };
  document.getElementById('pw-dl').onclick = async () => {
    const pass = document.getElementById('pw-pass').value;
    if (!file || !pass) return showToast('Upload a PDF and enter a password.');
    document.getElementById('pw-status').textContent = 'Encrypting locally...';
    try {
      const pdfjs = await ensurePdfJs();
      const JsPDF = await ensureJsPdf();
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const doc = new JsPDF({
        orientation: 'p', unit: 'mm', format: 'a4',
        encryption: { userPassword: pass, ownerPassword: pass + '_owner', userPermissions: ['print'] }
      });
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 1.5 });
        const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        if (i > 1) doc.addPage();
        doc.addImage(c.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, 210, 297);
      }
      document.getElementById('pw-status').textContent = 'Done! PDF is password protected.';
      triggerDownloadBlob(doc.output('blob'), 'FormWaala_Protected.pdf', id);
    } catch (e) { showToast('Encryption failed: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   9. PDF TO IMAGE / IMAGE TO PDF
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['pdf-to-image'] = (root, id) => {
  root.innerHTML = `
    <div class="space-y-5">
      <div class="flex gap-2">
        <button type="button" id="p2i-m1" class="px-4 py-2 rounded-xl text-sm font-bold bg-brand-500 text-white">PDF → JPG</button>
        <button type="button" id="p2i-m2" class="px-4 py-2 rounded-xl text-sm font-bold bg-slate-100 dark:bg-slate-800">Images → PDF</button>
      </div>
      <div id="p2i-pdf-box" class="space-y-4">
        ${stepLabel(1, 'Upload PDF')}
        <input type="file" accept="application/pdf" id="p2i-pdf-in" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
        <div id="p2i-out" class="grid grid-cols-2 sm:grid-cols-3 gap-3"></div>
      </div>
      <div id="p2i-img-box" class="hidden space-y-4">
        ${stepLabel(1, 'Upload Multiple Images')}
        <input type="file" accept="image/*" multiple id="p2i-img-in" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
        <button type="button" id="p2i-img-dl" class="px-6 py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Convert Images to PDF</button>
      </div>
    </div>`;

  let imgs = [];
  document.getElementById('p2i-m1').onclick = () => {
    document.getElementById('p2i-pdf-box').classList.remove('hidden');
    document.getElementById('p2i-img-box').classList.add('hidden');
    document.getElementById('p2i-m1').className = 'px-4 py-2 rounded-xl text-sm font-bold bg-brand-500 text-white';
    document.getElementById('p2i-m2').className = 'px-4 py-2 rounded-xl text-sm font-bold bg-slate-100 dark:bg-slate-800';
  };
  document.getElementById('p2i-m2').onclick = () => {
    document.getElementById('p2i-pdf-box').classList.add('hidden');
    document.getElementById('p2i-img-box').classList.remove('hidden');
    document.getElementById('p2i-m2').className = 'px-4 py-2 rounded-xl text-sm font-bold bg-brand-500 text-white';
    document.getElementById('p2i-m1').className = 'px-4 py-2 rounded-xl text-sm font-bold bg-slate-100 dark:bg-slate-800';
  };
  document.getElementById('p2i-pdf-in').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const out = document.getElementById('p2i-out'); out.textContent = 'Rendering PDF pages...';
    const pdfjs = await ensurePdfJs();
    const pdf = await pdfjs.getDocument({ data: await f.arrayBuffer() }).promise;
    out.innerHTML = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const p = await pdf.getPage(i), vp = p.getViewport({ scale: 1.5 });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
      await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      const url = c.toDataURL('image/jpeg', 0.9);
      const wrap = document.createElement('div');
      wrap.className = 'border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden';
      wrap.innerHTML = `<img src="${url}" alt="Page ${i}" class="w-full h-40 object-contain bg-slate-50" /><button type="button" class="w-full py-1.5 bg-brand-500 text-white text-xs font-bold">Download Page ${i}</button>`;
      wrap.querySelector('button').onclick = () => triggerDownloadDataUrl(url, `FormWaala_Page_${i}.jpg`, id);
      out.appendChild(wrap);
    }
  };
  document.getElementById('p2i-img-in').onchange = async e => {
    imgs = [];
    for (const f of e.target.files) {
      const url = await fileToDataUrl(f);
      imgs.push({ im: await loadImage(url), url });
    }
    showToast(`${imgs.length} images ready.`);
  };
  document.getElementById('p2i-img-dl').onclick = async () => {
    if (!imgs.length) return showToast('Select images first.');
    try {
      const JsPDF = await ensureJsPdf();
      const doc = new JsPDF('p', 'mm', 'a4');
      imgs.forEach((item, i) => {
        if (i > 0) doc.addPage();
        const r = Math.min(190 / item.im.width, 277 / item.im.height);
        const w = item.im.width * r, h = item.im.height * r;
        doc.addImage(imageToJpegDataUrl(item.im, 0.92), 'JPEG', (210 - w) / 2, (297 - h) / 2, w, h);
      });
      triggerDownloadBlob(doc.output('blob'), 'FormWaala_Images.pdf', id);
    } catch (e) { showToast('Conversion failed: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   10. METADATA / EXIF REMOVER
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['metadata-remover'] = (root, id) => {
  let outBlob = null, name = 'clean.jpg';
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Upload Photo with EXIF / GPS Data')}
      <input type="file" accept="image/*" id="md-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      ${stepLabel(2, 'Clean Summary')}
      <div id="md-info" class="py-3 border-y border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400">Upload an image to strip camera model, timestamp, GPS location &amp; software tags.</div>
      ${stepLabel(3, 'Download Clean Photo')}
      <button type="button" id="md-dl" disabled class="px-6 py-3 rounded-xl bg-brand-500 disabled:opacity-40 text-white font-bold text-sm">Download Metadata-Free JPG</button>
    </div>`;

  document.getElementById('md-file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    name = 'Clean_' + f.name.replace(/\.[^.]+$/, '.jpg');
    const im = await loadImage(await fileToDataUrl(f));
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    c.getContext('2d').drawImage(im, 0, 0);
    outBlob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.94));
    document.getElementById('md-info').innerHTML = `<strong>Original:</strong> ${fwEscape(f.name)} (${formatBytes(f.size)}) → <strong>Cleaned:</strong> ${im.width}×${im.height}px (${formatBytes(outBlob.size)}) — EXIF/GPS tags stripped.`;
    document.getElementById('md-dl').disabled = false;
  };
  document.getElementById('md-dl').onclick = () => outBlob && triggerDownloadBlob(outBlob, name, id);
};

/* -------------------------------------------------------------------------
   11. ASSIGNMENT PDF MAKER
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['assignment-pdf-maker'] = (root, id) => {
  let pages = [];
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-4">
        ${stepLabel(1, 'Cover Page Details (Optional)')}
        <label class="flex items-center justify-between text-sm font-semibold"><span>Include A4 Cover Page</span><input type="checkbox" id="as-cov" checked class="w-4 h-4" /></label>
        <div class="space-y-2">
          <input type="text" id="as-college" placeholder="School / College Name" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input type="text" id="as-subject" placeholder="Subject" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <div class="grid grid-cols-2 gap-2">
            <input type="text" id="as-name" placeholder="Student Name" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            <input type="text" id="as-roll" placeholder="Roll No." class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          </div>
        </div>
        ${stepLabel(2, 'Add Notebook Photos')}
        <input type="file" accept="image/*" multiple id="as-files" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
        <button type="button" id="as-dl" class="w-full py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Generate &amp; Download PDF</button>
      </div>
      <div class="lg:col-span-7 space-y-3">
        ${stepLabel(3, 'Selected Pages')}
        <div id="as-grid" class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-slate-400">No pages added yet.</div>
      </div>
    </div>`;

  const render = () => {
    const g = document.getElementById('as-grid');
    if (!pages.length) { g.textContent = 'No pages added yet.'; return; }
    g.innerHTML = pages.map((p, i) => `<div class="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700"><img src="${p.url}" alt="Page ${i + 1}" class="w-full h-32 object-cover" /><div class="p-1.5 flex justify-between items-center bg-white dark:bg-slate-900 text-xs"><span>#${i + 1}</span><button type="button" data-rm="${i}" aria-label="Remove page ${i + 1}" class="as-rm min-w-[36px] min-h-[36px] text-rose-600 dark:text-rose-300 font-bold rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/30">✕</button></div></div>`).join('');
    g.querySelectorAll('.as-rm').forEach(b => b.onclick = () => { pages.splice(+b.dataset.rm, 1); render(); });
  };
  document.getElementById('as-files').onchange = async e => {
    for (const f of e.target.files) {
      const url = await fileToDataUrl(f);
      pages.push({ url, im: await loadImage(url) });
    }
    render();
  };
  document.getElementById('as-dl').onclick = async () => {
    const cov = document.getElementById('as-cov').checked;
    if (!cov && !pages.length) return showToast('Add images or enable Cover Page.');
    try {
      const JsPDF = await ensureJsPdf();
      const doc = new JsPDF('p', 'mm', 'a4');
      let first = true;
      if (cov) {
        first = false;
        doc.setDrawColor(26, 115, 232); doc.setLineWidth(1.5); doc.rect(12, 12, 186, 273);
        doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
        doc.text(document.getElementById('as-college').value || 'ASSIGNMENT SUBMISSION', 105, 65, { align: 'center' });
        doc.setFontSize(17); doc.setTextColor(26, 115, 232);
        doc.text(document.getElementById('as-subject').value || 'Subject Title', 105, 100, { align: 'center' });
        doc.setFont('helvetica', 'normal'); doc.setFontSize(14); doc.setTextColor(30, 41, 59);
        doc.text(`Student: ${document.getElementById('as-name').value || '_____________'}`, 40, 155);
        doc.text(`Roll No: ${document.getElementById('as-roll').value || '_____________'}`, 40, 170);
        doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 40, 185);
      }
      pages.forEach(p => {
        if (!first) doc.addPage(); first = false;
        const r = Math.min(190 / p.im.width, 277 / p.im.height);
        const w = p.im.width * r, h = p.im.height * r;
        doc.addImage(imageToJpegDataUrl(p.im, 0.9), 'JPEG', (210 - w) / 2, (297 - h) / 2, w, h);
      });
      triggerDownloadBlob(doc.output('blob'), 'FormWaala_Assignment.pdf', id);
    } catch (e) { showToast('Could not generate PDF: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   12 & 17. OCR HELPER (Lazy Tesseract.js — Notes OCR & Hindi OCR)
   ------------------------------------------------------------------------- */
function mountOcrTool(root, id, defaultLang) {
  root.innerHTML = `
    <div class="space-y-5 max-w-3xl">
      ${stepLabel(1, 'Upload Note / Printed Image')}
      <input type="file" accept="image/*" id="ocr-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      ${stepLabel(2, 'Language & Extract')}
      <div class="flex flex-wrap gap-2 items-center">
        <select id="ocr-lang" class="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <option value="hin+eng" ${defaultLang === 'hin+eng' ? 'selected' : ''}>Hindi + English</option>
          <option value="hin" ${defaultLang === 'hin' ? 'selected' : ''}>Hindi (Devanagari)</option>
          <option value="eng" ${defaultLang === 'eng' ? 'selected' : ''}>English Only</option>
        </select>
        <button type="button" id="ocr-run" class="px-5 py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Extract Text (OCR)</button>
        <span id="ocr-status" class="text-xs text-slate-500">OCR model loads only when you click Extract.</span>
      </div>
      ${stepLabel(3, 'Editable Text Output')}
      <textarea id="ocr-out" rows="8" placeholder="Extracted text will appear here..." class="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm resize-y"></textarea>
      <div class="flex gap-2">
        <button type="button" id="ocr-copy" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold">Copy Text</button>
        <button type="button" id="ocr-dl" class="px-4 py-2 rounded-xl bg-accent-500 text-white text-sm font-bold">Download .txt</button>
      </div>
    </div>`;

  let file = null;
  document.getElementById('ocr-file').onchange = e => { file = e.target.files[0]; };
  document.getElementById('ocr-run').onclick = async () => {
    if (!file) return showToast('Upload an image first.');
    const st = document.getElementById('ocr-status');
    st.textContent = 'Loading Tesseract OCR engine...';
    try {
      await loadScriptOnce(FW_CDN.tesseract);
      const lang = document.getElementById('ocr-lang').value;
      const res = await window.Tesseract.recognize(file, lang, {
        logger: m => { if (m.status) st.textContent = `${m.status} ${Math.round((m.progress || 0) * 100)}%`; }
      });
      document.getElementById('ocr-out').value = res.data.text || '';
      st.textContent = 'Done!';
    } catch (e) { st.textContent = 'OCR failed: ' + e.message; }
  };
  document.getElementById('ocr-copy').onclick = () => {
    navigator.clipboard?.writeText(document.getElementById('ocr-out').value || '');
    showToast('Copied to clipboard!');
  };
  document.getElementById('ocr-dl').onclick = () => {
    const txt = document.getElementById('ocr-out').value;
    if (!txt) return showToast('No text to download.');
    triggerDownloadBlob(new Blob([txt], { type: 'text/plain;charset=utf-8' }), 'FormWaala_OCR.txt', id);
  };
}
TOOL_RENDERERS['notes-ocr'] = (root, id) => mountOcrTool(root, id, 'hin+eng');
TOOL_RENDERERS['hindi-ocr'] = (root, id) => mountOcrTool(root, id, 'hin');

/* -------------------------------------------------------------------------
   13. VIDEO COMPRESSOR (Real Client-Side Canvas + MediaRecorder)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['video-compressor'] = (root, id) => {
  let file = null, outBlob = null;
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Select Video File')}
      <input type="file" accept="video/*" id="vc-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      ${stepLabel(2, 'Output Quality')}
      <select id="vc-preset" class="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
        <option value="640:700000">WhatsApp Compact (480p • ~700 kbps)</option>
        <option value="854:1200000" selected>Balanced (540p • ~1.2 Mbps)</option>
        <option value="1280:2200000">HD Share (720p • ~2.2 Mbps)</option>
      </select>
      ${stepLabel(3, 'Compress & Download')}
      <p id="vc-status" class="text-xs text-slate-500">Runs directly in your browser (exports WebM).</p>
      <div class="flex gap-2">
        <button type="button" id="vc-run" class="px-5 py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Start Compression</button>
        <button type="button" id="vc-dl" disabled class="px-5 py-2.5 rounded-xl bg-accent-500 disabled:opacity-40 text-white font-bold text-sm">Download Video</button>
      </div>
    </div>`;

  document.getElementById('vc-file').onchange = e => {
    file = e.target.files[0];
    document.getElementById('vc-status').textContent = file ? `Selected: ${file.name} (${formatBytes(file.size)})` : '';
  };
  document.getElementById('vc-run').onclick = async () => {
    if (!file) return showToast('Select a video file first.');
    if (!window.MediaRecorder) return showToast('MediaRecorder not supported in this browser.');
    const [maxW, bps] = document.getElementById('vc-preset').value.split(':').map(Number);
    const st = document.getElementById('vc-status');
    const video = document.createElement('video');
    video.src = fwCreateTrackedUrl('vc-video', file);
    video.muted = true;
    await new Promise(r => { video.onloadedmetadata = r; });
    const scale = Math.min(1, maxW / video.videoWidth);
    const c = document.createElement('canvas');
    c.width = Math.round(video.videoWidth * scale);
    c.height = Math.round(video.videoHeight * scale);
    const ctx = c.getContext('2d');
    const stream = c.captureStream(24);
    const rec = new MediaRecorder(stream, { videoBitsPerSecond: bps });
    const chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      outBlob = new Blob(chunks, { type: 'video/webm' });
      st.textContent = `Done! ${formatBytes(file.size)} → ${formatBytes(outBlob.size)}`;
      document.getElementById('vc-dl').disabled = false;
    };
    rec.start();
    await video.play();
    const draw = () => {
      if (video.paused || video.ended) { rec.stop(); return; }
      ctx.drawImage(video, 0, 0, c.width, c.height);
      st.textContent = `Compressing... ${Math.round((video.currentTime / (video.duration || 1)) * 100)}%`;
      requestAnimationFrame(draw);
    };
    draw();
  };
  document.getElementById('vc-dl').onclick = () => outBlob && triggerDownloadBlob(outBlob, 'FormWaala_Compressed.webm', id);
};

/* -------------------------------------------------------------------------
   14. AUDIO TO TEXT (Web Speech API Dictation HI/EN)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['audio-to-text'] = (root, id) => {
  let rec = null, running = false;
  root.innerHTML = `
    <div class="space-y-5 max-w-3xl">
      ${stepLabel(1, 'Select Language & Start Mic')}
      <div class="flex flex-wrap gap-2 items-center">
        <select id="at-lang" class="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <option value="hi-IN">Hindi (हिंदी)</option>
          <option value="en-IN">English (India)</option>
        </select>
        <button type="button" id="at-btn" class="px-5 py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Start Speaking</button>
        <span id="at-st" class="text-xs text-slate-500">Idle</span>
      </div>
      ${stepLabel(2, 'Live Transcript')}
      <textarea id="at-out" rows="8" placeholder="Your spoken words appear here..." class="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"></textarea>
      ${stepLabel(3, 'Copy or Download')}
      <div class="flex gap-2">
        <button type="button" id="at-copy" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold">Copy</button>
        <button type="button" id="at-dl" class="px-4 py-2 rounded-xl bg-accent-500 text-white text-sm font-bold">Download .txt</button>
      </div>
    </div>`;

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  document.getElementById('at-btn').onclick = () => {
    if (!SR) return showToast('Speech recognition is supported in Chrome/Edge.');
    if (running && rec) { rec.stop(); return; }
    rec = new SR(); rec.continuous = true; rec.interimResults = true;
    rec.lang = document.getElementById('at-lang').value;
    rec.onstart = () => { running = true; document.getElementById('at-st').textContent = 'Listening...'; document.getElementById('at-btn').textContent = 'Stop Mic'; };
    rec.onend = () => { running = false; document.getElementById('at-st').textContent = 'Stopped'; document.getElementById('at-btn').textContent = 'Start Speaking'; };
    rec.onresult = e => {
      let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' ';
      document.getElementById('at-out').value = t.trim();
    };
    rec.start();
  };
  document.getElementById('at-copy').onclick = () => { navigator.clipboard?.writeText(document.getElementById('at-out').value || ''); showToast('Copied!'); };
  document.getElementById('at-dl').onclick = () => triggerDownloadBlob(new Blob([document.getElementById('at-out').value || ''], { type: 'text/plain;charset=utf-8' }), 'FormWaala_Dictation.txt', id);
};

/* -------------------------------------------------------------------------
   15. RESUME MAKER (5 ATS-Friendly Templates)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['resume-maker'] = (root, id) => {
  let tpl = FW_RESUME_TEMPLATES[0];
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-3">
        ${stepLabel(1, 'Select Template (5 ATS Styles)')}
        <div class="flex flex-wrap gap-1.5">
          ${FW_RESUME_TEMPLATES.map((t, i) => `<button type="button" data-i="${i}" class="rm-t px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold border ${i === 0 ? FW_PILL_ACTIVE : FW_PILL_IDLE}">${t.name}</button>`).join('')}
        </div>
        ${stepLabel(2, 'Enter Details')}
        <input id="rm-name" value="Rahul Sharma" placeholder="Full Name" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="rm-role" value="Junior Software Developer" placeholder="Target Role" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="rm-contact" value="rahul@email.com • +91 98765 43210 • Jaipur, India" placeholder="Email • Phone • City" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <textarea id="rm-summary" rows="2" placeholder="Summary" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">Detail-oriented graduate with hands-on web development and problem-solving skills.</textarea>
        <textarea id="rm-exp" rows="2" placeholder="Experience / Projects" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">Built responsive billing &amp; form tools using HTML, CSS and JavaScript (2025–2026).</textarea>
        <input id="rm-edu" value="B.Tech Computer Science — RTU Kota (2025) • 8.2 CGPA" placeholder="Education" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="rm-skills" value="HTML, CSS, JavaScript, Excel, Hindi &amp; English" placeholder="Skills" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="rm-dl" class="py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Download PDF</button>
          <button type="button" onclick="window.print()" class="py-2.5 rounded-xl bg-slate-800 text-white font-bold text-sm">Print</button>
        </div>
      </div>
      <div class="lg:col-span-7">
        ${stepLabel(3, 'Live A4 Preview')}
        <div id="rm-prev" class="print-target bg-white text-slate-900 rounded-xl border border-slate-200 overflow-hidden shadow-sm"></div>
      </div>
    </div>`;

  const render = () => {
    const g = id2 => document.getElementById(id2).value;
    document.getElementById('rm-prev').innerHTML = `
      <div style="background:${tpl.headerBg};color:${tpl.headerText};border-bottom:3px solid ${tpl.accent}" class="p-6">
        <h3 class="text-2xl font-extrabold">${fwEscape(g('rm-name'))}</h3>
        <p class="text-sm font-semibold opacity-90">${fwEscape(g('rm-role'))}</p>
        <p class="text-xs opacity-80 mt-1">${fwEscape(g('rm-contact'))}</p>
      </div>
      <div class="p-6 space-y-4 text-xs leading-relaxed">
        <div><h4 style="color:${tpl.accent}" class="font-bold uppercase tracking-wider mb-1">Summary</h4><p>${fwEscape(g('rm-summary'))}</p></div>
        <div><h4 style="color:${tpl.accent}" class="font-bold uppercase tracking-wider mb-1">Experience / Projects</h4><p>${fwEscape(g('rm-exp'))}</p></div>
        <div><h4 style="color:${tpl.accent}" class="font-bold uppercase tracking-wider mb-1">Education</h4><p>${fwEscape(g('rm-edu'))}</p></div>
        <div><h4 style="color:${tpl.accent}" class="font-bold uppercase tracking-wider mb-1">Skills</h4><p>${fwEscape(g('rm-skills'))}</p></div>
      </div>`;
  };
  render();
  ['rm-name', 'rm-role', 'rm-contact', 'rm-summary', 'rm-exp', 'rm-edu', 'rm-skills'].forEach(k => document.getElementById(k).oninput = render);
  document.querySelectorAll('.rm-t').forEach(b => b.onclick = () => {
    tpl = FW_RESUME_TEMPLATES[+b.dataset.i];
    document.querySelectorAll('.rm-t').forEach((x, idx) => x.className = `rm-t px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold border ${idx === +b.dataset.i ? FW_PILL_ACTIVE : FW_PILL_IDLE}`);
    render();
  });
  document.getElementById('rm-dl').onclick = async () => {
    try {
      const JsPDF = await ensureJsPdf();
      const doc = new JsPDF('p', 'mm', 'a4');
    const g = k => document.getElementById(k).value;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.text(g('rm-name'), 15, 25);
    doc.setFontSize(13); doc.setTextColor(26, 115, 232); doc.text(g('rm-role'), 15, 33);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(71, 85, 105); doc.text(g('rm-contact'), 15, 40);
    doc.line(15, 44, 195, 44);
    let y = 55;
    [['SUMMARY', 'rm-summary'], ['EXPERIENCE / PROJECTS', 'rm-exp'], ['EDUCATION', 'rm-edu'], ['SKILLS', 'rm-skills']].forEach(([title, key]) => {
      doc.setFont('helvetica', 'bold'); doc.setTextColor(26, 115, 232); doc.text(title, 15, y); y += 6;
      doc.setFont('helvetica', 'normal'); doc.setTextColor(15, 23, 42);
      const lines = doc.splitTextToSize(g(key), 180); doc.text(lines, 15, y); y += lines.length * 6 + 8;
    });
    triggerDownloadBlob(doc.output('blob'), 'FormWaala_Resume.pdf', id);
    } catch (e) { showToast('Could not generate resume PDF: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   16 & 29. BACKGROUND REMOVER & LOGO BACKGROUND REMOVER
   ------------------------------------------------------------------------- */
function mountBgRemover(root, id, label) {
  let img = null;
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-4">
        ${stepLabel(1, label)}
        <input type="file" accept="image/*" id="bg-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
        ${stepLabel(2, 'Cutout Sensitivity & New Background')}
        <div class="flex justify-between text-xs font-semibold"><span>Tolerance</span><span id="bg-tv" class="tabular-nums">38</span></div>
        <input type="range" id="bg-tol" min="10" max="110" value="38" class="w-full" />
        <select id="bg-fill" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <option value="transparent">Transparent PNG</option>
          <option value="#ffffff">Pure White</option>
          <option value="#dbeafe">Passport Light Blue</option>
        </select>
        <button type="button" id="bg-dl" disabled class="w-full py-3 rounded-xl bg-brand-500 disabled:opacity-40 text-white font-bold text-sm">Download PNG</button>
      </div>
      <div class="lg:col-span-7">
        ${stepLabel(3, 'Live Cutout Preview')}
        <canvas id="bg-canvas" class="w-full max-h-[340px] object-contain rounded-xl border border-slate-200 dark:border-slate-700 bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px]"></canvas>
      </div>
    </div>`;

  const render = () => {
    if (!img) return;
    const c = document.getElementById('bg-canvas'), ctx = c.getContext('2d');
    const max = 900, scale = Math.min(1, max / Math.max(img.width, img.height));
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const data = ctx.getImageData(0, 0, c.width, c.height), d = data.data;
    const r0 = d[0], g0 = d[1], b0 = d[2], tol = +document.getElementById('bg-tol').value;
    document.getElementById('bg-tv').textContent = tol;
    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.hypot(d[i] - r0, d[i + 1] - g0, d[i + 2] - b0);
      if (dist < tol) d[i + 3] = 0;
    }
    const fill = document.getElementById('bg-fill').value;
    ctx.putImageData(data, 0, 0);
    if (fill !== 'transparent') {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.globalCompositeOperation = 'source-over';
    }
    document.getElementById('bg-dl').disabled = false;
  };
  document.getElementById('bg-file').onchange = async e => { if (e.target.files[0]) { img = await loadImage(await fileToDataUrl(e.target.files[0])); render(); } };
  document.getElementById('bg-tol').oninput = render;
  document.getElementById('bg-fill').onchange = render;
  document.getElementById('bg-dl').onclick = () => triggerDownloadDataUrl(document.getElementById('bg-canvas').toDataURL('image/png'), `FormWaala_${id}.png`, id);
}
TOOL_RENDERERS['background-remover'] = (root, id) => mountBgRemover(root, id, 'Upload Portrait / Object Photo');
TOOL_RENDERERS['logo-bg-remover'] = (root, id) => mountBgRemover(root, id, 'Upload Shop Logo (Solid BG)');

/* -------------------------------------------------------------------------
   18. PDF WATERMARK ADDER (Lazy pdf-lib)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['pdf-watermark'] = (root, id) => {
  let file = null;
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Upload PDF File')}
      <input type="file" accept="application/pdf" id="wm-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      ${stepLabel(2, 'Watermark Text')}
      <input type="text" id="wm-text" value="CONFIDENTIAL" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
      ${stepLabel(3, 'Apply & Download')}
      <button type="button" id="wm-dl" class="px-6 py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Add Watermark &amp; Download</button>
    </div>`;

  document.getElementById('wm-file').onchange = e => { file = e.target.files[0]; };
  document.getElementById('wm-dl').onclick = async () => {
    if (!file) return showToast('Upload a PDF first.');
    try {
      const { PDFDocument, rgb, degrees, StandardFonts } = await ensurePdfLib();
      const doc = await PDFDocument.load(await file.arrayBuffer());
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const text = document.getElementById('wm-text').value || 'WATERMARK';
      doc.getPages().forEach(p => {
        const { width, height } = p.getSize();
        p.drawText(text, { x: width * 0.18, y: height * 0.45, size: 48, font, color: rgb(0.5, 0.5, 0.5), opacity: 0.25, rotate: degrees(35) });
      });
      triggerDownloadBlob(new Blob([await doc.save()], { type: 'application/pdf' }), 'FormWaala_Watermarked.pdf', id);
    } catch (e) { showToast('Watermark failed: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   19. FILE CONVERTER (JPG / PNG / WEBP / PDF)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['file-converter'] = (root, id) => {
  let img = null, name = 'converted';
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Upload Image')}
      <input type="file" accept="image/*" id="fc-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      ${stepLabel(2, 'Choose Output Format')}
      <select id="fc-fmt" class="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
        <option value="image/jpeg">JPG</option>
        <option value="image/png">PNG</option>
        <option value="image/webp">WEBP</option>
        <option value="pdf">PDF</option>
      </select>
      ${stepLabel(3, 'Convert & Download')}
      <button type="button" id="fc-dl" disabled class="px-6 py-3 rounded-xl bg-brand-500 disabled:opacity-40 text-white font-bold text-sm">Convert &amp; Download</button>
    </div>`;

  document.getElementById('fc-file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    name = f.name.replace(/\.[^.]+$/, '');
    img = await loadImage(await fileToDataUrl(f));
    document.getElementById('fc-dl').disabled = false;
  };
  document.getElementById('fc-dl').onclick = async () => {
    if (!img) return;
    const fmt = document.getElementById('fc-fmt').value;
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d');
    if (fmt === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.drawImage(img, 0, 0);
    if (fmt === 'pdf') {
      try {
        const JsPDF = await ensureJsPdf();
        const doc = new JsPDF('p', 'mm', 'a4');
        const r = Math.min(190 / img.width, 277 / img.height);
        doc.addImage(imageToJpegDataUrl(img, 0.92), 'JPEG', 10, 10, img.width * r, img.height * r);
        triggerDownloadBlob(doc.output('blob'), `${name}.pdf`, id);
      } catch (e) { showToast('Could not generate PDF: ' + e.message); }
    } else {
      const ext = fmt.split('/')[1];
      const blob = await new Promise(r => c.toBlob(r, fmt, 0.92));
      triggerDownloadBlob(blob, `${name}.${ext}`, id);
    }
  };
};

/* -------------------------------------------------------------------------
   20. QR SCANNER (Lazy jsQR)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['qr-scanner'] = (root, id) => {
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Upload QR Code Image')}
      <input type="file" accept="image/*" id="qs-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      ${stepLabel(2, 'Decoded Result')}
      <textarea id="qs-out" rows="4" readonly placeholder="Scan result appears here..." class="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"></textarea>
      ${stepLabel(3, 'Copy Result')}
      <button type="button" id="qs-copy" class="px-5 py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Copy Decoded Text</button>
    </div>`;

  document.getElementById('qs-file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    await loadScriptOnce(FW_CDN.jsQR);
    const im = await loadImage(await fileToDataUrl(f));
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const ctx = c.getContext('2d'); ctx.drawImage(im, 0, 0);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const code = window.jsQR(imgData.data, c.width, c.height);
    document.getElementById('qs-out').value = code ? code.data : 'No QR code detected. Try a clearer crop.';
    if (code) recordExport(id, 'QR_Scan_Result.txt', code.data.length);
  };
  document.getElementById('qs-copy').onclick = () => { navigator.clipboard?.writeText(document.getElementById('qs-out').value || ''); showToast('Copied!'); };
};

/* -------------------------------------------------------------------------
   21. UPI QR MAKER (Standee + URL + Text + Wi-Fi)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['upi-qr-maker'] = (root, id) => {
  let tab = 'upi';
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-6 space-y-4">
        <div class="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
          ${['upi', 'url', 'text', 'wifi'].map(t => `<button type="button" data-t="${t}" class="uq-tab py-2 rounded-lg text-xs font-bold transition ${t === 'upi' ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-200 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}">${t.toUpperCase()}</button>`).join('')}
        </div>
        <div id="uq-upi" class="space-y-2.5">
          <input id="uq-pa" value="shopname@upi" placeholder="UPI ID" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input id="uq-pn" value="Sharma General Store" placeholder="Shop Name" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input id="uq-am" type="number" placeholder="Amount ₹ (Optional)" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <div id="uq-url" class="hidden"><input id="uq-u" aria-label="Website URL" value="https://formwaala.pages.dev/" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" /></div>
        <div id="uq-text" class="hidden"><textarea id="uq-tx" aria-label="Text for QR code" rows="3" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">Welcome to FormWaala!</textarea></div>
        <div id="uq-wifi" class="hidden space-y-2.5"><input id="uq-ss" value="Shop_WiFi" placeholder="SSID" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" /><input id="uq-wp" value="12345678" placeholder="Password" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" /></div>
        <button type="button" id="uq-dl" class="w-full py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Download QR Standee PNG</button>
      </div>
      <div class="lg:col-span-6 flex justify-center">
        <div id="uq-hidden" class="hidden"></div>
        <canvas id="uq-canvas" width="520" height="640" class="max-w-full max-h-[380px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white shadow-sm"></canvas>
      </div>
    </div>`;

  let renderSeq = 0;
  const render = async () => {
    const seq = ++renderSeq;
    let payload = '', title = 'SCAN QR CODE', sub = '';
    if (tab === 'upi') {
      const pa = document.getElementById('uq-pa').value || 'shop@upi';
      const pn = document.getElementById('uq-pn').value || 'Shop';
      const am = document.getElementById('uq-am').value;
      payload = `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&cu=INR${am ? '&am=' + encodeURIComponent(am) : ''}`;
      title = pn; sub = pa + (am ? ` • ₹${am}` : '');
    } else if (tab === 'url') { payload = document.getElementById('uq-u').value; title = 'Visit Website'; sub = payload; }
    else if (tab === 'text') { payload = document.getElementById('uq-tx').value; title = 'Text QR'; sub = payload.slice(0, 32); }
    else { payload = `WIFI:T:WPA;S:${document.getElementById('uq-ss').value};P:${document.getElementById('uq-wp').value};;`; title = 'Wi-Fi QR'; sub = document.getElementById('uq-ss').value; }
    const h = document.getElementById('uq-hidden');
    if (!h) return;
    h.innerHTML = '';
    let QRCodeCtor;
    try {
      QRCodeCtor = await ensureQrCode();
    } catch (e) {
      showToast(e.message);
      return;
    }
    if (seq !== renderSeq) return;
    new QRCodeCtor(h, { text: payload, width: 320, height: 320 });
    const drawStandee = () => {
      if (seq !== renderSeq) return;
      const c = document.getElementById('uq-canvas');
      if (!c) return;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#1a73e8'; ctx.fillRect(0, 0, c.width, 115);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = 'bold 26px Poppins, sans-serif'; ctx.fillText(tab === 'upi' ? 'SCAN & PAY VIA UPI' : 'SCAN QR CODE', 260, 50);
      ctx.font = '600 20px Poppins, sans-serif'; ctx.fillStyle = '#e8f0fe'; ctx.fillText(title.slice(0, 26), 260, 90);
      const src = h.querySelector('canvas') || h.querySelector('img');
      if (src) {
        if (src.tagName === 'IMG' && !src.complete) {
          src.addEventListener('load', drawStandee, { once: true });
          return;
        }
        ctx.drawImage(src, 100, 155, 320, 320);
      }
      ctx.fillStyle = '#0f172a'; ctx.font = 'bold 20px Poppins, sans-serif'; ctx.fillText(sub.slice(0, 34), 260, 530);
      if (tab === 'upi') { ctx.fillStyle = '#64748b'; ctx.font = '600 15px Poppins, sans-serif'; ctx.fillText('GPay • PhonePe • Paytm • BHIM', 260, 575); }
    };
    requestAnimationFrame(drawStandee);
  };
  document.querySelectorAll('.uq-tab').forEach(b => b.onclick = () => {
    tab = b.dataset.t;
    ['upi', 'url', 'text', 'wifi'].forEach(t => document.getElementById('uq-' + t).classList.toggle('hidden', t !== tab));
    document.querySelectorAll('.uq-tab').forEach(x => x.className = `uq-tab py-2 rounded-lg text-xs font-bold transition ${x.dataset.t === tab ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-200 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`);
    render();
  });
  root.querySelectorAll('input,textarea').forEach(el => el.oninput = render);
  render();
  document.getElementById('uq-dl').onclick = () => triggerDownloadDataUrl(document.getElementById('uq-canvas').toDataURL('image/png'), `FormWaala_QR_${tab}.png`, id);
};

/* -------------------------------------------------------------------------
   22. GST INVOICE MAKER
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['invoice-maker'] = (root, id) => {
  let items = [{ name: 'USB-C Fast Charger', qty: 1, rate: 450, gst: 18 }, { name: 'Tempered Glass', qty: 2, rate: 120, gst: 12 }];
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-6 space-y-3">
        <div class="grid grid-cols-2 gap-2">
          <input id="iv-shop" value="Gupta Electronics" placeholder="Shop Name" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input id="iv-no" value="INV-2026-001" placeholder="Invoice #" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input id="iv-cust" value="Amit Verma" placeholder="Customer" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
          <input id="iv-ph" value="+91 98765 43210" placeholder="Phone" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <div class="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-800"><span class="text-xs font-bold uppercase text-slate-500">Items</span><button type="button" id="iv-add" class="text-xs font-bold text-brand-600">+ Add Row</button></div>
        <div id="iv-rows" class="space-y-2"></div>
        <div class="grid grid-cols-2 gap-2 pt-2">
          <button type="button" id="iv-dl" class="py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Save PDF Bill</button>
          <button type="button" onclick="window.print()" class="py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm">Print</button>
        </div>
      </div>
      <div class="lg:col-span-6"><div id="iv-prev" class="print-target bg-white text-slate-900 p-5 rounded-xl border border-slate-200 text-xs space-y-3"></div></div>
    </div>`;

  const renderPrev = () => {
    let sub = 0, gst = 0;
    const rows = items.map(it => {
      const b = it.qty * it.rate, g = b * it.gst / 100; sub += b; gst += g;
      return `<tr><td class="py-1">${fwEscape(it.name)}</td><td class="text-right">${it.qty}</td><td class="text-right">₹${it.rate}</td><td class="text-right">${it.gst}%</td><td class="text-right font-semibold">₹${(b + g).toFixed(2)}</td></tr>`;
    }).join('');
    document.getElementById('iv-prev').innerHTML = `
      <div class="flex justify-between border-b pb-2"><div><h3 class="font-extrabold text-base text-brand-600">${fwEscape(document.getElementById('iv-shop').value)}</h3><p>${fwEscape(document.getElementById('iv-ph').value)}</p></div><div class="text-right"><span class="font-bold">TAX INVOICE</span><p>${fwEscape(document.getElementById('iv-no').value)}</p></div></div>
      <p><strong>Billed To:</strong> ${fwEscape(document.getElementById('iv-cust').value)}</p>
      <table class="w-full tabular-nums"><thead><tr class="border-b text-slate-500"><th class="text-left py-1">Item</th><th class="text-right">Qty</th><th class="text-right">Rate</th><th class="text-right">GST</th><th class="text-right">Total</th></tr></thead><tbody class="divide-y">${rows}</tbody></table>
      <div class="border-t pt-2 space-y-1 tabular-nums text-right"><p>Subtotal: ₹${sub.toFixed(2)}</p><p>Total GST: ₹${gst.toFixed(2)}</p><p class="text-base font-extrabold text-brand-600">Grand Total: ₹${(sub + gst).toFixed(2)}</p></div>`;
  };
  const renderRows = () => {
    const c = document.getElementById('iv-rows');
    c.innerHTML = items.map((it, i) => `<div class="grid grid-cols-12 gap-1.5 items-center pb-2 sm:pb-0 border-b sm:border-0 border-slate-100 dark:border-slate-800"><input aria-label="Item ${i + 1} name" placeholder="Item name" value="${fwEscape(it.name)}" data-i="${i}" data-k="name" class="iv-in col-span-12 sm:col-span-4 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs" /><input aria-label="Item ${i + 1} quantity" type="number" min="0" value="${it.qty}" data-i="${i}" data-k="qty" class="iv-in col-span-3 sm:col-span-2 px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums" /><input aria-label="Item ${i + 1} rate" type="number" min="0" value="${it.rate}" data-i="${i}" data-k="rate" class="iv-in col-span-4 sm:col-span-3 px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums" /><select aria-label="Item ${i + 1} GST percent" data-i="${i}" data-k="gst" class="iv-in col-span-3 sm:col-span-2 px-1.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">${[0, 5, 12, 18].map(g => `<option value="${g}" ${it.gst === g ? 'selected' : ''}>${g}%</option>`).join('')}</select><button type="button" data-i="${i}" aria-label="Remove item ${i + 1}" class="iv-rm col-span-2 sm:col-span-1 min-h-[36px] min-w-[36px] rounded-lg text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-900/30 font-bold text-xs">✕</button></div>`).join('');
    c.querySelectorAll('.iv-in').forEach(el => el.oninput = () => { items[+el.dataset.i][el.dataset.k] = el.dataset.k === 'name' ? el.value : +el.value || 0; renderPrev(); });
    c.querySelectorAll('.iv-rm').forEach(b => b.onclick = () => { items.splice(+b.dataset.i, 1); renderRows(); renderPrev(); });
  };
  ['iv-shop', 'iv-no', 'iv-cust', 'iv-ph'].forEach(k => document.getElementById(k).oninput = renderPrev);
  document.getElementById('iv-add').onclick = () => { items.push({ name: 'Item', qty: 1, rate: 100, gst: 5 }); renderRows(); renderPrev(); };
  renderRows(); renderPrev();
  document.getElementById('iv-dl').onclick = async () => {
    try {
      const JsPDF = await ensureJsPdf();
      const doc = new JsPDF('p', 'mm', 'a4');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text(document.getElementById('iv-shop').value, 15, 22);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(`Invoice: ${document.getElementById('iv-no').value} | Date: ${new Date().toLocaleDateString('en-IN')}`, 15, 30);
      doc.text(`Billed To: ${document.getElementById('iv-cust').value}`, 15, 38);
      let y = 50, sub = 0, gst = 0;
      items.forEach(it => { const b = it.qty * it.rate, g = b * it.gst / 100; sub += b; gst += g; doc.text(`${it.name} (${it.qty} x ${it.rate}) + ${it.gst}% GST = Rs.${(b + g).toFixed(2)}`, 15, y); y += 8; });
      doc.setFont('helvetica', 'bold'); doc.text(`Grand Total: Rs.${(sub + gst).toFixed(2)}`, 15, y + 10);
      triggerDownloadBlob(doc.output('blob'), `${document.getElementById('iv-no').value || 'Invoice'}.pdf`, id);
    } catch (e) { showToast('Could not generate invoice PDF: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   23. CASH BILL / RENT RECEIPT MAKER
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['cash-bill-maker'] = (root, id) => {
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-3">
        <select id="cb-type" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold">
          <option value="RENT RECEIPT">HRA Rent Receipt</option>
          <option value="CASH RECEIPT">Simple Cash Bill / Receipt</option>
        </select>
        <input id="cb-from" value="Amit Kumar" placeholder="Received From (Tenant / Customer)" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="cb-to" value="Rajesh Sharma" placeholder="Paid To (Landlord / Shop)" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="cb-amt" type="number" value="12000" placeholder="Amount ₹" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="cb-for" value="Monthly rent for April 2026 — Sector 14" placeholder="Purpose / Description" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="cb-dl" class="py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Download PDF</button>
          <button type="button" onclick="window.print()" class="py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm">Print</button>
        </div>
      </div>
      <div class="lg:col-span-7"><div id="cb-prev" class="print-target bg-white text-slate-900 p-6 rounded-xl border border-slate-200 text-sm space-y-4"></div></div>
    </div>`;

  const render = () => {
    const g = k => document.getElementById(k).value;
    document.getElementById('cb-prev').innerHTML = `<div class="flex justify-between border-b pb-2"><h3 class="font-extrabold text-brand-600">${fwEscape(g('cb-type'))}</h3><span>${new Date().toLocaleDateString('en-IN')}</span></div>
      <p>Received with thanks from <strong>${fwEscape(g('cb-from'))}</strong> the sum of <strong class="tabular-nums">₹${Number(g('cb-amt') || 0).toLocaleString('en-IN')}</strong> towards <em>${fwEscape(g('cb-for'))}</em>.</p>
      <div class="pt-6 flex justify-between text-xs text-slate-500"><span>Receiver: <strong>${fwEscape(g('cb-to'))}</strong></span><span>Signature: ________________</span></div>`;
  };
  ['cb-type', 'cb-from', 'cb-to', 'cb-amt', 'cb-for'].forEach(k => document.getElementById(k).oninput = render);
  render();
  document.getElementById('cb-dl').onclick = async () => {
    try {
      const JsPDF = await ensureJsPdf();
      const g = k => document.getElementById(k).value;
      const doc = new JsPDF('l', 'mm', [210, 110]);
      doc.rect(8, 8, 194, 94);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(g('cb-type'), 15, 22);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
      doc.text(doc.splitTextToSize(`Received from ${g('cb-from')} a sum of Rs.${g('cb-amt')} towards ${g('cb-for')}.`, 175), 15, 42);
      doc.text(`Paid To: ${g('cb-to')}    Date: ${new Date().toLocaleDateString('en-IN')}`, 15, 80);
      doc.text('Signature: _________________', 135, 92);
      triggerDownloadBlob(doc.output('blob'), 'FormWaala_Receipt.pdf', id);
    } catch (e) { showToast('Could not generate receipt PDF: ' + e.message); }
  };
};

/* -------------------------------------------------------------------------
   24. POSTER MAKER (20 Templates — 1080×1080 HD)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['poster-maker'] = (root, id) => {
  let tpl = FW_POSTER_TEMPLATES[0];
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-3">
        ${stepLabel(1, 'Pick Template (20 Themes)')}
        <div class="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto themed-scroll pr-1">
          ${FW_POSTER_TEMPLATES.map((t, i) => `<button type="button" data-i="${i}" title="${t.name}" class="po-t h-9 rounded-lg border text-[10px] font-bold text-white truncate px-1" style="background:linear-gradient(135deg,${t.bg1},${t.bg2});color:${t.text}">${t.name}</button>`).join('')}
        </div>
        ${stepLabel(2, 'Customize Text')}
        <input id="po-title" value="SHARMA SUPER MART" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold" />
        <input id="po-offer" value="FLAT 50% OFF" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold" />
        <input id="po-desc" value="Festive Dhamaka on Groceries & Home Essentials" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="po-ct" value="98765-43210 • Main Market, Sector 14" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="po-dl" class="py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Download PNG</button>
          <button type="button" id="po-hd" class="py-2.5 rounded-xl bg-accent-500 text-white font-bold text-sm">HD Clean (Ad/Pro)</button>
        </div>
      </div>
      <div class="lg:col-span-7 flex justify-center">
        <canvas id="po-canvas" width="1080" height="1080" class="w-full max-w-[380px] aspect-square rounded-xl shadow-md border border-slate-200 dark:border-slate-700"></canvas>
      </div>
    </div>`;

  const render = (clean = false) => {
    const c = document.getElementById('po-canvas'), ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 1080, 1080); g.addColorStop(0, tpl.bg1); g.addColorStop(1, tpl.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1080);
    ctx.strokeStyle = tpl.accent; ctx.lineWidth = 14; ctx.strokeRect(45, 45, 990, 990);
    ctx.textAlign = 'center'; ctx.fillStyle = tpl.text;
    ctx.font = '800 54px Poppins, sans-serif'; ctx.fillText(document.getElementById('po-title').value.toUpperCase().slice(0, 26), 540, 200);
    ctx.fillStyle = tpl.pillBg; ctx.beginPath(); ctx.roundRect(110, 310, 860, 220, 36); ctx.fill();
    ctx.fillStyle = tpl.pillText; ctx.font = '800 96px Poppins, sans-serif'; ctx.fillText(document.getElementById('po-offer').value.slice(0, 16), 540, 455);
    ctx.fillStyle = tpl.text; ctx.font = '600 40px Poppins, sans-serif';
    const words = document.getElementById('po-desc').value.split(' '); let line = '', y = 650;
    words.forEach(w => { if (ctx.measureText(line + w).width > 820) { ctx.fillText(line.trim(), 540, y); line = w + ' '; y += 56; } else line += w + ' '; });
    ctx.fillText(line.trim(), 540, y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(45, 895, 990, 140);
    ctx.fillStyle = tpl.accent; ctx.font = '700 34px Poppins, sans-serif'; ctx.fillText(document.getElementById('po-ct').value.slice(0, 42), 540, 975);
    if (!clean && !isPaidUser()) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '600 22px Poppins, sans-serif'; ctx.fillText('Made with FormWaala', 540, 1020); }
  };
  document.querySelectorAll('.po-t').forEach(b => b.onclick = () => { tpl = FW_POSTER_TEMPLATES[+b.dataset.i]; render(); });
  ['po-title', 'po-offer', 'po-desc', 'po-ct'].forEach(k => document.getElementById(k).oninput = () => render());
  render();
  document.getElementById('po-dl').onclick = () => triggerDownloadDataUrl(document.getElementById('po-canvas').toDataURL('image/png'), 'FormWaala_Poster_1080x1080.png', id);
  document.getElementById('po-hd').onclick = () => openRewardUnlock(() => { render(true); triggerDownloadDataUrl(document.getElementById('po-canvas').toDataURL('image/png'), 'FormWaala_Poster_HD.png', id); render(false); });
};

/* -------------------------------------------------------------------------
   25. VISITING CARD MAKER (10 Templates)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['visiting-card-maker'] = (root, id) => {
  let tpl = FW_VCARD_TEMPLATES[0];
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-3">
        ${stepLabel(1, 'Pick Card Template (10 Styles)')}
        <div class="grid grid-cols-5 gap-1.5">
          ${FW_VCARD_TEMPLATES.map((t, i) => `<button type="button" data-i="${i}" title="${t.name}" class="vc-t h-9 rounded-lg border text-[10px] font-bold" style="background:${t.bg};color:${t.text};border-color:${t.bar}">${i + 1}</button>`).join('')}
        </div>
        <input id="vk-name" value="Vikram Mehta" placeholder="Your Name" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="vk-biz" value="Mehta Electricals & Services" placeholder="Business Name" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="vk-ph" value="+91 98765 43210" placeholder="Phone" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="vk-em" value="mehta@shop.in" placeholder="Email / Website" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="vk-ad" value="Shop 12, Main Bazaar, Jaipur" placeholder="Address" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <button type="button" id="vk-dl" class="w-full py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Download Visiting Card PNG</button>
      </div>
      <div class="lg:col-span-7 flex items-center justify-center">
        <canvas id="vk-canvas" width="1050" height="600" class="w-full rounded-xl shadow-md border border-slate-200 dark:border-slate-700"></canvas>
      </div>
    </div>`;

  const render = () => {
    const c = document.getElementById('vk-canvas'), ctx = c.getContext('2d');
    ctx.fillStyle = tpl.bg; ctx.fillRect(0, 0, 1050, 600);
    ctx.fillStyle = tpl.bar; ctx.fillRect(0, 0, 28, 600); ctx.fillRect(0, 560, 1050, 40);
    ctx.textAlign = 'left'; ctx.fillStyle = tpl.text;
    ctx.font = '800 54px Poppins, sans-serif'; ctx.fillText(document.getElementById('vk-name').value, 80, 165);
    ctx.fillStyle = tpl.accent; ctx.font = '700 30px Poppins, sans-serif'; ctx.fillText(document.getElementById('vk-biz').value, 80, 225);
    ctx.fillStyle = tpl.muted; ctx.font = '500 28px Poppins, sans-serif';
    ctx.fillText('Phone: ' + document.getElementById('vk-ph').value, 80, 340);
    ctx.fillText('Email: ' + document.getElementById('vk-em').value, 80, 395);
    ctx.fillText('Address: ' + document.getElementById('vk-ad').value, 80, 450);
  };
  document.querySelectorAll('.vc-t').forEach(b => b.onclick = () => { tpl = FW_VCARD_TEMPLATES[+b.dataset.i]; render(); });
  ['vk-name', 'vk-biz', 'vk-ph', 'vk-em', 'vk-ad'].forEach(k => document.getElementById(k).oninput = render);
  render();
  document.getElementById('vk-dl').onclick = () => triggerDownloadDataUrl(document.getElementById('vk-canvas').toDataURL('image/png'), 'FormWaala_VisitingCard.png', id);
};

/* -------------------------------------------------------------------------
   26. VISITING CARD SCANNER (OCR → .vcf vCard)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['visiting-card-scanner'] = (root, id) => {
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Upload Visiting Card Photo')}
      <input type="file" accept="image/*" id="vcs-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
      <button type="button" id="vcs-run" class="px-5 py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Scan Card (OCR)</button>
      <p id="vcs-st" class="text-xs text-slate-500"></p>
      ${stepLabel(2, 'Verify Extracted Contact')}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input id="vcs-name" placeholder="Name" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="vcs-phone" placeholder="Phone" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <input id="vcs-email" placeholder="Email" class="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
      </div>
      ${stepLabel(3, 'Export Contact (.vcf)')}
      <button type="button" id="vcs-dl" class="px-6 py-3 rounded-xl bg-accent-500 text-white font-bold text-sm">Download vCard (.vcf)</button>
    </div>`;

  let file = null;
  document.getElementById('vcs-file').onchange = e => { file = e.target.files[0]; };
  document.getElementById('vcs-run').onclick = async () => {
    if (!file) return showToast('Upload a visiting card photo first.');
    document.getElementById('vcs-st').textContent = 'Scanning card via OCR...';
    try {
      await loadScriptOnce(FW_CDN.tesseract);
      const res = await window.Tesseract.recognize(file, 'eng');
      const txt = res.data.text || '';
      const lines = txt.split('\n').map(s => s.trim()).filter(Boolean);
      document.getElementById('vcs-name').value = lines[0] || '';
      document.getElementById('vcs-phone').value = (txt.match(/(\+?\d[\d\s-]{8,14})/) || [''])[0];
      document.getElementById('vcs-email').value = (txt.match(/[\w.-]+@[\w.-]+\.\w+/) || [''])[0];
      document.getElementById('vcs-st').textContent = 'Scan complete! Verify fields below.';
    } catch (e) {
      document.getElementById('vcs-st').textContent = 'OCR failed: ' + e.message;
      showToast('Could not scan card. Try a clearer image or enter details manually.');
    }
  };
  document.getElementById('vcs-dl').onclick = () => {
    const n = document.getElementById('vcs-name').value || 'Contact';
    const p = document.getElementById('vcs-phone').value;
    const em = document.getElementById('vcs-email').value;
    const vcf = `BEGIN:VCARD\nVERSION:3.0\nFN:${n}\nTEL:${p}\nEMAIL:${em}\nEND:VCARD`;
    triggerDownloadBlob(new Blob([vcf], { type: 'text/vcard' }), `${n.replace(/\s+/g, '_')}.vcf`, id);
  };
};

/* -------------------------------------------------------------------------
   27. PRICE LIST / MENU MAKER
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['price-list-maker'] = (root, id) => {
  let rows = [{ item: 'Basmati Rice (1kg)', price: '₹95' }, { item: 'Mustard Oil (1L)', price: '₹155' }, { item: 'Sugar (1kg)', price: '₹44' }];
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-3">
        <input id="pl-shop" value="Kisan Kirana Rate List" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold" />
        <div id="pl-rows" class="space-y-2"></div>
        <button type="button" id="pl-add" class="text-xs font-bold text-brand-600 dark:text-brand-200 hover:underline">+ Add Item</button>
        <button type="button" id="pl-dl" class="w-full py-3 rounded-xl bg-brand-500 text-white font-bold text-sm">Download Price List PNG</button>
      </div>
      <div class="lg:col-span-7 flex justify-center"><canvas id="pl-canvas" width="900" height="1100" class="w-full max-w-[360px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white shadow-sm"></canvas></div>
    </div>`;

  const renderCanvas = () => {
    const c = document.getElementById('pl-canvas'), ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 900, 1100);
    ctx.fillStyle = '#1a73e8'; ctx.fillRect(0, 0, 900, 140);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '800 44px Poppins, sans-serif';
    ctx.fillText(document.getElementById('pl-shop').value, 450, 88);
    let y = 220;
    rows.forEach((r, idx) => {
      if (idx % 2 === 0) { ctx.fillStyle = '#f8fafc'; ctx.fillRect(40, y - 44, 820, 68); }
      ctx.fillStyle = '#0f172a'; ctx.textAlign = 'left'; ctx.font = '600 32px Poppins, sans-serif'; ctx.fillText(r.item, 68, y);
      ctx.fillStyle = '#1a73e8'; ctx.textAlign = 'right'; ctx.font = '800 32px Poppins, sans-serif'; ctx.fillText(r.price, 830, y);
      y += 74;
    });
  };
  const renderRows = () => {
    const d = document.getElementById('pl-rows');
    d.innerHTML = rows.map((r, i) => `<div class="flex gap-1.5 items-center"><input aria-label="Price list item ${i + 1} name" value="${fwEscape(r.item)}" data-i="${i}" data-k="item" class="pl-in flex-1 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs" /><input aria-label="Price list item ${i + 1} price" value="${fwEscape(r.price)}" data-i="${i}" data-k="price" class="pl-in w-24 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums" /><button type="button" data-i="${i}" aria-label="Remove item ${i + 1}" class="pl-rm min-w-[36px] min-h-[36px] rounded-lg text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-900/30 font-bold text-xs">✕</button></div>`).join('');
    d.querySelectorAll('.pl-in').forEach(el => el.oninput = () => { rows[+el.dataset.i][el.dataset.k] = el.value; renderCanvas(); });
    d.querySelectorAll('.pl-rm').forEach(b => b.onclick = () => { rows.splice(+b.dataset.i, 1); renderRows(); renderCanvas(); });
  };
  document.getElementById('pl-shop').oninput = renderCanvas;
  document.getElementById('pl-add').onclick = () => { rows.push({ item: 'New Item', price: '₹50' }); renderRows(); renderCanvas(); };
  renderRows(); renderCanvas();
  document.getElementById('pl-dl').onclick = () => triggerDownloadDataUrl(document.getElementById('pl-canvas').toDataURL('image/png'), 'FormWaala_PriceList.png', id);
};

/* -------------------------------------------------------------------------
   28. BARCODE GENERATOR (Lazy JsBarcode)
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['barcode-generator'] = (root, id) => {
  root.innerHTML = `
    <div class="space-y-5 max-w-2xl">
      ${stepLabel(1, 'Enter Product Code')}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input id="bc-val" value="8901234567890" class="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
        <select id="bc-fmt" class="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <option value="CODE128">CODE128</option>
          <option value="EAN13">EAN-13 (12/13 digits)</option>
        </select>
      </div>
      <button type="button" id="bc-gen" class="px-5 py-2.5 rounded-xl bg-brand-500 text-white font-bold text-sm">Generate Barcode</button>
      ${stepLabel(2, 'Preview & Download')}
      <div class="p-4 bg-white rounded-xl border border-slate-200 flex justify-center"><canvas id="bc-canvas"></canvas></div>
      <button type="button" id="bc-dl" class="px-6 py-3 rounded-xl bg-accent-500 text-white font-bold text-sm">Download Barcode PNG</button>
    </div>`;

  const run = async () => {
    await loadScriptOnce(FW_CDN.jsBarcode);
    try {
      window.JsBarcode('#bc-canvas', document.getElementById('bc-val').value || '1234567890', { format: document.getElementById('bc-fmt').value, lineColor: '#0f172a', width: 2.5, height: 80, displayValue: true });
    } catch (e) { showToast('Invalid code for selected format.'); }
  };
  document.getElementById('bc-gen').onclick = run;
  document.getElementById('bc-dl').onclick = () => triggerDownloadDataUrl(document.getElementById('bc-canvas').toDataURL('image/png'), 'FormWaala_Barcode.png', id);
  run();
};

/* -------------------------------------------------------------------------
   30. WHATSAPP DP / STATUS IMAGE RESIZER
   ------------------------------------------------------------------------- */
TOOL_RENDERERS['whatsapp-dp-resizer'] = (root, id) => {
  let img = null, outBlob = null;
  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 space-y-4">
        ${stepLabel(1, 'Upload Photo')}
        <input type="file" accept="image/*" id="wa-file" class="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-600 file:font-semibold" />
        ${stepLabel(2, 'Choose WhatsApp Size Preset')}
        <select id="wa-preset" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
          <option value="500x500">WhatsApp DP (1:1 • 500×500)</option>
          <option value="1080x1080">Square Post / Catalog (1:1 • 1080×1080)</option>
          <option value="1080x1920">WhatsApp Status (9:16 • 1080×1920)</option>
          <option value="1080x1350">Portrait Post (4:5 • 1080×1350)</option>
        </select>
        <button type="button" id="wa-dl" disabled class="w-full py-3 rounded-xl bg-brand-500 disabled:opacity-40 text-white font-bold text-sm">Download Resized JPG</button>
      </div>
      <div class="lg:col-span-7">
        ${stepLabel(3, 'Preview')}
        <div id="wa-prev" class="min-h-[240px] flex items-center justify-center bg-slate-50 dark:bg-slate-900 rounded-xl p-4 text-sm text-slate-400">Preview appears here</div>
      </div>
    </div>`;

  const run = async () => {
    if (!img) return;
    const [w, h] = document.getElementById('wa-preset').value.split('x').map(Number);
    outBlob = await compressImageToKB(img, 250, w, h);
    document.getElementById('wa-prev').innerHTML = `<img src="${fwCreateTrackedUrl('wa-prev', outBlob)}" alt="WhatsApp resized preview" class="max-h-72 rounded-xl border border-slate-200" />`;
    document.getElementById('wa-dl').disabled = false;
  };
  document.getElementById('wa-file').onchange = async e => { if (e.target.files[0]) { img = await loadImage(await fileToDataUrl(e.target.files[0])); run(); } };
  document.getElementById('wa-preset').onchange = run;
  document.getElementById('wa-dl').onclick = () => outBlob && triggerDownloadBlob(outBlob, 'FormWaala_WhatsApp.jpg', id);
};
