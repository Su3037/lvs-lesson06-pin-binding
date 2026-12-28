# Content licence

Code (`site/js`, `scripts`, `tools`, `tests`, `exercises/python/*.py`) is under the MIT licence in `LICENSE`.

The lesson content written for this project (captions and transcripts, page text, slides, challenge and quiz
text, the rendered films, figures) is licensed under
[Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/),
© 2026 Su3037.

Exceptions and attribution:

- Fonts in `site/fonts/` are under the SIL Open Font License 1.1 (texts beside them).
- The music in `site/media/story.{zh,en}.mp4` is “We Never (Remix)（若如初见）” by Hi Noise / 秋成, used with the
  author's permission. It is credited, is not covered by CC BY 4.0, and the recording is not in this repository.
- The narration in `media-source/voice/` and in the narrated films is synthesised with Qwen3-TTS (zh) and VoxCPM2
  (en), both Apache-2.0; the narration text is this project's CC BY 4.0 content.
- **Adapted material.** The module structure, the pin/name binding operation and the `tiny_lvs` example (an
  inverter: layout X0, X1 and net_a, net_y, net_vss, net_vdd; schematic mn1, mp1 and a, y, vss, vdd) come from the
  open course
  [yongfu-li/eda-learning](https://github.com/yongfu-li/eda-learning/tree/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_lvs/module02-03-pin-binding)
  by Yongfu Li and contributors, licensed under CC BY 4.0, pinned at commit `003bcd4`. `fixtures/source-tiny_lvs.json`,
  `exercises/python/fixtures/tiny_lvs.json` and `tools/source-snapshot/*` (used only by comparison tests) are
  unchanged copies under CC BY 4.0. Changes made here: an explicit statement of the core contract (copy, sort, count),
  a validation and terminal-comparison extension kept separate from the core, fifteen new example designs (wrong,
  missing, reversed, case-sensitive, duplicate, swapped tables, a NAND2, a NOR2 transfer task), source-comparison
  notes, and all new text, films, slides and code. See `docs/source-audit.md`.
- The QR encoder `site/vendor/qrcode-generator/qrcode.mjs` is qrcode-generator 2.0.4 by Kazuhiko Arase (MIT, licence
  beside it). "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
