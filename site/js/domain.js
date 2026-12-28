// LVS pin / name binding model (docs/model-spec.md). Pure functions, no DOM.
//
// CORE (source-compatible): pinBinding(design) copies the SUPPLIED binding tables (layout id -> schematic name),
// returns both maps, their (key, value) pairs in sorted order and their sizes. It infers nothing, validates nothing
// and proves nothing.
// EXTENSION (teaching): validateBinding / checkTypes / comparePins / bindCheck validate a supplied binding against
// the two netlists and compare every layout terminal, after renaming, with the schematic terminal of the same label.
// The trace (bindTrace) records both layers as small steps for the films, the lab stepper and the Try it panel.
//
// Written independently of exercises/python/reference/binding_reference.py; tests/crosslang.test.mjs compares them.

export const PIN_ORDER = ['G', 'D', 'S'];
export const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

/** Compare two strings by Unicode code point (Python's str order; JS's default sort uses UTF-16 units). */
export function cmpCp(a, b) {
  const A = [...a], B = [...b];
  for (let i = 0; i < Math.min(A.length, B.length); i++) {
    const x = A[i].codePointAt(0), y = B[i].codePointAt(0);
    if (x !== y) return x < y ? -1 : 1;
  }
  return A.length - B.length;
}
const byCp = (a, b) => cmpCp(a, b);
export const sortedPairs = m => Object.entries(m).sort((p, q) => cmpCp(p[0], q[0]) || cmpCp(p[1], q[1]));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export class BindingInputError extends Error {}

function table(design) {
  if (!design || typeof design !== 'object' || !design.binding || typeof design.binding !== 'object' || Array.isArray(design.binding)) throw new BindingInputError("design has no 'binding' table");
  const out = {};
  for (const part of ['devices', 'nets']) {
    const m = design.binding[part] ?? {};
    if (!m || typeof m !== 'object' || Array.isArray(m)) throw new BindingInputError(`binding.${part} must be a mapping`);
    for (const [k, v] of Object.entries(m)) if (typeof k !== 'string' || typeof v !== 'string') throw new BindingInputError(`binding.${part} entries must be string -> string`);
    out[part] = m;
  }
  return out;
}

// ---------------------------------------------------------------- core

export function pinBinding(design) {
  const t = table(design);
  const devices = {...t.devices}, nets = {...t.nets};
  return {devices, nets, devicePairs: sortedPairs(devices), netPairs: sortedPairs(nets), deviceCount: Object.keys(devices).length, netCount: Object.keys(nets).length};
}

// ---------------------------------------------------------------- extension

/** Id sets and lookups, built once per design (O(S) over declared devices, pins and nets). */
export function netlists(design) {
  const lay = new Map(design.layout.devices.map(d => [d.id, d]));
  const sch = new Map(design.schematic.devices.map(d => [d.id, d]));
  const lnets = new Set(Object.keys(design.layout.nets ?? {}));
  for (const d of lay.values()) for (const n of Object.values(d.pins)) lnets.add(n);
  const snets = new Set(Object.keys(design.schematic.ports ?? {}));
  for (const d of sch.values()) for (const n of Object.values(d.pins)) snets.add(n);
  return {lay, sch, lnets, snets};
}

const UNBOUNDISH = c => c.startsWith('unbound') || c.startsWith('untargeted');

export function validateBinding(design, binding = table(design), N = netlists(design)) {
  const issues = [];
  for (const [part, lset, sset, tag] of [['devices', new Set(N.lay.keys()), new Set(N.sch.keys()), 'device'], ['nets', N.lnets, N.snets, 'net']]) {
    const m = binding[part] ?? {};
    const used = new Map();
    for (const k of Object.keys(m).sort(byCp)) {
      const v = m[k];
      if (!lset.has(k)) issues.push({code: `unknown-layout-${tag}`, id: k, target: v});
      if (!sset.has(v)) issues.push({code: `unknown-schematic-${tag}`, id: k, target: v});
      if (used.has(v)) issues.push({code: `duplicate-${tag}-target`, id: k, target: v, other: used.get(v)});
      else used.set(v, k);
    }
    for (const k of [...lset].sort(byCp)) if (!own(m, k)) issues.push({code: `unbound-layout-${tag}`, id: k});
    const hit = new Set(Object.values(m));
    for (const s of [...sset].sort(byCp)) if (!hit.has(s)) issues.push({code: `untargeted-schematic-${tag}`, id: s});
  }
  return {
    issues,
    endpointsOk: !issues.some(i => i.code.startsWith('unknown')),
    oneToOne: !issues.some(i => i.code.startsWith('duplicate')),
    complete: !issues.some(i => UNBOUNDISH(i.code)),
    errorCount: issues.filter(i => !UNBOUNDISH(i.code)).length,
  };
}

export function checkTypes(design, binding = table(design), N = netlists(design)) {
  const out = [];
  for (const lid of Object.keys(binding.devices ?? {}).sort(byCp)) {
    const sid = binding.devices[lid];
    if (N.lay.has(lid) && N.sch.has(sid)) {
      const lt = N.lay.get(lid).type, st = N.sch.get(sid).type;
      out.push({layout: lid, schematic: sid, layoutType: lt, schematicType: st, ok: lt === st});
    }
  }
  return out;
}

export const pinsOf = (a, b) => {
  const names = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...PIN_ORDER.filter(p => names.has(p)), ...[...names].filter(p => !PIN_ORDER.includes(p)).sort(byCp)];
};

export function comparePins(design, binding = table(design), N = netlists(design)) {
  const nets = binding.nets ?? {}, devs = binding.devices ?? {};
  const terminals = [], skipped = [];
  for (const lid of [...N.lay.keys()].sort(byCp)) {
    const L = N.lay.get(lid);
    if (!own(devs, lid)) { skipped.push({device: lid, reason: 'device-unbound'}); continue; }
    const sid = devs[lid];
    if (!N.sch.has(sid)) { skipped.push({device: lid, schematic: sid, reason: 'unknown-target'}); continue; }
    const S = N.sch.get(sid);
    if (L.type !== S.type) { skipped.push({device: lid, schematic: sid, reason: 'type-mismatch'}); continue; }
    for (const pin of pinsOf(L.pins, S.pins)) {
      const ln = own(L.pins, pin) ? L.pins[pin] : null, sn = own(S.pins, pin) ? S.pins[pin] : null;
      const rec = {device: lid, schematic: sid, pin, layoutNet: ln, mapped: null, expected: sn, status: ''};
      if (ln === null || sn === null) rec.status = 'pin-missing';
      else if (!own(nets, ln)) rec.status = 'unbound';
      else { rec.mapped = nets[ln]; rec.status = nets[ln] === sn ? 'match' : 'mismatch'; }
      terminals.push(rec);
    }
  }
  const count = s => terminals.filter(r => r.status === s).length;
  return {terminals, skipped, match: count('match'), mismatch: count('mismatch'), unbound: count('unbound')};
}

export function bindCheck(design, binding = table(design)) {
  const N = netlists(design);
  const validation = validateBinding(design, binding, N);
  const types = checkTypes(design, binding, N);
  const pins = comparePins(design, binding, N);
  const badTypes = types.filter(t => !t.ok).length;
  const hard = validation.errorCount + badTypes + pins.mismatch + pins.terminals.filter(r => r.status === 'pin-missing').length;
  const soft = !validation.complete || pins.unbound > 0 || pins.skipped.some(s => s.reason === 'device-unbound');
  return {verdict: hard ? 'fail' : soft ? 'incomplete' : 'pass', validation, types, pins};
}

/** The four separate verdicts the lab, films and Python view show side by side (never merged into one green). */
export function verdicts(design, binding) {
  const core = pinBinding({...design, binding});
  const c = bindCheck(design, binding);
  const v = c.validation;
  const total = c.pins.terminals.length;
  return {
    core: {deviceCount: core.deviceCount, netCount: core.netCount},
    coverage: v.complete ? 'ok' : 'incomplete',
    endpoints: v.endpointsOk && v.oneToOne ? 'ok' : 'fail',
    types: c.types.some(t => !t.ok) ? 'fail' : c.types.length ? 'ok' : 'none',
    pins: c.pins.mismatch || c.pins.terminals.some(r => r.status === 'pin-missing') ? 'fail' : total && !c.pins.unbound && !c.pins.skipped.length ? 'ok' : 'incomplete',
    verdict: c.verdict, check: c, result: core,
  };
}

// ---------------------------------------------------------------- trace (for films, stepper, Try it)
// One op per small step. `line` is the 1-based pseudocode line (site/js/pseudo.js).
export function bindTrace(design, binding = table(design)) {
  const ops = [];
  const devE = Object.entries(binding.devices ?? {}), netE = Object.entries(binding.nets ?? {});
  ops.push({op: 'read', line: 1, devices: devE.length, nets: netE.length});
  devE.forEach(([k, v], i) => ops.push({op: 'copy', part: 'devices', key: k, value: v, i, line: 2}));
  netE.forEach(([k, v], i) => ops.push({op: 'copy', part: 'nets', key: k, value: v, i, line: 3}));
  ops.push({op: 'sort', part: 'devices', pairs: sortedPairs(binding.devices ?? {}), line: 4});
  ops.push({op: 'sort', part: 'nets', pairs: sortedPairs(binding.nets ?? {}), line: 5});
  const core = pinBinding({...design, binding});
  ops.push({op: 'return', line: 6, deviceCount: core.deviceCount, netCount: core.netCount});
  const N = netlists(design);
  ops.push({op: 'index', line: 7, layDevices: N.lay.size, schDevices: N.sch.size, layNets: N.lnets.size, schNets: N.snets.size});
  const v = validateBinding(design, binding, N);
  const entryIssues = v.issues.filter(i => !UNBOUNDISH(i.code));
  ops.push({op: 'entries', line: 8, issues: entryIssues});
  ops.push({op: 'coverage', line: 9, issues: v.issues.filter(i => UNBOUNDISH(i.code))});
  const types = checkTypes(design, binding, N);
  const pins = comparePins(design, binding, N);
  for (const lid of [...N.lay.keys()].sort(byCp)) {
    const ty = types.find(t => t.layout === lid) ?? null;
    const sk = pins.skipped.find(s => s.device === lid) ?? null;
    ops.push({op: 'device', line: 10, device: lid, schematic: binding.devices?.[lid] ?? null, type: ty, skipped: sk?.reason ?? null});
    for (const r of pins.terminals.filter(x => x.device === lid)) ops.push({op: 'pin', line: r.status === 'unbound' ? 11 : 12, terminal: r});
  }
  const c = bindCheck(design, binding);
  ops.push({op: 'verdict', line: 13, verdict: c.verdict});
  return {ops, core, check: c, binding: clone(binding)};
}

/** Cumulative state after op k (0-based). Partial states stay partial: `complete` is false until the last op. */
export function stateAtOp(trace, k) {
  const n = trace.ops.length - 1;
  const kk = Math.max(0, Math.min(n, k));
  const st = {k: kk, n, op: trace.ops[kk], complete: kk === n, copied: {devices: {}, nets: {}}, sorted: {devices: null, nets: null}, returned: null,
    indexed: null, entryIssues: null, coverageIssues: null, devices: [], terminals: [], verdict: null, phase: 'core'};
  for (let i = 0; i <= kk; i++) {
    const o = trace.ops[i];
    if (o.op === 'copy') st.copied[o.part][o.key] = o.value;
    else if (o.op === 'sort') st.sorted[o.part] = o.pairs;
    else if (o.op === 'return') st.returned = {deviceCount: o.deviceCount, netCount: o.netCount};
    else if (o.op === 'index') { st.indexed = o; st.phase = 'extension'; }
    else if (o.op === 'entries') st.entryIssues = o.issues;
    else if (o.op === 'coverage') st.coverageIssues = o.issues;
    else if (o.op === 'device') st.devices.push(o);
    else if (o.op === 'pin') st.terminals.push(o.terminal);
    else if (o.op === 'verdict') st.verdict = o.verdict;
  }
  st.current = st.op.op === 'pin' ? `${st.op.terminal.device}.${st.op.terminal.pin}` : st.op.op === 'device' ? st.op.device : null;
  return st;
}
export const opIndex = (trace, pred, from = 0) => { for (let i = from; i < trace.ops.length; i++) if (pred(trace.ops[i], i)) return i; return -1; };

// ---------------------------------------------------------------- edits and explanations

export const emptyBinding = () => ({devices: {}, nets: {}});
export function setEntry(binding, part, key, value) {
  const b = clone(binding);
  if (value === null || value === undefined || value === '') delete b[part][key]; else b[part][key] = value;
  return b;
}
/** What changed between two bindings: entries added, removed, retargeted. */
export function diffBindings(a, b) {
  const out = [];
  for (const part of ['devices', 'nets']) {
    const A = a[part] ?? {}, B = b[part] ?? {};
    for (const k of [...new Set([...Object.keys(A), ...Object.keys(B)])].sort(byCp)) {
      if (!own(A, k)) out.push({part, key: k, from: null, to: B[k]});
      else if (!own(B, k)) out.push({part, key: k, from: A[k], to: null});
      else if (A[k] !== B[k]) out.push({part, key: k, from: A[k], to: B[k]});
    }
  }
  return out;
}
/** Measured differences between the check results of two bindings on the same design. */
export function explainChange(design, a, b) {
  const va = verdicts(design, a), vb = verdicts(design, b);
  const tKey = r => `${r.device}.${r.pin}`;
  const ta = new Map(va.check.pins.terminals.map(r => [tKey(r), r.status])), tb = new Map(vb.check.pins.terminals.map(r => [tKey(r), r.status]));
  const terms = [];
  for (const k of [...new Set([...ta.keys(), ...tb.keys()])].sort(byCp)) if (ta.get(k) !== tb.get(k)) terms.push({terminal: k, from: ta.get(k) ?? 'skipped', to: tb.get(k) ?? 'skipped'});
  const key = i => `${i.code}|${i.id}`;
  const ia = new Set(va.check.validation.issues.map(key)), ib = new Set(vb.check.validation.issues.map(key));
  return {edits: diffBindings(a, b), terminals: terms,
    issuesAdded: vb.check.validation.issues.filter(i => !ia.has(key(i))),
    issuesRemoved: va.check.validation.issues.filter(i => !ib.has(key(i))),
    counts: {before: va.core, after: vb.core}, verdict: {before: va.verdict, after: vb.verdict}};
}

// ---------------------------------------------------------------- fixtures

export function prepareFixtures(raw) {
  const out = {};
  for (const [id, s] of Object.entries(raw.scenes)) out[id] = {...clone(s), id};
  Object.defineProperty(out, '_answers', {value: clone(raw.answers ?? {}), enumerable: false});
  Object.defineProperty(out, '_model', {value: raw.model, enumerable: false});
  return out;
}
/** Ids a binding row can choose from, in display order. */
export function choices(design) {
  const N = netlists(design);
  return {layDevices: [...N.lay.keys()].sort(byCp), schDevices: [...N.sch.keys()].sort(byCp), layNets: [...N.lnets].sort(byCp), schNets: [...N.snets].sort(byCp)};
}
export const termId = r => `${r.device}.${r.pin}`;

// ---------------------------------------------------------------- source comparison views (never used to grade)
// Independent re-statements of the source course's downstream helpers (courses/learn_lvs/common/solvers.py at
// 003bcd4), so the lesson can show what they report. tests/legacy.test.mjs checks them against recorded probes.
export function legacyMatchDevices(design) {
  const bind = design.binding.devices;
  const sch = Object.fromEntries(design.schematic.devices.map(x => [x.id, x]));
  const lay = Object.fromEntries(design.layout.devices.map(x => [x.id, x]));
  const matched = [], mismatches = [];
  for (const [lid, sid] of sortedPairs(bind)) {
    if (!own(lay, lid)) throw new Error(`KeyError: '${lid}'`);
    if (!own(sch, sid)) throw new Error(`KeyError: '${sid}'`);
    const e = {layout: lid, schematic: sid, type: lay[lid].type, ok: lay[lid].type === sch[sid].type};
    (e.ok ? matched : mismatches).push(e);
  }
  return {count: matched.length, mismatchCount: mismatches.length};
}
export function legacyCompare(design) {
  const bindDev = design.binding.devices, bindNet = design.binding.nets;
  const sch = Object.fromEntries(design.schematic.devices.map(x => [x.id, x]));
  const lay = Object.fromEntries(design.layout.devices.map(x => [x.id, x]));
  const schNets = new Set([...design.schematic.devices.flatMap(d => Object.values(d.pins)), ...Object.keys(design.schematic.ports ?? {})]);
  const mismatches = [], matched = new Set();
  for (const [lid, sid] of sortedPairs(bindDev)) {
    if (!own(lay, lid)) throw new Error(`KeyError: '${lid}'`);
    if (!own(sch, sid)) throw new Error(`KeyError: '${sid}'`);
    const L = lay[lid], S = sch[sid];
    if (L.type !== S.type) { mismatches.push({kind: 'device_type', layout: lid, schematic: sid}); continue; }
    for (const pin of [...new Set([...Object.keys(L.pins), ...Object.keys(S.pins)])].sort(cmpCp)) {
      const ln = L.pins[pin], sn = S.pins[pin];
      if (ln === undefined || sn === undefined) { mismatches.push({kind: 'pin_missing', device: lid, pin}); continue; }
      if ((own(bindNet, ln) ? bindNet[ln] : undefined) !== sn) mismatches.push({kind: 'net_mismatch', device: lid, pin}); else matched.add(ln);
    }
  }
  for (const [ln, sn] of Object.entries(bindNet)) if (own(design.layout.nets, ln) && schNets.has(sn)) matched.add(ln);
  return {mismatchCount: mismatches.length, matchedNetCount: matched.size, ok: mismatches.length === 0};
}
