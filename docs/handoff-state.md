# Handoff state

Status of the project for whoever continues it (2026-12-28).

## Done

- Model (`site/js/domain.js`): source-compatible core (copy, sort, count) and a separate extension (validation,
  types, terminal comparison, four verdicts); comparison views of the source's `match_devices` / `lvs_compare`
  that are never graded. Independent Python reference; JS and Python compared on every fixture and on random designs.
- 16 example designs (`tools/fixtures_src.py`, hand asserts), board drawing, operation timeline, film scenes, lab,
  Try it panels (10 checkpoints), 8 challenges, 8-question quiz, bilingual page with Auto / Phone / Desktop view.
- Phone: QR A (course on a phone) and QR B (lab state on a phone, schema `lvs06/1`), local QR encoder, decode
  checks in the tests, phone-only lab with invalid-link handling.
- Python practice: starter, checker, 37 cases, reference, in-browser bundle (Pyodide), zip.
- Slides: 12 pages, zh + en, PDF + PPTX with notes.
- Films: story, concise, advanced, lab × zh, en; narration zh (Qwen3-TTS) and en (VoxCPM2).
- Docs: see the list in `README.md`; `verification.md` has the honest pass / fail / not tested matrix.

## Not done / open

- Real-device testing on physical phones (iOS Safari, Android Chrome) has not been done; the phone checks run in
  Chromium with phone emulation (`mobile-verification.md`).
- No human listening test of the narration.
- The extension is a teaching model (no W/L, no series/parallel merging, no D/S swap, no hierarchy); see
  `model-spec.md`.

## How to continue

`npm ci`, then `docs/REPRODUCIBILITY.md`. Text lives in `site/js/content.js`, film scripts in `tools/films_src.py`,
slides in `tools/slides_src.py`; after text changes re-run `python3 scripts/subset_fonts.py`.
