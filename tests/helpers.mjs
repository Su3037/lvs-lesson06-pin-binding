// Shared test helpers: lesson fixtures and a seeded generator of random designs and (often broken) binding tables.
import {readFileSync} from 'node:fs';
import {prepareFixtures} from '../site/js/domain.js';

export const ROOT = new URL('../', import.meta.url);
export const RAW = JSON.parse(readFileSync(new URL('fixtures/lvs-fixtures.json', ROOT)));
export const FX = prepareFixtures(RAW);

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
/** Random small CMOS-like designs with a correct binding, then 0-3 random corruptions of the table. */
export function randomDesigns(seed, count) {
  const r = rng(seed), R = n => Math.floor(r() * n), out = [];
  for (let k = 0; k < count; k++) {
    const nd = R(5), nn = 2 + R(5);
    const sNets = Array.from({length: nn}, (_, i) => ['a', 'b', 'y', 'vdd', 'vss', 'n1', 'n2'][i]);
    const lNets = sNets.map((_, i) => `net_${i + 1}`);
    const sch = [], lay = [], bd = {}, bn = {};
    sNets.forEach((s, i) => { bn[lNets[i]] = s; });
    for (let i = 0; i < nd; i++) {
      const type = R(2) ? 'nmos' : 'pmos';
      const pins = {G: R(nn), D: R(nn), S: R(nn)};
      sch.push({id: `m${i}`, type, pins: {G: sNets[pins.G], D: sNets[pins.D], S: sNets[pins.S]}});
      lay.push({id: `X${i}`, type, pins: {G: lNets[pins.G], D: lNets[pins.D], S: lNets[pins.S]}});
      bd[`X${i}`] = `m${i}`;
    }
    const pool = {devices: sch.map(d => d.id).concat(['zz', 'X0']), nets: sNets.concat(['vcc', 'net_1', 'A'])};
    for (let c = R(4); c > 0; c--) {
      const part = R(2) ? 'devices' : 'nets', m = part === 'devices' ? bd : bn, keys = Object.keys(m);
      const op = R(4);
      if (op === 0 && keys.length) delete m[keys[R(keys.length)]];
      else if (op === 1 && keys.length) m[keys[R(keys.length)]] = pool[part][R(pool[part].length)];
      else if (op === 2) m[['ghost', 'NET_1', 'net_1 '][R(3)]] = pool[part][R(pool[part].length)];
      else if (keys.length > 1) { const a = keys[R(keys.length)], b = keys[R(keys.length)]; [m[a], m[b]] = [m[b], m[a]]; }
    }
    out.push({schematic: {ports: {}, devices: sch}, layout: {devices: lay, nets: Object.fromEntries(lNets.map(n => [n, {shapes: []}]))}, binding: {devices: bd, nets: bn}});
  }
  return out;
}
