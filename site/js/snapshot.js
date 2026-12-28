// Lab state <-> URL fragment for the phone QR code (docs/qr-state-schema.md).
// Schema lvs06/1: {v: 1, s: scene id, d: [[layoutDevice, schematicDevice], ...], n: [[layoutNet, schematicNet], ...],
//                  k?: op index (absent = complete), t?: selected terminal "DEV.PIN"}
// encoded as JSON -> UTF-8 -> base64url in "#state=...". Bounded, versioned and validated: anything outside the
// schema is rejected with a reason and the page falls back to the default example. Nothing is sent to a server.
export const SNAPSHOT_VERSION = 1;
export const MAX_FRAGMENT = 1400;      // characters of the base64url payload
export const MAX_ENTRIES = 32;         // per map
const ID = /^[A-Za-z0-9_.-]{1,32}$/;
const TERM = /^[A-Za-z0-9_-]{1,32}\.[A-Za-z0-9]{1,4}$/;

const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };

export function encodeState({scene, binding, step = null, sel = null}) {
  const o = {v: SNAPSHOT_VERSION, s: scene, d: Object.entries(binding.devices ?? {}), n: Object.entries(binding.nets ?? {})};
  if (Number.isInteger(step)) o.k = step;
  if (sel) o.t = sel;
  const check = validate(o, null);
  if (!check.ok) return {ok: false, reason: check.reason};
  const payload = b64u(new TextEncoder().encode(JSON.stringify(o)));
  if (payload.length > MAX_FRAGMENT) return {ok: false, reason: 'too-large'};
  return {ok: true, payload};
}

function validate(o, scenes) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {ok: false, reason: 'not-an-object'};
  const allowed = new Set(['v', 's', 'd', 'n', 'k', 't']);
  if (Object.keys(o).some(k => !allowed.has(k))) return {ok: false, reason: 'unknown-field'};
  if (o.v !== SNAPSHOT_VERSION) return {ok: false, reason: 'version'};
  if (typeof o.s !== 'string' || !ID.test(o.s) || (scenes && !scenes.includes(o.s))) return {ok: false, reason: 'scene'};
  for (const part of ['d', 'n']) {
    const m = o[part];
    if (!Array.isArray(m) || m.length > MAX_ENTRIES) return {ok: false, reason: `${part}-size`};
    const seen = new Set();
    for (const p of m) {
      if (!Array.isArray(p) || p.length !== 2 || !p.every(x => typeof x === 'string' && ID.test(x))) return {ok: false, reason: `${part}-entry`};
      if (seen.has(p[0])) return {ok: false, reason: `${part}-duplicate-key`};
      seen.add(p[0]);
    }
  }
  if (o.k !== undefined && !(Number.isInteger(o.k) && o.k >= 0 && o.k < 1000)) return {ok: false, reason: 'step'};
  if (o.t !== undefined && !(typeof o.t === 'string' && TERM.test(o.t))) return {ok: false, reason: 'terminal'};
  return {ok: true};
}

/** Parse a "#state=..." payload. scenes: the allowed scene ids. Returns {ok, state} or {ok: false, reason}. */
export function decodeState(payload, scenes) {
  if (typeof payload !== 'string' || !payload.length) return {ok: false, reason: 'empty'};
  if (payload.length > MAX_FRAGMENT) return {ok: false, reason: 'too-large'};
  if (!/^[A-Za-z0-9_-]+$/.test(payload)) return {ok: false, reason: 'not-base64url'};
  let o;
  try { o = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(unb64u(payload))); } catch { return {ok: false, reason: 'not-json'}; }
  const check = validate(o, scenes);
  if (!check.ok) return check;
  const map = pairs => { const m = {}; for (const [k, v] of pairs) m[k] = v; return m; };
  return {ok: true, state: {scene: o.s, binding: {devices: map(o.d), nets: map(o.n)}, step: o.k ?? null, sel: o.t ?? null}};
}

/** URLs carried by the two QR codes. base: the lesson's address without query or hash. */
export const courseUrl = (base, lang) => `${base}?view=mobile&lang=${lang}#films`;
export const labUrl = (base, lang, payload) => `${base}?view=lab&lang=${lang}#state=${payload}`;
