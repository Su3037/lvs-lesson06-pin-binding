// Deterministic random-access timeline: stateAt(t) depends only on t, the fixtures, the script and the clock.
// No wall clock, no randomness, no accumulated history. Every pair, status, count and verdict is recomputed by
// domain.js (traces are memoised by their inputs only, which does not change any result).
import {bindTrace, stateAtOp, bindCheck, verdicts, opIndex, clone, termId} from './domain.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = v => { const p = clamp(v); return p * p * (3 - 2 * p); };

/** Index of the cue whose picture window contains t (windows are contiguous and half-open). */
export function cueIndexAt(t, clock) {
  const segs = clock.segments;
  for (let i = 0; i < segs.length; i++) if (t < segs[i].sceneEnd) return i;
  return segs.length - 1;
}

export function validateClock(clock, script, {allowProvisional = false} = {}) {
  if (!clock || !Array.isArray(clock.segments) || !clock.segments.length) throw new TypeError('clock.segments required');
  if (clock.provisional && !allowProvisional) throw new Error('final film cannot use a provisional clock');
  let prev = 0;
  clock.segments.forEach((s, i) => {
    if (s.id !== script.cues[i]?.id) throw new Error(`clock/script order mismatch at ${i}: ${s.id}`);
    if (!(s.start >= 0 && s.start <= s.end && s.end <= s.sceneEnd && s.sceneEnd <= clock.duration)) throw new Error(`bad times in ${s.id}`);
    if (Math.abs(s.start - prev) > 1e-9) throw new Error(`gap before ${s.id}`);
    if (s.lines.length !== script.cues[i].lines.length) throw new Error(`line count mismatch in ${s.id}`);
    for (const L of s.lines) if (!(L.start >= s.start - 1e-9 && L.end <= s.end + 1e-9 && L.start < L.end)) throw new Error(`bad line in ${s.id}`);
    prev = s.sceneEnd;
  });
  if (Math.abs(prev - clock.duration) > 1e-9) throw new Error('clock does not end at duration');
  return true;
}

const memo = new WeakMap();
/** The binding trace of a scene, optionally with an override binding (pure; memoised by fixture identity + key). */
export function traceOf(FX, scene, binding = null, key = '') {
  let m = memo.get(FX);
  if (!m) { m = new Map(); memo.set(FX, m); }
  const k = `${scene}|${key || (binding ? JSON.stringify(binding) : 'design')}`;
  if (!m.has(k)) m.set(k, bindTrace(FX[scene].design, binding ?? FX[scene].design.binding));
  return m.get(k);
}
const lerpOp = (a, b, p) => Math.round(a + (b - a) * clamp(p));
const pinOp = (tr, id) => opIndex(tr, o => o.op === 'pin' && termId(o.terminal) === id);
const opOf = (tr, name, part) => opIndex(tr, o => o.op === name && (part === undefined || o.part === part));
const lastOf = (tr, name, part) => { let r = -1; tr.ops.forEach((o, i) => { if (o.op === name && (part === undefined || o.part === part)) r = i; }); return r; };

// A board request: which scene, which binding, how far the trace has gone (op index), what to show.
const B = (scene, o = {}) => ({kind: 'bind', scene, ...o});
const G = (scene, o = {}) => ({kind: 'geometry', scene, ...o});
const Y = (scene, o = {}) => ({kind: 'symbol', scene, ...o});

/** Build the cue-specific picture. `c` holds timing helpers for this cue. */
const CUES = {
  // ---------- popular-science film (cut to music) ----------
  two_story(FX, c) { return {boards2: [Y('tiny', {header: c.lang === 'zh' ? '原理图' : 'Schematic'}), G('tiny', {header: c.lang === 'zh' ? '版图' : 'Layout'})], panel: {kind: 'story', set: 'two', reveal: c.li + 1}}; },
  same_story() { return {boards2: [Y('tiny', {hiNet: 'y'}), G('tiny', {hiNet: 'net_y'})], panel: {kind: 'story', set: 'same', reveal: 1}}; },
  names_story(FX, c) { return {board: B('tiny', {binding: {devices: {}, nets: {}}, step: 'input'}), panel: {kind: 'story', set: 'names', reveal: c.li + 1}}; },
  title_story(FX, c) {
    const hits = c.hits.filter(h => h >= c.seg.start - 0.05 && h <= (c.sections.lock ?? c.seg.start + 2) + 0.05);
    const shown = hits.filter(h => h <= c.T).length;
    return {board: B('tiny', {step: 'end'}), dim: true, panel: {kind: 'title', shown: c.T >= (c.sections.lock ?? c.seg.start) + 0.8 ? 99 : shown}};
  },
  devmap_story(FX, c) {
    const devices = c.li === 0 ? {X0: 'mn1'} : {X0: 'mn1', X1: 'mp1'};
    return {board: B('tiny', {binding: {devices, nets: {}}, step: 'input', hiRow: {part: 'devices', key: c.li === 0 ? 'X0' : 'X1'}}), panel: {kind: 'story', set: 'devmap', reveal: c.li + 1}};
  },
  netmap_story() { return {board: B('tiny', {step: 'input', hiRow: {part: 'nets', key: 'net_vdd'}}), panel: {kind: 'story', set: 'netmap', reveal: 1}}; },
  check_story(FX, c) {
    const tr = traceOf(FX, 'tiny'), k = pinOp(tr, 'X0.G');
    return {board: B('tiny', {step: c.li >= 2 ? k : k - 1, sel: 'X0.G', hiRow: c.li >= 1 ? {part: 'nets', key: 'net_a'} : null}), panel: {kind: 'story', set: 'check', reveal: c.li + 1}, intermediate: true};
  },
  allok_story(FX, c) { return {board: B('tiny', {step: 'end', strip: true}), panel: {kind: 'story', set: 'allok', reveal: c.li + 1}}; },
  wrong_story(FX, c) { const tr = traceOf(FX, 'wrongNet'); return {board: B('wrongNet', {step: opOf(tr, 'return'), hiRow: c.li >= 1 ? {part: 'nets', key: 'net_y'} : null, core: true}), panel: {kind: 'story', set: 'wrong', reveal: c.li + 1}, intermediate: true}; },
  found_story(FX, c) {
    const tr = traceOf(FX, 'wrongNet');
    if (c.li === 2) return {board: B('wrongNet', {step: 'end', strip: true, sel: 'X1.D'}), panel: {kind: 'story', set: 'found', reveal: 3}};
    const id = c.li === 0 ? 'X0.D' : 'X1.D';
    return {board: B('wrongNet', {step: pinOp(tr, id), sel: id}), panel: {kind: 'story', set: 'found', reveal: c.li + 1}, intermediate: true};
  },
  missing_story(FX, c) { return {board: B('missingVdd', {step: 'end', sel: 'X1.S', strip: c.li >= 1}), panel: {kind: 'story', set: 'missing', reveal: c.li + 1}}; },
  careful_story(FX, c) { const sc = ['caseSens', 'reversed', 'dsSwap'][Math.min(2, c.li)]; return {board: B(sc, {step: 'end', sel: sc === 'dsSwap' ? 'X0.D' : null, strip: true}), panel: {kind: 'story', set: 'careful', reveal: c.li + 1}}; },
  nand_story(FX, c) { const sc = c.li === 0 ? 'nand' : 'nandSwap'; return {board: B(sc, {step: 'end', sel: c.li === 0 ? 'X1.D' : 'X2.G'}), panel: {kind: 'story', set: 'nand', reveal: c.li + 1}}; },
  chip_story(FX, c) {
    const tr = traceOf(FX, 'tiny'), n = tr.ops.length - 1;
    const step = lerpOp(0, n, (c.li + c.lp(c.li, 0, 0.9)) / 6);
    return {board: B('tiny', {step, strip: step >= n}), panel: {kind: 'story', set: 'chip', reveal: c.li + 1}, intermediate: step < n};
  },
  end_story(FX, c) { return {board: B('tiny', {step: 'end'}), dim: true, panel: {kind: 'end', credit: c.li >= 1}}; },
  // ---------- concise ----------
  title() { return {board: B('tiny', {step: 'end'}), dim: true, panel: {kind: 'title'}}; },
  problem(FX, c) { return {boards2: [G('tiny', {hiDevice: c.li === 0 ? 'X0' : null, hiNet: c.li === 0 ? 'net_a' : null, header: c.lang === 'zh' ? '版图：X0、X1、net_*' : 'Layout: X0, X1, net_*'}), Y('tiny', {hiNet: c.li >= 1 ? 'a' : null, hiDevice: c.li >= 1 ? 'mn1' : null, header: c.lang === 'zh' ? '原理图：mn1、mp1、a…' : 'Schematic: mn1, mp1, a…'})], panel: {kind: 'terms', reveal: c.li + 1}}; },
  contract(FX, c) { return {board: B('tiny', {step: 'input'}), panel: {kind: 'contract', reveal: c.li + 1}}; },
  copy(FX, c) {
    const tr = traceOf(FX, 'tiny');
    const a = opOf(tr, 'copy', 'devices'), b = lastOf(tr, 'copy', 'devices'), n0 = opOf(tr, 'copy', 'nets'), n1 = lastOf(tr, 'copy', 'nets');
    const step = c.li === 0 ? lerpOp(a, b, c.lp(0, 0.15, 0.7)) : lerpOp(n0, n1, c.lp(1, 0.1, 0.85));
    const st = stateAtOp(tr, step);
    return {board: B('tiny', {step, copiedOnly: true, hiRow: st.op.op === 'copy' ? {part: st.op.part, key: st.op.key} : null}), panel: {kind: 'copy', scene: 'tiny', step}, intermediate: true};
  },
  sort(FX, c) {
    const tr = traceOf(FX, 'tiny');
    const step = c.li === 0 ? opOf(tr, 'sort', 'nets') : opOf(tr, 'return');
    return {board: B('tiny', {step, core: true, hiRow: c.li === 0 ? {part: 'nets', key: 'net_vdd'} : null}), panel: {kind: 'sorted', scene: 'tiny', step, counts: c.li >= 2}, intermediate: true};
  },
  corewrong() { return {board: B('wrongNet', {step: 'return', core: true, hiRow: {part: 'nets', key: 'net_y'}}), panel: {kind: 'sorted', scene: 'wrongNet', step: 'return', counts: true, warn: true}, intermediate: true}; },
  validate(FX, c) {
    const tr = traceOf(FX, 'tiny');
    const step = [opOf(tr, 'index'), opOf(tr, 'entries'), opOf(tr, 'coverage')][Math.min(2, c.li)];
    return {board: B('tiny', {step}), panel: {kind: 'sets', scene: 'tiny', step, li: c.li}, intermediate: true};
  },
  terminals(FX, c) {
    const tr = traceOf(FX, 'tiny');
    const ids = [['X0.G'], ['X0.D', 'X0.S'], ['X1.G', 'X1.D', 'X1.S']][Math.min(2, c.li)];
    const p = c.lp(c.li, 0.05, 0.9);
    const id = ids[Math.min(ids.length - 1, Math.floor(p * ids.length))];
    const step = pinOp(tr, id);
    return {board: B('tiny', {step, sel: id}), panel: {kind: 'termtable', scene: 'tiny', step}, intermediate: true};
  },
  table() { return {board: B('tiny', {step: 'end', strip: true}), panel: {kind: 'termtable', scene: 'tiny', step: 'end', types: true}}; },
  wrong(FX, c) {
    const tr = traceOf(FX, 'wrongNet');
    if (c.li === 0) return {board: B('wrongNet', {step: opOf(tr, 'coverage'), hiRow: {part: 'nets', key: 'net_y'}}), panel: {kind: 'issues', scene: 'wrongNet', step: opOf(tr, 'coverage')}, intermediate: true};
    const id = c.lp(1, 0, 0.5) < 1 ? 'X0.D' : 'X1.D';
    return {board: B('wrongNet', {step: pinOp(tr, id), sel: id}), panel: {kind: 'termtable', scene: 'wrongNet', step: pinOp(tr, id)}, intermediate: true};
  },
  cases(FX, c) {
    const sc = ['missingVdd', 'typeSwap', 'dupDevice'][Math.min(2, c.li)];
    return {board: B(sc, {step: 'end', sel: sc === 'missingVdd' ? 'X1.S' : null, strip: true}), panel: {kind: 'cases', reveal: c.li + 1}};
  },
  pseudo(FX, c) {
    const tr = traceOf(FX, 'tiny');
    const step = [opOf(tr, 'return'), opOf(tr, 'coverage'), opIndex(tr, o => o.op === 'verdict')][Math.min(2, c.li)];
    return {board: B('tiny', {step, core: c.li === 0}), panel: {kind: 'code', lines: [[1, 2, 3, 4, 5, 6], [7, 8, 9], [10, 11, 12, 13]][Math.min(2, c.li)]}, intermediate: c.li < 2};
  },
  proof(FX, c) { return {board: B('tiny', {step: 'end', strip: true}), panel: {kind: 'notes', set: 'proof', reveal: c.li + 1}}; },
  complexity(FX, c) { return {board: B('nand', {step: 'end'}), panel: {kind: 'complexity', reveal: c.li + 1}}; },
  takeaway(FX, c) { return {board: B('tiny', {step: 'end', strip: true}), panel: {kind: 'notes', set: 'summary', reveal: c.li + 1}}; },
  // ---------- advanced ----------
  direction(FX, c) { const sc = c.li === 0 ? 'reversed' : 'caseSens'; return {board: B(sc, {step: 'end', strip: true}), panel: {kind: 'notes', set: 'direction', reveal: c.li + 1}}; },
  order(FX, c) { return {board: B('keyOrder', {step: 'end'}), panel: {kind: 'order', reveal: c.li + 1}}; },
  swap(FX, c) { return {board: B('swapIO', {step: 'end', sel: c.li === 1 ? 'X1.D' : 'X0.G', strip: c.li >= 1}), panel: {kind: 'notes', set: 'swap', reveal: c.li + 1}}; },
  dsswap(FX, c) { return {board: B('dsSwap', {step: 'end', sel: c.li === 0 ? 'X0.D' : 'X0.S', strip: c.li >= 1}), panel: {kind: 'notes', set: 'dsswap', reveal: c.li + 1}}; },
  nand(FX, c) { return {board: B('nand', {step: 'end', sel: c.li === 0 ? 'X0.S' : c.li === 1 ? 'X1.D' : 'X3.G', strip: c.li >= 2}), panel: {kind: 'notes', set: 'nand', reveal: c.li + 1}}; },
  nandswap(FX, c) { return {board: B('nandSwap', {step: 'end', sel: c.li === 1 ? 'X2.D' : c.li === 2 ? 'X3.G' : 'X2.G', strip: c.li >= 2}), panel: {kind: 'notes', set: 'nandswap', reveal: c.li + 1}}; },
  audit(FX, c) { return {board: B('wrongNet', {step: 'end', strip: true}), panel: {kind: 'audit', reveal: c.li + 1}}; },
  edges(FX, c) { const sc = c.li === 0 ? 'empty' : 'partial'; return {board: B(sc, {step: 'end', strip: true, sel: sc === 'partial' ? 'X0.G' : null}), panel: {kind: 'notes', set: 'edges', reveal: c.li + 1}}; },
  limits(FX, c) { return {boards2: [G('tiny'), Y('tiny')], panel: {kind: 'notes', set: 'limits', reveal: c.li + 1}}; },
  // Lab walkthrough: recorded screenshots of the real page (scripts/record-walk.mjs), a cursor that travels between
  // the recorded pointer positions, and a click ring. Still a pure function of t and the recorded data.
  walk(FX, c) {
    const shots = c.walk?.shots?.[c.cue.id] ?? [];
    const u = clamp((c.T - c.seg.start) / Math.max(0.001, c.seg.sceneEnd - c.seg.start));
    let k = 0;
    shots.forEach((s, i) => { if (s.at <= u) k = i; });
    const cur = shots[k] ?? null, prev = shots[k - 1] ?? cur;
    const since = cur ? (c.T - (c.seg.start + cur.at * (c.seg.sceneEnd - c.seg.start))) : 0;
    const move = ease(since / 0.45);
    const cursor = cur && prev ? [prev.cursor[0] + (cur.cursor[0] - prev.cursor[0]) * move, prev.cursor[1] + (cur.cursor[1] - prev.cursor[1]) * move].map(v => +v.toFixed(2)) : null;
    const full = [0, 0, c.walk?.viewport?.w ?? 1440, c.walk?.viewport?.h ?? 810];
    const f0 = prev?.focus ?? full, f1 = cur?.focus ?? full;
    const focus = f0.map((v, i) => +(v + (f1[i] - v) * move).toFixed(2));
    const shown = cur && since < 0.45 && prev !== cur ? prev : cur;
    const click = cur?.click && since >= 0.45 && since < 0.95 ? +((since - 0.45) / 0.5).toFixed(3) : null;
    return {board: null, panel: {kind: 'walk', step: c.cue.id, n: c.nWalk}, walk: shown ? {img: shown.img, cursor, click, focus, viewport: c.walk.viewport} : null};
  },
};

/** stateAt(t, fixtures, script, clock): the complete semantic state at time t. */
export function stateAt(time, fixtures, script, clock, {walk = null, lang = 'zh'} = {}) {
  if (!Number.isFinite(time)) throw new TypeError('A finite time is required.');
  const t = clamp(time, 0, clock.duration);
  const i = cueIndexAt(t, clock);
  const seg = clock.segments[i], cue = script.cues[i];
  if (!cue || cue.id !== seg.id) throw new Error(`Missing script cue for ${seg.id}`);
  const L = seg.lines;
  let li = 0;
  for (let k = 0; k < L.length; k++) if (L[k].start <= t) li = k;
  const raw = k => (k < li ? 1 : k > li ? 0 : clamp((t - L[k].start) / (L[k].end - L[k].start)));
  const lp = (k, a = 0, b = 1) => ease((raw(k) - a) / (b - a));
  const scene = cue.scene ?? cue.id;
  const build = CUES[scene];
  if (!build) throw new Error(`No picture for scene ${scene} (cue ${cue.id})`);
  const nWalk = script.cues.filter(q => (q.scene ?? q.id) === 'walk').length;
  const pic = build(fixtures, {li, raw, lp, T: t, seg, hits: clock.track?.hits ?? [], sections: clock.track?.sections ?? {}, cue, walk, nWalk, lang});
  const line = cue.lines[li];
  const captionOn = t >= L[li].start && t < L[li].end && Boolean(line.zh || line.en);
  const board = pic.board ? resolveBoard(fixtures, pic.board) : null;
  const boards2 = pic.boards2 ? pic.boards2.map(b => resolveBoard(fixtures, b)) : null;
  return {
    time: t, duration: clock.duration, cueIndex: i, cueId: cue.id, chapter: cue.chapter, layout: cue.layout,
    lineIndex: li, lineProgress: raw(li), cueProgress: clamp((t - seg.start) / (seg.sceneEnd - seg.start)),
    caption: captionOn ? {zh: cue.lines[li].zh, en: cue.lines[li].en, id: `${cue.id}-${li + 1}`} : null,
    intermediate: Boolean(pic.intermediate), dim: Boolean(pic.dim),
    board, boards2, panel: pic.panel, report: board?.info ?? null, walk: pic.walk ?? null,
  };
}

/** Strip of the four separate verdicts (never merged into one green). */
export function verdictStrip(v, lang) {
  const zh = lang === 'zh';
  const p = v.check.pins;
  return [
    {label: zh ? '核心对数' : 'core pairs', value: `${v.core.deviceCount} + ${v.core.netCount}`, tone: 'muted'},
    {label: zh ? '覆盖' : 'coverage', value: v.coverage === 'ok' ? (zh ? '✓ 完整' : '✓ complete') : (zh ? '? 缺项' : '? gaps'), tone: v.coverage === 'ok' ? 'ok' : 'gap'},
    {label: zh ? '名字 · 一对一' : 'names · 1-to-1', value: v.endpoints === 'ok' ? '✓' : (zh ? '× 有错误' : '× errors'), tone: v.endpoints === 'ok' ? 'ok' : 'bad'},
    {label: zh ? '器件类型' : 'device types', value: v.types === 'ok' ? '✓' : v.types === 'fail' ? (zh ? '× 不符' : '× differ') : '—', tone: v.types === 'ok' ? 'ok' : v.types === 'fail' ? 'bad' : 'muted'},
    {label: zh ? '端子' : 'terminals', value: `${p.match}✓ ${p.mismatch}× ${p.unbound}?`, tone: v.pins === 'ok' ? 'ok' : v.pins === 'fail' ? 'bad' : 'gap'},
  ];
}

/**
 * resolveBoard(fixtures, request) -> {kind, view (for the drawing), info (numbers for the panel), request}.
 * Everything is recomputed here from the scene input; nothing is stored in the films.
 */
export function resolveBoard(FX, req, lang = 'zh') {
  const base = FX[req.scene];
  if (!base) throw new Error(`unknown scene ${req.scene}`);
  const design = base.design;
  if (req.kind === 'geometry' || req.kind === 'symbol') return {kind: req.kind, view: {design, hiNet: req.hiNet ?? null, hiDevice: req.hiDevice ?? null, header: req.header}, info: {scene: req.scene, kind: req.kind}, request: clone(req)};
  const binding = req.binding ?? design.binding;
  const tr = traceOf(FX, req.scene, req.binding ?? null);
  const n = tr.ops.length - 1;
  const k = req.step === 'input' ? -1 : req.step === 'end' || req.step === undefined ? n : req.step === 'return' ? opOf(tr, 'return') : Math.max(0, Math.min(n, req.step));
  const st = k >= 0 ? stateAtOp(tr, k) : null;
  const v = verdicts(design, binding);
  const view = {design, binding, sel: req.sel ?? (st && !st.complete && st.op.op === 'pin' ? termId(st.op.terminal) : null), hiRow: req.hiRow ?? null,
    copiedOnly: Boolean(req.copiedOnly), header: req.header};
  if (st && st.complete) view.check = tr.check;
  else if (st && st.phase === 'extension') { view.state = st; view.types = st.devices.map(o => o.type).filter(Boolean); }
  if (req.copiedOnly) view.state = st ?? {copied: {devices: {}, nets: {}}, terminals: []};
  if (st && !st.complete && k > 0) view.partial = {k, n};
  if (req.strip) view.stripData = v;
  const info = {scene: req.scene, binding, trace: tr, k, n, state: st, partial: Boolean(st && !st.complete), complete: Boolean(st?.complete), verdicts: v, core: Boolean(req.core), sel: view.sel};
  return {kind: 'bind', view, info, request: clone(req)};
}

/** What "Try this frame" hands to the lab: the actual scene, binding, selected terminal and op index on screen. */
export function labHandoff(state) {
  const b = state.board;
  if (!b || state.layout === 'title' || b.kind !== 'bind') return null;
  const i = b.info;
  return {scene: i.scene, binding: clone(i.binding), sel: i.sel ?? null, step: i.partial ? i.k : null, cueId: state.cueId, time: state.time, intermediate: state.intermediate};
}

/** Frame index <-> time mapping used by both the renderer and the web player. */
export const frameTime = (frame, fps) => frame / fps;
export const frameAt = (seconds, fps) => Math.floor(seconds * fps + 1e-6);
export {bindCheck};
