"""Build exercises/python/fixtures/cases.json from the lesson fixtures and the Python reference.
tests/crosslang.test.mjs recomputes every expectation with site/js/domain.js, so the two models must agree."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "exercises/python/reference"))
import binding_reference as R  # noqa: E402

fx = json.loads((ROOT / "fixtures/lvs-fixtures.json").read_text())["scenes"]
SCENES = ["tiny", "wrongNet", "missingVdd", "typeSwap", "dupDevice", "unknownId", "caseSens", "reversed", "swapIO", "empty", "partial", "keyOrder", "dsSwap", "nand", "nandSwap"]
designs = {s: fx[s]["design"] for s in SCENES}
cases = []
for s in SCENES:
    d = designs[s]
    cases.append({"name": f"pin_binding · {s}", "fn": "pin_binding", "scene": s, "expect": R.pin_binding(d)})
for s in ["tiny", "wrongNet", "missingVdd", "dupDevice", "unknownId", "caseSens", "reversed", "empty", "keyOrder"]:
    v = R.validate_binding(designs[s])
    cases.append({"name": f"validate_binding · {s}", "fn": "validate_binding", "scene": s,
                  "expect": {"issues": sorted([i["code"], i["id"]] for i in v["issues"]), "endpoints_ok": v["endpoints_ok"], "one_to_one": v["one_to_one"], "complete": v["complete"]}})
for s in ["tiny", "wrongNet", "missingVdd", "typeSwap", "dupDevice", "swapIO", "partial", "dsSwap", "nand", "nandSwap", "empty"]:
    c = R.compare_pins(designs[s])
    cases.append({"name": f"compare_pins · {s}", "fn": "compare_pins", "scene": s,
                  "expect": {"terminals": [[r["device"], r["pin"], r["status"], r["mapped"]] for r in c["terminals"]], "skipped": [[x["device"], x["reason"]] for x in c["skipped"]],
                             "match": c["match"], "mismatch": c["mismatch"], "unbound": c["unbound"]}})
designs["nobinding"] = {k: v for k, v in designs["tiny"].items() if k != "binding"}
cases.append({"name": "pin_binding · no binding table raises", "fn": "pin_binding", "scene": "nobinding", "raises": True})
designs["badtype"] = {**designs["tiny"], "binding": {"devices": {"X0": 1}, "nets": {}}}
cases.append({"name": "pin_binding · non-string entry raises", "fn": "pin_binding", "scene": "badtype", "raises": True})
out = {"version": 1, "designs": designs, "cases": cases, "viz": ["tiny", "wrongNet", "missingVdd", "nandSwap"]}
dst = ROOT / "exercises/python/fixtures/cases.json"
dst.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
print(f"{len(cases)} cases -> {dst.relative_to(ROOT)}")
