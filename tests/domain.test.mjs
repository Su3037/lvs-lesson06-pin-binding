import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../site/js/domain.js';
import {FX, randomDesigns} from './helpers.mjs';

const v = sc => D.verdicts(FX[sc].design, FX[sc].design.binding);

test('core copies, sorts by code point and counts; it never validates', () => {
  const r = D.pinBinding(FX.tiny.design);
  assert.equal(r.deviceCount, 2); assert.equal(r.netCount, 4);
  assert.deepEqual(r.netPairs.map(p => p[0]), ['net_a', 'net_vdd', 'net_vss', 'net_y']);
  assert.notEqual(r.devices, FX.tiny.design.binding.devices);
  assert.deepEqual(D.pinBinding(FX.wrongNet.design).netCount, 4);
  assert.equal(D.pinBinding(FX.reversed.design).deviceCount, 2);
  assert.deepEqual(D.pinBinding(FX.empty.design), {devices: {}, nets: {}, devicePairs: [], netPairs: [], deviceCount: 0, netCount: 0});
  assert.throws(() => D.pinBinding({}), D.BindingInputError);
  assert.throws(() => D.pinBinding({binding: {devices: {X0: 1}}}), D.BindingInputError);
});

test('code-point order differs from UTF-16 order where it should', () => {
  assert.ok(D.cmpCp('\u{1F600}', '\uFFFF') > 0);
  assert.ok(D.cmpCp('B', 'a') < 0);
  assert.ok(D.cmpCp('net', 'net_a') < 0);
});

test('the expected verdicts for every lesson scene', () => {
  const want = {tiny: ['pass', 6, 0, 0], wrongNet: ['fail', 4, 2, 0], missingVdd: ['incomplete', 5, 0, 1], typeSwap: ['fail', 0, 0, 0], dupDevice: ['fail', 3, 0, 0], unknownId: ['fail', 5, 1, 0], caseSens: ['fail', 4, 0, 2],
    reversed: ['fail', 0, 0, 0], swapIO: ['fail', 2, 4, 0], empty: ['incomplete', 0, 0, 0], partial: ['incomplete', 1, 0, 2], keyOrder: ['pass', 6, 0, 0], dsSwap: ['fail', 4, 2, 0], nand: ['pass', 12, 0, 0], nandSwap: ['fail', 10, 2, 0], nor: ['incomplete', 0, 0, 0]};
  for (const [sc, [verdict, m, x, u]] of Object.entries(want)) {
    const r = v(sc);
    assert.deepEqual([r.verdict, r.check.pins.match, r.check.pins.mismatch, r.check.pins.unbound], [verdict, m, x, u], sc);
  }
  assert.deepEqual(D.verdicts(FX.nor.design, FX._answers.nor).verdict, 'pass');
});

test('four verdicts stay separate: swapIO is clean on three and fails on terminals', () => {
  const r = v('swapIO');
  assert.deepEqual([r.coverage, r.endpoints, r.types, r.pins], ['ok', 'ok', 'ok', 'fail']);
  const m = v('missingVdd');
  assert.deepEqual([m.coverage, m.endpoints, m.pins, m.verdict], ['incomplete', 'ok', 'incomplete', 'incomplete']);
});

test('the trace: line numbers, partial states stay partial, the last op is the verdict', () => {
  const tr = D.bindTrace(FX.tiny.design);
  assert.equal(tr.ops.length, 22);
  assert.ok(tr.ops.every(o => o.line >= 1 && o.line <= 13));
  assert.equal(tr.ops.at(-1).op, 'verdict');
  for (let k = 0; k < tr.ops.length - 1; k++) { const s = D.stateAtOp(tr, k); assert.equal(s.complete, false); assert.equal(s.verdict, null); }
  const end = D.stateAtOp(tr, tr.ops.length - 1);
  assert.equal(end.terminals.length, 6); assert.equal(end.verdict, 'pass');
  const ret = D.opIndex(tr, o => o.op === 'return');
  assert.equal(D.stateAtOp(tr, ret).phase, 'core');
});

test('explainChange measures the effect of one edit', () => {
  const d = FX.wrongNet.design;
  const after = D.setEntry(d.binding, 'nets', 'net_y', 'y');
  const ex = D.explainChange(d, d.binding, after);
  assert.deepEqual(ex.terminals.map(t => [t.terminal, t.from, t.to]), [['X0.D', 'mismatch', 'match'], ['X1.D', 'mismatch', 'match']]);
  assert.deepEqual(ex.verdict, {before: 'fail', after: 'pass'});
  assert.ok(ex.issuesRemoved.some(i => i.code === 'duplicate-net-target'));
});

test('invariants on 400 random designs and corrupted tables', () => {
  for (const d of randomDesigns(7, 400)) {
    const r = D.verdicts(d, d.binding), c = r.check;
    // every layout device is either skipped with a reason or has all its pins compared exactly once
    for (const L of d.layout.devices) {
      const sk = c.pins.skipped.filter(s => s.device === L.id).length, t = c.pins.terminals.filter(x => x.device === L.id).length;
      assert.ok((sk === 1 && t === 0) || (sk === 0 && t === 3), JSON.stringify(d.binding));
    }
    // pass only if everything is clean; any error is a fail; core counts are the raw sizes
    if (r.verdict === 'pass') assert.ok(c.validation.issues.length === 0 && c.pins.terminals.every(x => x.status === 'match') && !c.pins.skipped.length);
    if (c.validation.errorCount > 0 || c.pins.mismatch > 0) assert.equal(r.verdict, 'fail');
    assert.equal(r.core.netCount, Object.keys(d.binding.nets).length);
    // order of writing never matters
    const rev = {devices: Object.fromEntries(Object.entries(d.binding.devices).reverse()), nets: Object.fromEntries(Object.entries(d.binding.nets).reverse())};
    assert.deepEqual(D.pinBinding({...d, binding: rev}).netPairs, D.pinBinding(d).netPairs);
    assert.equal(D.verdicts(d, rev).verdict, r.verdict);
  }
});
