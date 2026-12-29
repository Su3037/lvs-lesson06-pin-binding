// A minimal MQTT 3.1.1 client over WebSocket: CONNECT, SUBSCRIBE and PUBLISH at QoS 0, keep-alive pings and
// reconnection with back-off. That is all the phone sync needs; no library, no build step.
// MIT licence, part of the DRC/LVS lesson sites.

const enc = new TextEncoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const varint = n => { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; };
const packet = (head, body) => { const out = new Uint8Array(1 + varint(body.length).length + body.length); const v = varint(body.length); out[0] = head; out.set(v, 1); out.set(body, 1 + v.length); return out; };
const randomId = () => 'eda' + Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(16).padStart(2, '0')).join('');

/**
 * connectMqtt(url, {topic, onMessage(bytes), onStatus(s)}) → {publish(bytes), close()}
 * status: 'connecting' | 'open' | 'closed' (will retry) | 'error' (will retry) | 'stopped'
 */
export function connectMqtt(url, {topic, onMessage = () => {}, onStatus = () => {}, keepAlive = 30, WebSocketImpl = globalThis.WebSocket} = {}) {
  let ws = null, stopped = false, ping = 0, retry = 0, delay = 1000, open = false, buf = new Uint8Array(0), pid = 1;
  const status = s => { try { onStatus(s); } catch (e) { console.error(e); } };
  function send(p) { if (ws && ws.readyState === 1) ws.send(p); }
  function start() {
    if (stopped) return;
    status('connecting');
    try { ws = new WebSocketImpl(url, ['mqtt']); } catch { status('error'); return schedule(); }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      const body = [...str('MQTT'), 4, 0x02, keepAlive >> 8, keepAlive & 255, ...str(randomId())];
      send(packet(0x10, body));
    };
    ws.onmessage = ev => { const d = new Uint8Array(ev.data); const n = new Uint8Array(buf.length + d.length); n.set(buf); n.set(d, buf.length); buf = n; drain(); };
    ws.onerror = () => { status('error'); };
    ws.onclose = () => { open = false; clearInterval(ping); if (!stopped) { status('closed'); schedule(); } };
  }
  function schedule() { clearTimeout(retry); retry = setTimeout(start, delay); delay = Math.min(delay * 2, 30000); }
  function drain() {
    for (;;) {
      if (buf.length < 2) return;
      let len = 0, mul = 1, i = 1, b;
      do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
      if (buf.length < i + len) return;
      const head = buf[0], type = head >> 4, body = buf.slice(i, i + len);
      buf = buf.slice(i + len);
      if (type === 2) { // CONNACK
        if (body[1] !== 0) { status('error'); ws.close(); return; }
        const t = str(topic), id = pid++;
        send(packet(0x82, [id >> 8, id & 255, ...t, 0]));
      } else if (type === 9) { // SUBACK
        open = true; delay = 1000; status('open');
        clearInterval(ping); ping = setInterval(() => send(new Uint8Array([0xc0, 0])), keepAlive * 500);
      } else if (type === 3) { // PUBLISH (QoS 0 only is subscribed)
        const tl = (body[0] << 8) | body[1], qos = (head >> 1) & 3;
        const off = 2 + tl + (qos ? 2 : 0);
        try { onMessage(body.slice(off)); } catch (e) { console.error(e); }
      }
    }
  }
  start();
  return {
    publish(bytes) { if (!open) return false; const body = new Uint8Array([...str(topic), ...bytes]); send(packet(0x30, body)); return true; },
    get open() { return open; },
    close() { stopped = true; clearTimeout(retry); clearInterval(ping); try { send(new Uint8Array([0xe0, 0])); ws?.close(); } catch { /* closing */ } status('stopped'); },
  };
}
