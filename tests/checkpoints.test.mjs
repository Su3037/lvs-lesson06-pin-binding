// Every in-film checkpoint's answer is recomputed from the model, and sits before the cue that reveals it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHECKPOINTS, evaluate} from '../site/js/tryit.js';
import {FX, ROOT} from './helpers.mjs';

test('2-3 checkpoints per film, answers recomputed from the model', () => {
  for (const [film, list] of Object.entries(CHECKPOINTS)) {
    assert.ok(list.length >= 2 && list.length <= 3, film);
    const script = JSON.parse(readFileSync(new URL(`content/films/${film}.json`, ROOT)));
    for (const c of list) {
      assert.equal(evaluate(c.check, FX), c.answer, `${film}/${c.id}`);
      assert.equal(c.options.length, c.check.options.length);
      assert.ok(script.cues.some(q => q.id === c.after), `${film}/${c.id} after ${c.after}`);
      assert.equal(c.hints.length, c.options.length, `${film}/${c.id} one hint slot per option`);
      for (const k of ['q', 'short', 'explain']) assert.ok(c[k].zh && c[k].en, `${film}/${c.id} ${k}`);
      assert.ok(FX[c.try.scene], `${film}/${c.id} try scene`);
    }
  }
});
