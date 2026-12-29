// Phone ↔ computer sync for the lesson sites (shared by the DRC and LVS lessons).
//
//   const ch = connect(room, 'host' | 'phone');   // room = "<id>.<key>" from newRoom() or the #room= fragment
//   ch.onMessage(obj => …); ch.onStatus(s => …);  // s: 'connecting' | 'open' | 'closed' | 'error'
//   ch.send({type: 'tick', …}); ch.close();
//
// The sites are static, so the two devices meet on public MQTT-over-WebSocket brokers (no account). The room id
// (128 random bits) names the topic; the key (another 128 bits) never leaves the two devices: it travels only in
// the URL fragment, which browsers do not send to any server. Every message is AES-GCM encrypted with that key,
// so a broker, or anyone who guesses the topic, sees only ciphertext. Messages go to all reachable brokers at
// once and are de-duplicated, so the two devices need not pick the same broker. MIT licence.
import {connectMqtt} from './mqtt-ws.js';

export const DEFAULT_BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
export const TOPIC_PREFIX = 'vibe-eda-lessons/sync/v1/';
const ROOM_RE = /^[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{22}$/;
const b64 = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - s.length % 4) % 4)), c => c.charCodeAt(0));

export function newRoom() { return `${b64(crypto.getRandomValues(new Uint8Array(16)))}.${b64(crypto.getRandomValues(new Uint8Array(16)))}`; }
export function isRoom(s) { return typeof s === 'string' && ROOM_RE.test(s); }
/** The room from a location hash such as "#room=<id>.<key>", or null. */
export function roomFromHash(hash = typeof location !== 'undefined' ? location.hash : '') {
  const m = /^#room=([A-Za-z0-9_.-]+)$/.exec(hash || '');
  return m && isRoom(m[1]) ? m[1] : null;
}

/** BroadcastChannel transport with the same shape: two tabs of one browser (tests, or a second window). */
function broadcastLink(topic, {onMessage, onStatus}) {
  const bc = new BroadcastChannel(topic);
  bc.onmessage = e => onMessage(new Uint8Array(e.data));
  setTimeout(() => onStatus('open'), 0);
  return {publish(bytes) { bc.postMessage(bytes.buffer.slice(0)); return true; }, get open() { return true; }, close() { bc.close(); onStatus('stopped'); }};
}

/**
 * connect(room, role, {brokers, transport}) → {send(obj), onMessage(cb), onStatus(cb), close(), status, role}
 * transport: 'mqtt' (default) or 'broadcast'. globalThis.DRC_SYNC_TRANSPORT / DRC_SYNC_BROKERS override both
 * (set by the tests before the page loads; a link can never choose the broker).
 */
export function connect(room, role, {brokers = globalThis.DRC_SYNC_BROKERS ?? DEFAULT_BROKERS, transport = globalThis.DRC_SYNC_TRANSPORT ?? 'mqtt'} = {}) {
  if (!isRoom(room)) throw new Error('bad room');
  if (role !== 'host' && role !== 'phone') throw new Error('bad role');
  const [id, k] = room.split('.');
  const topic = TOPIC_PREFIX + id;
  const me = b64(crypto.getRandomValues(new Uint8Array(9)));
  const msgCbs = [], statusCbs = [];
  let status = 'connecting', seq = 0, chain = Promise.resolve();
  const seen = new Map(); // sender → highest seq seen (several brokers deliver the same message)
  const keyP = crypto.subtle.importKey('raw', unb64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const aad = new TextEncoder().encode(topic);
  const states = new Map();
  const setStatus = () => {
    const v = [...states.values()];
    const s = v.includes('open') ? 'open' : v.includes('connecting') ? 'connecting' : v.every(x => x === 'stopped') ? 'closed' : v.includes('error') ? 'error' : 'closed';
    if (s !== status) { status = s; statusCbs.forEach(cb => { try { cb(s); } catch (e) { console.error(e); } }); }
  };
  async function receive(bytes) {
    if (bytes.length < 13) return;
    let obj;
    try {
      const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData: aad}, await keyP, bytes.subarray(12));
      obj = JSON.parse(new TextDecoder().decode(plain));
    } catch { return; } // not ours, or tampered with
    if (!obj || obj.v !== 1 || obj.from === me || obj.role === role || typeof obj.n !== 'number') return;
    if ((seen.get(obj.from) ?? -1) >= obj.n) return;
    seen.set(obj.from, obj.n);
    msgCbs.forEach(cb => { try { cb(obj.body, {from: obj.from}); } catch (e) { console.error(e); } });
  }
  const links = (transport === 'broadcast' ? ['broadcast'] : brokers).map(url => {
    const opts = {topic, onMessage: b => receive(b), onStatus: s => { states.set(url, s); setStatus(); }};
    states.set(url, 'connecting');
    return url === 'broadcast' ? broadcastLink(topic, opts) : connectMqtt(url, opts);
  });
  return {
    role,
    get status() { return status; },
    send(body) {
      const n = seq++;
      chain = chain.then(async () => {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const data = new TextEncoder().encode(JSON.stringify({v: 1, from: me, role, n, body}));
        const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: aad}, await keyP, data));
        const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
        links.forEach(l => l.publish(out));
      }).catch(e => console.error(e));
      return status === 'open';
    },
    onMessage(cb) { msgCbs.push(cb); },
    onStatus(cb) { statusCbs.push(cb); cb(status); },
    /** Closes after every queued send has gone out (a goodbye sent just before close() is delivered). */
    close() { const done = chain.then(() => links.forEach(l => l.close())); chain = done; return done; },
  };
}
