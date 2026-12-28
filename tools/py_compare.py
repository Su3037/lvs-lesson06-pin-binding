"""Helper for tests/crosslang.test.mjs and tests/legacy.test.mjs: read designs (JSON on stdin), print the Python
reference results and the source course's results (tools/source-snapshot) for each."""
import json, sys, copy
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "exercises/python/reference"))
sys.path.insert(0, str(ROOT / "tools/source-snapshot"))
import binding_reference as R  # noqa: E402
import solvers as S  # noqa: E402


def safe(fn, d):
    try:
        return fn(copy.deepcopy(d))
    except KeyError as e:
        return {"error": f"KeyError: {e}"}


out = []
for d in json.load(sys.stdin):
    c = R.bind_check(d)
    out.append({
        "core": R.pin_binding(d), "verdict": c["verdict"],
        "issues": sorted([i["code"], i["id"]] for i in c["validation"]["issues"]),
        "terminals": [[t["device"], t["pin"], t["status"], t["mapped"]] for t in c["pins"]["terminals"]],
        "skipped": [[s["device"], s["reason"]] for s in c["pins"]["skipped"]],
        "source_core": S.pin_binding(copy.deepcopy(d)),
        "source_compare": safe(S.lvs_compare, d), "source_match": safe(S.match_devices, d),
    })
print(json.dumps(out))
