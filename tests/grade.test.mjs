import test from 'node:test';
import assert from 'node:assert/strict';
import {CHALLENGES, grade} from '../site/js/grade.js';
import {setEntry, clone} from '../site/js/domain.js';
import {FX} from './helpers.mjs';

const g = (id, x) => grade(id, {fixtures: FX, ...x}).pass;
const st = (scene, binding) => ({scene, binding, step: null, sel: null});

test('answer challenges: right answers pass, typical wrong answers fail', () => {
  assert.ok(g('c1', {answers: {nets: '4', mismatch: '4'}}));
  assert.ok(!g('c1', {answers: {nets: '4', mismatch: '2'}}));
  assert.ok(g('c4', {answers: {what: 'unknown'}}));
  assert.ok(!g('c4', {answers: {what: 'crash'}}));
  assert.ok(g('c6', {answers: {what: 'mismatch'}}));
  assert.ok(!g('c6', {answers: {what: 'swap'}}));
});

test('c5 accepts any single net retarget that keeps the counts and fails the check', () => {
  for (const s of ['net_y -> a', 'net_vss → vdd', 'net_a: y', 'net_vdd=vss']) assert.ok(g('c5', {answers: {edit: s}}), s);
  for (const s of ['net_y -> y', 'net_y -> vcc2', 'X0 -> mp1', 'nonsense', 'net_q -> a']) {
    const r = grade('c5', {fixtures: FX, answers: {edit: s}});
    if (s === 'net_y -> vcc2') assert.ok(r.pass, 'an unknown name also fails the check with the same counts'); else assert.ok(!r.pass, s);
  }
});

test('lab challenges read the lab state', () => {
  const w = FX.wrongNet.design.binding;
  assert.ok(g('c2', {state: st('wrongNet', setEntry(w, 'nets', 'net_y', 'y'))}));
  assert.ok(!g('c2', {state: st('wrongNet', w)}));
  assert.ok(!g('c2', {state: st('tiny', FX.tiny.design.binding)}), 'a different scene does not count');
  assert.ok(g('c3', {state: st('missingVdd', setEntry(FX.missingVdd.design.binding, 'nets', 'net_vdd', 'vdd'))}));
  const ns = FX.nandSwap.design.binding;
  assert.ok(g('c7', {state: st('nandSwap', setEntry(setEntry(ns, 'devices', 'X2', 'mpa'), 'devices', 'X3', 'mpb'))}));
  assert.ok(g('c8', {state: st('nor', clone(FX._answers.nor))}));
  assert.ok(!g('c8', {state: st('nor', setEntry(FX._answers.nor, 'nets', 'n12', 'b'))}));
  assert.ok(!g('c2', {state: null}));
  assert.equal(CHALLENGES.length, 8);
});
