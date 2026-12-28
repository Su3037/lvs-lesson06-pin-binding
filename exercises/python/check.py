"""Checker for the LVS Lesson 06 Python practice (pin and name binding).

  python3 check.py                                          # checks binding_starter.py
  python3 check.py --module reference/binding_reference.py  # checks the reference

Exit code 0 only when every case passes. Expected values in fixtures/cases.json come from the reference and are
recomputed independently by the lesson's JavaScript model (tests/crosslang.test.mjs).
Returned structures are checked for shape here before they are compared, so a wrong type gets a clear message.
"""
from __future__ import annotations

import argparse
import copy
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def load(path: Path):
    spec = importlib.util.spec_from_file_location("learner_binding", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _core_shape(r):
    if not isinstance(r, dict):
        return "pin_binding must return a dict"
    for k in ("devices", "nets", "device_pairs", "net_pairs", "device_count", "net_count"):
        if k not in r:
            return f"pin_binding result has no '{k}'"
    return None


def run_case(mod, case, data):
    fn, exp = case["fn"], case.get("expect")
    design = copy.deepcopy(data["designs"][case["scene"]])
    before = copy.deepcopy(design)
    try:
        if case.get("raises"):
            try:
                getattr(mod, fn)(design)
            except NotImplementedError:
                raise
            except (ValueError, TypeError, KeyError) as e:
                return True, f"{type(e).__name__} raised as expected"
            except Exception as e:  # noqa: BLE001
                return False, f"expected a ValueError (BindingInputError), got {type(e).__name__}: {e}"
            return False, "expected an error for an unusable binding table, nothing was raised"
        if fn == "pin_binding":
            r = mod.pin_binding(design)
            bad = _core_shape(r)
            if bad:
                return False, bad
            got = {k: r[k] for k in ("devices", "nets", "device_count", "net_count")}
            got["device_pairs"] = [list(p) for p in r["device_pairs"]]
            got["net_pairs"] = [list(p) for p in r["net_pairs"]]
            if r["devices"] is design["binding"].get("devices") or r["nets"] is design["binding"].get("nets"):
                return False, "return copies of the maps, not the input dicts themselves"
        elif fn == "validate_binding":
            r = mod.validate_binding(design)
            if not isinstance(r, dict) or not isinstance(r.get("issues"), list):
                return False, 'validate_binding must return {"issues": [...], ...}'
            got = {"issues": sorted([i.get("code"), i.get("id")] for i in r["issues"]),
                   "endpoints_ok": r.get("endpoints_ok"), "one_to_one": r.get("one_to_one"), "complete": r.get("complete")}
        elif fn == "compare_pins":
            r = mod.compare_pins(design)
            if not isinstance(r, dict) or not isinstance(r.get("terminals"), list) or not isinstance(r.get("skipped"), list):
                return False, 'compare_pins must return {"terminals": [...], "skipped": [...], ...}'
            got = {"terminals": [[t.get("device"), t.get("pin"), t.get("status"), t.get("mapped")] for t in r["terminals"]],
                   "skipped": [[s.get("device"), s.get("reason")] for s in r["skipped"]],
                   "match": r.get("match"), "mismatch": r.get("mismatch"), "unbound": r.get("unbound")}
        else:
            return False, f"unknown function {fn}"
        if design != before:
            return False, "the input design was modified; leave it unchanged"
        if got == exp:
            return True, "ok"
        diff = [k for k in exp if got.get(k) != exp[k]]
        return False, f"differs in {', '.join(diff)}: got {json.dumps({k: got.get(k) for k in diff})[:300]}, expected {json.dumps({k: exp[k] for k in diff})[:300]}"
    except NotImplementedError:
        return False, "not implemented yet"
    except Exception as e:  # noqa: BLE001
        return False, f"{type(e).__name__}: {e}"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--module", default=str(HERE / "binding_starter.py"))
    args = ap.parse_args(argv)
    mod = load(Path(args.module))
    data = json.loads((HERE / "fixtures/cases.json").read_text(encoding="utf-8"))
    ok_all = True
    for case in data["cases"]:
        ok, info = run_case(mod, case, data)
        ok_all &= ok
        tag = "PASS" if ok else ("TODO" if info == "not implemented yet" else "FAIL")
        print(f"{tag}  {case['name']}" + ("" if ok else f"  ({info})"))
    print("All tests passed." if ok_all else "Some tests did not pass.")
    return 0 if ok_all else 1


if __name__ == "__main__":
    sys.exit(main())
