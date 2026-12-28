# Concise · Pin and name binding

Narration transcript (matches the voice-over). Times match site/data/films/concise.clock.en.json.

## The problem

### Opening `k01` (00:00:00.000)

- This lesson: pin and name binding in LVS.
- First what the source algorithm actually does, then what else it takes to check a binding table.

### Two netlists, two sets of names `k02` (00:00:11.000)

- LVS compares a layout with its schematic. The extracted layout has its own names: devices X0 and X1, nets net_a, net_y, net_vss and net_vdd.
- In the schematic the same things are called mn1 and mp1, and a, y, vss and vdd.
- To compare terminal by terminal, we first need to know what corresponds to what.

### Input and output `k03` (00:00:39.250)

- Input: a binding table that is already supplied, with a device map and a net map, pointing from layout id to schematic name.
- Output: copies of both maps, their pairs sorted by key, and two counts.
- It infers no correspondence, recognises no geometry, and proves no equivalence.

## Core: copy and sort

### Copy both maps `k04` (00:01:01.600)

- Step one, copy the device map: X0 → mn1, X1 → mp1.
- Step two, copy the net map: four entries, including both supplies, net_vss and net_vdd.

### Sort and count `k05` (00:01:18.100)

- Step three, sort by key. net_vdd comes before net_vss, because d comes before s.
- Sorting changes the display order only, never what an entry means.
- Result: 2 device pairs and 4 net pairs. That is everything the source algorithm does.

### A count is not evidence `k06` (00:01:39.250)

- Write a for net_y by mistake, and the core still returns 4 net pairs.
- So the count 4, by itself, says nothing about whether the table is right.

## Extension: validate and check

### Extension: validate the table `k07` (00:01:49.250)

- The teaching extension first builds four sets once: layout devices, schematic devices, layout nets and schematic nets.
- Then each entry: does the key exist? Does the value exist? Is the value already taken by another entry?
- Finally coverage: every layout id has an entry and every schematic name is hit.

### Check every terminal `k08` (00:02:11.400)

- Then every terminal. X0's gate is on net_a; the table gives a; mn1's gate in the schematic is a: a match.
- X0's drain net_y gives y and its source net_vss gives vss, both matching mn1.
- X1 the same three, including the supply net_vdd, which gives vdd. Six terminals, all matching.

### The execution table `k09` (00:02:39.550)

- Here is the full execution table: one row per terminal, with the layout net, the lookup result and the schematic expectation.
- Device types are compared first: nmos with nmos, pmos with pmos, and only then the pins.

## Wrong tables

### One wrong name `k10` (00:02:56.350)

- Back to the wrong table, net_y → a. Validation reports first: a is taken twice, and y is never hit.
- The terminal check finds mismatches at X0.D and X1.D: the table gives a, the schematic expects y.

### Gaps, types, duplicates `k11` (00:03:13.950)

- Leave out net_vdd: X1's source finds nothing, it is unbound, and the verdict is incomplete, not a pass.
- Bind X0 to mp1: an nmos against a pmos, the types differ, and that pair's pins are skipped.
- Point both layout devices at mn1: that breaks this example's one-to-one rule.

## Why it works

### Pseudocode `k12` (00:03:36.800)

- Pseudocode lines one to six are the core: read, copy, sort, return.
- Lines seven to nine build the sets, check each entry and check coverage.
- Lines ten to twelve compare the types and every pin, and line thirteen gives the verdict.

### Why it can be trusted `k13` (00:03:55.450)

- Each terminal is compared exactly once; unknown names, duplicates, gaps and type errors are reported separately and never hide each other.
- A pass only says that, in this model, the table makes every terminal's names agree. It is not a full LVS equivalence proof.

### Complexity `k14` (00:04:14.950)

- The core copy is O(D + B), the sort O(D log D + B log B); the source code also deep-copies the whole design, O(S).
- The extension builds its sets once, O(S); each lookup is then expected O(1), so all entries and terminals cost O(D + B + T).
- Drawing, logging and animation are not part of the algorithm's complexity.

## Summary

### Summary `k15` (00:04:42.800)

- The core only copies and sorts a table that already exists; it never notices a wrong name and never fills a gap.
- To trust the table, validate names, coverage and types, then check every terminal. Try it yourself in the lab.
