# Source audit · module02-03-pin-binding

Source: [yongfu-li/eda-learning @ `003bcd49e3794e6cfd2680181cdbd347d673ad07`](https://github.com/yongfu-li/eda-learning/tree/003bcd49e3794e6cfd2680181cdbd347d673ad07/courses/learn_lvs/module02-03-pin-binding)
(CC BY 4.0). Files read: `courses/learn_lvs/common/solvers.py` (`pin_binding`, `match_devices`, `lvs_compare`,
`lvs_engine`), `common/lvsutil.py`, `common/tiny_lvs.json`, and the module's README. Unchanged copies of the three
files are in `tools/source-snapshot/` for the comparison tests; they are not shipped on the site and not used for
grading. The lesson's comparison views (`legacyCompare`, `legacyMatchDevices` in `site/js/domain.js`) are independent
rewrites checked against those files on every fixture and on seeded random designs (`tests/legacy.test.mjs`). The
probe outputs of the source `pin_binding` are in `docs/evidence/lvs-source-probes.json`.

The notes below describe how two teaching implementations differ so that a learner is not confused by them. They
are not criticisms of the source course.

## 1. What the source `pin_binding` does

```python
d = clone(data or load_toy())      # deep copy of the whole design: O(S)
bind = d["binding"]
return {"devices": dict(bind["devices"]), "nets": dict(bind["nets"]),
        "device_pairs": sorted(bind["devices"].items()), "net_pairs": sorted(bind["nets"].items()),
        "device_count": len(bind["devices"]), "net_count": len(bind["nets"])}
```

It reads a table that is already supplied, copies it, sorts the pairs and counts them. It does not find a binding,
check that its ids exist, check one-to-one, or prove anything. The probes confirm it: a wrong target, a duplicate
target, a missing supply entry, an unknown device and an empty table all return normally with the expected copies and
counts. This lesson's core (`pinBinding`) gives identical output on all of them, except that it copies only the two
maps (O(D + B)) instead of deep-copying the whole design (O(S)); the result is the same.

## 2. Where the source notices problems

Problems are found downstream, by `match_devices` and `lvs_compare`:

| Situation | Source behaviour | This lesson's extension |
|---|---|---|
| A binding names an id that does not exist (`unknownId`, `reversed`) | `lay[lid]` / `sch[sid]` raises `KeyError` | `unknown-layout-*` / `unknown-schematic-*` issues, verdict fail |
| A layout net has no entry | `bind_net.get(ln)` is `None` → reported as `net_mismatch` with `mapped: None` | the terminal is `unbound`; verdict incomplete (a gap, not a wrong name) |
| Both maps empty | nothing to compare, `ok: True` | every id is unbound, verdict incomplete |
| Two layout devices bound to one schematic device | never reported as a duplicate; it shows only as a type or pin mismatch, if there is one | `duplicate-device-target`, verdict fail |
| Wrong net target (`net_y → a`) | 2 net mismatches, `matched_net_count` 4, `ok: False` | duplicate + untargeted issues and 2 mismatched terminals, fail |

`matched_net_count` also counts every bound net whose two ends exist, so a wrong table can still score 4 (the tiny
example's correct value). The lesson therefore never presents a count as correctness, and shows four separate
verdicts.

## 3. Pin order

The source iterates `sorted(set(L["pins"]) | set(S["pins"]))`, which gives D, G, S. This lesson lists G, D, S (the
usual reading order for a MOS symbol), then any other labels in code-point order. Statuses per terminal are the same;
only the listing order differs. Both compare fixed labels; neither swaps D and S.

## 4. Conventions this lesson adds and says out loud

- Identifiers are case-sensitive; maps are directional (layout → schematic).
- "Unknown" (an entry names something that does not exist) is an error; "unbound" (an existing id has no entry) is a gap.
- Sorting uses Unicode code points, so `X10` comes before `X2` and `Z` before `a`.
- A pass is a consistency check of a supplied table in this simplified model, not an LVS equivalence proof. Real
  tools find the correspondence themselves by graph matching on types and connectivity (Ebeling, "GeminiII", ICCAD
  1988); the advanced film mentions this without presenting it as the source's algorithm.

## Licences

Source material: CC BY 4.0, attribution in `LICENSE-CONTENT.md`, `THIRD_PARTY_NOTICES.md` and on the page
(section 10). This repository: code MIT, content CC BY 4.0. The story film's music is a licensed track and is not in
the repository.
