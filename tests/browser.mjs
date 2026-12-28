// Browser checks of the whole page, desktop and phone: sections, lab editing and stepping, frame-to-lab handoff and
// return, checkpoints, both QR codes (decoded from the rendered image), the phone-only lab from a state link, invalid
// links, view modes, horizontal overflow at 390 px, language switch, films and slides.
//   node tests/browser.mjs                       (local build)
//   node tests/browser.mjs --base https://su3037.github.io/lvs-lesson06-pin-binding/
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {startServer} from '../scripts/serve.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');

const bi = process.argv.indexOf('--base');
const srv = bi > 0 ? {url: process.argv[bi + 1], close: async () => {}} : await startServer({prefix: '/lvs-lesson06-pin-binding/'});
const U = srv.url;
const browser = await chromium.launch();
const results = [];
const check = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e.message).split('\n')[0]]); } };
const ready = p => p.waitForFunction(() => window.appReady || window.appError, null, {timeout: 60000}).then(() => p.evaluate(() => window.appError ?? null)).then(e => assert.equal(e, null));
const decodeEl = async el => { const png = PNG.sync.read(await el.screenshot()); return jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data ?? null; };
try {
  const ctx = await browser.newContext({viewport: {width: 1400, height: 900}});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${U}?lang=en`);
  await check('page loads without errors; ten sections and the deep links exist', async () => {
    await ready(page);
    for (const id of ['goals', 'films', 'lesson', 'slides', 'lab', 'challenges', 'quiz', 'python', 'mistakes', 'repro', 'algo']) assert.ok(await page.$(`#${id}`), id);
    assert.deepEqual(errors, []);
  });
  await check('lab: fixing net_y turns the wrong table into a pass and the note names the terminals', async () => {
    await page.selectOption('#lab [data-k="scene"]', 'wrongNet');
    assert.match(await page.textContent('#lab [data-k="overall"]'), /fail/);
    await page.selectOption('#lab select[data-part="nets"][data-key="net_y"]', 'y');
    assert.match(await page.textContent('#lab [data-k="overall"]'), /pass/);
    const why = await page.textContent('#lab [data-k="why"]');
    assert.match(why, /X0\.D mismatch → match/); assert.match(why, /X1\.D mismatch → match/);
  });
  await check('lab: undo restores the wrong table; stepping keeps the verdict hidden until the end', async () => {
    await page.click('#lab [data-a="undo"]');
    assert.match(await page.textContent('#lab [data-k="overall"]'), /fail/);
    await page.click('#lab [data-a="restart"]');
    for (let i = 0; i < 3; i++) await page.click('#lab [data-a="step"]');
    assert.match(await page.textContent('#lab [data-k="steplog"]'), /^3 \/ 21/);
    assert.match(await page.textContent('#lab [data-k="overall"]'), /…/);
    assert.ok(await page.$('#lab .lab-code div.hl'));
    await page.click('#lab [data-a="all"]');
  });
  await check('lab: tapping a terminal in the picture selects it', async () => {
    await page.click('#lab-board rect[data-term="X1.D"]');
    assert.match(await page.textContent('#lab [data-k="selline"]'), /X1\.D · net_y → a · mp1\.D = y · mismatch/);
  });
  await check('QR B decodes to a state link that the phone lab restores exactly', async () => {
    await page.click('#lab [data-q="refresh"]');
    const want = await page.evaluate(() => window.zLabQr.url());
    assert.equal(await decodeEl(await page.$('#lab .qr-img svg')), want);
    const snap = await page.evaluate(() => window.zLab.snapshot());
    const phone = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    await phone.goto(want.replace(/^https:\/\/su3037\.github\.io\/lvs-lesson06-pin-binding\//, U));
    await ready(phone);
    assert.deepEqual(await phone.evaluate(() => window.zLab.snapshot()), snap);
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, 'no horizontal overflow');
    await phone.click('.lab-tabs [data-pane="checks"]');
    assert.ok(await phone.isVisible('#lab [data-k="terms"]'));
    assert.ok(!(await phone.isVisible('#lab [data-k="edit"]')));
    await phone.close();
  });
  await check('QR B goes stale after an edit and says so', async () => {
    await page.selectOption('#lab select[data-part="nets"][data-key="net_a"]', 'y');
    assert.match(await page.textContent('#lab .qr-state'), /later changes are not in it/);
  });
  await check('QR A decodes to the phone course link', async () => {
    const u = await decodeEl(await page.$('#qr-course .qr-img svg'));
    assert.match(u, /\?view=mobile&lang=en#films$/);
  });
  await check('an invalid state link falls back to the default example with a reason', async () => {
    const p = await browser.newPage();
    await p.goto(`${U}?view=lab#state=eyJ2IjoyfQ`); await ready(p);
    assert.match(await p.textContent('#lab [data-k="banner"]'), /version/);
    assert.equal((await p.evaluate(() => window.zLab.snapshot())).scene, 'tiny');
    await p.close();
  });
  await check('phone view: every section fits 390 px without horizontal scrolling', async () => {
    const p = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    await p.goto(`${U}?view=mobile&lang=zh`); await ready(p);
    assert.equal(await p.evaluate(() => document.documentElement.dataset.layout), 'phone');
    const wide = await p.evaluate(() => [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 2 && !e.closest('.table-wrap, pre, .video-wrap, .module-nav'); }).slice(0, 5).map(e => e.className || e.tagName));
    assert.deepEqual(wide, []);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'page scrolls sideways');
    await p.close();
  });
  await check('view switch: Desktop and Phone change the layout and the URL', async () => {
    await page.click('.view-switch [data-view="mobile"]');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.layout), 'phone');
    assert.match(page.url(), /view=mobile/);
    await page.click('.view-switch [data-view="auto"]');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.layout), 'desk');
  });
  await check('films: four films load with captions and chapters; checkpoints are listed', async () => {
    assert.equal(await page.$$eval('.film-card', b => b.length), 4);
    assert.ok(await page.$$eval('.chapters button', b => b.length) >= 9);
    assert.ok(await page.$$eval('[data-k="try-list"] li', l => l.length) >= 2);
  });
  await check('frame-to-lab handoff carries the frame on screen, and returns to the same time', async () => {
    await page.evaluate(() => window.zPlayer.load('concise', 'en'));
    const seg = await page.evaluate(() => { const c = window.zPlayer.current(); return c && c.state; });
    assert.ok(seg);
    const t = await page.evaluate(async () => { const v = window.zPlayer.video; const cl = await (await fetch('data/films/concise.clock.en.json')).json(); const s = cl.segments.find(x => x.id === 'k10'); window.zPlayer.checkpoints?.disable?.(); await new Promise(r => { v.addEventListener('seeked', r, {once: true}); v.currentTime = s.start + 1.5; setTimeout(r, 5000); }); await new Promise(r => setTimeout(r, 300)); return s.start + 1.5; });
    const [st, cue, t0] = await page.evaluate(() => { const c = window.zPlayer.current(); return [c.state.board?.info?.scene, c.state.cueId, window.zPlayer.video.currentTime]; });
    assert.ok(st, 'a board is on screen');
    await page.click('[data-a="try"]');
    assert.equal((await page.evaluate(() => window.zLab.snapshot())).scene, st);
    assert.ok((await page.textContent('#lab [data-k="banner"]')).includes(cue), 'banner names the cue');
    await page.click('#lab [data-a="return"]');
    const back = await page.evaluate(() => window.zPlayer.video.currentTime);
    assert.ok(Math.abs(back - t0) < 0.2, `${back} vs ${t0} (seek asked ${t})`);
  });
  await check('challenge: start in the lab, fix the NAND, check passes', async () => {
    await page.click('#c7 [data-a="start"]');
    await page.selectOption('#lab select[data-part="devices"][data-key="X2"]', 'mpa');
    await page.selectOption('#lab select[data-part="devices"][data-key="X3"]', 'mpb');
    await page.click('#c7 button[type="submit"]');
    assert.match(await page.textContent('#c7 [data-k="result"]'), /Passed/);
  });
  await check('slides viewer shows 12 numbered pages with notes', async () => {
    assert.match(await page.textContent('#slides .slide-page'), /Page 1 of 12/);
    assert.ok((await page.textContent('#slides .slide-notes-text')).length > 20);
  });
  await check('language switch keeps the reader in the same section', async () => {
    await page.evaluate(() => document.getElementById('challenges').scrollIntoView());
    await page.click('.lang-switch a');
    await ready(page);
    assert.match(page.url(), /lang=zh.*#challenges/);
  });
  await check('no page errors during the run', async () => assert.deepEqual(errors, []));
  await ctx.close();
} finally { await browser.close(); await srv.close(); }
for (const r of results) console.log(r.join('  '));
mkdirSync('build', {recursive: true});
writeFileSync('build/browser-report.json', JSON.stringify({base: U, results}, null, 1));
if (results.some(r => r[0] === 'FAIL')) process.exit(1);
