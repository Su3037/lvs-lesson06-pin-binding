import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoom, validRoom, roomFromHash, syncUrl, checkMessage, SYNC_VERSION} from '../site/js/phone-sync.js';

const good = {v: SYNC_VERSION, k: 'state', film: 'concise', vlang: 'en', t: 61.6, dur: 301.3, playing: false, cue: 'k04', title: 'Copy both maps',
  caption: {zh: '', en: 'Step one'}, chapters: [{cue: 'k01', t: 0, title: 'Opening'}],
  lab: {scene: 'tiny', binding: {devices: {X0: 'mn1'}, nets: {net_a: 'a'}}, step: 3, sel: 'X0.G'}};

test('rooms are random, well-formed and round-trip through the link', () => {
  const a = makeRoom(), b = makeRoom();
  assert.ok(validRoom(a) && validRoom(b) && a !== b);
  const u = syncUrl('https://x/', 'zh', a);
  assert.equal(roomFromHash(u.slice(u.indexOf('#'))), a);
  for (const h of ['', '#room=', '#room=ABC', '#room=short', '#room=' + a.split('.')[0], '#room=' + a + 'x', '#state=' + a]) assert.equal(roomFromHash(h), null, h);
});

test('host state messages are validated field by field', () => {
  assert.ok(checkMessage(good, 'host'));
  assert.ok(checkMessage({...good, lab: null}, 'host'));
  const bad = [
    {...good, v: 2}, {...good, film: 'other'}, {...good, t: -1}, {...good, t: Infinity}, {...good, playing: 'yes'},
    {...good, lab: {...good.lab, scene: 'nope'}}, {...good, lab: {...good.lab, binding: {devices: {'<x>': 'a'}, nets: {}}}},
    {...good, lab: {...good.lab, sel: 'X0.G;'}}, {...good, lab: {...good.lab, step: 1.5}}, {...good, chapters: 'x'},
    {...good, caption: {zh: 'x'.repeat(500), en: ''}},
  ];
  for (const m of bad) assert.equal(checkMessage(m, 'host'), null, JSON.stringify(m).slice(0, 80));
  assert.equal(checkMessage(good, 'phone'), null, 'a phone cannot send state');
});

test('phone commands are limited to play, pause, seek, chapter and film', () => {
  const ok = [{cmd: 'play'}, {cmd: 'pause'}, {cmd: 'seek', t: 12}, {cmd: 'chapter', dir: -1}, {cmd: 'film', film: 'lab'}];
  for (const c of ok) assert.ok(checkMessage({v: SYNC_VERSION, k: 'cmd', ...c}, 'phone'), JSON.stringify(c));
  const bad = [{cmd: 'eval'}, {cmd: 'seek', t: 'x'}, {cmd: 'chapter', dir: 5}, {cmd: 'film', film: 'x'}, {cmd: 'play', id: '<script>'}];
  assert.ok(checkMessage({v: SYNC_VERSION, k: 'cmd', cmd: 'play', id: 'abc123'}, 'phone'));
  for (const c of bad) assert.equal(checkMessage({v: SYNC_VERSION, k: 'cmd', ...c}, 'phone'), null, JSON.stringify(c));
  assert.equal(checkMessage({v: SYNC_VERSION, k: 'cmd', cmd: 'play'}, 'host'), null, 'the host side ignores commands');
});
