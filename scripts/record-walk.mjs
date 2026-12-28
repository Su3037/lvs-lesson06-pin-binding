// Record the lab walkthrough: drive the real page with Playwright and save one screenshot per step, with the
// pointer position at that moment. The film (scene "walk" in site/js/timeline.js) draws these screenshots, a
// cursor gliding between the recorded positions, and a click ring, so the walkthrough shows the actual site.
//   node scripts/record-walk.mjs            -> site/data/walk/<lang>.json + site/data/walk/<lang>-wNN-K.jpg
// Shots record only what the page really showed; nothing is painted in afterwards.
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync, readdirSync, rmSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from './serve.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = join(ROOT, 'site/data/walk');
const VIEW = {w: 1440, h: 810};
const FOCUS_MIN = 760;
const REF_PY = readFileSync(join(ROOT, 'exercises/python/reference/' + readdirSync(join(ROOT, 'exercises/python/reference')).find(f => f.endsWith('.py'))), 'utf8');

async function record(browser, url, lang) {
  const ctx = await browser.newContext({viewport: {width: VIEW.w, height: VIEW.h}, deviceScaleFactor: 2, reducedMotion: 'reduce', locale: lang === 'zh' ? 'zh-CN' : 'en-US'});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${url}?lang=${lang}`);
  await page.waitForFunction(() => window.appReady === true || window.appError, null, {timeout: 30000});
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({content: '*{caret-color:transparent!important} .skip{display:none} html{scroll-behavior:auto!important} .topbar,.module-nav{position:static!important}'});
  const shots = {};
  let cursor = [VIEW.w / 2, VIEW.h / 2];
  const center = async sel => {
    let b = await page.locator(sel).first().boundingBox();
    if (b && (b.y + b.height > VIEW.h - 10 || b.y < 120)) { await page.evaluate(s => window.scrollBy(0, document.querySelector(s).getBoundingClientRect().top - 420), sel); await page.waitForTimeout(120); b = await page.locator(sel).first().boundingBox(); }
    if (!b) throw new Error(`no box for ${sel}`);
    const c = [b.x + b.width / 2, b.y + b.height / 2];
    if (c[0] < 0 || c[1] < 0 || c[0] > VIEW.w || c[1] > VIEW.h) throw new Error(`${sel} is off screen at ${c}`);
    return c;
  };
  const top = async (sel, offset = 132) => { await page.evaluate(([s, o]) => { const el = document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o); }, [sel, offset]); await page.waitForTimeout(120); };
  // focus: the part of the page the film zooms into (union of the named elements and the pointer, 16:9, at least
  // FOCUS_MIN wide so the zoom stays below about 1.9x). The screenshot itself is always the whole viewport.
  const focusOf = async sels => {
    const boxes = [];
    for (const sel of sels) { const b = await page.locator(sel).first().boundingBox().catch(() => null); if (b) boxes.push(b); }
    boxes.push({x: cursor[0] - 40, y: cursor[1] - 40, width: 80, height: 80});
    const x0 = Math.max(0, Math.min(...boxes.map(b => b.x)) - 28), y0 = Math.max(0, Math.min(...boxes.map(b => b.y)) - 28);
    const x1 = Math.min(VIEW.w, Math.max(...boxes.map(b => b.x + b.width)) + 28), y1 = Math.min(VIEW.h, Math.max(...boxes.map(b => b.y + b.height)) + 28);
    const w = Math.min(VIEW.w, Math.max(FOCUS_MIN, x1 - x0, (y1 - y0) * VIEW.w / VIEW.h)), h = w * VIEW.h / VIEW.w;
    const fx = Math.min(VIEW.w - w, Math.max(0, (x0 + x1) / 2 - w / 2)), fy = Math.min(VIEW.h - h, Math.max(0, (y0 + y1) / 2 - h / 2));
    return [fx, fy, w, h].map(v => Math.round(v));
  };
  const shot = async (cue, at, {click = false, focus = []} = {}) => {
    await page.waitForTimeout(150);
    (shots[cue] ??= []);
    const k = shots[cue].length;
    const name = `${lang}-${cue}-${k}.jpg`;
    await page.screenshot({path: join(OUT, name), type: 'jpeg', quality: 84});
    shots[cue].push({img: `data/walk/${name}`, at, cursor: cursor.map(v => Math.round(v)), click, focus: await focusOf(focus)});
  };
  const point = async (sel, {clickIt = true} = {}) => { cursor = await center(sel); await page.mouse.move(...cursor); if (clickIt) await page.mouse.click(...cursor); };
  const side = async () => top('#lab .lab-controls', 110);
  const board = ['#lab [data-k="board"]'];
  const pick = async (sel, value) => { cursor = await center(sel); await page.mouse.move(...cursor); await page.mouse.click(...cursor); await page.selectOption(sel, value); await page.keyboard.press('Escape').catch(() => {}); };
  // w01: the lab: layout devices left, the binding table in the middle, the schematic right
  await side();
  cursor = await center('#lab [data-k="board"] svg'); await page.mouse.move(...cursor);
  await shot('w01', 0, {focus: board});
  // w02: choose an example: a half-finished draft, verdict incomplete
  await top('#lab .lab-controls', 130);
  await pick('#lab [data-k="scene"]', 'partial'); await shot('w02', 0.1, {click: true, focus: ['#lab .lab-controls', '#lab [data-k="verdicts"]', ...board]});
  cursor = await center('#lab [data-k="overall"]'); await page.mouse.move(...cursor); await shot('w02', 0.55, {focus: ['#lab [data-k="verdicts"]', ...board]});
  // w03: each row picks its target from a menu
  await top('#lab [data-k="edit"]', 150);
  await pick('#lab select[data-part="devices"][data-key="X1"]', 'mp1'); await shot('w03', 0.1, {click: true, focus: ['#lab [data-k="edit"]']});
  await pick('#lab select[data-part="nets"][data-key="net_y"]', 'y'); await shot('w03', 0.5, {click: true, focus: ['#lab [data-k="edit"]', '#lab [data-k="why"]']});
  // w04: step through: copy and sort, validate, then every terminal, with the pseudocode line highlighted
  await side();
  await point('#lab [data-a="restart"]'); await shot('w04', 0.05, {click: true, focus: ['#lab .lab-col-b', ...board]});
  for (let i = 0; i < 4; i++) await page.click('#lab [data-a="step"]');
  await point('#lab [data-a="step"]'); await shot('w04', 0.35, {click: true, focus: ['#lab .lab-col-b', ...board]});
  for (let i = 0; i < 6; i++) await page.click('#lab [data-a="step"]');
  await point('#lab [data-a="step"]'); await shot('w04', 0.7, {click: true, focus: ['#lab .lab-col-b', ...board]});
  // w05: the wrong table: X0.D and X1.D mismatch
  await pick('#lab [data-k="scene"]', 'wrongNet'); await shot('w05', 0.05, {click: true, focus: ['#lab .lab-controls', ...board]});
  await point('#lab #lab-board rect[data-term="X0.D"]'); await shot('w05', 0.45, {click: true, focus: [...board, '#lab [data-k="selline"]']});
  // w06: change net_y back to y; the note lists what changed
  await top('#lab [data-k="edit"]', 150);
  await page.click('#lab [data-a="snap"]');
  await pick('#lab select[data-part="nets"][data-key="net_y"]', 'y'); await shot('w06', 0.1, {click: true, focus: ['#lab [data-k="edit"]']});
  await top('#lab [data-k="why"]', 300);
  cursor = await center('#lab [data-k="why"]'); await page.mouse.move(...cursor); await shot('w06', 0.5, {focus: ['#lab [data-k="why"]', '#lab [data-k="status"]']});
  // w07: snapshot and compare: before and after, separately for coverage, names, types and terminals
  await pick('#lab select[data-part="nets"][data-key="net_a"]', 'y');
  await top('#lab [data-k="snapout"]', 330);
  cursor = await center('#lab [data-k="snapout"]'); await page.mouse.move(...cursor); await shot('w07', 0.2, {focus: ['#lab [data-k="snapout"]', '#lab [data-k="why"]']});
  // w08: the phone-lab QR code carries the table, the selected terminal and the step
  await top('#lab [data-k="share"]', 330);
  await point('#lab [data-q="refresh"]'); await shot('w08', 0.1, {click: true, focus: ['#lab [data-k="share"]']});
  cursor = await center('#lab .qr-img'); await page.mouse.move(...cursor); await shot('w08', 0.55, {focus: ['#lab [data-k="share"]']});
  await page.evaluate(() => window.zLab.load({scene: 'tiny'}));
  // w09: the Python practice and its result picture
  // a finished solution is typed in (the reference, as a correct learner answer would be), tested, and drawn
  await top('#python', 140);
  await page.fill('#python [data-py="editor"]', REF_PY);
  await page.evaluate(() => { const e = document.querySelector('#python [data-py="editor"]'); e.setSelectionRange(0, 0); e.scrollTop = 0; e.blur(); });
  cursor = await center('#python [data-py="test"]'); await page.mouse.move(...cursor);
  await shot('w09', 0.1, {focus: ['#python .python-intro h3', '#python [data-py="editor"]', '#python [data-py="test"]']});
  await page.evaluate(() => { document.querySelector('.python-lab').dataset.state = 'pending'; });
  await page.mouse.click(...cursor);
  await page.waitForFunction(() => ['pass', 'fail', 'incomplete', 'error'].includes(document.querySelector('.python-lab').dataset.state), null, {timeout: 180000});
  await shot('w09', 0.45, {click: true, focus: ['#python .python-intro h3', '#python [data-py="test"]', '#python .python-summary']});
  await top('#python [data-k="pyviz"]', 200);
  cursor = await center('#python [data-k="pyviz"] svg'); await page.mouse.move(...cursor); await shot('w09', 0.66, {focus: ['#python [data-k="pyviz"]']});
  if (errors.length) throw new Error(`page errors while recording ${lang}: ${errors.join(' | ')}`);
  await ctx.close();
  return {viewport: VIEW, lang, shots};
}

mkdirSync(OUT, {recursive: true});
for (const f of readdirSync(OUT)) rmSync(join(OUT, f));
const srv = await startServer({prefix: '/lvs-lesson06-pin-binding/'});
const browser = await chromium.launch({args: ['--hide-scrollbars', '--font-render-hinting=none']});
try {
  for (const lang of ['zh', 'en']) {
    const data = await record(browser, srv.url, lang);
    writeFileSync(join(OUT, `${lang}.json`), JSON.stringify(data, null, 1));
    console.log(`${lang}: ${Object.values(data.shots).flat().length} shots`);
  }
} finally { await browser.close(); await srv.close(); }
