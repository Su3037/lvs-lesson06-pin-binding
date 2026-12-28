# Outline · LVS Lesson 06

**Audience:** anyone learning physical verification who knows what a MOS transistor and a netlist are.
**One sentence:** a binding table says which layout device and net is which schematic device and net; the core only
copies, sorts and counts it, and checking it terminal by terminal is a separate step.

## Page (ten sections, deep links `#algo #lab #challenges #python`)

1. Goals: six outcomes, the problem in one picture.
2. Films: four films, zh and en, QR A to continue on a phone.
3. Lesson (`#algo`), twelve parts: why binding, terms (geometry, symbol, table, terminal, unbound, verdicts), the
   contract, a worked example, the algorithm and trace, why it can be trusted, complexity, traps (wrong net, swapped
   I/O, swapped types, D/S), edge cases (eight cards), the NAND2, the source audit, limits.
4. Slides: 12 pages with notes; PDF and PPTX.
5. Lab (`#lab`): 16 examples, editing, stepping, terminals, issues, why-it-changed, snapshots, QR B.
6. Challenges (`#challenges`): c1 predict the counts, c2 repair a wrong net, c3 fill a gap, c4 reversed table, c5
   construct a counterexample that keeps the counts, c6 D/S convention, c7 repair the NAND, c8 build a NOR table.
7. Quiz: 8 questions.
8. Python (`#python`): `pin_binding`, `validate_binding`, `compare_pins`; 37 cases; the learner's terminals drawn.
9. Common mistakes: 8.
10. Reproduce and sources.

## Films

| Film | Clock | Chapters |
|---|---|---|
| Story (科普) | cut to the music, 15 cues | one circuit, two drawings → names differ → binding → terminals → one wrong name → a missing row → exact names → a larger circuit → two layers → to the lab |
| Concise (精讲) | narrated, 15 chapters | two netlists → input and output → copy → sort and count → a count is not evidence → validate → terminals → trace → one wrong name → gaps, types, duplicates → pseudocode → correctness → complexity → summary |
| Advanced (进阶) | reading film, 9 chapters | direction and case → sorting → complete ≠ correct → fixed labels → NAND2 → crossed devices → source audit → empty tables → what full LVS adds |
| Lab walkthrough | narrated, 9 steps recorded from the real page | open → choose → pick → step → find → fix → snapshot → phone → Python |

Checkpoints: story 2, concise 3, advanced 3, lab 2 (`site/js/tryit.js`).
