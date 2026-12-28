"""LVS Lesson 06 · Pin and name binding · Python practice.

Fill in the three TODOs, then run:   python3 check.py
(python3 check.py --module reference/binding_reference.py shows the reference implementation's result.)

A design is a dict:
  design["schematic"] = {"ports": {...}, "devices": [{"id": "mn1", "type": "nmos", "pins": {"G": "a", "D": "y", "S": "vss"}}, ...]}
  design["layout"]    = {"devices": [{"id": "X0", "type": "nmos", "pins": {"G": "net_a", ...}}, ...], "nets": {"net_a": {...}, ...}}
  design["binding"]   = {"devices": {"X0": "mn1", ...}, "nets": {"net_a": "a", ...}}     # layout id -> schematic name

Names are case-sensitive. Pin labels G, D, S are fixed (no D/S swapping).
"""
from __future__ import annotations

PIN_ORDER = ("G", "D", "S")


class BindingInputError(ValueError):
    """The design has no usable binding table."""


def sorted_pairs(mapping):
    """(key, value) pairs ordered by key, then value (Python's str order is code-point order)."""
    return sorted(mapping.items())


# ---------------------------------------------------------------- 1. the core (same as the source course)

def pin_binding(design):
    """Copy the SUPPLIED binding tables. Return
        {"devices": {...}, "nets": {...}, "device_pairs": [[k, v], ...], "net_pairs": [[k, v], ...],
         "device_count": int, "net_count": int}
    Infer nothing and validate nothing. Raise BindingInputError if design["binding"] is missing or is not a dict
    of two string -> string dicts ("devices", "nets"; a missing one counts as empty).
    """
    # TODO: copy both maps (new dicts), build the sorted pairs as lists [key, value], count the entries.
    raise NotImplementedError


# ---------------------------------------------------------------- 2. extension: validate the table

def netlists(design):
    """Id sets, built once (given)."""
    lay = {d["id"]: d for d in design["layout"]["devices"]}
    sch = {d["id"]: d for d in design["schematic"]["devices"]}
    lnets = set(design["layout"].get("nets", {}))
    for d in lay.values():
        lnets.update(d["pins"].values())
    snets = set(design["schematic"].get("ports", {}))
    for d in sch.values():
        snets.update(d["pins"].values())
    return {"lay": lay, "sch": sch, "lnets": lnets, "snets": snets}


def validate_binding(design):
    """Return {"issues": [{"code": ..., "id": ...}, ...], "endpoints_ok": bool, "one_to_one": bool, "complete": bool}.

    For tag in ("device", "net"), with the matching map, layout id set and schematic name set:
      unknown-layout-<tag>      an entry's key is not a layout id                       (id = the key)
      unknown-schematic-<tag>   an entry's value is not a schematic name                (id = the key)
      duplicate-<tag>-target    an entry's value was already used by an earlier key     (id = the later key, keys in sorted order)
      unbound-layout-<tag>      a layout id has no entry                                (id = the layout id)
      untargeted-schematic-<tag> a schematic name is nobody's value                     (id = the name)
    endpoints_ok: no unknown-*; one_to_one: no duplicate-*; complete: no unbound-* and no untargeted-*.
    Build the sets ONCE (netlists above); do not rebuild a list inside the loop.
    """
    # TODO
    raise NotImplementedError


# ---------------------------------------------------------------- 3. extension: compare every terminal

def compare_pins(design):
    """Apply the net map to every layout terminal and compare it with the schematic terminal of the same label.

    Visit layout devices in sorted id order. For a device L:
      no device entry                 -> skipped {"device": L, "reason": "device-unbound"}
      target not a schematic device   -> skipped {"device": L, "reason": "unknown-target"}
      types differ                    -> skipped {"device": L, "reason": "type-mismatch"}
      otherwise, for each pin label (G, D, S first, then any other label sorted) of either device, a record
        {"device", "schematic", "pin", "layout_net", "mapped", "expected", "status"} where status is
        "pin-missing" (a side lacks the pin), "unbound" (the layout net has no entry; mapped None),
        "match" or "mismatch" (mapped = net map value).
    Return {"terminals": [...], "skipped": [...], "match": n, "mismatch": n, "unbound": n}.
    """
    # TODO
    raise NotImplementedError


if __name__ == "__main__":
    import json
    from pathlib import Path
    tiny = json.loads((Path(__file__).parent / "fixtures" / "cases.json").read_text())["designs"]["tiny"]
    print(pin_binding(tiny))
