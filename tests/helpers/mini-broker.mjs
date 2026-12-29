// A tiny MQTT 3.1.1 broker over WebSocket for the sync tests (QoS 0, exact topics). Not for production use.
import {WebSocketServer} from 'ws';

export function startBroker({port = 0} = {}) {
  const wss = new WebSocketServer({port, handleProtocols: p => (p.has('mqtt') ? 'mqtt' : false)});
  const subs = new Map(); // ws → Set(topic)
  let published = 0;
  wss.on('connection', ws => {
    subs.set(ws, new Set());
    let buf = Buffer.alloc(0);
    ws.on('message', d => {
      buf = Buffer.concat([buf, d]);
      for (;;) {
        if (buf.length < 2) return;
        let len = 0, mul = 1, i = 1, b;
        do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
        if (buf.length < i + len) return;
        const pkt = buf.subarray(0, i + len), head = buf[0], body = buf.subarray(i, i + len);
        buf = buf.subarray(i + len);
        const type = head >> 4;
        if (type === 1) ws.send(Buffer.from([0x20, 2, 0, 0]));
        else if (type === 8) { const tl = body.readUInt16BE(2); subs.get(ws).add(body.subarray(4, 4 + tl).toString()); ws.send(Buffer.from([0x90, 3, body[0], body[1], 0])); }
        else if (type === 3) { published++; const tl = body.readUInt16BE(0), t = body.subarray(2, 2 + tl).toString(); for (const [c, s] of subs) if (s.has(t) && c.readyState === 1) c.send(Buffer.from(pkt)); }
        else if (type === 12) ws.send(Buffer.from([0xd0, 0]));
        else if (type === 14) ws.close();
      }
    });
    ws.on('close', () => subs.delete(ws));
  });
  return new Promise(res => wss.on('listening', () => res({url: `ws://127.0.0.1:${wss.address().port}`, close: () => new Promise(r => { for (const c of wss.clients) c.terminate(); wss.close(r); }), stats: () => ({published, clients: subs.size})})));
}
