// The JavaScript model (site/js/domain.js) and the independent Python reference agree on every lesson scene and on
// 300 seeded random designs; the core also equals the source course's pin_binding output exactly.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import * as D from '../site/js/domain.js';
import {FX, ROOT, randomDesigns} from './helpers.mjs';

const designs = [...Object.values(FX).map(s => s.design), ...randomDesigns(11, 300)];
const py = JSON.parse(execFileSync('python3', [fileURLToPath(new URL('tools/py_compare.py', ROOT))], {input: JSON.stringify(designs), maxBuffer: 64 << 20}));

test('Python reference == JavaScript model (core, issues, terminals, skips, verdict)', () => {
  designs.forEach((d, i) => {
    const js = D.verdicts(d, d.binding), p = py[i];
    assert.deepEqual({devices: js.result.devices, nets: js.result.nets, device_pairs: js.result.devicePairs, net_pairs: js.result.netPairs, device_count: js.result.deviceCount, net_count: js.result.netCount}, p.core, `core ${i}`);
    assert.deepEqual(js.check.validation.issues.map(x => [x.code, x.id]).sort(), p.issues, `issues ${i}`);
    assert.deepEqual(js.check.pins.terminals.map(t => [t.device, t.pin, t.status, t.mapped]), p.terminals, `terminals ${i}`);
    assert.deepEqual(js.check.pins.skipped.map(s => [s.device, s.reason]), p.skipped, `skipped ${i}`);
    assert.equal(js.verdict, p.verdict, `verdict ${i}`);
  });
});

test('the core equals the source course pin_binding exactly', () => {
  designs.forEach((d, i) => {
    const s = py[i].source_core, js = D.pinBinding(d);
    assert.deepEqual([js.devices, js.nets, js.devicePairs, js.netPairs, js.deviceCount, js.netCount], [s.devices, s.nets, s.device_pairs, s.net_pairs, s.device_count, s.net_count]);
  });
});

test('Python practice expectations match the JavaScript model', () => {
  const cases = JSON.parse(readFileSync(new URL('exercises/python/fixtures/cases.json', ROOT)));
  for (const c of cases.cases.filter(x => !x.raises)) {
    const d = cases.designs[c.scene], v = D.verdicts(d, d.binding);
    if (c.fn === 'pin_binding') assert.equal(c.expect.net_count, v.result.netCount, c.name);
    if (c.fn === 'compare_pins') assert.deepEqual(c.expect.terminals, v.check.pins.terminals.map(t => [t.device, t.pin, t.status, t.mapped]), c.name);
    if (c.fn === 'validate_binding') assert.deepEqual(c.expect.issues, v.check.validation.issues.map(x => [x.code, x.id]).sort(), c.name);
  }
});

export {py, designs};
