# Verification · 验证记录

Every result below was produced by running the command shown, in the cloud build environment on 2026-12-28 (phone sync added 2026-12-29)
(Node 22, Playwright 1.63.0 / Chromium headless shell, FFmpeg 6.1, Python 3; narration in a Python 3.12 venv on CPU).
PASS = run and passed; FAIL = run and failed; NOT TESTED = not run, with the reason. Reports go to `build/*.json`
(not committed; regenerate with the commands). The same numbers, with file hashes, are in
[`manifest.json`](manifest.json) (`node scripts/build-manifest.mjs`).

## Summary

| Command | Result |
|---|---|
| `node --test tests/*.test.mjs` | PASS, **28 / 28** |
| `python3 -m pytest -q tests/` | PASS, **10 / 10** |
| `python3 exercises/python/check.py --module reference/binding_reference.py` | PASS, **37 / 37** cases; the untouched starter reports every case as TODO |
| `node tests/browser.mjs` (local server under `/lvs-lesson06-pin-binding/`) | PASS, **19 / 19** |
| `node tests/browser-python.mjs` (real Pyodide in Chromium) | PASS, **6 / 6** |
| `node scripts/check-media.mjs` | PASS, **151 / 151** |
| `node scripts/check-frames.mjs` | PASS, **96 frames, 0 issues** (no overlapping text, no text under 16.5 px, nothing outside its board, no panel running into the caption) |
| `BASELINE=<compaction checkout> node scripts/style-lock.mjs` + `tools/style_compare.py` | PASS: tokens identical to the baseline at 1440 / 1024 / 390 (`style-lock.md`) |
| `node tests/browser.mjs --base https://su3037.github.io/lvs-lesson06-pin-binding/` | NOT TESTED: the site is not deployed yet (push access pending) |
| `scripts/voice/asr_check.py` (Whisper round trip of the narration) | NOT TESTED in this lesson |

## Feature → file → test matrix

| Feature | Main files | Checked by | Result |
|---|---|---|---|
| Core: copy both maps (new objects, input unchanged), pairs sorted by code point, counts | `site/js/domain.js` `pinBinding`; Python reference | domain tests (insertion order, aliasing, code-point order); pytest mutants "returning the input dict", "unsorted pairs" fail | PASS |
| Core matches the source `pin_binding` on every fixture | `tools/source-snapshot/solvers.py` | `tests/legacy.test.mjs` | PASS |
| Extension: unknown / duplicate / unbound / untargeted issues, never raises | `domain.js` `validateBinding` | domain tests on all 16 scenes with hand expectations; pytest mutants "ignore unknown", "no duplicate check" fail | PASS |
| Terminal comparison with fixed G/D/S labels, unbound ≠ mismatch, skip reasons | `domain.js` `comparePins` | domain tests; pytest mutants "unbound as mismatch", "swap D and S" fail; browser-python wrong variant fails naming X1.S | PASS |
| Four separate verdicts and the overall pass / incomplete / fail | `domain.js` `verdicts`, `bindCheck` | domain tests; content test | PASS |
| JS ↔ Python agreement | `domain.js`, `binding_reference.py` | `tests/crosslang.test.mjs` on every fixture and seeded random designs | PASS |
| Source comparison views (KeyError on unknown id, empty table ok, matched_net_count 4 on a wrong table) | `domain.js` `legacyCompare`, `legacyMatchDevices` | `tests/legacy.test.mjs` | PASS |
| Lesson page: ten sections, deep links, zh / en parity, no classroom framing in page, films, slides, README or docs | `site/js/app.js`, `content.js` | content tests; browser | PASS |
| Lab: edit a row → pass with a why-note naming terminals; undo; stepping with hidden verdict and highlighted pseudocode; tap a terminal | `site/js/lab.js` | browser (4 tests) | PASS |
| Challenges graded from answers or lab state | `site/js/grade.js` | `tests/grade.test.mjs`; browser c7 repair in the lab | PASS |
| Film checkpoints recomputed from the model | `site/js/tryit.js` | `tests/checkpoints.test.mjs`; browser (listed) | PASS |
| "Try this frame" → lab with the same scene, banner names the cue; "Back to the film" returns to the same time | `player.js`, `lab.js`, `timeline.labHandoff` | browser | PASS |
| QR guide at the top; phone sync (switch off by default, phone follows the film frame, phone buttons drive the video, editing stops following, encrypted MQTT path through a local broker) | `phone-sync.js`, `sync/`, `app.js` | `tests/sync.test.mjs`; browser (3 tests); see `sync-protocol.md` | PASS (public brokers and real phones NOT TESTED) |
| QR A / QR B, state links, phone lab, invalid links, phone layout | `qrcard.js`, `snapshot.js`, `app.js` | `tests/snapshot.test.mjs`; browser; see `mobile-verification.md` | PASS (real phones NOT TESTED) |
| In-browser Python: starter TODO, wrong variant fails with a picture, reference 37 / 37, traceback, timeout, draft kept | `site/python-lab/*`, `app.js` pyViz | browser-python; pytest bundle = sources | PASS |
| Slides zh + en (12 pages, PDF + PPTX with notes) | `tools/slides_src.py`, `scripts/build-slides.mjs`, `scripts/build_pptx.py` | check-media: 12 numbered PDF pages per language; stills reviewed by eye | PASS |
| Four films × two languages | `tools/films_src.py`, `site/js/scene.js`, `scripts/render.mjs` | check-media; check-frames | PASS |
| Style continuity with the compaction lesson | `site/css/*`, `scripts/style-lock.mjs` | `style-lock.md` | PASS |

## Films

| Film | Clock | zh | en | Audio |
|---|---|---|---|---|
| Story (科普) | music | 3:09.8 (5695 frames) | 3:09.8 (5695 frames) | "We Never (Remix)", Hi Noise / 秋成 (licensed, not committed, not under this repository's licences) |
| Concise (精讲) | voice | 5:19.7 (9591 frames) | 5:01.3 (9039 frames) | Qwen3-TTS serena / VoxCPM2 synthetic narration over the original score |
| Advanced (进阶) | reading | 3:17.9 (5938 frames) | 3:17.9 (5938 frames) | original score |
| Lab walkthrough | voice | 1:25.1 (2552 frames) | 1:27.0 (2609 frames) | same voices, over screenshots of the real page |

All 1920×1080, 30 fps, H.264 + AAC, with caption and chapter VTT files. `check-media` checks codec, frame count =
round(clock × 30), full decode, the render record (source hashes, clock hash and kind), an audible soundtrack, every
voice take in the mix, the VTT files, and compares decoded frames with a fresh `renderAt(t)`.

## Issues found and fixed during verification

- **Framing.** Earlier wording read like coursework for a class. All page text, films, slides and docs were
  rewritten as an open lesson; a content test now fails on such wording (page, films, slides, README, docs).
- **Walkthrough film overlaps.** The page's sticky navigation covered the lab in two shots, the screenshot ran under
  the captions, and the Python shot cut off the left edge. The recorder now unsticks the navigation, the screenshot
  area ends above the caption band, and the Python shot includes the heading.
- **Small or overlapping film text** (frame check: 45 of 96 frames had findings). Verdict-strip labels and values,
  pin letters, device types, geometry legend and port labels now have a 16.5 px minimum and more spacing; the
  geometry labels no longer leave the board; the source-audit table was reduced to two columns. Every film was
  re-rendered and the frame check reports 0 issues.
- **Explanation placeholders** in the lab's why-note ("…") replaced by the full issue text.
- **Invalid state links** with non-base64url characters showed no banner; they are now rejected with a reason.

## Not done / not claimed

- Real-phone testing (iOS Safari, Android Chrome) and camera scanning; phone checks are emulated.
- Phone sync through the real public MQTT brokers (unreachable from the build environment; tested through a local broker).
- A human listening review of the narration; the automatic Whisper round trip was not run for this lesson.
- Byte-identical MP4 output across machines.
- Rebuilding the published story soundtrack from the repository alone: the music file is licensed and not committed.
- Screen-reader testing with real assistive technology, and a learner study.
- Live-site checks: the repository push and Pages deployment are pending GitHub access.
