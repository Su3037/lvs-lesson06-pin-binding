"""The Python practice: the reference passes every case; the untouched starter passes none; the browser bundle is in
sync; typical wrong implementations (same dict returned, no sorting, unknown not reported, duplicates missed,
unbound treated as mismatch, D/S label swap) fail visibly."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PY = ROOT / "exercises/python"
REF = (PY / "reference/binding_reference.py").read_text()


def run(*args):
    return subprocess.run([sys.executable, "check.py", *args], cwd=PY, capture_output=True, text=True)


def test_reference_passes():
    r = run("--module", "reference/binding_reference.py")
    assert r.returncode == 0, r.stdout + r.stderr
    assert "All tests passed." in r.stdout


def test_starter_is_all_todo():
    r = run()
    assert r.returncode == 1
    assert "PASS" not in r.stdout
    assert r.stdout.count("TODO") == len(json.loads((PY / "fixtures/cases.json").read_text())["cases"])


def test_browser_bundle_matches_sources():
    data = json.loads((ROOT / "site/python-lab/exercise.json").read_text())
    assert data["starter"] == (PY / "binding_starter.py").read_text()
    assert data["reference"] == REF
    assert data["grader"] == (PY / "check.py").read_text()
    assert data["fixtures"] == json.loads((PY / "fixtures/cases.json").read_text())


def test_source_example_is_an_unchanged_copy():
    a = json.loads((PY / "fixtures/tiny_lvs.json").read_text())
    b = json.loads((ROOT / "tools/source-snapshot/tiny_lvs.json").read_text())
    assert a == b


def mutant(tmp_path, old, new):
    assert REF.count(old) == 1, old
    p = tmp_path / "mutant.py"
    p.write_text(REF.replace(old, new))
    r = run("--module", str(p))
    assert r.returncode == 1, r.stdout
    return r.stdout


def test_returning_the_input_dict_fails(tmp_path):
    out = mutant(tmp_path, '    devices = dict(t["devices"])\n', '    devices = t["devices"]\n')
    assert "FAIL  pin_binding" in out


def test_unsorted_pairs_fail(tmp_path):
    out = mutant(tmp_path, '"net_pairs": [list(p) for p in sorted_pairs(nets)],', '"net_pairs": [list(p) for p in nets.items()],')
    assert "FAIL  pin_binding" in out


def test_ignoring_unknown_ids_fails(tmp_path):
    out = mutant(tmp_path, '            if k not in N[lkey]:\n', '            if False:\n')
    assert "FAIL  validate_binding" in out


def test_missing_duplicate_check_fails(tmp_path):
    out = mutant(tmp_path, '            if v in used:\n', '            if False:\n')
    assert "FAIL  validate_binding" in out


def test_unbound_reported_as_mismatch_fails(tmp_path):
    out = mutant(tmp_path, '                rec["status"] = "unbound"\n', '                rec["status"] = "mismatch"\n')
    assert "FAIL  compare_pins" in out


def test_swapping_d_and_s_fails(tmp_path):
    out = mutant(tmp_path, 'ln, sn = L["pins"].get(pin), S["pins"].get(pin)',
                 'ln, sn = L["pins"].get(pin), S["pins"].get({"D": "S", "S": "D"}.get(pin, pin))')
    assert "FAIL  compare_pins" in out
