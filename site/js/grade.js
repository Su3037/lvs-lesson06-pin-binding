// Challenge definitions and grading. Grading recomputes every expected value with domain.js; the lab challenges read
// the actual lab state (scene + binding table) and re-run the check, never click counts or display text.
import {verdicts, pinBinding, diffBindings, setEntry, clone, emptyBinding} from './domain.js';

/** kind: 'answer' (fields only) or 'state' (set up with "Start in the lab", graded from the lab state). */
export const CHALLENGES = [
  {id: 'c1', category: 'predict', difficulty: 1, kind: 'answer', fields: ['nets', 'mismatch']},
  {id: 'c2', category: 'repair', difficulty: 1, kind: 'state', fields: [], lab: {scene: 'wrongNet', lockPart: 'devices'}},
  {id: 'c3', category: 'repair', difficulty: 1, kind: 'state', fields: [], lab: {scene: 'missingVdd'}},
  {id: 'c4', category: 'direction', difficulty: 2, kind: 'answer', fields: ['what'], radio: {what: ['unknown', 'crash', 'pass', 'fixed']}},
  {id: 'c5', category: 'construct', difficulty: 2, kind: 'answer', fields: ['edit']},
  {id: 'c6', category: 'model', difficulty: 2, kind: 'answer', fields: ['what'], radio: {what: ['mismatch', 'swap', 'error']}},
  {id: 'c7', category: 'diagnose', difficulty: 3, kind: 'state', fields: [], lab: {scene: 'nandSwap', lockPart: 'nets'}},
  {id: 'c8', category: 'transfer', difficulty: 3, kind: 'state', fields: [], lab: {scene: 'nor', start: emptyBinding()}},
];

export const parseNum = s => { const v = Number(String(s ?? '').trim()); return String(s ?? '').trim() !== '' && Number.isFinite(v) ? v : null; };

/** "net_y -> a" / "net_y → a" / "net_y: a" -> {key, value}; null if unparsable. */
export function parseEdit(s) {
  const m = String(s ?? '').trim().match(/^([A-Za-z0-9_.-]+)\s*(?:->|→|=>|:|=)\s*([A-Za-z0-9_.-]+)$/);
  return m ? {key: m[1], value: m[2]} : null;
}

/** The radio answer c4 expects, recomputed: what the extension reports on the fully reversed table. */
function reversedOutcome(fixtures) {
  const d = fixtures.tiny.design;
  const inv = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [v, k]));
  const rev = {devices: inv(d.binding.devices), nets: inv(d.binding.nets)};
  const v = verdicts(d, rev);
  const keys = [...Object.keys(rev.devices), ...Object.keys(rev.nets)];
  const unknown = new Set(v.check.validation.issues.filter(i => i.code.startsWith('unknown-layout')).map(i => i.id));
  return v.verdict === 'fail' && keys.every(k => unknown.has(k)) ? 'unknown' : 'other';
}

export function grade(id, {state = null, answers = {}, fixtures}) {
  const A = answers, checks = [];
  const add = (key, ok, got) => checks.push({key, ok: Boolean(ok), got});
  const vOf = sc => verdicts(fixtures[sc].design, fixtures[sc].design.binding);
  const spec = CHALLENGES.find(c => c.id === id);
  if (id === 'c1') {
    const v = vOf('swapIO');
    add('nets', parseNum(A.nets) === v.core.netCount, A.nets);
    add('mismatch', parseNum(A.mismatch) === v.check.pins.mismatch, A.mismatch);
  } else if (spec?.kind === 'state') {
    const sc = spec.lab.scene;
    if (!state?.binding) { add('lab', false); return {pass: false, checks}; }
    add('scene', state.scene === sc, state.scene);
    const v = verdicts(fixtures[sc].design, state.binding);
    add('pass', state.scene === sc && v.verdict === 'pass', v.verdict);
    const orig = spec.lab.start ?? fixtures[sc].design.binding;
    if (spec.lab.lockPart) add(spec.lab.lockPart, JSON.stringify(Object.entries(state.binding[spec.lab.lockPart]).sort()) === JSON.stringify(Object.entries(orig[spec.lab.lockPart]).sort()));
  } else if (id === 'c4') {
    add('what', A.what === reversedOutcome(fixtures), A.what);
  } else if (id === 'c5') {
    const d = fixtures.tiny.design;
    const e = parseEdit(A.edit);
    add('format', e !== null, e ? undefined : A.edit);
    if (e) {
      const isNet = Object.prototype.hasOwnProperty.call(d.binding.nets, e.key);
      const after = isNet ? setEntry(d.binding, 'nets', e.key, e.value) : clone(d.binding);
      const diff = diffBindings(d.binding, after);
      add('one', isNet && diff.length === 1 && diff[0].part === 'nets' && diff[0].to !== null);
      const core = pinBinding({...d, binding: after});
      add('counts', core.deviceCount === 2 && core.netCount === 4, `${core.deviceCount} + ${core.netCount}`);
      add('fail', verdicts(d, after).verdict === 'fail', verdicts(d, after).verdict);
    }
  } else if (id === 'c6') {
    const v = vOf('dsSwap');
    const want = v.check.pins.terminals.some(r => r.status === 'mismatch' && (r.pin === 'D' || r.pin === 'S')) ? 'mismatch' : 'swap';
    add('what', A.what === want, A.what);
  }
  return {pass: checks.length > 0 && checks.every(c => c.ok), checks};
}

export {reversedOutcome};
