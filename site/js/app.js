import {createPythonLab} from '../python-lab/python-lab.js';
// Page bootstrap: language, view mode (auto / phone / desktop, and the phone-only lab), sections, live lesson figures
// and tables, lab, film player, challenges, quiz, slides, QR cards, Python practice with a result picture. Every
// number on the page is computed by domain.js at load time.
import {prepareFixtures, verdicts, bindTrace, legacyCompare, termId, cmpCp} from './domain.js';
import {BindBoard, GeometryBoard, SymbolBoard, escapeText as E, legendHtml, STATUS, THEME} from './board.js';
import {TEXT, REPO, SITE, SOURCE_URL} from './content.js';
import {PSEUDO, PSEUDO_NOTES} from './pseudo.js';
import {createLab, LAB_SCENES} from './lab.js';
import {createPlayer} from './player.js';
import {CHECKPOINTS, createTryMount} from './tryit.js';
import {CHALLENGES, grade} from './grade.js';
import {encodeState, decodeState, courseUrl, labUrl} from './snapshot.js';
import {createQrCard, qrSvg} from './qrcard.js';
import {labHandoff} from './timeline.js';
import {makeRoom, syncUrl, roomFromHash, createSyncHost, checkMessage, SYNC_VERSION} from './phone-sync.js';
import {connect as connectSync} from './sync/sync.js';

const params = new URLSearchParams(location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'zh';
const T = TEXT[lang];
const zh = lang === 'zh';
document.documentElement.lang = T.lang;
document.title = `${T.title} · LVS Lesson 06`;

async function data(path) { const r = await fetch(path); if (!r.ok) throw new Error(`${path} (HTTP ${r.status})`); return r.json(); }
const KEY = 'lvs06';
const store = {
  get(k, d = {}) { try { return JSON.parse(localStorage.getItem(`${KEY}-${k}`) || 'null') ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`${KEY}-${k}`, JSON.stringify(v)); } catch { /* storage unavailable: state is per page view */ } },
};
const links = html => html.replace('href="REPO"', `href="${REPO}"`).replace('href="SOURCE_URL"', `href="${SOURCE_URL}"`);
// The address the QR codes carry: the deployed lesson, or this page's own address when served elsewhere (tests, preview).
const BASE = location.protocol.startsWith('http') && !/^(localhost|127\.|\[::1\])/.test(location.hostname) ? `${location.origin}${location.pathname}` : SITE;

// ---------- view mode: auto (by width) / phone / desktop; "lab" = the phone-only lab opened from QR B ----------
const viewParam = params.get('view');
const syncPhone = viewParam === 'sync';
const phoneLab = viewParam === 'lab' || syncPhone;
let viewMode = ['mobile', 'desktop', 'auto'].includes(viewParam) ? viewParam : phoneLab ? 'mobile' : (store.get('view', 'auto') || 'auto');
const narrow = matchMedia('(max-width: 760px)');
function applyView() {
  const eff = viewMode === 'auto' ? (narrow.matches ? 'phone' : 'desk') : viewMode === 'mobile' ? 'phone' : 'desk';
  document.documentElement.dataset.view = viewMode;
  document.documentElement.dataset.layout = eff;
  document.documentElement.classList.toggle('phone-lab', phoneLab);
}
applyView();
narrow.addEventListener?.('change', applyView);

// ---------- lesson figures ----------
let figN = 0;
const FIG = {width: 620, height: 380, lang, font: 15};
const vOf = (F, sc) => verdicts(F[sc].design, F[sc].design.binding);
const board = (F, sc, extra = {}, opts = {}) => {
  const d = F[sc].design, big = d.layout.devices.length > 2;
  return BindBoard({design: d, binding: d.binding, check: vOf(F, sc).check, ...extra}, {...FIG, height: big ? 520 : 380, font: big ? 13 : 15, id: `fig-${sc}-${++figN}`, ...opts});
};
function verdictBadges(v) {
  const vv = {ok: zh ? '✓ 干净' : '✓ clean', incomplete: zh ? '? 有缺项' : '? gaps', fail: zh ? '× 有错误' : '× errors', none: '—'};
  const t = s => (s === 'ok' ? 'ok' : s === 'fail' ? 'bad' : s === 'none' ? 'muted' : 'gap');
  const items = [[zh ? '核心计数' : 'core counts', `${v.core.deviceCount} + ${v.core.netCount}`, 'muted'], [zh ? '覆盖' : 'coverage', vv[v.coverage === 'ok' ? 'ok' : 'incomplete'], t(v.coverage)], [zh ? '名字 · 一对一' : 'names · one-to-one', vv[v.endpoints], t(v.endpoints)], [zh ? '器件类型' : 'device types', vv[v.types], t(v.types)], [zh ? '端子' : 'terminals', `${v.check.pins.match}✓ ${v.check.pins.mismatch}× ${v.check.pins.unbound}?`, t(v.pins)]];
  const ov = {pass: zh ? '通过' : 'pass', incomplete: zh ? '不完整' : 'incomplete', fail: zh ? '不通过' : 'fail'}[v.verdict];
  return `<div class="lab-verdicts static">${items.map(([a, b, c]) => `<div class="vb ${c}"><span>${E(a)}</span><b>${E(b)}</b></div>`).join('')}<div class="vb overall ${v.verdict === 'pass' ? 'ok' : v.verdict === 'fail' ? 'bad' : 'gap'}"><span>${zh ? '总结论' : 'overall'}</span><b>${E(ov)}</b></div></div>`;
}
function fig(F, kind) {
  const d = F.tiny.design;
  if (kind === 'geometry') return GeometryBoard({design: d}, {width: 520, height: 340, lang, font: 13, id: `fig-geom-${++figN}`});
  if (kind === 'symbol') return SymbolBoard({design: d}, {width: 520, height: 340, lang, font: 13, id: `fig-sym-${++figN}`});
  if (kind === 'table') return BindBoard({design: d, binding: d.binding, only: 'table'}, {width: 520, height: 300, lang, font: 15, id: `fig-tab-${++figN}`});
  if (kind === 'terminal') return board(F, 'tiny', {sel: 'X0.G'}, {width: 560, height: 340, font: 13});
  if (kind === 'unbound') return board(F, 'missingVdd', {sel: 'X1.S'}, {width: 560, height: 340, font: 13});
  if (kind === 'verdicts') return verdictBadges(vOf(F, 'wrongNet'));
  return '';
}

function opDetail(o) {
  if (o.op === 'read') return zh ? `器件 ${o.devices} 项，网络 ${o.nets} 项` : `${o.devices} device entries, ${o.nets} net entries`;
  if (o.op === 'copy') return `${o.key} → ${o.value}`;
  if (o.op === 'sort') return `${o.part}: ${o.pairs.map(p => p[0]).join(' < ')}`;
  if (o.op === 'return') return `${o.deviceCount} + ${o.netCount}`;
  if (o.op === 'index') return `${o.layDevices} / ${o.schDevices} / ${o.layNets} / ${o.schNets}`;
  if (o.op === 'entries' || o.op === 'coverage') return o.issues.length ? o.issues.map(i => `${i.code} ${i.id}`).join('; ') : (zh ? '无问题' : 'none');
  if (o.op === 'device') return o.skipped ? `${o.device} → ${o.schematic ?? '—'}: ${o.skipped}` : `${o.device} → ${o.schematic}: ${o.type.layoutType} = ${o.type.schematicType}`;
  if (o.op === 'pin') { const r = o.terminal; return `${termId(r)}: ${r.layoutNet} → ${r.mapped ?? '—'} ${r.status === 'match' ? '=' : r.status === 'mismatch' ? '≠' : '?'} ${r.schematic}.${r.pin} ${r.expected ?? ''} · ${STATUS[r.status].mark}`; }
  if (o.op === 'verdict') return o.verdict;
  return '';
}
function traceTable(tr) {
  const rows = tr.ops.map((o, i) => `<tr class="${o.line >= 7 ? 'ext' : 'core'}"><td>${i}</td><td>${o.line}</td><td>${E(T.traceOps[o.op] ?? o.op)}</td><td><code>${E(opDetail(o))}</code></td></tr>`).join('');
  return `<div class="table-wrap"><table class="contrib trace"><thead><tr>${T.traceHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
function complexityTable() {
  return `<div class="table-wrap"><table class="contrib"><thead><tr>${T.complexityHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${T.complexityRows.map(r => `<tr>${r.map(c => `<td>${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function caseCard(F, [sc, h, t]) {
  const v = vOf(F, sc);
  const bad = v.check.pins.terminals.filter(r => r.status !== 'match').map(termId);
  return `<article class="def"><div class="fig">${board(F, sc, {sel: bad[0] ?? null}, {width: 560, height: F[sc].design.layout.devices.length > 2 ? 470 : 330, font: 12.5})}</div><h4>${E(h)}</h4><p>${t}</p>${verdictBadges(v)}</article>`;
}
function auditTable(F) {
  const rows = ['tiny', 'wrongNet', 'missingVdd', 'typeSwap', 'unknownId', 'reversed', 'empty'].map(sc => {
    const v = vOf(F, sc);
    let leg;
    try { const c = legacyCompare(F[sc].design); leg = `mismatch_count ${c.mismatchCount} · matched_net_count ${c.matchedNetCount} · ok ${c.ok ? 'True' : 'False'}`; } catch (e) { leg = String(e.message); }
    const ov = {pass: zh ? '通过' : 'pass', incomplete: zh ? '不完整' : 'incomplete', fail: zh ? '不通过' : 'fail'}[v.verdict];
    return [F[sc].title[lang], `${v.core.deviceCount} + ${v.core.netCount}`, leg, `${ov} · ${v.check.pins.match}✓ ${v.check.pins.mismatch}× ${v.check.pins.unbound}?`];
  });
  return `<ul>${T.auditRules.map(([a, b]) => `<li><b>${E(a)}</b>: ${E(b)}</li>`).join('')}</ul>
  <div class="table-wrap"><table class="contrib"><thead><tr>${T.auditHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td>${i === 2 ? `<code>${E(c)}</code>` : E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function partBody(id, F) {
  const P = arr => arr.map(p => `<p>${p}</p>`).join('');
  if (id === 'why') return `${P(T.why)}<figure class="wide-fig"><figcaption>${zh ? '源课程 tiny_lvs：版图（左）、绑定表（中）、原理图（右）' : 'The source tiny_lvs: layout (left), binding table (middle), schematic (right)'}</figcaption>${board(F, 'tiny', {}, {width: 760, height: 420, font: 15})}</figure>${legendHtml(lang)}`;
  if (id === 'terms') return `<div class="defs">${T.terms.map(d => `<article class="def"><div class="fig">${fig(F, d.fig)}</div><h4>${d.term}</h4><p>${d.text}</p></article>`).join('')}</div>${legendHtml(lang)}`;
  if (id === 'contract') return P(T.contractText);
  if (id === 'worked') return `<p>${T.workedIntro}</p><div class="fig-row"><div class="fig">${board(F, 'tiny', {}, {width: 620, height: 400})}${legendHtml(lang)}</div>${traceTable(bindTrace(F.tiny.design))}</div><p class="callout">${T.workedNote}</p>`;
  if (id === 'algo') return `<p>${T.algoIntro}</p><pre class="code">${E(PSEUDO[lang].map((l, i) => `${String(i + 1).padStart(2)}  ${l}`).join('\n'))}</pre><ul>${PSEUDO_NOTES[lang].map(n => `<li>${n}</li>`).join('')}</ul>`;
  if (id === 'proof') return P(T.proofText);
  if (id === 'complexity') return `${P(T.complexityText)}${complexityTable()}`;
  if (id === 'traps') return `<p>${T.trapsIntro}</p><div class="defs two">${T.traps.map(c => caseCard(F, c)).join('')}</div><p class="callout">${T.trapsNote}</p>`;
  if (id === 'cases') return `<p>${T.casesIntro}</p><div class="defs two">${T.cases.map(c => caseCard(F, c)).join('')}</div><p class="callout">${T.casesNote}</p>`;
  if (id === 'nand') return `<p>${T.nandIntro}</p><div class="defs two">${caseCard(F, ['nand', zh ? '正确的表' : 'the correct table', zh ? '12 个端子全部一致。' : 'All 12 terminals match.'])}${caseCard(F, ['nandSwap', zh ? 'X2、X3 对调' : 'X2 and X3 swapped', zh ? '只有两个栅极不一致。' : 'Only the two gates mismatch.'])}</div><p class="callout">${T.nandNote}</p>`;
  if (id === 'source') return `<p>${T.sourceIntro}</p>${auditTable(F)}`;
  if (id === 'limits') return P(T.limitsText);
  return '';
}

// ---------- challenges ----------
function challengeCard(ch) {
  const c = T.ch[ch.id], ui = T.chUi;
  const field = k => {
    const o = ch.radio?.[k];
    if (o) return `<fieldset><legend>${E(c.labels[k])}</legend>${o.map(v => `<label><input type="radio" name="${ch.id}-${k}" value="${v}"> ${E(T.opt[v])}</label>`).join('')}</fieldset>`;
    return `<label class="numfield">${E(c.labels[k])} <input type="text" name="${ch.id}-${k}" autocomplete="off" spellcheck="false" autocapitalize="off"></label>`;
  };
  return `<article class="challenge" id="${ch.id}" data-id="${ch.id}">
    <header><h3>${E(c.title)}</h3><span class="tag cat">${E(T.cat[ch.category])}</span><span class="tag diff d${ch.difficulty}">${E(T.diff[ch.difficulty])}</span><span class="tag progress" data-k="progress"></span></header>
    <p class="goal"><b>${ui.goal}:</b> ${E(c.goal)}</p><p>${c.prompt}</p>
    <form>${ch.fields.map(field).join('')}
      <div class="ch-actions">${ch.kind === 'state' ? `<button type="button" data-a="start">${ui.start}</button>` : ''}<button type="submit" class="primary">${ui.check}</button><button type="button" data-a="hint">${ui.hint1}</button><button type="button" data-a="answer">${ui.showAnswer}</button><button type="reset">${ui.retry}</button></div>
    </form>
    <div class="ch-hints" data-k="hints"></div><div class="ch-result" data-k="result" aria-live="polite"></div></article>`;
}

function wireChallenges(root, fixtures, lab) {
  const progress = store.get('progress');
  const drafts = store.get('drafts');
  const paint = () => root.querySelectorAll('.challenge').forEach(el => {
    const p = progress[el.dataset.id];
    const badge = el.querySelector('[data-k="progress"]');
    badge.textContent = p?.done ? (p.studied ? T.chUi.studied : T.chUi.independent) : T.chUi.notYet;
    badge.className = `tag progress ${p?.done ? (p.studied ? 'studied' : 'indep') : ''}`;
  });
  const labSpec = ch => ({...ch.lab, id: ch.id, title: {zh: TEXT.zh.ch[ch.id].title, en: TEXT.en.ch[ch.id].title}, lockScene: true});
  root.querySelectorAll('.challenge').forEach(el => {
    const ch = CHALLENGES.find(c => c.id === el.dataset.id), c = T.ch[ch.id];
    let hintLevel = 0;
    const form = el.querySelector('form');
    const answers = () => {
      const out = {};
      for (const k of ch.fields) {
        const inputs = [...form.querySelectorAll(`[name="${ch.id}-${k}"]`)];
        out[k] = inputs[0]?.type === 'radio' ? (inputs.find(i => i.checked)?.value ?? null) : (inputs[0]?.value ?? '');
      }
      return out;
    };
    for (const [k, v] of Object.entries(drafts[ch.id] ?? {})) {
      const inputs = [...form.querySelectorAll(`[name="${ch.id}-${k}"]`)];
      if (inputs[0]?.type === 'radio') inputs.forEach(i => { i.checked = i.value === v; });
      else if (inputs[0]) inputs[0].value = v ?? '';
    }
    const saveDraft = () => { drafts[ch.id] = answers(); store.set('drafts', drafts); };
    form.addEventListener('input', saveDraft); form.addEventListener('change', saveDraft);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const isState = ch.kind === 'state';
      const active = isState && lab.activeChallenge() === ch.id;
      const g = grade(ch.id, {state: active ? lab.getState() : null, answers: answers(), fixtures});
      const names = {lab: zh ? '先点“在实验台中开始”，在实验台里完成' : 'press “Start in the lab” and do it there', ...(c.labels ?? {}), ...(c.check ?? {})};
      const res = el.querySelector('[data-k="result"]');
      if (g.pass) {
        progress[ch.id] = {...(progress[ch.id] ?? {}), done: true, studied: Boolean(progress[ch.id]?.sawAnswer)};
        store.set('progress', progress);
        res.className = 'ch-result ok';
        res.innerHTML = `<b>${T.chUi.pass}</b> ${E(c.explain)}`;
      } else {
        res.className = 'ch-result bad';
        res.innerHTML = `<b>${T.chUi.fail}</b> ${g.checks.map(x => `<span class="${x.ok ? 'okc' : 'badc'}">${x.ok ? '✓' : '×'} ${E(names[x.key] ?? x.key)}${x.got !== undefined && x.got !== null && !x.ok ? ` (${E(x.got)})` : ''}</span>`).join(' ')}`;
      }
      paint();
    });
    form.addEventListener('reset', () => {
      el.querySelector('[data-k="result"]').textContent = ''; hintLevel = 0; el.querySelector('[data-k="hints"]').innerHTML = '';
      const hb = el.querySelector('[data-a="hint"]'); hb.textContent = T.chUi.hint1; hb.disabled = false;
      delete drafts[ch.id]; store.set('drafts', drafts);
      if (ch.kind === 'state' && lab.activeChallenge() === ch.id) lab.setup(labSpec(ch));
    });
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'start') { lab.setup(labSpec(ch)); document.getElementById('lab').scrollIntoView(); }
      if (a === 'hint' && hintLevel < 2) {
        el.querySelector('[data-k="hints"]').innerHTML += `<p class="hint">${hintLevel === 0 ? T.chUi.hint1 : T.chUi.hint2}: ${E(c.hints[hintLevel])}</p>`;
        hintLevel++;
        e.target.textContent = T.chUi.hint2;
        e.target.disabled = hintLevel >= 2;
      }
      if (a === 'answer') {
        progress[ch.id] = {...(progress[ch.id] ?? {}), sawAnswer: true}; store.set('progress', progress);
        el.querySelector('[data-k="hints"]').innerHTML += `<p class="answer">${E(c.answer)}</p>`;
        paint();
      }
    });
  });
  paint();
}

function wireQuiz(root) {
  root.querySelectorAll('.quiz-item').forEach((el, i) => el.addEventListener('change', e => {
    const q = T.quiz[i], pick = Number(e.target.value);
    const fb = el.querySelector('.fb');
    fb.className = `fb ${pick === q.ok ? 'ok' : 'bad'}`;
    fb.textContent = `${pick === q.ok ? '✓' : '×'} ${q.why}`;
  }));
}

function wireSlides(root, manifest) {
  const slides = manifest?.[lang] ?? manifest?.zh;
  if (!slides?.length) { root.querySelector('.slide-view').textContent = '—'; return; }
  let i = 0;
  const show = () => {
    const s = slides[i];
    root.querySelector('.slide-img').src = s.img; root.querySelector('.slide-img').alt = s.title;
    root.querySelector('.slide-notes-text').textContent = s.notes;
    root.querySelector('.slide-page').textContent = T.page(i + 1, slides.length);
  };
  root.querySelector('[data-a="prev"]').addEventListener('click', () => { i = Math.max(0, i - 1); show(); });
  root.querySelector('[data-a="next"]').addEventListener('click', () => { i = Math.min(slides.length - 1, i + 1); show(); });
  show();
}

// ---------- Python result picture: the terminal records the learner's compare_pins returned, drawn and compared ----------
function pyViz(root, fixtures) {
  const V = T.pyViz;
  const draw = (result, stale = false) => {
    const viz = result?.viz;
    if (!viz) { root.innerHTML = `<h4>${E(V.title)}</h4><p class="muted">${E(result ? V.bad : V.none)}</p>`; return; }
    const cards = Object.entries(viz).map(([sid, v]) => {
      const sc = fixtures[sid];
      if (!sc) return '';
      const d = sc.design, ref = verdicts(d, d.binding).check;
      const terms = Array.isArray(v?.terminals) ? v.terminals.filter(r => r && typeof r === 'object').map(r => ({device: String(r.device ?? '?'), pin: String(r.pin ?? '?'), layoutNet: r.layout_net ?? null, mapped: r.mapped ?? null, expected: r.expected ?? null, schematic: String(r.schematic ?? ''), status: STATUS[r.status] ? r.status : 'pending'})) : null;
      if (!terms) return `<div class="pyviz-card bad"><h5>${E(sc.title[lang])}</h5><p class="bad">${E(V.bad)}${v?.error ? `: ${E(v.error)}` : ''}</p></div>`;
      const mine = new Map(terms.map(r => [termId(r), r.status]));
      const want = new Map(ref.pins.terminals.map(r => [termId(r), r.status]));
      const diff = [...new Set([...mine.keys(), ...want.keys()])].sort(cmpCp).filter(k => mine.get(k) !== want.get(k));
      const match = diff.length === 0;
      const cnt = s => terms.filter(r => r.status === s).length;
      const svg = BindBoard({design: d, binding: d.binding, check: {pins: {terminals: terms, skipped: ref.pins.skipped}, types: ref.types}, sel: diff[0] ?? null}, {width: 520, height: d.layout.devices.length > 2 ? 440 : 310, lang, font: 12, id: `pyviz-${sid}`});
      return `<div class="pyviz-card ${match ? 'ok' : 'bad'}"><h5>${E(sc.title[lang])}</h5>${svg}
        <p><b>${E(V.yours)}:</b> ${E(V.counts(cnt('match'), cnt('mismatch'), cnt('unbound')))}</p><p><b>${E(V.ref)}:</b> ${E(V.counts(ref.pins.match, ref.pins.mismatch, ref.pins.unbound))}</p>
        <p class="${match ? 'okc' : 'badc'}">${match ? `✓ ${E(V.match)}` : `× ${E(V.mismatch)} · ${E(V.diff)}: ${E(diff.slice(0, 8).join(', '))}`}</p></div>`;
    }).join('');
    root.innerHTML = `<h4>${E(V.title)}</h4>${stale ? `<p class="python-stale">${E(V.stale)}</p>` : ''}<div class="pyviz-grid">${cards}</div>`;
  };
  draw(null);
  let last = null;
  return {result(r) { last = r; draw(r); }, stale() { if (last) draw(last, true); }};
}

const sec = (id, no, title, intro, body, cls = '') => `<section id="${id}" class="section ${cls}"><div class="wrap">
  <div class="section-head"><div><p class="eyebrow">${no} / ${E(T.nav.find(n => n[0] === id)?.[1] ?? '')}</p><h2>${title}</h2></div>${intro ? `<p>${intro}</p>` : ''}</div>${body}</div></section>`;
const BRAND = '<svg viewBox="0 0 26 26" aria-hidden="true"><rect x="2.5" y="4.5" width="7" height="5" rx="1" fill="none" stroke="#86a9e0" stroke-width="1.5"/><rect x="2.5" y="15.5" width="7" height="5" rx="1" fill="none" stroke="#86a9e0" stroke-width="1.5"/><rect x="16.5" y="4.5" width="7" height="5" rx="1" fill="none" stroke="#0f6b5c" stroke-width="1.5"/><rect x="16.5" y="15.5" width="7" height="5" rx="1" fill="none" stroke="#0f6b5c" stroke-width="1.5"/><path d="M10 7H16M10 18H16" stroke="#946a17" stroke-width="1.5"/><path d="M14 5L16 7L14 9M14 16L16 18L14 20" fill="none" stroke="#946a17" stroke-width="1.3"/></svg>';

function wireNav() {
  const navLinks = [...document.querySelectorAll('.module-nav a')];
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.hash === `#${en.target.id}`));
  }), {rootMargin: '-45% 0px -50% 0px'});
  navLinks.forEach(a => { const el = document.querySelector(a.hash); if (el) io.observe(el); });
}

const viewSwitch = () => `<div class="view-switch" role="group" aria-label="${E(T.view.label)}">${['auto', 'mobile', 'desktop'].map(m => `<button type="button" data-view="${m}" aria-pressed="${viewMode === m}">${E(T.view[m])}</button>`).join('')}</div>`;
function wireViewSwitch(app) {
  app.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
    viewMode = b.dataset.view; store.set('view', viewMode);
    const u = new URL(location.href);
    if (viewMode === 'auto') u.searchParams.delete('view'); else u.searchParams.set('view', viewMode);
    history.replaceState(null, '', u);
    applyView();
    app.querySelectorAll('[data-view]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.view === viewMode)));
  }));
}

/** The lab state carried by "#state=..." (QR B), validated; null when absent. */
function stateFromHash() {
  const m = location.hash.match(/^#state=(.*)$/);
  if (!m) return null;
  return decodeState(m[1], LAB_SCENES);
}

function wireLabQr(lab) {
  const host = lab.shareHost();
  if (phoneLab) { host.hidden = true; return null; }
  const card = createQrCard(host, {title: T.qr.labTitle, text: T.qr.labText, ui: T.qr, file: 'lvs06-phone-lab.png', stalable: true, id: 'qr-lab',
    getUrl: () => { const r = encodeState(lab.snapshot()); return r.ok ? {ok: true, url: labUrl(BASE, lang, r.payload)} : r; }});
  return card;
}


const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Beside the player: the on/off switch, the sync QR code and the connection status. Off by default. */
function wireSyncHost(root, player) {
  root.innerHTML = `<div class="sync-head"><h3>${E(T.sync.title)}</h3><label class="switch"><input type="checkbox" data-k="sync-on"> ${E(T.sync.toggle)}</label></div><p class="sync-text">${E(T.sync.text)}</p><p class="sync-status" data-k="sync-status" aria-live="polite">${E(T.sync.off)}</p><div data-k="sync-qr" hidden></div>`;
  const $ = k => root.querySelector(`[data-k="${k}"]`);
  let session = null, card = null, room = null;
  const status = (txt, cls = '') => { $('sync-status').textContent = txt; $('sync-status').className = `sync-status ${cls}`; };
  function start() {
    room = makeRoom();
    const tr = connectSync(room, 'host');
    tr.onStatus(st => { if (st === 'open') status(T.sync.waiting); else if (st === 'closed') status(T.sync.closed); else if (st === 'error') status(T.sync.error, 'bad'); });
    session = createSyncHost(player, tr, {labHandoff, chaptersOf: player.chaptersOf, onPeer: () => status(T.sync.connected, 'ok')});
    $('sync-qr').hidden = false;
    card ??= createQrCard($('sync-qr'), {title: T.sync.toggle, text: '', ui: T.qr, file: 'lvs06-sync.png', id: 'qr-sync', getUrl: () => ({ok: true, url: syncUrl(BASE, lang, room)})});
    card.refresh();
    status(T.sync.waiting);
  }
  function stop() { session?.close(); session = null; room = null; $('sync-qr').hidden = true; status(T.sync.off); }
  $('sync-on').addEventListener('change', e => (e.target.checked ? start() : stop()));
  window.addEventListener('pagehide', () => session?.close());
  return {start, stop, room: () => room, url: () => (room ? syncUrl(BASE, lang, room) : null), on: () => Boolean(session)};
}

/** The phone: follow the film's frame in the lab; send play / pause / chapter commands back. */
function wireSyncPhone(root, lab) {
  const room = roomFromHash(location.hash);
  if (!room) { root.innerHTML = `<p class="follow-msg bad">${E(T.sync.noRoom)}</p>`; return {edited() {}, state: () => null}; }
  root.innerHTML = `<p class="follow-status" data-k="fs" aria-live="polite">…</p>
    <div class="follow-now"><b data-k="fnow"></b><span data-k="fcap"></span></div>
    <div class="follow-ctl"><button type="button" class="btn small" data-c="prev">⏮ ${E(T.sync.prev)}</button><button type="button" class="btn primary" data-c="toggle">${E(T.sync.play)}</button><button type="button" class="btn small" data-c="next">${E(T.sync.next)} ⏭</button></div>
    <label class="switch follow-switch"><input type="checkbox" data-k="ffollow" checked> ${E(T.sync.follow)}</label><p class="follow-msg" data-k="fmsg"></p>`;
  const $ = k => root.querySelector(`[data-k="${k}"]`);
  const tr = connectSync(room, 'phone');
  let last = null, loading = false, labKey = '';
  // QoS 0 brokers can drop a message: each command goes out twice with one id (the computer runs it once), and
  // 'hello' repeats until the first state arrives.
  const send = m => { const id = Math.random().toString(36).slice(2, 12); const msg = {v: SYNC_VERSION, k: 'cmd', id, ...m}; tr.send(msg); setTimeout(() => tr.send(msg), 300); };
  const helloTimer = setInterval(() => { if (!last) tr.send({v: SYNC_VERSION, k: 'hello'}); else clearInterval(helloTimer); }, 2000);
  tr.onStatus(st => { $('fs').textContent = st === 'open' ? T.sync.waiting : st === 'closed' ? T.sync.closed : st === 'error' ? T.sync.error : '…'; if (st === 'open') tr.send({v: SYNC_VERSION, k: 'hello'}); });
  tr.onMessage(raw => {
    const m = checkMessage(raw, 'host');
    if (!m) return;
    if (m.k === 'bye') { $('fs').textContent = T.sync.hostGone; return; }
    last = m;
    $('fs').textContent = T.sync.following;
    $('fnow').textContent = `${T.sync.films[m.film]} · ${m.title} · ${mmss(m.t)} / ${mmss(m.dur)}`;
    $('fcap').textContent = m.caption ? (m.caption[lang] || m.caption[m.vlang] || '') : '';
    root.querySelector('[data-c="toggle"]').textContent = m.playing ? T.sync.pause : T.sync.play;
    if (!$('ffollow').checked) return;
    if (!m.lab) { $('fmsg').textContent = T.sync.noLab; return; }
    $('fmsg').textContent = '';
    const key = JSON.stringify(m.lab);
    if (key === labKey) return;
    labKey = key; loading = true;
    lab.load(m.lab, {banner: T.sync.banner(m.cue, m.title, mmss(m.t))});
    loading = false;
  });
  root.addEventListener('click', e => {
    const c = e.target.closest('[data-c]')?.dataset.c;
    if (c === 'toggle') send({cmd: last?.playing ? 'pause' : 'play'});
    else if (c === 'prev' || c === 'next') send({cmd: 'chapter', dir: c === 'next' ? 1 : -1});
  });
  $('ffollow').addEventListener('change', e => { if (e.target.checked) { labKey = ''; $('fmsg').textContent = ''; tr.send({v: SYNC_VERSION, k: 'hello'}); } });
  return {
    edited() { if (loading || !$('ffollow').checked) return; $('ffollow').checked = false; $('fmsg').textContent = T.sync.paused; },
    state: () => last, transport: tr,
  };
}

async function main() {
  const app = document.getElementById('app');
  app.textContent = T.loading;
  const [fx, films] = await Promise.all([data('data/fixtures.json'), data('data/films/index.json')]);
  const slidesManifest = await data('slides/manifest.json').catch(() => null);
  const fixtures = prepareFixtures(fx);
  const other = zh ? 'en' : 'zh';
  const langHref = l => { const u = new URLSearchParams(location.search); u.set('lang', l); return `?${u}`; };
  const top = `<a class="skip" href="#main">${zh ? '跳到正文' : 'Skip to content'}</a>
  <header class="topbar"><div class="wrap"><a class="brand" href="./${lang === 'en' ? '?lang=en' : ''}">${BRAND}<span class="brand-name">LVS 06</span><span class="brand-sub">${E(T.title)}</span></a>
    <nav class="topnav" aria-label="${zh ? '页面' : 'Page'}"><a href="#films">${E(T.nav[1][1])}</a><a href="#lab">${E(T.nav[4][1])}</a><a href="#challenges">${E(T.nav[5][1])}</a><a href="${REPO}">GitHub</a></nav>
    ${viewSwitch()}
    <div class="lang-switch" role="group" aria-label="Language">${zh ? `<span aria-current="true" lang="zh-CN">中文</span><a href="${langHref('en')}" lang="en" data-lang-switch>EN</a>` : `<a href="${langHref('zh')}" lang="zh-CN" data-lang-switch>中文</a><span aria-current="true" lang="en">EN</span>`}</div></div></header>`;

  if (syncPhone) {
    app.innerHTML = `${top}<main id="main">${sec('lab', '05', `${E(T.sync.phoneTitle)} · ${E(T.title)}`, `<a href="./?view=mobile&lang=${lang}#films">${E(T.qr.fullCourse)}</a>`, '<div data-k="follow" class="follow-bar"></div><div data-k="lab" class="lab"></div>', 'dark')}</main>`;
    const lab = createLab(app.querySelector('[data-k="lab"]'), {fixtures, lang, onChange: () => phone.edited()});
    window.zLab = lab;
    const phone = wireSyncPhone(app.querySelector('[data-k="follow"]'), lab);
    window.zSyncPhone = phone;
    wireViewSwitch(app);
    window.appReady = true;
    return;
  }

  if (phoneLab) {
    // QR B: only the lab, touch-first, with the state from the link. The full course is one tap away.
    app.innerHTML = `${top}<main id="main">${sec('lab', '05', `${E(T.qr.phoneLab)} · ${E(T.title)}`, `${T.labIntro} <a href="./?view=mobile&lang=${lang}#lab">${E(T.qr.fullCourse)}</a>`, '<div data-k="lab" class="lab"></div>', 'dark')}</main>`;
    const lab = createLab(app.querySelector('[data-k="lab"]'), {fixtures, lang});
    window.zLab = lab;
    const s = stateFromHash();
    if (s?.ok) { lab.load(s.state, {banner: T.qr.loaded}); } else if (s) lab.load({scene: 'tiny'}, {banner: T.qr.bad(s.reason)});
    wireViewSwitch(app);
    window.appReady = true;
    return;
  }

  const heroLabUrl = `${BASE}?view=lab&lang=${lang}`;
  app.innerHTML = `${top}
  <nav class="module-nav" aria-label="${zh ? '本课各部分' : 'Sections'}"><div class="wrap">${T.nav.map(([id, l, n]) => `<a href="#${id}"><span>${n}</span>${E(l)}</a>`).join('')}</div></nav>
  <main id="main">
  <header class="mod-hero"><div class="wrap"><div><p class="eyebrow">${E(T.eyebrow)}</p><h1>${E(T.title)}</h1><p class="sub">${T.heroSub}</p><p class="byline">${E(T.meta)}</p></div>
    <aside class="hero-side"><a class="hero-qr" data-k="hero-qr" href="${E(heroLabUrl)}" target="_blank" rel="noopener"><span class="hero-qr-img">${qrSvg(heroLabUrl, {size: 132, label: T.heroQr.title})}</span><span class="hero-qr-body"><b>${T.heroQr.title.split(/(?<=[，,])\s*/).map(x => `<span>${E(x)}</span>`).join(' ')}</b><span>${E(T.heroQr.text)}</span><u>${E(T.heroQr.open)} ↗</u></span></a>
    <div class="factbox"><dl>${T.facts.map(([k, v]) => `<dt>${E(k)}</dt><dd>${E(v)}</dd>`).join('')}</dl></div></aside></div>
    <div class="wrap qr-guide" id="phone-guide"><h2>${E(T.qrGuide.title)}</h2><p>${E(T.qrGuide.intro)}</p><ol>${T.qrGuide.steps.map(st => `<li data-k="guide-${st.k}"><b>${E(st.title)}</b><p>${E(st.text)}</p><a href="${st.where}">${E(T.qrGuide.go)} →</a></li>`).join('')}</ol><p class="qr-guide-tip">${E(T.qrGuide.tip)}</p></div></header>
  ${sec('goals', '01', T.outcomesTitle, '', `<div class="grid-2"><div><ol class="objectives">${T.outcomes.map(o => `<li>${o}</li>`).join('')}</ol></div>
    <div><h3>${T.problemTitle}</h3><div class="problem">${T.problem.map(([k, v]) => `<div><b>${E(k)}</b><p>${E(v)}</p></div>`).join('')}</div></div></div>`)}
  ${sec('films', '02', T.filmsTitle, T.filmsIntro, '<div data-k="player"></div><div class="qr-row two"><div data-k="sync" id="sync" class="sync-host"></div><div data-k="qr-course" id="qr-course"></div></div>', 'dark')}
  ${sec('lesson', '03', T.lessonTitle, '', `<div class="lesson-layout"><nav class="lesson-toc">${T.parts.map(([id, t], i) => `<a href="#${id}"><span>03.${i + 1}</span>${E(t)}</a>`).join('')}</nav>
    <div class="prose wide">${T.parts.map(([id, t], i) => `<div class="lesson-part" id="${id}"><span class="part-no">03.${i + 1}</span><h3>${t}</h3>${partBody(id, fixtures)}</div>`).join('')}</div></div>`)}
  ${sec('slides', '04', T.slidesTitle, `${T.slidesIntro} <a href="slides/lvs06-slides.${lang}.pdf">${T.slidesPdf}</a> · <a href="slides/lvs06-slides.${lang}.pptx">${T.slidesPptx}</a>`,
    `<div class="slides slide-view"><div class="slide-bar"><button type="button" class="btn small" data-a="prev">${T.prev}</button><span class="pageno slide-page"></span><button type="button" class="btn small" data-a="next">${T.next}</button></div>
     <div class="slide-stage"><img class="slide-img" alt="" width="1600" height="900"></div><div class="slide-notes"><h4>${zh ? '讲稿' : 'Notes'}</h4><p class="slide-notes-text"></p></div></div>`)}
  ${sec('lab', '05', T.labTitle, T.labIntro, '<div data-k="lab" class="lab"></div>', 'dark')}
  ${sec('challenges', '06', T.challengesTitle, T.challengesIntro, `<div class="challenges">${CHALLENGES.map(challengeCard).join('')}</div>`)}
  ${sec('quiz', '07', T.quizTitle, '', T.quiz.map((q, i) => `<fieldset class="quiz-item"><legend><span>${String(i + 1).padStart(2, '0')}</span> ${E(q.q)}</legend>${q.a.map((a, j) => `<label><input type="radio" name="quiz-${i}" value="${j}"> ${E(a)}</label>`).join('')}<p class="fb" aria-live="polite"></p></fieldset>`).join(''))}
  ${sec('python', '08', T.pythonTitle, T.pythonIntro, `<div data-python-lab></div><div class="pyviz" data-k="pyviz" aria-live="polite"></div><details class="offline-practice"><summary>${zh ? '离线练习与下载（可选）' : 'Offline practice and download (optional)'}</summary><ol class="objectives">${T.pythonSteps.map(s => `<li>${s}</li>`).join('')}</ol><p class="btn-row"><a class="btn" href="downloads/lvs06-python.zip" download>${T.pythonDownload}</a></p><p class="small muted">${T.pythonNote}</p></details>`)}
  ${sec('mistakes', '09', T.mistakesTitle, '', `<div class="mistakes">${T.mistakes.map(([a, b]) => `<div class="mistake"><h4>${a}</h4><p>${b}</p></div>`).join('')}</div>
    <div class="limits"><h3>${T.limitsTitle}</h3><ul class="prose">${T.limits.map(l => `<li>${l}</li>`).join('')}</ul></div>`)}
  ${sec('repro', '10', T.reproTitle, '', `<div class="grid-2"><div class="prose">${T.repro.map(p => `<p>${links(p)}</p>`).join('')}</div><div><h3>${T.sourcesTitle}</h3><ul class="credits-list">${T.sources.map(s => `<li>${links(s)}</li>`).join('')}</ul></div></div>`)}
  </main>
  <footer class="footer"><div class="wrap"><p>${T.footer}</p><p><a href="${REPO}">GitHub</a> · <a href="${langHref(other)}" data-lang-switch>${T.switchTo}</a></p></div></footer>`;
  wireViewSwitch(app);
  const fromLink = stateFromHash();
  const savedLab = store.get('lab', null);
  let labQr = null;
  const lab = createLab(app.querySelector('[data-k="lab"]'), {fixtures, lang, onChange: l => { store.set('lab', l.save?.() ?? null); labQr?.markStale(); }});
  if (fromLink?.ok) lab.load(fromLink.state, {banner: T.qr.loaded});
  else if (fromLink) lab.load({scene: 'tiny'}, {banner: T.qr.bad(fromLink.reason)});
  else if (savedLab) lab.restore(savedLab);
  labQr = wireLabQr(lab);
  window.zLab = lab; window.zLabQr = labQr; // exposed for the browser tests
  window.zCourseQr = createQrCard(app.querySelector('[data-k="qr-course"]'), {title: T.qr.courseTitle, text: T.qr.courseText, ui: T.qr, file: 'lvs06-course.png', id: 'qr-course', getUrl: () => ({ok: true, url: courseUrl(BASE, lang)})});
  window.zPlayer = createPlayer(app.querySelector('[data-k="player"]'), {fixtures, films, text: T, lang, lab, checkpoints: {defs: CHECKPOINTS, mountTry: createTryMount(fixtures), storeKey: KEY}});
  window.zSyncHost = wireSyncHost(app.querySelector('[data-k="sync"]'), window.zPlayer);
  wireChallenges(app.querySelector('#challenges'), fixtures, lab);
  wireQuiz(app.querySelector('#quiz'));
  wireSlides(app.querySelector('#slides'), slidesManifest);
  wireNav();
  // Keep the reader's place when switching language.
  app.querySelectorAll('[data-lang-switch]').forEach(a => a.addEventListener('click', () => {
    store.set('lab', lab.save());
    const c = window.zPlayer.current();
    if (c) store.set('film', {film: c.film, vlang: c.vlang, t: c.t, cue: c.state.cueId});
    const nearest = [...document.querySelectorAll('section.section')].find(s => s.getBoundingClientRect().bottom > 260);
    if (nearest) a.href = `${a.getAttribute('href').split('#')[0]}#${nearest.id}`;
  }));
  const viz = pyViz(app.querySelector('[data-k="pyviz"]'), fixtures);
  window.zPyViz = viz;
  // A "#state=" link opens at the lab, before anything else scrolls the page.
  if (fromLink) document.getElementById('lab').scrollIntoView();
  await createPythonLab(app.querySelector('[data-python-lab]'), {lang, onResult: r => viz.result(r), onEdit: () => viz.stale()});
  await window.zPlayer.ready.catch(e => console.error(e));
  const savedFilm = store.get('film', null);
  if (savedFilm?.film) {
    store.set('film', null);
    await window.zPlayer.load(savedFilm.film, savedFilm.vlang).catch(() => {});
    const v = window.zPlayer.video;
    const seek = () => { v.currentTime = savedFilm.t + 0.001; };
    if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, {once: true});
  }
  if (fromLink) document.getElementById('lab').scrollIntoView();
  else if (location.hash && /^#[A-Za-z][\w-]*$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView();
  window.appReady = true;
}

main().catch(e => {
  document.getElementById('app').innerHTML = `<p class="fatal">${E(T.loadError)}${E(String(e.message ?? e))}</p>`;
  window.appError = String(e);
  console.error(e);
});
