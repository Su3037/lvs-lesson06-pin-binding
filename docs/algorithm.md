# Algorithm · pin and name binding

## Contract

**Core.** Input: a design whose `binding` holds `devices` (D entries) and `nets` (B entries), both maps from layout
id to schematic name. Output: copies of both maps, their pairs sorted by key in code-point order, and both sizes.
Precondition: both maps are string → string. Postcondition: output maps equal the input maps, are new objects, and
the input is unchanged.

**Extension.** Input: the design and a binding. Output: issues, type checks, terminal records and a verdict, as in
`model-spec.md`. It never raises on an unknown id.

## Pseudocode (the same 13 lines as the lab stepper, `site/js/pseudo.js`)

```
1  bind ← design.binding               // supplied: layout id → schematic name
2  devices ← copy(bind.devices)        // as given: nothing inferred or checked
3  nets ← copy(bind.nets)
4  device_pairs ← sorted(devices.items())
5  net_pairs ← sorted(nets.items())    // stable display only
6  return devices, nets, both pair lists, counts
   ── extension ──
7  build four id sets once             // layout/schematic devices, nets
8  each k → v: k exists? v exists? v taken?
9  coverage: every layout id bound? every name hit?
10 each device pair (L, S): type(L) = type(S)?
11   pin in G, D, S: m ← nets.get(L.pin)   // none → unbound
12   m = S.pin ? match : mismatch
13 all clean → pass; only gaps → incomplete
```

## Worked trace: the source inverter with one wrong entry

Layout `X0` nmos (G net_a, D net_y, S net_vss), `X1` pmos (G net_a, D net_y, S net_vdd); schematic `mn1`, `mp1`
with nets a, y, vss, vdd. Table: devices `X0→mn1, X1→mp1`; nets `net_a→a, net_y→a, net_vss→vss, net_vdd→vdd`.

| Line | What happens |
|---|---|
| 2–3 | copies of 2 device entries and 4 net entries |
| 4–5 | device pairs (X0, mn1), (X1, mp1); net pairs net_a, net_vdd, net_vss, net_y (code-point order) |
| 6 | counts 2 and 4: the same numbers as the correct table |
| 8 | `net_y → a`: `a` already taken by `net_a` → `duplicate-net-target` |
| 9 | schematic `y` is hit by nobody → `untargeted-schematic-net` |
| 10 | nmos = nmos, pmos = pmos |
| 11–12 | X0.G a = a match; **X0.D a ≠ y mismatch**; X0.S match; X1.G match; **X1.D mismatch**; X1.S match |
| 13 | errors present → **fail** |

Changing the single entry to `net_y → y` clears all three findings: verdict pass. The lab's why-it-changed note says
exactly that, naming X0.D and X1.D.

## Correctness

- *Core.* Lines 2–3 build new maps with the same entries, so equality and non-aliasing hold; sorting is a permutation
  of the entries, so no pair is added or lost; the order depends only on the keys (unique in a map), so any insertion
  order gives the same list. Counts are the sizes of the copies.
- *Extension, issues.* Every key is tested against the layout set and every value against the schematic set, so an
  unknown id is always reported. A value is reported as duplicate exactly when an earlier key (code-point order)
  already used it, so each extra use of a target is reported once and the report is deterministic. Coverage walks
  each full id set once, so every gap is reported once.
- *Extension, terminals.* Each layout device either produces one record per pin label or one skip reason, so no
  terminal is silently dropped. `match` requires the mapped name to equal the schematic net on the same label.
- *Verdict.* `pass` holds iff there is no error and no gap; in that case every G/D/S terminal of every device is a
  match. The converse does not hold for real circuits (see the limits in `model-spec.md`).

## Complexity

| Part | Time | Space |
|---|---|---|
| Copy both maps | O(D + B) | O(D + B) |
| Sort the pairs (comparison sort) | O(D log D + B log B) string comparisons | O(D + B) |
| A deep copy of the whole design, if a caller makes one | O(S), S = size of the design | O(S) |
| Extension: build sets once, then hash lookups | expected O(S + D + B + T), T = terminals | O(S) |
| Extension written with a list search inside the net loop | O(B · N) | |

String comparisons cost up to the string length; with ids of bounded length the bounds above hold as stated.

## Edge cases covered by fixtures and tests

Empty binding (core returns two empty maps; extension: incomplete), partial table, unknown id, case difference,
reversed table (every entry unknown), two layout devices → one schematic device, swapped types, D/S swapped in the
layout, key order, the NAND2 with swapped inputs, and a NOR2 transfer task.
