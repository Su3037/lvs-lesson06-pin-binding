# Popular science · Two drawings, one table

Caption transcript of the music-cut film (no narration). Times match site/data/films/story.clock.en.json.

## Two drawings

### One circuit, two drawings `s01` (00:00:00.000)

- A chip comes with two drawings.
- The schematic says what connects; the layout says where it is drawn.

### Do they agree? `s02` (00:00:10.750)

- Do the two drawings describe the same circuit?

## I · The table

### The names differ `s03` (00:00:17.410)

- The layout says X0 and net_a; the schematic says mn1 and a.
- Without matching names there is nothing to compare.
- First we need a table.

### Pin and name binding `s04` (00:00:32.030)


### Which device is which `s05` (00:00:40.600)

- The table points one way: layout → schematic.
- X0 → mn1, X1 → mp1.

### Nets too `s06` (00:00:49.060)

- Four nets, and neither supply may be left out.

## II · Check each pin

### Check each terminal `s07` (00:00:53.300)

- X0's gate is on net_a,
- the table says a;
- mn1's gate in the schematic is a too.

### Six terminals `s08` (00:01:03.150)

- Six terminals,
- all agree.

## III · A table cannot check itself

### One wrong name `s09` (00:01:08.200)

- But a table cannot check itself.
- Write a for net_y,
- and it still has four rows.

### Checking finds it `s10` (00:01:20.160)

- Check the terminals:
- both drains disagree.
- Four rows is not the same as correct.

## IV · Careful

### A missing row `s11` (00:01:37.190)

- Leave out a supply,
- and the table is incomplete.

### Names must match exactly `s12` (00:01:42.500)

- Names are case-sensitive: net_A is not net_a.
- Direction matters: look up from layout to schematic.
- And G, D, S are compared label by label.

### A larger circuit `s13` (00:01:59.270)

- A NAND2 gate: 12 terminals.
- Cross the two PMOS, and the gates disagree.

## V · Summary

### One table, two layers `s14` (00:02:14.160)

- Copy the table: infer nothing, check nothing;
- sort, only for a stable display;
- names exist, one-to-one, full coverage;
- types agree before pins are compared;
- G, D, S checked one by one;
- only all-clean is a pass.

### To the lab `s15` (00:02:50.600)

- Go to the lab and bind it yourself.
- Music: We Never (Remix) · Hi Noise / Qiucheng
