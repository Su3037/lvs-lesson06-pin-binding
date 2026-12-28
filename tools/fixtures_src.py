"""Write fixtures/lvs-fixtures.json: every design the lesson uses (films, lab, Try it panel, slides, challenges,
Python). Each scene is an INPUT design in the source course's format: schematic (ports, devices with G/D/S pins),
extracted layout (shapes, annotated devices, nets) and a SUPPLIED binding table. Results are never stored here:
the page, films and tests recompute them with site/js/domain.js; the asserts below recompute them with the
independent Python reference (exercises/python/reference/binding_reference.py) and with hand-written expectations.

Source context: tiny_lvs.json of yongfu-li/eda-learning courses/learn_lvs/common at commit 003bcd4 (CC BY 4.0),
copied unchanged into fixtures/source-tiny_lvs.json and used here as the scene "tiny".
Run: python3 tools/fixtures_src.py
"""
import copy
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("bref", ROOT / "exercises/python/reference/binding_reference.py")
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)

SOURCE = json.loads((ROOT / "fixtures/source-tiny_lvs.json").read_text())


def T(zh, en):
    return {"zh": zh, "en": en}


def tiny(devices=None, nets=None, layout_pins=None):
    d = copy.deepcopy(SOURCE)
    if devices is not None:
        d["binding"]["devices"] = devices
    if nets is not None:
        d["binding"]["nets"] = nets
    for lid, pins in (layout_pins or {}).items():
        next(x for x in d["layout"]["devices"] if x["id"] == lid)["pins"] = pins
    return d


DEV = {"X0": "mn1", "X1": "mp1"}
NET = {"net_a": "a", "net_y": "y", "net_vss": "vss", "net_vdd": "vdd"}


def dev(i, t, g, dr, s):
    return {"id": i, "type": t, "pins": {"G": g, "D": dr, "S": s}}


# NAND2 (source-context example): series NMOS stack with an internal net, parallel PMOS pair.
NAND = {
    "schematic": {"ports": {"a": "input", "b": "input", "y": "output", "vdd": "power", "vss": "ground"},
                  "devices": [dev("mna", "nmos", "a", "y", "n1"), dev("mnb", "nmos", "b", "n1", "vss"),
                              dev("mpa", "pmos", "a", "y", "vdd"), dev("mpb", "pmos", "b", "y", "vdd")]},
    "layout": {"devices": [dev("X0", "nmos", "net_3", "net_1", "net_6"), dev("X1", "nmos", "net_4", "net_6", "net_2"),
                           dev("X2", "pmos", "net_3", "net_1", "net_5"), dev("X3", "pmos", "net_4", "net_1", "net_5")],
               "nets": {"net_1": {"port": "y"}, "net_2": {"port": "vss"}, "net_3": {"port": "a"}, "net_4": {"port": "b"},
                        "net_5": {"port": "vdd"}, "net_6": {}}},
    "binding": {"devices": {"X0": "mna", "X1": "mnb", "X2": "mpa", "X3": "mpb"},
                "nets": {"net_1": "y", "net_2": "vss", "net_3": "a", "net_4": "b", "net_5": "vdd", "net_6": "n1"}},
}
# NOR2 (transfer): parallel NMOS, series PMOS stack.
NOR = {
    "schematic": {"ports": {"a": "input", "b": "input", "y": "output", "vdd": "power", "vss": "ground"},
                  "devices": [dev("mna", "nmos", "a", "y", "vss"), dev("mnb", "nmos", "b", "y", "vss"),
                              dev("mpa", "pmos", "a", "p1", "vdd"), dev("mpb", "pmos", "b", "y", "p1")]},
    "layout": {"devices": [dev("M1", "pmos", "n12", "n10", "n11"), dev("M2", "pmos", "n13", "n14", "n10"),
                           dev("M3", "nmos", "n12", "n14", "n15"), dev("M4", "nmos", "n13", "n14", "n15")],
               "nets": {"n10": {}, "n11": {"port": "vdd"}, "n12": {"port": "a"}, "n13": {"port": "b"}, "n14": {"port": "y"}, "n15": {"port": "vss"}}},
    "binding": {"devices": {}, "nets": {}},
}
NOR_ANSWER = {"devices": {"M1": "mpa", "M2": "mpb", "M3": "mna", "M4": "mnb"},
              "nets": {"n10": "p1", "n11": "vdd", "n12": "a", "n13": "b", "n14": "y", "n15": "vss"}}


def nand(devices=None, nets=None):
    d = copy.deepcopy(NAND)
    if devices is not None:
        d["binding"]["devices"] = devices
    if nets is not None:
        d["binding"]["nets"] = nets
    return d


def S(title, design, note=None, **more):
    return {"title": title, "design": design, **({"note": note} if note else {}), **more}


SCENES = {
    "tiny": S(T("源课程的反相器：X0、X1 与四个网络", "The source inverter: X0, X1 and four nets"), tiny(),
              T("提供的绑定表完整且正确：2 个器件对、4 个网络对。", "The supplied table is complete and correct: 2 device pairs, 4 net pairs.")),
    "wrongNet": S(T("错绑一个网络：net_y → a", "One wrong net: net_y → a"), tiny(nets={**NET, "net_y": "a"}),
                  T("核心照样复制出 4 个网络对；检查在 X0.D 和 X1.D 发现不一致。", "The core still copies 4 net pairs; the check finds mismatches at X0.D and X1.D.")),
    "missingVdd": S(T("漏绑电源：没有 net_vdd", "Missing supply: no net_vdd"), tiny(nets={k: v for k, v in NET.items() if k != "net_vdd"}),
                    T("只有 3 个网络对：不完整，不是一个“更短的正确表”。", "Only 3 net pairs: incomplete, not a shorter correct table.")),
    "typeSwap": S(T("器件类型不符：X0 → mp1", "Type mismatch: X0 → mp1"), tiny(devices={"X0": "mp1", "X1": "mn1"}),
                  T("nmos 绑到 pmos：引脚比较被跳过。", "An nmos bound to a pmos: the pin comparison is skipped.")),
    "dupDevice": S(T("两个版图器件指向同一个：X0、X1 → mn1", "Two layout devices on one target: X0, X1 → mn1"), tiny(devices={"X0": "mn1", "X1": "mn1"}),
                   T("违反本例的一对一要求；mp1 没有被绑到。", "Breaks this fixture's one-to-one rule; mp1 is never targeted.")),
    "unknownId": S(T("目标名字不存在：net_vdd → vcc", "Target does not exist: net_vdd → vcc"), tiny(nets={**NET, "net_vdd": "vcc"}),
                   T("vcc 不在原理图里：给出验证错误，而不是查找异常。", "vcc is not in the schematic: a validation error, not a lookup exception.")),
    "caseSens": S(T("大小写不同：net_A ≠ net_a", "Case differs: net_A ≠ net_a"), tiny(nets={"net_A": "a", "net_y": "y", "net_vss": "vss", "net_vdd": "vdd"}),
                  T("标识符区分大小写：net_A 未知，net_a 未绑定。", "Identifiers are case-sensitive: net_A is unknown and net_a is unbound.")),
    "reversed": S(T("方向写反：schematic → layout", "Direction reversed: schematic → layout"),
                  tiny(devices={v: k for k, v in DEV.items()}, nets={v: k for k, v in NET.items()}),
                  T("查表方向是 layout_id → schematic_name；写反后每一项都是未知。", "Lookup goes layout_id → schematic_name; reversed, every entry is unknown.")),
    "swapIO": S(T("输入输出对调：net_a → y，net_y → a", "Input and output swapped: net_a → y, net_y → a"), tiny(nets={**NET, "net_a": "y", "net_y": "a"}),
                T("完整、一对一、类型都对，但 4 个端子不一致。", "Complete, one-to-one and type-correct, yet 4 terminals disagree.")),
    "empty": S(T("空表", "Empty tables"), tiny(devices={}, nets={}),
               T("空表就是空结果：0 个对，不会自动推断。", "Empty in, empty out: 0 pairs, nothing is inferred.")),
    "partial": S(T("进行中的草稿：只绑了 X0 和 net_a", "A draft in progress: only X0 and net_a"), tiny(devices={"X0": "mn1"}, nets={"net_a": "a"}),
                 T("部分绑定是学习过程中的中间状态，显示为“不完整”。", "A partial binding is an intermediate learning state, shown as incomplete.")),
    "keyOrder": S(T("同一张表，换个书写顺序", "The same table written in another order"),
                  tiny(devices={"X1": "mp1", "X0": "mn1"}, nets={"net_vdd": "vdd", "net_y": "y", "net_vss": "vss", "net_a": "a"}),
                  T("排序后的对和结论都与原表相同。", "The sorted pairs and the verdict are the same as for the original table.")),
    "dsSwap": S(T("提取时 D、S 标反：X0 的 D = net_vss", "Extraction swapped D and S: X0's D = net_vss"),
                tiny(layout_pins={"X0": {"G": "net_a", "D": "net_vss", "S": "net_y"}}),
                T("MOS 的 D、S 在电学上可互换，但本模型固定标签比较，会报 2 处不一致。", "MOS drain and source are interchangeable electrically, but this model compares fixed labels and reports 2 mismatches.")),
    "nand": S(T("更大的例子：二输入与非门 NAND2", "A larger example: a two-input NAND"), nand(),
              T("4 个器件、6 个网络（含内部节点 n1），12 个端子全部一致。", "4 devices, 6 nets (including the internal node n1), all 12 terminals agree.")),
    "nandSwap": S(T("NAND2：两个 PMOS 绑反", "NAND2: the two PMOS bound crosswise"), nand(devices={"X0": "mna", "X1": "mnb", "X2": "mpb", "X3": "mpa"}),
                  T("类型相同、表也完整，但两个栅极端子不一致。", "Types agree and the table is complete, but two gate terminals disagree.")),
    "nor": S(T("迁移：二输入或非门 NOR2（自己绑定）", "Transfer: a two-input NOR (bind it yourself)"), copy.deepcopy(NOR),
             T("从空表开始；版图器件名、网络名都与原理图无关。", "Start from empty tables; no layout name hints at the schematic name.")),
}

# ---------------------------------------------------------------- independent checks
P = R.pin_binding
C = R.bind_check

# The source example, by hand: 2 device pairs, 4 net pairs (sorted by key), six terminal checks all match.
r = P(SCENES["tiny"]["design"])
assert r["device_pairs"] == [["X0", "mn1"], ["X1", "mp1"]]
assert r["net_pairs"] == [["net_a", "a"], ["net_vdd", "vdd"], ["net_vss", "vss"], ["net_y", "y"]]
assert (r["device_count"], r["net_count"]) == (2, 4)
c = C(SCENES["tiny"]["design"])
assert c["verdict"] == "pass" and c["pins"]["match"] == 6
assert [(t["device"], t["pin"], t["layout_net"], t["mapped"], t["expected"]) for t in c["pins"]["terminals"]] == [
    ("X0", "G", "net_a", "a", "a"), ("X0", "D", "net_y", "y", "y"), ("X0", "S", "net_vss", "vss", "vss"),
    ("X1", "G", "net_a", "a", "a"), ("X1", "D", "net_y", "y", "y"), ("X1", "S", "net_vdd", "vdd", "vdd")]
# The source course's own probe agrees with the core (docs/evidence/lvs-source-probes.json).
probe = json.loads((ROOT / "docs/evidence/lvs-source-probes.json").read_text())
assert probe["cases"][0]["result"] == {**r, "device_pairs": [list(x) for x in r["device_pairs"]], "net_pairs": [list(x) for x in r["net_pairs"]]}

# wrong net: core count unchanged, mismatches exactly at both drains
assert P(SCENES["wrongNet"]["design"])["net_count"] == 4
c = C(SCENES["wrongNet"]["design"])
assert c["verdict"] == "fail" and [(t["device"], t["pin"]) for t in c["pins"]["terminals"] if t["status"] == "mismatch"] == [("X0", "D"), ("X1", "D")]
assert {i["code"] for i in c["validation"]["issues"]} == {"duplicate-net-target", "untargeted-schematic-net"}
# missing supply: incomplete, X1.S unbound, no hard error
c = C(SCENES["missingVdd"]["design"])
assert P(SCENES["missingVdd"]["design"])["net_count"] == 3 and c["verdict"] == "incomplete"
assert [(t["device"], t["pin"]) for t in c["pins"]["terminals"] if t["status"] == "unbound"] == [("X1", "S")]
# type mismatch: both pairs, comparison skipped
c = C(SCENES["typeSwap"]["design"])
assert c["verdict"] == "fail" and [t["ok"] for t in c["types"]] == [False, False] and len(c["pins"]["terminals"]) == 0
# duplicate device target
c = C(SCENES["dupDevice"]["design"])
assert {i["code"] for i in c["validation"]["issues"]} == {"duplicate-device-target", "untargeted-schematic-device"} and c["verdict"] == "fail"
# unknown target: validation error, no exception
c = C(SCENES["unknownId"]["design"])
assert ("unknown-schematic-net", "net_vdd") in {(i["code"], i["id"]) for i in c["validation"]["issues"]} and c["verdict"] == "fail"
# case-sensitive
c = C(SCENES["caseSens"]["design"])
codes = {(i["code"], i["id"]) for i in c["validation"]["issues"]}
assert ("unknown-layout-net", "net_A") in codes and ("unbound-layout-net", "net_a") in codes
# reversed direction: every entry unknown on both sides
c = C(SCENES["reversed"]["design"])
assert sum(i["code"].startswith("unknown-layout") for i in c["validation"]["issues"]) == 6
# swapped I/O: complete and one-to-one, four mismatches
c = C(SCENES["swapIO"]["design"])
assert c["validation"]["complete"] and c["validation"]["one_to_one"] and c["pins"]["mismatch"] == 4 and c["verdict"] == "fail"
# empty: zero pairs, incomplete (not pass, not inferred)
assert P(SCENES["empty"]["design"])["device_count"] == 0 and C(SCENES["empty"]["design"])["verdict"] == "incomplete"
assert C(SCENES["partial"]["design"])["verdict"] == "incomplete"
# key order: identical pairs and verdict
assert P(SCENES["keyOrder"]["design"])["net_pairs"] == P(SCENES["tiny"]["design"])["net_pairs"]
assert C(SCENES["keyOrder"]["design"]) == C(SCENES["tiny"]["design"])
# D/S swapped by extraction: fixed labels -> 2 mismatches (a model limitation, stated as such)
assert C(SCENES["dsSwap"]["design"])["pins"]["mismatch"] == 2
# NAND2: 12 terminals match; crossed PMOS -> 2 gate mismatches
c = C(SCENES["nand"]["design"])
assert c["verdict"] == "pass" and c["pins"]["match"] == 12
c = C(SCENES["nandSwap"]["design"])
assert c["pins"]["mismatch"] == 2 and {t["pin"] for t in c["pins"]["terminals"] if t["status"] == "mismatch"} == {"G"}
# NOR2 transfer: the intended answer passes; empty start is incomplete
assert C(SCENES["nor"]["design"], NOR_ANSWER)["verdict"] == "pass"
assert C(SCENES["nor"]["design"])["verdict"] == "incomplete"
# independent brute force for NOR2: the only full one-to-one, type-correct binding whose 12 terminals all match
import itertools
d = SCENES["nor"]["design"]
Ld = [x["id"] for x in d["layout"]["devices"]]
Sd = [x["id"] for x in d["schematic"]["devices"]]
N = R.netlists(d)
Ln, Sn = sorted(N["lnets"]), sorted(N["snets"])
sols = []
for pd in itertools.permutations(Sd):
    dm = dict(zip(Ld, pd))
    if any(N["lay"][k]["type"] != N["sch"][v]["type"] for k, v in dm.items()):
        continue
    for pn in itertools.permutations(Sn):
        b = {"devices": dm, "nets": dict(zip(Ln, pn))}
        if C(d, b)["verdict"] == "pass":
            sols.append(b)
assert sols == [NOR_ANSWER], sols

out = {"version": 1, "model": "lvs-pin-binding/1",
       "source": {"repo": "yongfu-li/eda-learning", "commit": "003bcd49e3794e6cfd2680181cdbd347d673ad07",
                  "path": "courses/learn_lvs/common/tiny_lvs.json", "licence": "CC BY 4.0"},
       "answers": {"nor": NOR_ANSWER},
       "scenes": SCENES}
(ROOT / "fixtures/lvs-fixtures.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
print(f"fixtures/lvs-fixtures.json: {len(SCENES)} scenes, all asserts passed")
