# Mechanism continuity

Baseline: **Su3037/layout-compaction-lesson07-2d** (the author's previous lesson). This project started from a copy
of that tree. `site/js/checkpoints.js`, `site/python-lab/python-lab.js`,
`site/python-lab/python-worker.js`, `site/css/film.css` and `site/css/fonts.css` are unchanged (`site/js/player.js` is unchanged except for an `onUpdate` hook and a chapter list used by the phone sync); the shared CSS core
is the same, with additions for this lesson at the end of `site/css/site.css`. Topic code was rewritten:
`domain.js`, `board.js`, `timeline.js`, `scene.js`, `pseudo.js`, `lab.js`, `tryit.js`, `grade.js`, `content.js`,
`app.js`, `slides.js`, the Python exercise and all film and slide sources. New: `snapshot.js`, `qrcard.js`, the view
switch, phone lab, the QR guide and the phone sync (`phone-sync.js`, `sync/`).

| Mechanism | Where | Adaptation here | Check |
|---|---|---|---|
| Paper / ink / teal page, dark film and lab sections, ten sections, deep links | `site/index.html`, `site/css/site.css` | lesson parts 03.1–03.12 | `tests/browser.mjs` |
| Code-drawn films: domain → board → timeline `stateAt(t)` → scene → `renderAt(t)` → Playwright + FFmpeg | `site/js/*`, `site/render.html`, `scripts/render.mjs` | two netlists, the table, terminal rows with statuses, four verdicts | `scripts/check-media.mjs`, `scripts/check-frames.mjs` |
| Film clocks (music / voice / reading), captions, chapters, transcripts | `scripts/build-films.mjs`, `tools/films_src.py` | 15 / 15 / 9 / 9 chapters | clock validation |
| In-film checkpoints and Try it panel with the real model | `checkpoints.js`, `tryit.js` | 10 questions; mini bench with pickable terminals | `tests/checkpoints.test.mjs` |
| Frame → lab takeover and return | `timeline.labHandoff`, `lab.load`, player | hands over scene, table and step | `tests/browser.mjs` |
| Why panel, undo / redo, snapshots, export | `site/js/lab.js` | names the terminals whose status changed and the issues added / removed | `tests/browser.mjs` |
| Real Python (Pyodide Worker), Run / Test / Stop, timeout, drafts, result-driven picture | `site/python-lab/*`, `app.js pyViz` | 3 functions, 37 cases, the learner's terminals drawn | `tests/browser-python.mjs`, `tests/test_python.py` |
| Challenges with hints, studied vs independent, lab-graded repairs, transfer | `site/js/grade.js` | c2, c3, c7, c8 graded from lab state | `tests/grade.test.mjs` |
| Slides PDF + PPTX + viewer with notes | `scripts/build-slides.mjs`, `scripts/build_pptx.py` | 12 slides | build log |
| Lab walkthrough recorded from the real page | `scripts/record-walk.mjs` | 9 steps, 18 shots per language | film render |
| New: phone view, QR A / QR B, state links | `app.js`, `qrcard.js`, `snapshot.js` | see `mobile-design.md` | `tests/snapshot.test.mjs`, `tests/browser.mjs` |
