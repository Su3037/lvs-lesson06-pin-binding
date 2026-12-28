"""Reference solution: LVS pin / name binding (LVS Lesson 06 · module02-03-pin-binding).

Written independently of the lesson's JavaScript model (site/js/domain.js); the two are compared by
tests/crosslang.test.mjs on every lesson fixture and on hundreds of seeded random designs.

Two layers, kept apart on purpose (docs/model-spec.md):

1. pin_binding(design)              the source-compatible CORE. It reads the binding table that is already
                                    supplied in design["binding"], copies the device map and the net map, and
                                    returns both, their (key, value) pairs in sorted order and their sizes.
                                    It infers nothing, validates nothing and proves nothing.

2. validate_binding / check_types / compare_pins / bind_check
                                    a TEACHING EXTENSION: validate a supplied binding against the two netlists
                                    (endpoints exist, one-to-one, full coverage), check device types, then apply
                                    the net map to every layout terminal and compare it with the schematic
                                    terminal of the same pin label (G, D, S fixed; no D/S swapping).

Identifiers are case-sensitive strings. A map is directional: layout id -> schematic name.
"unknown" = an entry names an id that does not exist; "unbound" = an existing id has no entry.
"""
from __future__ import annotations

PIN_ORDER = ("G", "D", "S")


class BindingInputError(ValueError):
    """The design has no usable binding table (the core cannot run)."""


def _cp_key(s):
    # Python compares str by code point already; spelled out so the JS port can match it exactly.
    return [ord(ch) for ch in s]


def sorted_pairs(mapping):
    """(key, value) pairs ordered by key, then value, by Unicode code point."""
    return sorted(mapping.items(), key=lambda kv: (_cp_key(kv[0]), _cp_key(kv[1])))


def _table(design):
    if not isinstance(design, dict) or not isinstance(design.get("binding"), dict):
        raise BindingInputError("design has no 'binding' table")
    b = design["binding"]
    out = {}
    for part in ("devices", "nets"):
        m = b.get(part, {})
        if not isinstance(m, dict):
            raise BindingInputError(f"binding.{part} must be a mapping")
        for k, v in m.items():
            if not isinstance(k, str) or not isinstance(v, str):
                raise BindingInputError(f"binding.{part} entries must be string -> string")
        out[part] = m
    return out


# ---------------------------------------------------------------- core (source-compatible)

def pin_binding(design):
    """Copy the supplied device and net maps; sorted pairs and counts. O(D + B) copy, O(D log D + B log B) sort."""
    t = _table(design)
    devices = dict(t["devices"])
    nets = dict(t["nets"])
    return {
        "devices": devices,
        "nets": nets,
        "device_pairs": [list(p) for p in sorted_pairs(devices)],
        "net_pairs": [list(p) for p in sorted_pairs(nets)],
        "device_count": len(devices),
        "net_count": len(nets),
    }


# ---------------------------------------------------------------- extension

def netlists(design):
    """Id sets and lookups, built ONCE: O(S) over the declared devices, pins and nets."""
    lay = {d["id"]: d for d in design["layout"]["devices"]}
    sch = {d["id"]: d for d in design["schematic"]["devices"]}
    lnets = set(design["layout"].get("nets", {}).keys())
    for d in lay.values():
        lnets.update(d["pins"].values())
    snets = set(design["schematic"].get("ports", {}).keys())
    for d in sch.values():
        snets.update(d["pins"].values())
    return {"lay": lay, "sch": sch, "lnets": lnets, "snets": snets}


def validate_binding(design, binding=None):
    """Endpoint existence, one-to-one targets and coverage of a supplied binding. Returns issues; never raises on ids."""
    if binding is None:
        binding = _table(design)
    N = netlists(design)
    issues = []
    for part, lkey, skey, tag in (("devices", "lay", "sch", "device"), ("nets", "lnets", "snets", "net")):
        m = binding.get(part, {})
        used = {}
        for k in sorted(m, key=_cp_key):
            v = m[k]
            if k not in N[lkey]:
                issues.append({"code": f"unknown-layout-{tag}", "id": k, "target": v})
            if v not in N[skey]:
                issues.append({"code": f"unknown-schematic-{tag}", "id": k, "target": v})
            if v in used:
                issues.append({"code": f"duplicate-{tag}-target", "id": k, "target": v, "other": used[v]})
            else:
                used[v] = k
        for k in sorted(N[lkey], key=_cp_key):
            if k not in m:
                issues.append({"code": f"unbound-layout-{tag}", "id": k})
        hit = set(m.values())
        for s in sorted(N[skey], key=_cp_key):
            if s not in hit:
                issues.append({"code": f"untargeted-schematic-{tag}", "id": s})
    codes = {i["code"] for i in issues}
    errors = [i for i in issues if not i["code"].startswith(("unbound", "untargeted"))]
    return {
        "issues": issues,
        "endpoints_ok": not any(c.startswith("unknown") for c in codes),
        "one_to_one": not any(c.startswith("duplicate") for c in codes),
        "complete": not any(c.startswith(("unbound", "untargeted")) for c in codes),
        "error_count": len(errors),
    }


def check_types(design, binding=None):
    """Downstream check: each bound device pair with known endpoints must have the same type."""
    if binding is None:
        binding = _table(design)
    N = netlists(design)
    out = []
    for lid in sorted(binding.get("devices", {}), key=_cp_key):
        sid = binding["devices"][lid]
        if lid in N["lay"] and sid in N["sch"]:
            lt, st = N["lay"][lid]["type"], N["sch"][sid]["type"]
            out.append({"layout": lid, "schematic": sid, "layout_type": lt, "schematic_type": st, "ok": lt == st})
    return out


def _pins(a, b):
    names = set(a) | set(b)
    return [p for p in PIN_ORDER if p in names] + sorted(names - set(PIN_ORDER), key=_cp_key)


def compare_pins(design, binding=None):
    """Apply the net map to every layout terminal and compare with the schematic terminal of the same label."""
    if binding is None:
        binding = _table(design)
    N = netlists(design)
    nets = binding.get("nets", {})
    terminals, skipped = [], []
    for lid in sorted(N["lay"], key=_cp_key):
        L = N["lay"][lid]
        sid = binding.get("devices", {}).get(lid)
        if sid is None:
            skipped.append({"device": lid, "reason": "device-unbound"})
            continue
        if sid not in N["sch"]:
            skipped.append({"device": lid, "schematic": sid, "reason": "unknown-target"})
            continue
        S = N["sch"][sid]
        if L["type"] != S["type"]:
            skipped.append({"device": lid, "schematic": sid, "reason": "type-mismatch"})
            continue
        for pin in _pins(L["pins"], S["pins"]):
            ln, sn = L["pins"].get(pin), S["pins"].get(pin)
            rec = {"device": lid, "schematic": sid, "pin": pin, "layout_net": ln, "mapped": None, "expected": sn}
            if ln is None or sn is None:
                rec["status"] = "pin-missing"
            elif ln not in nets:
                rec["status"] = "unbound"
            else:
                rec["mapped"] = nets[ln]
                rec["status"] = "match" if nets[ln] == sn else "mismatch"
            terminals.append(rec)
    return {"terminals": terminals, "skipped": skipped,
            "match": sum(r["status"] == "match" for r in terminals),
            "mismatch": sum(r["status"] == "mismatch" for r in terminals),
            "unbound": sum(r["status"] == "unbound" for r in terminals)}


def bind_check(design, binding=None):
    """The extension's verdict. 'pass' needs every check clean; missing entries alone give 'incomplete'."""
    if binding is None:
        binding = _table(design)
    v = validate_binding(design, binding)
    ty = check_types(design, binding)
    cp = compare_pins(design, binding)
    bad_types = sum(not t["ok"] for t in ty)
    hard = v["error_count"] + bad_types + cp["mismatch"] + sum(r["status"] == "pin-missing" for r in cp["terminals"])
    soft = (not v["complete"]) or cp["unbound"] > 0 or any(s["reason"] == "device-unbound" for s in cp["skipped"])
    verdict = "fail" if hard else "incomplete" if soft else "pass"
    return {"verdict": verdict, "validation": v, "types": ty, "pins": cp}


if __name__ == "__main__":
    import json
    import sys
    from pathlib import Path
    p = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "fixtures" / "tiny_lvs.json"
    d = json.loads(p.read_text())
    print(json.dumps(pin_binding(d), indent=1))
    print(json.dumps(bind_check(d), indent=1))
