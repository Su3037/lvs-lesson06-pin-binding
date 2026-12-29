# LVS Lesson 06 · 引脚与名字绑定 · Pin and name binding

**Site:** <https://su3037.github.io/lvs-lesson06-pin-binding/> · English: <https://su3037.github.io/lvs-lesson06-pin-binding/?lang=en> ·
Phone: <https://su3037.github.io/lvs-lesson06-pin-binding/?view=mobile#films> · Algorithm: <https://su3037.github.io/lvs-lesson06-pin-binding/#algo> ·
Lab: <https://su3037.github.io/lvs-lesson06-pin-binding/#lab> · Challenges: <https://su3037.github.io/lvs-lesson06-pin-binding/#challenges> ·
Python: <https://su3037.github.io/lvs-lesson06-pin-binding/#python>

An open, self-contained lesson on **binding layout pins and names to schematic names**, the step of
layout-versus-schematic (LVS) checking that says which layout device is which schematic device and which layout net
is which schematic net. It rebuilds module `module02-03-pin-binding` of the open course
[yongfu-li/eda-learning](https://github.com/yongfu-li/eda-learning) (CC BY 4.0, commit `003bcd4`) as a standalone
lesson for anyone who wants to learn it.

一个关于 **LVS 中引脚与名字绑定** 的开放课程：版图里的器件和网络，分别对应原理图里的哪一个。同一套 JS 模型和同一个
SVG 绘图代码，画出讲义、实验台、四部影片的每一帧和课件的每一张图。

## The idea in one paragraph

A binding is two **directional** maps, `devices: layout id → schematic name` and `nets: layout net → schematic net`.
The **core** operation, faithful to the source, only reads them: it copies both maps, lists the pairs sorted by layout
id (code-point order) and counts them. It does not check anything, so a table with one wrong net (`net_y → a`) still
returns "2 devices, 4 nets". Time O(D + B) for the copy, O(D log D + B log B) for the sort. The **extension**, kept
separate, asks the questions the core does not: are all ids known, is any target hit twice, is anything left
unbound, do the device types agree, and, terminal by terminal (G, D, S), does the bound layout net equal the
schematic net. It reports four separate verdicts (core pairs, table validity, coverage, terminal comparison) and an
overall pass / incomplete / fail. With hash lookups the extension is expected O(D + B + T).

## What is in it · 内容

| Part | Where |
|---|---|
| Lesson page, Chinese first with a full English edition, ten numbered sections: goals, films, lesson, slides, lab, challenges, quiz, Python, mistakes, sources | `site/index.html`, text in `site/js/content.js` |
| Four code-drawn films in zh and en: story (cut to music), concise (narrated), advanced (reading film), lab walkthrough (narrated, recorded from the real page); captions, chapters, transcripts; 10 in-film checkpoints with a Try it panel; "Try this frame in the lab" and "Back to the film" | `site/media/`, `site/js/player.js`, `site/js/tryit.js` |
| Lab: 16 examples, edit every row, tap a terminal, stepper with highlighted pseudocode, terminal table, issue list, four verdicts, why-it-changed note, undo / redo / snapshot / export, phone tabs | `site/js/lab.js` |
| Phone: a guide at the top; Auto / Phone / Desktop view switch; QR A opens the phone course; QR B opens the current lab state on a phone (versioned, size-limited, validated link); a sync QR beside the player turns the phone into a lab bench that follows the film and controls it (switch, off by default; end-to-end encrypted) | `site/js/qrcard.js`, `site/js/snapshot.js`, `site/js/phone-sync.js`, `site/js/sync/`, `docs/qr-state-schema.md`, `docs/sync-protocol.md` |
| 8 graded challenges and an 8-question quiz | `site/js/grade.js` |
| Slides: 12 pages, PDF + editable PPTX with notes, zh and en | `site/slides/` |
| Online Python (self-hosted Pyodide): `pin_binding`, `validate_binding`, `compare_pins`; 37 cases; the terminals your code returns are drawn and compared | `exercises/python/`, `site/python-lab/` |

## Quick start

```bash
npm ci
npm test                                                  # JS unit tests + Python tests
node scripts/serve.mjs 8800 /lvs-lesson06-pin-binding/    # http://localhost:8800/lvs-lesson06-pin-binding/
node tests/browser.mjs                                    # end-to-end page tests (desktop and phone)
node tests/browser-python.mjs                             # real in-browser Python
```

Full rebuild (data, clocks, captions, slides, Python bundle, films): `docs/REPRODUCIBILITY.md`.

## Architecture

`domain.js` (core binding, validation, type check, terminal comparison, verdicts, trace) → `board.js` (one SVG drawing
of the two netlists and the table) → `timeline.js` + `scene.js` (film state at time t) → `render.html`
(`renderAt(t)`, frame i at t = i / 30) → `scripts/render.mjs` (Playwright + FFmpeg). The lab, lesson figures, Try it
panels and slide figures call the same `BindBoard`; films hand the exact frame state to the lab.

## Documentation

`docs/model-spec.md` · `docs/algorithm.md` · `docs/source-audit.md` · `docs/outline.md` · `docs/style-lock.md` ·
`docs/mobile-design.md` · `docs/qr-state-schema.md` · `docs/sync-protocol.md` · `docs/mobile-verification.md` · `docs/mechanism-continuity.md` ·
`docs/design-credits.md` · `docs/REPRODUCIBILITY.md` · `docs/verification.md` · `docs/handoff-state.md` ·
`docs/presentation-zh.md` · `docs/share-note.md` · `docs/voice-casting.md`

## Licence and credits

Code: MIT (`LICENSE`). Lesson content (text, captions, films, slides, figures): CC BY 4.0 (`LICENSE-CONTENT.md`).
Adapted from yongfu-li/eda-learning by Yongfu Li and contributors (CC BY 4.0, commit `003bcd4`); changes are listed in
`LICENSE-CONTENT.md` and `docs/source-audit.md`. QR encoder: qrcode-generator 2.0.4 by Kazuhiko Arase (MIT). Fonts
SIL OFL 1.1; Pyodide MPL-2.0; narration Qwen3-TTS and VoxCPM2 (Apache-2.0). The story film's music, "We Never
(Remix)" by Hi Noise / 秋成, is used with permission, credited, not covered by CC BY and not in the repository.
Third-party details: `THIRD_PARTY_NOTICES.md`, `NOTICE.md`.
