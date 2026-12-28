# Lab walkthrough · The binding lab

Narration transcript (matches the voice-over). Times match site/data/films/lab.clock.en.json.

## The lab

### Open the lab `w01` (00:00:00.000)

- This is the lab. On the left the extracted layout devices, in the middle the binding table, on the right the schematic.

### Choose an example `w02` (00:00:11.250)

- Choose an example at the top. We start from a half-finished draft, and the verdict is incomplete.

## Bind and check

### Pick a target `w03` (00:00:18.600)

- Each row picks its schematic target from a menu; no dragging is needed, which also works well on a phone.

### Step through `w04` (00:00:26.350)

- Press Step: copy and sort first, then validate each entry, then check every terminal, with the pseudocode line highlighted.

## Diagnose and fix

### Find the error `w05` (00:00:35.700)

- Switch to the wrong table: net_y is bound to a. X0.D and X1.D are marked as mismatches, with the lookup a against the expected y.

### Fix and recheck `w06` (00:00:46.750)

- Change net_y back to y: the explanation lists what changed, two terminals go from mismatch to match, and coverage is complete again.

### Snapshot and compare `w07` (00:00:57.600)

- Save a snapshot and edit again: the before-and-after comparison lists the changes in coverage, types and pins separately.

## Phone and Python

### Take it to a phone `w08` (00:01:07.350)

- The phone-lab QR code carries the current table, the selected terminal and the step, and the phone computes on its own.

### Online Python `w09` (00:01:15.800)

- Finally, online Python: the table and terminal records your functions return are checked independently, drawn, and compared with the reference.
