# Design credits

This lesson inherits its mechanisms from the author's previous lessons (`mechanism-continuity.md`). Ideas those
lessons adopted from other open EDA lessons are credited here as before. Ideas only; no file, asset or character from
another repository is copied, except the source course files listed in `source-audit.md` (CC BY 4.0) and the
vendored QR encoder (MIT). The MIT render-contract source (GateUltra/vlsi-course-director) is acknowledged in
`NOTICE.md`.

| Idea (origin) | Learning problem it solves here | What was built | Check |
|---|---|---|---|
| Predict → measure → diagnose → repair, constrained grading (xingguangyaoyu) | Learners trust a correct-looking count | c1 predict, c5 construct a counterexample, c2 / c7 repair under a locked part | `tests/grade.test.mjs` |
| Take over a paused frame, then return (GateUltra) | Watching is passive | "Try this frame in the lab" hands over scene, table and step | `tests/browser.mjs` |
| One domain, one board, random-access rendering (GateUltra, MIT) | Film, lab, slide and page must agree | every figure from `board.js` + `domain.js` | `scripts/check-media.mjs` |
| Source-semantics audit; real browser Python (FanqinZeng) | The source reports problems only downstream | `docs/source-audit.md`, legacy comparison, Pyodide practice | `tests/legacy.test.mjs`, `tests/browser-python.mjs` |
| Visible stages and separate counterexamples (thy031) | A final verdict hides which terminal is wrong | stepper over terminals, four separate verdicts, eight edge-case cards | domain + browser tests |
| Short numbered parts and hand-checkable goldens (Capeur) | Long pages lose beginners | twelve numbered parts with a sticky TOC; hand asserts in `tools/fixtures_src.py` | `tests/domain.test.mjs` |
