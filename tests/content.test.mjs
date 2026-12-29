// Content parity, numbers stated in prose recomputed from the model, and the wording rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {TEXT} from '../site/js/content.js';
import {PSEUDO} from '../site/js/pseudo.js';
import {verdicts, bindTrace, legacyCompare} from '../site/js/domain.js';
import {FX, ROOT} from './helpers.mjs';

const shape = v => Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, shape(v[k])])) : typeof v;
const V = sc => verdicts(FX[sc].design, FX[sc].design.binding);

test('zh and en have the same keys and list lengths', () => assert.deepEqual(shape(TEXT.en), shape(TEXT.zh)));
test('ten sections in the house order; deep-link ids exist', () => {
  for (const L of ['zh', 'en']) {
    assert.deepEqual(TEXT[L].nav.map(n => n[0]), ['goals', 'films', 'lesson', 'slides', 'lab', 'challenges', 'quiz', 'python', 'mistakes', 'repro']);
    assert.ok(TEXT[L].parts.some(p => p[0] === 'algo'));
  }
});
test('quiz answers are valid', () => { for (const L of ['zh', 'en']) for (const q of TEXT[L].quiz) assert.ok(q.ok >= 0 && q.ok < q.a.length && q.why); });
test('pseudocode: 13 lines in both languages, matching the trace line numbers', () => {
  assert.equal(PSEUDO.zh.length, 13); assert.equal(PSEUDO.en.length, 13);
  const lines = new Set(['tiny', 'missingVdd'].flatMap(s => bindTrace(FX[s].design).ops.map(o => o.line)));
  for (let i = 1; i <= 13; i++) assert.ok(lines.has(i), `line ${i}`);
});
test('numbers stated in the prose match the model', () => {
  const t = V('tiny');
  assert.deepEqual([t.core.deviceCount, t.core.netCount, t.check.pins.match, t.verdict], [2, 4, 6, 'pass']);
  assert.deepEqual(t.result.netPairs.map(p => p[0]), ['net_a', 'net_vdd', 'net_vss', 'net_y']);
  const w = V('wrongNet');
  assert.deepEqual([w.core.netCount, w.check.pins.terminals.filter(r => r.status === 'mismatch').map(r => `${r.device}.${r.pin}`)], [4, ['X0.D', 'X1.D']]);
  assert.deepEqual(legacyCompare(FX.wrongNet.design), {mismatchCount: 2, matchedNetCount: 4, ok: false});
  assert.equal(V('missingVdd').core.netCount, 3);
  assert.equal(V('swapIO').check.pins.mismatch, 4);
  assert.equal(V('dsSwap').check.pins.mismatch, 2);
  assert.equal(V('nand').check.pins.match, 12);
  assert.deepEqual(V('nandSwap').check.pins.terminals.filter(r => r.status === 'mismatch').map(r => `${r.device}.${r.pin}`), ['X2.G', 'X3.G']);
  assert.equal(Object.keys(FX).length, 16);
});
test('wording: no classroom framing, no inflated claims', () => {
  const files = [...readdirSync(new URL('site/js/', ROOT)).filter(f => f.endsWith('.js')).map(f => `site/js/${f}`), ...readdirSync(new URL('site/js/sync/', ROOT)).map(f => `site/js/sync/${f}`), ...readdirSync(new URL('content/films/', ROOT)).map(f => `content/films/${f}`), 'content/slides.json', 'README.md', ...readdirSync(new URL('docs/', ROOT)).filter(f => f.endsWith('.md')).map(f => `docs/${f}`)];
  for (const f of files) {
    const s = readFileSync(new URL(f, ROOT), 'utf8');
    assert.ok(!/teacher|homework|assignment|classmate|老师|作业|同学|交作业/i.test(s), `${f} uses classroom framing`);
  }
  for (const L of ['zh', 'en']) {
    const all = JSON.stringify(TEXT[L]);
    assert.ok(!/pin_binding (matches|infers|validates)|自动匹配了器件/.test(all));
  }
});
