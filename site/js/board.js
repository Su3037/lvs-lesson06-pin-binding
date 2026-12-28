// Shared SVG drawings for the pin-binding lesson. The film renderer, the live lab, the Try it panel, the lesson
// figures, the slides and the Python result view all call these functions. They only DRAW a view: every pair,
// status, count and verdict they print comes from domain.js (passed in as `view.check` / `view.state`).
import {netlists, cmpCp, PIN_ORDER, pinsOf} from './domain.js';

export const THEME = {bg: '#081a22', tile: '#0c2129', card: '#0e2730', cardLine: '#24454e', grid: '#12303a', axis: '#3d5d64', tick: '#6f8a8c', ink: '#eeeadd', muted: '#8fa3a3',
  gold: '#ddbd78', teal: '#76cbb5', rose: '#d99a9a', sage: '#9fc79a', blue: '#86a9e0', violet: '#c9a0dc'};
export const ROLE = {ok: THEME.teal, bad: THEME.rose, gap: THEME.gold, skip: THEME.muted, student: '#e0b0ff', ref: THEME.gold, layout: THEME.blue, schematic: THEME.sage};
export const LAYER = {DIFF: {fill: '#76cbb5', op: 0.20, line: '#76cbb5'}, POLY: {fill: '#d99a9a', op: 0.42, line: '#e7b1b1'}, M1: {fill: '#86a9e0', op: 0.30, line: '#9dbbec'},
  NPLUS: {fill: 'none', op: 0, line: '#ddbd78', dash: '7 5'}, PPLUS: {fill: 'none', op: 0, line: '#c9a0dc', dash: '7 5'}};

export const escapeText = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const E = escapeText;
const n1 = v => Math.round(v * 10) / 10;
const isWide = ch => /[⺀-鿿豈-﫿＀-￯]/.test(ch);
export const textWidth = (str, fs, mono = true) => { let w = 0; for (const ch of String(str)) w += isWide(ch) ? fs : fs * (mono ? 0.6 : 0.56); return w; };
/** Shorten an id for display so it never overflows its slot (the full id stays in the title / readout). */
export const fit = (s, fs, max) => { s = String(s); if (textWidth(s, fs) <= max) return s; let o = ''; for (const ch of s) { if (textWidth(o + ch + '…', fs) > max) break; o += ch; } return o + '…'; };

const L = {
  zh: {layout: '版图（已提取）', table: '绑定表 · 版图 → 原理图', schematic: '原理图', devices: '器件', nets: '网络', partial: (k, n) => `进行中：第 ${k} / ${n} 步`,
    unbound: '未绑定', unknown: '未知', dup: '重复', type: '类型不符', none: '（空）', match: '一致', mismatch: '不一致', skip: '跳过', geometry: '版图几何（源课程标注）', symbol: '原理图符号'},
  en: {layout: 'Layout (extracted)', table: 'Binding table · layout → schematic', schematic: 'Schematic', devices: 'devices', nets: 'nets', partial: (k, n) => `in progress: step ${k} of ${n}`,
    unbound: 'unbound', unknown: 'unknown', dup: 'duplicate', type: 'type differs', none: '(empty)', match: 'match', mismatch: 'mismatch', skip: 'skipped', geometry: 'Layout geometry (as annotated by the source)', symbol: 'Schematic symbol'},
};
export const STATUS = {
  match: {c: THEME.teal, mark: '✓'}, mismatch: {c: THEME.rose, mark: '×'}, unbound: {c: THEME.gold, mark: '?'}, 'pin-missing': {c: THEME.rose, mark: '!'}, pending: {c: THEME.axis, mark: '·'},
};

const txt = (x, y, s, {fs, fill = THEME.ink, mono = true, anchor = 'start', weight = 400, italic = false, halo = false, cls = ''} = {}) =>
  `<text x="${n1(x)}" y="${n1(y)}" font-family="${mono ? 'JetBrains Mono' : 'Noto Sans SC'}" font-size="${n1(fs)}" fill="${fill}" text-anchor="${anchor}"${weight !== 400 ? ` font-weight="${weight}"` : ''}${italic ? ' font-style="italic"' : ''}${halo ? ` stroke="${THEME.bg}" stroke-width="${n1(fs * 0.28)}" paint-order="stroke"` : ''}${cls ? ` class="${cls}"` : ''}>${E(s)}</text>`;
const svgWrap = (id, width, height, body, label = '') => `<svg id="${E(id)}" class="shared-board" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" role="img"${label ? ` aria-label="${E(label)}"` : ''}>${body}</svg>`;

/** Status of every layout terminal known so far: from a finished check or from a partial trace state. */
function terminalMap(view) {
  const m = new Map();
  const list = view.state ? view.state.terminals : view.check ? view.check.pins.terminals : [];
  for (const r of list) m.set(`${r.device}.${r.pin}`, r);
  return m;
}

/** Rows of the middle table: every supplied entry (sorted, as the core returns them) plus every unbound layout id. */
export function tableRows(design, binding, N = netlists(design)) {
  const rows = [];
  for (const [part, lset, sset] of [['devices', new Set(N.lay.keys()), new Set(N.sch.keys())], ['nets', N.lnets, N.snets]]) {
    const m = binding?.[part] ?? {};
    const used = new Map();
    const keys = [...new Set([...Object.keys(m), ...lset])].sort(cmpCp);
    for (const k of keys) {
      if (!Object.prototype.hasOwnProperty.call(m, k)) { rows.push({part, key: k, value: null, flags: ['unbound']}); continue; }
      const v = m[k], flags = [];
      if (!lset.has(k)) flags.push('unknown-key');
      if (!sset.has(v)) flags.push('unknown-value');
      if (used.has(v)) flags.push('dup'); else used.set(v, k);
      rows.push({part, key: k, value: v, flags});
    }
  }
  // a duplicate marks both rows that share the target
  for (const part of ['devices', 'nets']) {
    const cnt = new Map();
    rows.filter(r => r.part === part && r.value !== null).forEach(r => cnt.set(r.value, (cnt.get(r.value) ?? 0) + 1));
    rows.filter(r => r.part === part && r.value !== null && cnt.get(r.value) > 1 && !r.flags.includes('dup')).forEach(r => r.flags.push('dup'));
  }
  return rows;
}

/**
 * BindBoard(view, opts) -> SVG string: extracted layout devices (left), the binding table (middle), schematic devices
 * (right), connectors for device entries, and one highlighted terminal path.
 * view: {design, binding, check?, state?, sel?: 'X0.G', hiRow?: {part, key}, partial?: {k, n}, header?, only?: 'layout'|'table'|'schematic',
 *        copiedOnly?: bool (core phase: show only rows already copied), types?: [...], dimSchematic?: bool}
 */
export function BindBoard(view, {width = 1060, height = 706, lang = 'zh', compact = false, id = 'board', font = null, pickable = false} = {}) {
  const t = L[lang] ?? L.zh;
  const d = view.design, b = view.binding ?? {devices: {}, nets: {}};
  const N = netlists(d);
  const fs0 = font ?? (compact ? 12.5 : 21);
  const nRows = Math.max([...N.lay.values()].reduce((a, x) => a + 1.15 + Object.keys(x.pins).length, 0), [...N.sch.values()].reduce((a, x) => a + 1.15 + Object.keys(x.pins).length, 0));
  const fs = compact ? fs0 : fs0 * Math.min(1.22, Math.max(1, (height * 0.72) / Math.max(1, nRows) / (fs0 * 1.95)));
  const parts = [`<rect x="0" y="0" width="${width}" height="${height}" rx="${compact ? 4 : 6}" fill="${THEME.bg}"/>`];
  const tm = terminalMap(view);
  const typeBad = new Set((view.check?.types ?? view.types ?? []).filter(x => !x.ok).map(x => x.layout));
  const padX = compact ? 8 : 18, top = compact ? 8 : 16;
  const headH = fs * 1.9;
  const extraTop = view.header || (view.partial && view.partial.k < view.partial.n) ? fs * 1.6 : 0;
  const only = view.only ?? null;
  // columns
  const gap = compact ? 14 : 54;
  const cols = only ? {[only]: [padX, width - padX]} : (() => {
    const w = width - 2 * padX - 2 * gap;
    const lw = w * 0.31, mw = w * 0.38;
    return {layout: [padX, padX + lw], table: [padX + lw + gap, padX + lw + gap + mw], schematic: [padX + lw + 2 * gap + mw, width - padX]};
  })();
  const y0 = top + extraTop + headH;
  const stripH = view.strip ? fs * (compact ? 2.0 : 3.0) : 0;
  const bottom = height - (compact ? 8 : 14) - stripH;
  if (extraTop) {
    const s = view.partial && view.partial.k < view.partial.n ? `${view.header ? view.header + ' · ' : ''}${t.partial(view.partial.k, view.partial.n)}` : view.header;
    parts.push(txt(width / 2, top + fs * 1.05, s, {fs: fs * 0.82, fill: view.partial && view.partial.k < view.partial.n ? THEME.gold : THEME.muted, mono: false, anchor: 'middle'}));
  }
  const colHead = (k, label, color) => {
    if (!cols[k]) return;
    const [a, c] = cols[k];
    const hf = Math.min(Math.max(fs * 0.78, compact ? 0 : 17), (c - a) / Math.max(1, textWidth(label, 1, false)));
    parts.push(txt(a, top + extraTop + fs * 1.05, label, {fs: hf, fill: color, mono: false, weight: 600}));
    parts.push(`<line x1="${n1(a)}" y1="${n1(top + extraTop + fs * 1.45)}" x2="${n1(c)}" y2="${n1(top + extraTop + fs * 1.45)}" stroke="${color}" stroke-width="1" opacity=".55"/>`);
  };
  colHead('layout', t.layout, ROLE.layout); colHead('table', t.table, THEME.ink); colHead('schematic', t.schematic, ROLE.schematic);

  // ---- device cards (layout left, schematic right): header row + one row per pin
  const layIds = [...N.lay.keys()].sort(cmpCp), schIds = [...N.sch.keys()].sort(cmpCp);
  const cardRows = ids => ids.reduce((a, i) => a + 1.15 + Object.keys((N.lay.get(i) ?? N.sch.get(i)).pins).length, 0);
  const nCards = Math.max(layIds.length, schIds.length);
  const cardGap = compact ? 5 : 12;
  const rowsNeeded = Math.max(cardRows(layIds), cardRows(schIds));
  const rowH = Math.min(fs * (compact ? 1.75 : 1.95), (bottom - y0 - cardGap * (nCards - 1)) / Math.max(1, rowsNeeded));
  const colW = cols.layout ? cols.layout[1] - cols.layout[0] : cols.schematic ? cols.schematic[1] - cols.schematic[0] : width;
  const maxNet = Math.max(4, ...[...N.lay.values(), ...N.sch.values()].flatMap(x => Object.values(x.pins).map(v => [...v].length)));
  const pfs = Math.min(fs * 1.05, rowH * 0.58, colW / (4.6 + 0.6 * maxNet));
  const pinPos = {layout: {}, schematic: {}}, devPos = {layout: {}, schematic: {}};
  const drawCards = (side, ids, map) => {
    if (!cols[side]) return;
    const [a, c] = cols[side];
    let y = y0;
    for (const did of ids) {
      const dv = map.get(did);
      const pins = pinsOf(dv.pins, {});
      const h = rowH * (1.15 + pins.length);
      const selDev = view.sel && view.sel.split('.')[0] === did && side === 'layout';
      const bad = side === 'layout' && typeBad.has(did);
      parts.push(`<rect x="${n1(a)}" y="${n1(y)}" width="${n1(c - a)}" height="${n1(h)}" rx="${compact ? 3 : 6}" fill="${THEME.card}" stroke="${bad ? THEME.rose : selDev ? THEME.gold : THEME.cardLine}" stroke-width="${selDev || bad ? 2 : 1}"/>`);
      const hy = y + rowH * 0.82;
      parts.push(txt(a + pfs * 0.6, hy, fit(did, pfs * 1.02, (c - a) * 0.55), {fs: pfs * 1.02, weight: 700, fill: side === 'layout' ? ROLE.layout : ROLE.schematic}));
      parts.push(txt(c - pfs * 0.6, hy, dv.type, {fs: compact ? pfs * 0.78 : Math.max(pfs * 0.78, Math.min(17, pfs * 0.9)), fill: bad ? THEME.rose : THEME.muted, anchor: 'end'}));
      devPos[side][did] = {y: y + rowH * 0.58, x0: a, x1: c};
      pins.forEach((p, i) => {
        const ry = y + rowH * (1.15 + i) + rowH * 0.5;
        const key = `${did}.${p}`;
        const sel = side === 'layout' && view.sel === key;
        if (sel) parts.push(`<rect x="${n1(a + 2)}" y="${n1(ry - rowH * 0.46)}" width="${n1(c - a - 4)}" height="${n1(rowH * 0.92)}" rx="3" fill="${THEME.gold}" opacity=".14"/>`);
        parts.push(`<circle cx="${n1(a + pfs * 1.05)}" cy="${n1(ry)}" r="${n1(pfs * 0.58)}" fill="none" stroke="${THEME.axis}" stroke-width="1.2"/>`);
        const lfs = compact ? pfs * 0.78 : Math.max(pfs * 0.78, Math.min(17, pfs * 0.95));
        parts.push(txt(a + pfs * 1.05, ry + lfs * 0.36, p, {fs: lfs, fill: THEME.muted, anchor: 'middle'}));
        parts.push(txt(a + pfs * 2.15, ry + pfs * 0.34, fit(dv.pins[p], pfs, (c - a) - pfs * 4.4), {fs: pfs, fill: sel ? THEME.gold : THEME.ink}));
        pinPos[side][key] = {y: ry, x0: a, x1: c};
        if (pickable && side === 'layout') parts.push(`<rect data-term="${E(key)}" tabindex="0" role="button" aria-label="${E(key)}" x="${n1(a + 1)}" y="${n1(ry - rowH * 0.5)}" width="${n1(c - a - 2)}" height="${n1(rowH)}" fill="transparent" class="pick"/>`);
        if (side === 'layout') {
          const r = tm.get(key);
          const st = r ? STATUS[r.status] : view.check || view.state ? (typeBad.has(did) || (view.check?.pins.skipped ?? []).some(s => s.device === did) ? {c: THEME.muted, mark: '–'} : STATUS.pending) : null;
          if (st) parts.push(txt(c - pfs * 0.75, ry + pfs * 0.36, st.mark, {fs: pfs * 1.1, fill: st.c, anchor: 'middle', weight: 700, mono: false}));
        }
      });
      y += h + cardGap;
    }
  };
  drawCards('layout', layIds, N.lay);
  drawCards('schematic', schIds, N.sch);

  // ---- middle table
  const rowPos = {};
  if (cols.table) {
    const [a, c] = cols.table;
    let rows = tableRows(d, b, N);
    if (view.copiedOnly && view.state) rows = rows.filter(r => r.value !== null && Object.prototype.hasOwnProperty.call(view.state.copied[r.part], r.key));
    const nDev = rows.filter(r => r.part === 'devices').length, nNet = rows.length - nDev;
    const secH = fs * 1.25;
    const trH = Math.min(fs * 1.85, (bottom - y0 - 2 * secH - (compact ? 4 : 10)) / Math.max(1, rows.length));
    const kLen = Math.max(3, ...rows.map(r => [...r.key].length)), vLen = Math.max(3, ...rows.map(r => (r.value === null ? 1 : [...r.value].length)));
    const anyFlag = rows.some(r => r.flags.length) || typeBad.size ? 0.56 * 0.7 * 9 + 0.6 : 0;
    const tfs = Math.min(fs * 0.98, trH * 0.62, ((c - a) * 0.5) / (1.5 + 0.6 * kLen), ((c - a) * 0.5) / (1.4 + 0.6 * vLen + anyFlag));
    let y = y0;
    const section = (label, n) => { parts.push(txt(a, y + secH * 0.72, `${label} · ${n}`, {fs: compact ? fs * 0.66 : Math.max(fs * 0.66, 16.5), fill: THEME.muted, mono: false})); y += secH; };
    const arrowX = a + (c - a) * 0.5;
    const row = r => {
      const hi = view.hiRow && view.hiRow.part === r.part && view.hiRow.key === r.key;
      const bad = r.flags.some(f => f !== 'unbound');
      const unb = r.flags.includes('unbound');
      const typeX = r.part === 'devices' && typeBad.has(r.key);
      const col = bad || typeX ? THEME.rose : unb ? THEME.gold : THEME.ink;
      parts.push(`<rect x="${n1(a)}" y="${n1(y + 1)}" width="${n1(c - a)}" height="${n1(trH - 2)}" rx="3" fill="${hi ? 'rgba(221,189,120,.16)' : bad || typeX ? 'rgba(217,154,154,.07)' : '#0b222a'}" stroke="${hi ? THEME.gold : unb ? THEME.gold : 'none'}" stroke-width="${hi ? 1.6 : 1}"${unb && !hi ? ' stroke-dasharray="5 4"' : ''}/>`);
      const my = y + trH * 0.5 + tfs * 0.34;
      parts.push(txt(arrowX - tfs * 0.9, my, fit(r.key, tfs, arrowX - a - tfs * 1.4), {fs: tfs, fill: r.flags.includes('unknown-key') ? THEME.rose : ROLE.layout, anchor: 'end'}));
      parts.push(txt(arrowX, my, '→', {fs: tfs, fill: THEME.muted, anchor: 'middle'}));
      const flagTxt = r.flags.includes('unbound') ? t.unbound : r.flags.includes('dup') ? t.dup : r.flags.some(f => f.startsWith('unknown')) ? t.unknown : typeX ? t.type : '';
      const valW = c - arrowX - tfs * 1.3 - (flagTxt ? textWidth(flagTxt, tfs * 0.7, false) + tfs * 0.6 : 0);
      parts.push(txt(arrowX + tfs * 0.9, my, r.value === null ? '?' : fit(r.value, tfs, valW), {fs: tfs, fill: r.value === null ? THEME.gold : r.flags.includes('unknown-value') || r.flags.includes('dup') ? THEME.rose : ROLE.schematic}));
      if (flagTxt) parts.push(txt(c - tfs * 0.4, my - tfs * 0.04, flagTxt, {fs: tfs * 0.7, fill: col, mono: false, anchor: 'end'}));
      rowPos[`${r.part}:${r.key}`] = {y: y + trH * 0.5, x0: a, x1: c, value: r.value, flags: r.flags};
      y += trH;
    };
    section(t.devices, nDev);
    rows.filter(r => r.part === 'devices').forEach(row);
    if (!nDev) { parts.push(txt(a + 4, y + trH * 0.6, t.none, {fs: tfs * 0.85, fill: THEME.muted, mono: false})); y += trH; }
    y += compact ? 4 : 10;
    section(t.nets, nNet);
    rows.filter(r => r.part === 'nets').forEach(row);
    if (!nNet) parts.push(txt(a + 4, y + trH * 0.6, t.none, {fs: tfs * 0.85, fill: THEME.muted, mono: false}));
  }

  // ---- connectors for device entries: layout card -> table row -> schematic card
  if (!only) {
    const curve = (x1, y1, x2, y2, color, w, dash = '', op = 0.8) => { const mx = (x1 + x2) / 2; return `<path d="M${n1(x1)} ${n1(y1)} C${n1(mx)} ${n1(y1)} ${n1(mx)} ${n1(y2)} ${n1(x2)} ${n1(y2)}" fill="none" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''} opacity="${op}"/>`; };
    for (const [k, rp] of Object.entries(rowPos)) {
      if (!k.startsWith('devices:')) continue;
      const lid = k.slice(8);
      const L0 = devPos.layout[lid], S0 = rp.value !== null ? devPos.schematic[rp.value] : null;
      const bad = rp.flags.some(f => f !== 'unbound') || typeBad.has(lid);
      const color = bad ? THEME.rose : rp.value === null ? THEME.gold : THEME.teal;
      if (L0) parts.push(curve(L0.x1, L0.y, rp.x0, rp.y, color, compact ? 1 : 1.6, rp.value === null ? '5 4' : '', 0.55));
      if (S0) parts.push(curve(rp.x1, rp.y, S0.x0, S0.y, color, compact ? 1 : 1.6, '', 0.55));
    }
    // highlighted terminal: layout pin -> net row -> schematic pin of the bound device
    if (view.sel && pinPos.layout[view.sel]) {
      const [lid, pin] = view.sel.split('.');
      const lp = pinPos.layout[view.sel];
      const ln = N.lay.get(lid).pins[pin];
      const nr = rowPos[`nets:${ln}`];
      const sid = b.devices?.[lid];
      const sp = sid ? pinPos.schematic[`${sid}.${pin}`] : null;
      const r = tm.get(view.sel);
      const st = r ? STATUS[r.status] : STATUS.pending;
      const color = r ? st.c : THEME.gold;
      const w = compact ? 2 : 3.4;
      if (nr) {
        parts.push(curve(lp.x1, lp.y, nr.x0, nr.y, color, w, '', 0.95));
        if (sp && nr.value !== null) parts.push(curve(nr.x1, nr.y, sp.x0, sp.y, color, w, r ? '' : '7 5', 0.95));
      }
      if (sp) {
        parts.push(`<rect x="${n1(sp.x0 + 2)}" y="${n1(sp.y - rowH * 0.46)}" width="${n1(sp.x1 - sp.x0 - 4)}" height="${n1(rowH * 0.92)}" rx="3" fill="${color}" opacity=".14"/>`);
        if (r) parts.push(txt(sp.x1 - pfs * 0.75, sp.y + pfs * 0.36, st.mark, {fs: pfs * 1.1, fill: st.c, anchor: 'middle', weight: 700, mono: false}));
      }
    }
  }
  if (view.strip) {
    const items = view.strip; // [{label, value, tone: 'ok'|'bad'|'gap'|'muted'}]
    const sy = height - stripH - (compact ? 4 : 8), w = (width - 2 * padX - (items.length - 1) * (compact ? 4 : 10)) / items.length;
    items.forEach((it, i) => {
      const x = padX + i * (w + (compact ? 4 : 10));
      const c = {ok: THEME.teal, bad: THEME.rose, gap: THEME.gold, muted: THEME.muted}[it.tone] ?? THEME.ink;
      parts.push(`<rect x="${n1(x)}" y="${n1(sy)}" width="${n1(w)}" height="${n1(stripH)}" rx="${compact ? 3 : 5}" fill="#0b222a" stroke="${c}" stroke-opacity=".6"/>`);
      const lf = compact ? fs * 0.6 : Math.max(fs * 0.72, 17), vf = compact ? fs * 0.78 : Math.max(fs * 0.9, 19);
      parts.push(txt(x + fs * 0.5, sy + stripH * (compact ? 0.4 : 0.38), fit(it.label, lf, w - fs), {fs: lf, fill: THEME.muted, mono: false}));
      parts.push(txt(x + fs * 0.5, sy + stripH * (compact ? 0.82 : 0.84), fit(it.value, vf, w - fs), {fs: vf, fill: c, mono: false, weight: 600}));
    });
  }
  const label = `${t.layout} / ${t.table} / ${t.schematic}`;
  return svgWrap(id, width, height, parts.join(''), label);
}

/** The source fixture's annotated layout geometry (shapes by layer, device and net labels). */
export function GeometryBoard(view, {width = 1060, height = 706, lang = 'zh', compact = false, id = 'geom', font = null} = {}) {
  const t = L[lang] ?? L.zh;
  const d = view.design;
  const shapes = d.layout.shapes ?? [];
  const fs = font ?? (compact ? 12 : 20);
  const parts = [`<rect x="0" y="0" width="${width}" height="${height}" rx="6" fill="${THEME.bg}"/>`];
  if (!shapes.length) return svgWrap(id, width, height, parts.join('') + txt(width / 2, height / 2, '—', {fs, fill: THEME.muted, anchor: 'middle'}));
  const x0 = Math.min(...shapes.map(s => s.x0)) - 1, x1 = Math.max(...shapes.map(s => s.x1)) + 1, y0 = Math.min(...shapes.map(s => s.y0)) - 1, y1 = Math.max(...shapes.map(s => s.y1)) + 1;
  const padT = fs * 2.2, padB = fs * (compact ? 1.2 : 2.6), padL = width * (compact ? 0.2 : 0.26), padR = width * (compact ? 0.2 : 0.3);
  const s = Math.min((width - padL - padR) / (x1 - x0), (height - padT - padB) / (y1 - y0));
  const ox = padL + (width - padL - padR - s * (x1 - x0)) / 2, oy = padT;
  const X = x => ox + (x - x0) * s, Y = y => oy + (y1 - y) * s;
  parts.push(txt(fs * 1.2, fs * 1.3, view.header ?? t.geometry, {fs: Math.max(fs * 0.85, compact ? 0 : 17), fill: view.header ? THEME.ink : THEME.muted, mono: false}));
  for (let x = x0; x <= x1; x++) parts.push(`<line x1="${n1(X(x))}" y1="${n1(Y(y0))}" x2="${n1(X(x))}" y2="${n1(Y(y1))}" stroke="${THEME.grid}" stroke-width="1"/>`);
  for (let y = y0; y <= y1; y++) parts.push(`<line x1="${n1(X(x0))}" y1="${n1(Y(y))}" x2="${n1(X(x1))}" y2="${n1(Y(y))}" stroke="${THEME.grid}" stroke-width="1"/>`);
  const netOf = {};
  for (const [nid, info] of Object.entries(d.layout.nets ?? {})) for (const sid of info.shapes ?? []) (netOf[sid] ??= []).push(nid);
  const order = ['DIFF', 'NPLUS', 'PPLUS', 'POLY', 'M1'];
  const hiShapes = new Set(view.hiNet ? (d.layout.nets?.[view.hiNet]?.shapes ?? []) : []);
  const hiDev = view.hiDevice ? new Set(d.layout.devices.find(x => x.id === view.hiDevice)?.from_shapes ?? []) : new Set();
  for (const layer of order) for (const sh of shapes.filter(q => q.layer === layer)) {
    const st = LAYER[layer] ?? {fill: THEME.muted, op: 0.2, line: THEME.muted};
    const hi = hiShapes.has(sh.id) || hiDev.has(sh.id);
    const inset = layer === 'NPLUS' || layer === 'PPLUS' ? -0.25 : 0;
    parts.push(`<rect x="${n1(X(sh.x0 + inset))}" y="${n1(Y(sh.y1 - inset))}" width="${n1((sh.x1 - sh.x0 - 2 * inset) * s)}" height="${n1((sh.y1 - sh.y0 - 2 * inset) * s)}" fill="${st.fill}" fill-opacity="${st.op}" stroke="${hi ? THEME.gold : st.line}" stroke-width="${hi ? 3.2 : 1.4}"${st.dash && !hi ? ` stroke-dasharray="${st.dash}"` : ''}/>`);
  }
  // labels on the right, with leader lines to the shape (no label sits on top of another shape label)
  const labels = [];
  for (const [nid, info] of Object.entries(d.layout.nets ?? {})) {
    const sh = shapes.find(q => (info.shapes ?? []).includes(q.id) && q.layer === 'M1') ?? shapes.find(q => (info.shapes ?? []).includes(q.id));
    if (sh) labels.push({text: nid, sub: info.port ? `port ${info.port}` : '', x: X((sh.x0 + sh.x1) / 2), y: Y((sh.y0 + sh.y1) / 2), c: view.hiNet === nid ? THEME.gold : ROLE.layout});
  }
  for (const dv of d.layout.devices) {
    const diff = shapes.find(q => (dv.from_shapes ?? []).includes(q.id) && q.layer === 'DIFF');
    if (diff) labels.push({text: `${dv.id} · ${dv.type}`, sub: '', x: X(diff.x1 - 1.2), y: Y((diff.y0 + diff.y1) / 2), c: view.hiDevice === dv.id ? THEME.gold : THEME.teal, dev: true});
  }
  const midX = X((x0 + x1) / 2);
  for (const side of ['left', 'right']) {
    const group = labels.filter(lb => (side === 'left') === (lb.x < midX)).sort((p, q) => p.y - q.y);
    const slot = (height - padT - padB) / Math.max(1, group.length);
    const lx = side === 'left' ? padL - fs * 0.6 : width - padR + fs * 1.6;
    group.forEach((lb, i) => {
      const ly = padT + slot * (i + 0.5);
      const ex = side === 'left' ? lx + fs * 0.8 : lx - fs * 0.8;
      parts.push(`<path d="M${n1(lb.x)} ${n1(lb.y)} L${n1(ex)} ${n1(ly)}" stroke="${lb.c}" stroke-width="1.2" opacity=".7" fill="none"/><circle cx="${n1(lb.x)}" cy="${n1(lb.y)}" r="${compact ? 2.5 : 4}" fill="${lb.c}"/>`);
      parts.push(txt(lx, ly + fs * 0.12, lb.text, {fs: fs * 0.95, fill: lb.c, weight: lb.dev ? 700 : 400, anchor: side === 'left' ? 'end' : 'start'}));
      if (lb.sub) parts.push(txt(lx, ly + fs * 1.4, lb.sub, {fs: compact ? fs * 0.66 : Math.max(fs * 0.66, 16.5), fill: THEME.muted, anchor: side === 'left' ? 'end' : 'start'}));
    });
  }
  // layer legend
  const lgY = height - fs * 0.9;
  if (!compact) order.forEach((ly, i) => { const st = LAYER[ly]; const x = fs * 1.2 + i * fs * 5.6; parts.push(`<rect x="${n1(x)}" y="${n1(lgY - fs * 0.7)}" width="${n1(fs * 0.9)}" height="${n1(fs * 0.7)}" fill="${st.fill}" fill-opacity="${st.op || 0}" stroke="${st.line}"${st.dash ? ` stroke-dasharray="4 3"` : ''}/>`); parts.push(txt(x + fs * 1.2, lgY, ly, {fs: Math.max(fs * 0.62, 16.5), fill: THEME.muted})); });
  return svgWrap(id, width, height, parts.join(''), t.geometry);
}

/** CMOS inverter symbol for a schematic with one pmos and one nmos sharing gate and drain (the source fixture). */
export function isInverter(design) {
  const ds = design.schematic.devices;
  if (ds.length !== 2) return false;
  const p = ds.find(x => x.type === 'pmos'), n = ds.find(x => x.type === 'nmos');
  return Boolean(p && n && p.pins.G === n.pins.G && p.pins.D === n.pins.D);
}
export function SymbolBoard(view, {width = 1060, height = 706, lang = 'zh', id = 'sym', font = null, compact = false} = {}) {
  const t = L[lang] ?? L.zh;
  const d = view.design;
  const fs = font ?? (compact ? 12 : 20);
  const parts = [`<rect x="0" y="0" width="${width}" height="${height}" rx="6" fill="${THEME.bg}"/>`];
  parts.push(txt(fs * 1.4, fs * 1.3, view.header ?? t.symbol, {fs: Math.max(fs * 0.85, compact ? 0 : 17), fill: view.header ? THEME.ink : THEME.muted, mono: false}));
  if (!isInverter(d)) return svgWrap(id, width, height, parts.join(''));
  const p = d.schematic.devices.find(x => x.type === 'pmos'), n = d.schematic.devices.find(x => x.type === 'nmos');
  const cx = width * 0.5, top = height * 0.16, bot = height * 0.86, mid = (top + bot) / 2;
  const hl = view.hiNet ?? null, hd = view.hiDevice ?? null;
  const col = net => (hl === net ? THEME.gold : THEME.ink);
  const line = (x1, y1, x2, y2, c = THEME.ink, w = 3) => `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const u = Math.min(width, height) / 12;
  const pmY = mid - u * 2.2, nmY = mid + u * 2.2;
  // rails
  parts.push(line(cx - u * 2.6, top, cx + u * 2.6, top, col(p.pins.S), 4), txt(cx + u * 2.9, top + fs * 0.35, p.pins.S, {fs: fs * 1.1, fill: col(p.pins.S), weight: 700}));
  parts.push(line(cx - u * 2.6, bot, cx + u * 2.6, bot, col(n.pins.S), 4), txt(cx + u * 2.9, bot + fs * 0.35, n.pins.S, {fs: fs * 1.1, fill: col(n.pins.S), weight: 700}));
  const mos = (y, dev, isP) => {
    const c = hd === dev.id ? THEME.gold : ROLE.schematic;
    const ch = cx + u * 0.3;
    parts.push(line(ch, y - u * 1.1, ch, y + u * 1.1, c, 4));
    parts.push(line(cx - u * 0.25, y - u * 0.9, cx - u * 0.25, y + u * 0.9, c, 4));
    parts.push(line(ch, y - u * 0.8, ch + u * 1.1, y - u * 0.8, c), line(ch, y + u * 0.8, ch + u * 1.1, y + u * 0.8, c));
    const sY = isP ? y - u * 0.8 : y + u * 0.8, dY = isP ? y + u * 0.8 : y - u * 0.8;
    parts.push(line(ch + u * 1.1, sY, ch + u * 1.1, isP ? top : bot, col(dev.pins.S)));
    parts.push(line(ch + u * 1.1, dY, ch + u * 1.1, mid, col(dev.pins.D)));
    if (isP) parts.push(`<circle cx="${n1(cx - u * 0.55)}" cy="${n1(y)}" r="${n1(u * 0.22)}" fill="none" stroke="${c}" stroke-width="3"/>`);
    parts.push(line(isP ? cx - u * 0.78 : cx - u * 0.25, y, cx - u * 1.6, y, col(dev.pins.G)));
    parts.push(txt(ch + u * 1.6, y + fs * 0.1, dev.id, {fs: fs * 1.05, fill: c, weight: 700}), txt(ch + u * 1.6, y + fs * 1.45, dev.type, {fs: compact ? fs * 0.72 : Math.max(fs * 0.72, 16.5), fill: THEME.muted}));
    // pin letters
    parts.push(txt(cx - u * 1.6 - fs * 0.9, y - fs * 0.45, 'G', {fs: compact ? fs * 0.66 : Math.max(fs * 0.66, 16.5), fill: THEME.muted}), txt(ch + u * 1.25, sY + (isP ? -fs * 0.25 : fs * 0.85), 'S', {fs: compact ? fs * 0.66 : Math.max(fs * 0.66, 16.5), fill: THEME.muted}), txt(ch + u * 1.25, dY + (isP ? fs * 0.85 : -fs * 0.25), 'D', {fs: compact ? fs * 0.66 : Math.max(fs * 0.66, 16.5), fill: THEME.muted}));
  };
  mos(pmY, p, true); mos(nmY, n, false);
  const gx = cx - u * 1.6, ox = cx + u * 0.3 + u * 1.1;
  parts.push(line(gx, pmY, gx, nmY, col(p.pins.G)), line(gx - u * 1.6, mid, gx, mid, col(p.pins.G)), `<circle cx="${n1(gx)}" cy="${n1(mid)}" r="5" fill="${col(p.pins.G)}"/>`);
  parts.push(txt(gx - u * 1.8, mid + fs * 0.38, p.pins.G, {fs: fs * 1.1, fill: col(p.pins.G), anchor: 'end', weight: 700}));
  parts.push(line(ox, mid, ox + u * 2.4, mid, col(p.pins.D)), `<circle cx="${n1(ox)}" cy="${n1(mid)}" r="5" fill="${col(p.pins.D)}"/>`);
  parts.push(txt(ox + u * 2.6, mid + fs * 0.38, p.pins.D, {fs: fs * 1.1, fill: col(p.pins.D), weight: 700}));
  return svgWrap(id, width, height, parts.join(''), t.symbol);
}

export function legendHtml(lang = 'zh') {
  const zh = lang === 'zh';
  const sw = (c, s, mark) => `<span class="lg"><b style="color:${c}">${mark}</b> ${E(s)}</span>`;
  return `<div class="legend">${sw(ROLE.layout, zh ? '版图 id（键）' : 'layout id (key)', '■')}${sw(ROLE.schematic, zh ? '原理图名（值）' : 'schematic name (value)', '■')}${sw(THEME.teal, zh ? '一致' : 'match', '✓')}${sw(THEME.rose, zh ? '不一致 / 错误' : 'mismatch / error', '×')}${sw(THEME.gold, zh ? '未绑定（缺项）' : 'unbound (a gap)', '?')}${sw(THEME.muted, zh ? '跳过' : 'skipped', '–')}</div>`;
}
export {PIN_ORDER};
