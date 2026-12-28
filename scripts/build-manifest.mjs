// Machine-readable test and media manifest -> docs/manifest.json.
// Runs the unit tests (node + pytest) itself, reads the reports that the slower checks leave in build/
// (browser, browser-python, media, frames) and hashes every published media file. A report that is missing is
// recorded as "not run", never as a pass.
//   node scripts/build-manifest.mjs
import {readFileSync, writeFileSync, existsSync, statSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const rel = p => join(ROOT, p);
const sha = p => createHash('sha256').update(readFileSync(rel(p))).digest('hex');
const json = p => existsSync(rel(p)) ? JSON.parse(readFileSync(rel(p), 'utf8')) : null;
const git = spawnSync('git', ['rev-parse', 'HEAD'], {cwd: ROOT, encoding: 'utf8'});

const node = spawnSync(process.execPath, ['--test', ...readdirSync(rel('tests')).filter(f => f.endsWith('.test.mjs')).map(f => `tests/${f}`)], {cwd: ROOT, encoding: 'utf8'});
const num = (re, s) => Number((s.match(re) ?? [])[1] ?? NaN);
const py = spawnSync('python3', ['-m', 'pytest', '-q', 'tests/'], {cwd: ROOT, encoding: 'utf8'});
const pyOut = py.stdout + py.stderr;

const count = r => r ? {pass: r.results.filter(x => (x.status ?? x[0]) === 'PASS' || x.ok === true).length, total: r.results.length} : 'not run';
const media = json('build/media-report.json'), frames = json('build/frames/report.json');
const tests = {
  'node --test tests/*.test.mjs': {pass: num(/# pass (\d+)/, node.stdout), fail: num(/# fail (\d+)/, node.stdout)},
  'python3 -m pytest -q tests/': {pass: num(/(\d+) passed/, pyOut), fail: num(/(\d+) failed/, pyOut) || 0},
  'node tests/browser.mjs': count(json('build/browser-report.json')),
  'node tests/browser-python.mjs': count(json('build/browser-python-report.json')),
  'node scripts/check-media.mjs': media ? {pass: media.passed, total: media.total} : 'not run',
  'node scripts/check-frames.mjs': frames ? {frames: frames.length, withIssues: frames.filter(r => r.err || r.issues?.length).length} : 'not run',
};

const films = [];
for (const film of ['story', 'concise', 'advanced', 'lab']) for (const lang of ['zh', 'en']) {
  const mp4 = `site/media/${film}.${lang}.mp4`, rj = json(`site/media/${film}.${lang}.render.json`);
  films.push(existsSync(rel(mp4)) && rj
    ? {film, lang, file: mp4, bytes: statSync(rel(mp4)).size, sha256: sha(mp4), seconds: rj.durationProbe, frames: rj.frames, fps: rj.fps, size: `${rj.width}x${rj.height}`, clock: rj.clockKind,
       captions: `site/media/${film}.${lang}.vtt`, chapters: `site/media/${film}.chapters.${lang}.vtt`}
    : {film, lang, file: mp4, status: 'missing'});
}
const files = [...['zh', 'en'].flatMap(l => [`site/slides/lvs06-slides.${l}.pdf`, `site/slides/lvs06-slides.${l}.pptx`]), 'site/downloads/lvs06-python.zip', 'site/python-lab/exercise.json']
  .map(f => existsSync(rel(f)) ? {file: f, bytes: statSync(rel(f)).size, sha256: sha(f)} : {file: f, status: 'missing'});

const out = {
  lesson: 'LVS Lesson 06 · pin and name binding (module02-03-pin-binding)',
  generated: new Date().toISOString(), commitOfTree: git.status === 0 ? git.stdout.trim() : null,
  note: 'commitOfTree is the HEAD when this manifest was generated; the manifest itself is committed afterwards.',
  tests, films, files,
  privateInputs: [{what: 'story-film music "We Never (Remix)"', committed: false, licence: 'not covered by this repository\'s licences'}],
};
writeFileSync(rel('docs/manifest.json'), JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(tests, null, 1));
