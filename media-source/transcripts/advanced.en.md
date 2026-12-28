# Advanced · Boundaries, counterexamples, limits

Caption transcript of the silent film. Times match site/data/films/advanced.clock.en.json.

## Conventions

### Direction and case `a01` (00:00:00.000)

- Lookup goes layout id → schematic name. Reversed, all 6 entries are unknown.
- Identifiers are case-sensitive: net_A is an unknown name, and net_a becomes unbound.
- Unknown is an error (a name that does not exist); unbound is a gap (an existing name with no entry).

### What sorting means `a02` (00:00:23.356)

- The same table written in another order: the sorted pairs and the verdict are identical.
- Order is by Unicode code point: net_vdd < net_vss < net_y.
- Sorting is only for a stable display; electrical meaning does not depend on order.

## Counterexamples

### Complete ≠ correct `a03` (00:00:41.156)

- net_a → y, net_y → a: the table is complete, one-to-one and type-correct.
- Yet the terminal check finds 4 mismatches: both gates and both drains.
- Coverage and one-to-one are necessary, not a substitute for comparing every terminal.

### The price of fixed labels `a04` (00:01:00.022)

- Extraction labels X0's D and S the other way: D = net_vss, S = net_y.
- A MOS drain and source are usually interchangeable electrically, but this model compares fixed labels: 2 mismatches.
- That is a limit of the model, not a circuit error; a real LVS declares swappable pins.

## A larger example

### NAND2: 12 terminals `a05` (00:01:22.444)

- A larger example: 4 devices and 6 nets, where n1 is the internal node between the two NMOS.
- The layout net names net_1 … net_6 have nothing to do with the schematic names: only the table connects them.
- All 12 terminals match; an independent Python implementation confirms it.

### Devices crossed `a06` (00:01:44.089)

- Cross the two PMOS: X2 → mpb, X3 → mpa. The types agree and the table is complete.
- Drains and sources are all on y and vdd, so nothing shows there; only the two gates disagree.
- The device map and the net map must both be right for every terminal to agree.

## Source code and limits

### Source code audit `a07` (00:02:05.067)

- The source pin_binding deep-copies the whole design, then copies both maps: O(S + D + B) plus the sort.
- Downstream, match_devices raises a KeyError on an unknown id; this lesson reports a validation error instead.
- The source lvs_compare's matched_net_count counts every bound net that exists: it reports 4 even for the wrong table.

### Empty tables and drafts `a08` (00:02:31.711)

- Empty tables: 0 device pairs and 0 net pairs. No table is inferred.
- A draft with only X0 and net_a: an intermediate state, verdict incomplete, never shown as a pass.
- Gaps alone give incomplete; a single error makes the verdict fail.

### What a full LVS adds `a09` (00:02:53.689)

- Extracting devices and nets from polygons: this lesson's layout is already annotated, not extracted.
- Finding the correspondence automatically: graph matching, symmetry, merging parallel devices, hierarchy.
- Net aliases, global case rules, swappable pins: each needs a separately declared model.
