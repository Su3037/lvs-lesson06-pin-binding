// QR cards: drawn in the browser by the locally bundled qrcode-generator (MIT); no image service is contacted.
// Each card shows the code, the exact URL it carries and Open / Copy / Share / Download fallbacks.
import qrcode from '../vendor/qrcode-generator/qrcode.mjs';
import {escapeText as E} from './board.js';

/** Module matrix for text (byte mode, error correction M, smallest version that fits). */
export function qrMatrix(text, ecl = 'M') {
  const q = qrcode(0, ecl);
  q.addData(text, 'Byte');
  q.make();
  const n = q.getModuleCount();
  return Array.from({length: n}, (_, r) => Array.from({length: n}, (_, c) => q.isDark(r, c)));
}

/** SVG string with a 4-module quiet zone. */
export function qrSvg(text, {size = 220, label = 'QR code'} = {}) {
  const m = qrMatrix(text), n = m.length, q = 4, N = n + 2 * q;
  let d = '';
  m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c + q} ${r + q}h1v1h-1z`; }));
  return `<svg class="qr-svg" viewBox="0 0 ${N} ${N}" width="${size}" height="${size}" role="img" aria-label="${E(label)}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="${N}" height="${N}" fill="#fff"/><path d="${d}" fill="#0b1b1f"/></svg>`;
}

function pngDataUrl(text, scale = 8) {
  const m = qrMatrix(text), n = m.length, q = 4, N = (n + 2 * q) * scale;
  const cv = Object.assign(document.createElement('canvas'), {width: N, height: N});
  const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.fillStyle = '#0b1b1f';
  m.forEach((row, r) => row.forEach((on, c) => { if (on) g.fillRect((c + q) * scale, (r + q) * scale, scale, scale); }));
  return cv.toDataURL('image/png');
}

const clock = () => new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit', second: '2-digit'});

/**
 * createQrCard(host, {title, text, getUrl, ui, file, stalable})
 * getUrl() -> {ok, url} | {ok: false, reason}. ui = TEXT[lang].qr. With stalable, call markStale() after an edit
 * and the card says the code is out of date until "Update the code" is pressed.
 */
export function createQrCard(host, {title, text, getUrl, ui, file = 'qr.png', stalable = false, id = 'qr'}) {
  let cur = null, at = '', stale = false;
  host.classList.add('qr-card');
  host.innerHTML = `<div class="qr-img" data-q="img"></div><div class="qr-body"><h4>${E(title)}</h4><p class="small">${E(text)}</p>
    <p class="qr-url"><code data-q="url"></code></p><p class="qr-state small" data-q="state" aria-live="polite"></p>
    <div class="qr-actions"><a class="btn small" data-q="open" target="_blank" rel="noopener">${E(ui.open)}</a><button type="button" class="btn small" data-q="copy">${E(ui.copy)}</button><button type="button" class="btn small" data-q="share">${E(ui.share)}</button><a class="btn small" data-q="dl" download="${E(file)}">${E(ui.download)}</a>${stalable ? `<button type="button" class="btn small primary" data-q="refresh">${E(ui.refresh)}</button>` : ''}</div></div>`;
  const $ = k => host.querySelector(`[data-q="${k}"]`);
  if (!navigator.share) $('share').hidden = true;
  function refresh() {
    const r = getUrl();
    stale = false; at = clock();
    if (!r.ok) { cur = null; $('img').innerHTML = ''; $('url').textContent = ''; $('state').textContent = ui.tooBig; host.dataset.ok = 'false'; return; }
    cur = r.url; host.dataset.ok = 'true'; host.dataset.url = cur;
    $('img').innerHTML = qrSvg(cur, {label: title});
    $('url').textContent = cur;
    $('open').href = cur;
    $('dl').removeAttribute('href');
    $('state').textContent = stalable ? ui.fresh(at) : '';
    host.classList.remove('stale');
  }
  host.addEventListener('click', async e => {
    const k = e.target.closest('[data-q]')?.dataset.q;
    if (k === 'refresh') refresh();
    if (k === 'copy' && cur) {
      try { await navigator.clipboard.writeText(cur); $('state').textContent = ui.copied; } catch { $('state').textContent = ui.copyFail; const r = document.createRange(); r.selectNodeContents($('url')); getSelection().removeAllRanges(); getSelection().addRange(r); }
    }
    if (k === 'share' && cur) { try { await navigator.share({title, url: cur}); } catch { /* cancelled */ } }
    if (k === 'dl' && cur && !e.target.getAttribute('href')) { e.target.href = pngDataUrl(cur); }
  });
  refresh();
  return {refresh, url: () => cur, markStale() { if (!stalable || stale || !cur) return; stale = true; host.classList.add('stale'); $('state').textContent = ui.stale(at); }, isStale: () => stale};
}
