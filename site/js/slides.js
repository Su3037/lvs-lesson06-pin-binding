// Slide deck renderer: each slide is HTML with a figure drawn by the shared Board()/Graph() from the fixtures.
import {prepareFixtures, verdicts} from './domain.js';
import {BindBoard, GeometryBoard, SymbolBoard, escapeText as E} from './board.js';
import {verdictStrip} from './timeline.js';
import {PSEUDO} from './pseudo.js';
import {TEXT} from './content.js';

let figN = 0;
export function slideFigure(fixtures, spec, lang) {
  const sc = fixtures[spec.scene];
  const d = sc.design, big = d.layout.devices.length > 2;
  const id = `slide-fig-${spec.scene}-${spec.view}-${++figN}`;
  const o = {width: 860, height: big ? 640 : 560, lang, id, font: big ? 17 : 21};
  if (spec.view === 'geometry') return GeometryBoard({design: d}, {...o, height: 460, font: 17});
  if (spec.view === 'symbol') return SymbolBoard({design: d}, {...o, height: 460, font: 17});
  if (spec.view === 'table') return BindBoard({design: d, binding: d.binding, only: 'table'}, {...o, height: 420, font: 22});
  const v = verdicts(d, d.binding);
  const view = {design: d, binding: d.binding, sel: spec.sel ?? null};
  if (spec.view !== 'input') { view.check = v.check; view.strip = verdictStrip(v, lang); }
  return BindBoard(view, o);
}

function codeBlock(kind, lang) {
  if (kind === 'complexity') { const T = TEXT[lang]; return `<table class="s-table"><thead><tr>${T.complexityHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${T.complexityRows.map(r => `<tr>${r.map(c => `<td>${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
  return `<pre class="s-code">${E(PSEUDO[lang].map((l, i) => `${String(i + 1).padStart(2)}  ${l}`).join('\n'))}</pre>`;
}

export function renderDeck(root, {fixtures, slides, lang}) {
  const n = slides.length;
  root.innerHTML = slides.map((s, i) => {
    const t = s[lang];
    const fig = s.fig ? `<div class="s-fig">${slideFigure(fixtures, s.fig, lang)}</div>` : s.code ? codeBlock(s.code, lang) : '';
    return `<section class="slide ${i === 0 ? 'title-slide' : ''}" data-i="${i + 1}"><h1>${E(t.title)}</h1><div class="s-body"><ul>${t.bullets.map(b => `<li>${E(b)}</li>`).join('')}</ul>${fig}</div>
      <footer><span>LVS Lesson 06 · ${lang === 'zh' ? '引脚与名字绑定' : 'Pin and name binding'}</span><span class="pn">p${i + 1}/${n}</span></footer></section>`;
  }).join('');
}

export async function boot() {
  const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'zh';
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  const [fx, deck] = await Promise.all([fetch('data/fixtures.json').then(r => r.json()), fetch('data/slides.json').then(r => r.json())]);
  renderDeck(document.getElementById('deck'), {fixtures: prepareFixtures(fx), slides: deck.slides, lang});
  await document.fonts.ready;
  window.deck = deck; window.slidesReady = true;
}
