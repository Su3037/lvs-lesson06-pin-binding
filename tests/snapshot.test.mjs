// QR state links: bounded, versioned, validated; and the codes drawn by the bundled encoder decode to the same URL.
import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import {encodeState, decodeState, labUrl, courseUrl, MAX_FRAGMENT} from '../site/js/snapshot.js';
import {qrMatrix} from '../site/js/qrcard.js';
import {LAB_SCENES} from '../site/js/lab.js';
import {FX} from './helpers.mjs';

const BASE = 'https://su3037.github.io/lvs-lesson06-pin-binding/';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');

function decodeMatrix(m, scale = 4) {
  const n = m.length + 8, W = n * scale, px = new Uint8ClampedArray(W * W * 4).fill(255);
  m.forEach((row, r) => row.forEach((on, c) => { if (!on) return; for (let y = 0; y < scale; y++) for (let x = 0; x < scale; x++) { const i = (((r + 4) * scale + y) * W + (c + 4) * scale + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0; } }));
  return jsQR(px, W, W)?.data;
}

test('round trip for every lab scene, partial step and selected terminal', () => {
  for (const scene of LAB_SCENES) {
    const s = {scene, binding: FX[scene].design.binding, step: 5, sel: 'X0.G'};
    const e = encodeState(s);
    assert.ok(e.ok && e.payload.length < 700, scene);
    assert.deepEqual(decodeState(e.payload, LAB_SCENES).state, s);
  }
  assert.deepEqual(decodeState(encodeState({scene: 'tiny', binding: {devices: {}, nets: {}}}).payload, LAB_SCENES).state.step, null);
});

test('invalid links are rejected with a reason', () => {
  const bad = {
    'not-base64url': 'abc$', 'not-json': Buffer.from('{oops').toString('base64url'), version: b64({v: 2, s: 'tiny', d: [], n: []}),
    scene: b64({v: 1, s: 'nope', d: [], n: []}), 'unknown-field': b64({v: 1, s: 'tiny', d: [], n: [], x: 1}), 'd-entry': b64({v: 1, s: 'tiny', d: [['X0', '<script>']], n: []}),
    'n-duplicate-key': b64({v: 1, s: 'tiny', d: [], n: [['a', 'b'], ['a', 'c']]}), step: b64({v: 1, s: 'tiny', d: [], n: [], k: -1}), terminal: b64({v: 1, s: 'tiny', d: [], n: [], t: 'X0'}),
    'd-size': b64({v: 1, s: 'tiny', d: Array.from({length: 33}, (_, i) => [`k${i}`, 'v']), n: []}), 'too-large': 'A'.repeat(MAX_FRAGMENT + 1), empty: '',
  };
  for (const [reason, payload] of Object.entries(bad)) assert.equal(decodeState(payload, LAB_SCENES).reason, reason, reason);
});

test('the bundled QR encoder produces codes that decode to the exact URL', () => {
  const urls = [courseUrl(BASE, 'zh'), courseUrl(BASE, 'en'), ...['tiny', 'nand', 'nor'].map(s => labUrl(BASE, 'en', encodeState({scene: s, binding: FX[s].design.binding, step: 3, sel: 'X1.D'}).payload))];
  for (const u of urls) assert.equal(decodeMatrix(qrMatrix(u)), u);
});
