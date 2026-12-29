// Phone bench that follows the film (docs/sync-protocol.md).
// The computer plays the film ("host"); a phone that scanned the sync QR code ("phone") shows the lab state of the
// frame on screen and can send play / pause / seek / chapter commands back. The channel is a transport object with
// the shape {send(obj), onMessage(cb), onStatus(cb), close()} from ./sync/sync.js (shared with the DRC lesson:
// end-to-end encrypted rooms over public MQTT-over-WebSocket brokers, or BroadcastChannel in tests).
// Every incoming message is validated here: nothing from the channel is trusted.
import {LAB_SCENES} from './lab.js';

export const SYNC_VERSION = 1;
const ID = /^[A-Za-z0-9_.-]{1,32}$/;
const TERM = /^[A-Za-z0-9_-]{1,32}\.[A-Za-z0-9]{1,4}$/;
const FILMS = ['story', 'concise', 'advanced', 'lab'];

export {newRoom as makeRoom, isRoom as validRoom, roomFromHash} from './sync/sync.js';
export const syncUrl = (base, lang, room) => `${base}?view=sync&lang=${lang}#room=${room}`;

const str = (v, n = 400) => typeof v === 'string' && v.length <= n;
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
function validMap(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
  const e = Object.entries(m);
  return e.length <= 32 && e.every(([k, v]) => ID.test(k) && typeof v === 'string' && ID.test(v));
}
/** The lab part of a frame: {scene, binding, step, sel} or null. */
function validHandoff(h) {
  if (h === null) return true;
  if (!h || typeof h !== 'object') return false;
  if (!LAB_SCENES.includes(h.scene)) return false;
  if (!h.binding || !validMap(h.binding.devices ?? {}) || !validMap(h.binding.nets ?? {})) return false;
  if (h.step !== null && h.step !== undefined && !(Number.isInteger(h.step) && h.step >= 0 && h.step < 1000)) return false;
  if (h.sel !== null && h.sel !== undefined && !(typeof h.sel === 'string' && TERM.test(h.sel))) return false;
  return true;
}

/** Check one message from the channel. Returns the message or null. */
export function checkMessage(m, from) {
  if (!m || typeof m !== 'object' || m.v !== SYNC_VERSION) return null;
  if (from === 'host' && m.k === 'state') {
    if (!FILMS.includes(m.film) || !['zh', 'en'].includes(m.vlang) || !num(m.t, 0, 36000) || !num(m.dur, 0, 36000) || typeof m.playing !== 'boolean') return null;
    if (!str(m.cue, 16) || !str(m.title ?? '', 200) || !(m.caption === null || (m.caption && str(m.caption.zh ?? '') && str(m.caption.en ?? '')))) return null;
    if (!Array.isArray(m.chapters) || m.chapters.length > 40 || !m.chapters.every(c => c && str(c.cue, 16) && num(c.t, 0, 36000) && str(c.title, 200))) return null;
    if (!validHandoff(m.lab ?? null)) return null;
    return m;
  }
  if (from === 'host' && m.k === 'bye') return m;
  if (from === 'phone' && m.k === 'hello') return m;
  if (from === 'phone' && m.k === 'cmd') {
    if (m.id !== undefined && !(typeof m.id === 'string' && /^[A-Za-z0-9]{1,24}$/.test(m.id))) return null;
    if (m.cmd === 'play' || m.cmd === 'pause') return m;
    if (m.cmd === 'seek' && num(m.t, 0, 36000)) return m;
    if (m.cmd === 'chapter' && (m.dir === 1 || m.dir === -1)) return m;
    if (m.cmd === 'film' && FILMS.includes(m.film)) return m;
    return null;
  }
  return null;
}

/**
 * Host side: publish the frame on screen; obey the phone's commands.
 * player: {video, current(), load(film, vlang), onUpdate(cb)}.
 */
export function createSyncHost(player, transport, {labHandoff, chaptersOf, onPeer} = {}) {
  let last = 0, lastKey = '', peer = false, timer = 0;
  const doneIds = [];
  const v = player.video;
  function snapshot() {
    const c = player.current();
    if (!c) return null;
    const s = c.state;
    const h = labHandoff(s), chapters = chaptersOf();
    return {v: SYNC_VERSION, k: 'state', film: c.film, vlang: c.vlang, t: +c.t.toFixed(2), dur: +(s.duration ?? 0).toFixed(2), playing: !v.paused,
      cue: s.cueId, title: chapters.find(x => x.cue === s.cueId)?.title ?? '', caption: s.caption ? {zh: s.caption.zh ?? '', en: s.caption.en ?? ''} : null, chapters,
      lab: h ? {scene: h.scene, binding: h.binding, step: h.step ?? null, sel: h.sel ?? null} : null};
  }
  function publish(force = false) {
    const m = snapshot();
    if (!m) return;
    const key = JSON.stringify([m.film, m.vlang, m.cue, m.playing, m.lab, m.caption]);
    const now = performance.now();
    if (!force && key === lastKey && now - last < 1000) return;   // same picture: at most once a second
    if (!force && key !== lastKey && now - last < 150) { clearTimeout(timer); timer = setTimeout(() => publish(true), 160); return; }
    last = now; lastKey = key;
    transport.send(m);
  }
  transport.onMessage(raw => {
    const m = checkMessage(raw, 'phone');
    if (!m) return;
    // The phone sends each command twice (QoS 0 brokers can drop one); run it once.
    if (m.id) { if (doneIds.includes(m.id)) return; doneIds.push(m.id); if (doneIds.length > 32) doneIds.shift(); }
    if (!peer) { peer = true; onPeer?.(true); }
    if (m.k === 'hello') { publish(true); return; }
    if (m.cmd === 'play') v.play().catch(() => {});
    else if (m.cmd === 'pause') v.pause();
    else if (m.cmd === 'seek') v.currentTime = Math.min(m.t, (v.duration || m.t)) + 0.001;
    else if (m.cmd === 'chapter') {
      const cs = chaptersOf(), t = player.current()?.t ?? 0;
      const i = cs.reduce((a, c, j) => (c.t <= t + 0.05 ? j : a), 0);
      const go = m.dir > 0 ? cs[Math.min(cs.length - 1, i + 1)] : (t - cs[i].t > 2 ? cs[i] : cs[Math.max(0, i - 1)]);
      if (go) v.currentTime = go.t + 0.001;
    } else if (m.cmd === 'film') { const c = player.current(); player.load(m.film, c?.vlang ?? 'zh'); }
    setTimeout(() => publish(true), 60);
  });
  const off = player.onUpdate(() => publish(false));
  // Public brokers deliver at QoS 0, so a message can be lost. Every message carries the whole state, and a heartbeat
  // resends it every 3 s even while the film is paused, so a phone that missed one catches up on its own.
  const beat = setInterval(() => publish(true), 3000);
  ['play', 'pause', 'seeked'].forEach(ev => v.addEventListener(ev, onEv));
  function onEv() { publish(true); }
  return {
    publish,
    close() { try { transport.send({v: SYNC_VERSION, k: 'bye'}); } catch { /* channel already gone */ } off(); clearTimeout(timer); clearInterval(beat); ['play', 'pause', 'seeked'].forEach(ev => v.removeEventListener(ev, onEv)); transport.close(); }, // close() waits for queued sends, so the 'bye' goes out first
  };
}
