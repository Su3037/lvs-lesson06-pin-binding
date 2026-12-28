# Style lock · LVS Lesson 06

Baseline: **Su3037/layout-compaction-lesson07-2d** (the author's previous lesson). The page shell, CSS core, player,
checkpoint, challenge and Python-lab components were carried over; the lesson content, the drawing code, the lab and
the Try it model were replaced (`mechanism-continuity.md`).

## Retained tokens, measured on the rendered pages (`docs/style-lock/tokens.json`, zh, 1440 / 1024 / 390 px)

| Token / component | Baseline | This lesson |
|---|---|---|
| Paper background | `rgb(244, 240, 231)` | same at all three widths |
| Dark film / lab sections | `rgb(13, 32, 37)` | same at all three widths |
| Headings | "Newsreader Han" (Newsreader + Noto Serif SC) | same |
| Body | "Noto Sans SC" | same |
| Code / numbers | "JetBrains Mono" | same |
| Ten sections in the same order | yes | same ids, measured at every width |
| Top bar, module nav, hero with fact box, `03.N` lesson parts with TOC, dark film block with Try it panel, dark lab, challenge cards, Python lab | yes | same components |
| Films 1920×1080, dark frame, brand line, chapter title, film type, bilingual captions | yes | same scene shell (`site/js/scene.js`, `site/css/film.css`) |

## Screenshot comparisons

Left: baseline (local checkout served with `scripts/serve.mjs`), right: this lesson; sections hero, lesson, films,
lab, Python; zh. Made by `BASELINE=<checkout> node scripts/style-lock.mjs && python3 tools/style_compare.py`.

- [1440 px](style-lock/compare-1440.jpg)
- [1024 px](style-lock/compare-1024.jpg)
- [390 px (phone)](style-lock/compare-390.jpg)

## Justified exceptions

- **Fonts re-subset** (`scripts/subset_fonts.py`) for the new text; families and weights unchanged.
- **Lab layout**: binding needs the two netlists and the table in one picture, a verdict strip, row editors and a
  terminal table, so the lab is a two-column grid with the verdict strip on top; on phones it becomes four tabs.
- **Verdict strip** (four separate verdicts plus the overall one) is new; it uses the existing teal / gold / rose
  palette and every colour is paired with a word and a symbol (✓, ?, ✗).
- **View switch and QR cards** are new controls in the existing button and card styles.
