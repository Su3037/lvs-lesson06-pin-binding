// The source-comparison views in domain.js (never used to grade) restate the source downstream helpers correctly.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as D from '../site/js/domain.js';
import {FX, ROOT, randomDesigns} from './helpers.mjs';

// The source code indexes layout["nets"] directly: keep to designs that declare their nets.
const designs = [...Object.values(FX).map(s => s.design), ...randomDesigns(23, 200)];
const py = JSON.parse(execFileSync('python3', [fileURLToPath(new URL('tools/py_compare.py', ROOT))], {input: JSON.stringify(designs), maxBuffer: 64 << 20}));

test('legacyCompare / legacyMatchDevices agree with the source lvs_compare / match_devices', () => {
  designs.forEach((d, i) => {
    const sc = py[i].source_compare, sm = py[i].source_match;
    let js;
    try { js = D.legacyCompare(d); } catch (e) { js = {error: e.message}; }
    if (sc.error) { assert.ok(js.error?.startsWith('KeyError'), `${i} expected KeyError`); return; }
    assert.deepEqual([js.mismatchCount, js.matchedNetCount, js.ok], [sc.mismatch_count, sc.matched_net_count, sc.ok], `compare ${i}`);
    const jm = D.legacyMatchDevices(d);
    assert.deepEqual([jm.count, jm.mismatchCount], [sm.count, sm.mismatch_count], `match ${i}`);
  });
});

test('the source observations the lesson cites', () => {
  assert.deepEqual(D.legacyCompare(FX.wrongNet.design), {mismatchCount: 2, matchedNetCount: 4, ok: false});
  assert.equal(D.legacyCompare(FX.empty.design).ok, true);
  assert.throws(() => D.legacyCompare(FX.reversed.design), /KeyError/);
});
