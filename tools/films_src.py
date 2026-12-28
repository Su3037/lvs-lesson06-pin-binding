"""Source of content/films/*.json (kept as Python for readable bilingual lines). Run: python3 tools/films_src.py

LVS Lesson 06 · pin / name binding. Four films:
  story     popular-science film cut to the author's music (cue times are the track's phrase starts)
  concise   narrated core algorithm: the contract, copy and sort (the source-compatible core), why a count is not
            evidence, the validation extension, all six terminal checks, the execution table, wrong / missing /
            type / duplicate cases, pseudocode, correctness, complexity
  advanced  silent reading film over the original score: direction, case and unknown vs unbound, sort order,
            complete-but-wrong, fixed pin labels, a larger NAND2 example, crossed devices, the source code audit,
            empty and partial tables, what a full LVS adds
  lab       narrated walkthrough of the real page (recorded screenshots)
Every number spoken or shown is recomputed by site/js/domain.js when the frame is drawn; tests/films.test.mjs
checks that the numbers written in these lines agree with the model.
"""
import json
import re
from pathlib import Path


def _speak(s, lang):
    """Spoken form: read ids naturally (net_a -> net a), arrows as words, big-O as words."""
    s = s.replace("→", " 对应 " if lang == "zh" else " to ")
    s = re.sub(r"O\(([^)]*)\)", lambda m: ("O " if lang == "zh" else "order ") + m.group(1).replace("+", " 加 " if lang == "zh" else " plus ").replace("log", " log "), s)
    s = s.replace("_", " ").replace("≠", " 不等于 " if lang == "zh" else " is not ").replace("×", " 乘 " if lang == "zh" else " times ")
    s = s.replace("·", "，" if lang == "zh" else ",")
    return re.sub(r"\s+", " ", s).strip()


def L(zh, en, hold=None, sz=None, se=None):
    d = {"zh": zh, "en": en}
    if hold is not None:
        d["hold"] = hold
    a, b = sz or _speak(zh, "zh"), se or _speak(en, "en")
    if a != zh:
        d["speak_zh"] = a
    if b != en:
        d["speak_en"] = b
    return d


def C(id, scene, chapter, layout, tzh, ten, lines, at=None):
    d = {"id": id, "scene": scene, "chapter": chapter, "layout": layout, "title": {"zh": tzh, "en": ten}, "lines": lines}
    if at is not None:
        d["at"] = at
    return d


story = {"id": "story", "kind": "music", "music": "wenever",
 "title": {"zh": "科普 · 两份图纸，一张对照表", "en": "Popular science · Two drawings, one table"},
 "chapters": {"00": {"zh": "两份图纸", "en": "Two drawings"}, "01": {"zh": "一 · 对照表", "en": "I · The table"}, "02": {"zh": "二 · 逐个核对", "en": "II · Check each pin"},
              "03": {"zh": "三 · 表不会自查", "en": "III · A table cannot check itself"}, "04": {"zh": "四 · 小心", "en": "IV · Careful"}, "05": {"zh": "五 · 小结", "en": "V · Summary"}},
 "cues": [
  C("s01", "two_story", "00", "wide", "同一个电路，两份图纸", "One circuit, two drawings", [L("一块芯片，有两份图纸。", "A chip comes with two drawings.", 3.5), L("原理图说“接什么”，版图说“画在哪”。", "The schematic says what connects; the layout says where it is drawn.", 4)], 0.0),
  C("s02", "same_story", "00", "wide", "它们一致吗？", "Do they agree?", [L("两份图纸，说的是同一个电路吗？", "Do the two drawings describe the same circuit?", 4.5)], 10.75),
  C("s03", "names_story", "01", "board", "名字对不上", "The names differ", [L("版图里叫 X0、net_a；原理图里叫 mn1、a。", "The layout says X0 and net_a; the schematic says mn1 and a.", 4.5), L("名字对不上，就没法逐个比较。", "Without matching names there is nothing to compare.", 3.5), L("先要一张对照表。", "First we need a table.", 3)], 17.41),
  C("s04", "title_story", "01", "title", "引脚与名字绑定", "Pin and name binding", [L("", "", 6.0)], 32.03),
  C("s05", "devmap_story", "01", "board", "器件怎么对应", "Which device is which", [L("对照表的方向：版图 → 原理图。", "The table points one way: layout → schematic.", 3.5), L("X0 → mn1，X1 → mp1。", "X0 → mn1, X1 → mp1.", 3.5)], 40.6),
  C("s06", "netmap_story", "01", "board", "网络也要对应", "Nets too", [L("四个网络，电源也不能漏。", "Four nets, and neither supply may be left out.", 3.5)], 49.06),
  C("s07", "check_story", "02", "board", "逐个端子核对", "Check each terminal", [L("X0 的栅极接 net_a，", "X0's gate is on net_a,", 2.8), L("查表得 a；", "the table says a;", 2.6), L("原理图里 mn1 的栅极也是 a。", "mn1's gate in the schematic is a too.", 3)], 53.3),
  C("s08", "allok_story", "02", "board", "六个端子", "Six terminals", [L("六个端子，", "Six terminals,", 2), L("全部一致。", "all agree.", 2)], 63.15),
  C("s09", "wrong_story", "03", "board", "写错一个名字", "One wrong name", [L("可是，表不会检查自己。", "But a table cannot check itself.", 3.2), L("把 net_y 写成 a，", "Write a for net_y,", 2.8), L("表里照样是四行。", "and it still has four rows.", 3)], 68.2),
  C("s10", "found_story", "03", "board", "核对才发现", "Checking finds it", [L("一核对端子：", "Check the terminals:", 2.4), L("两个漏极都对不上。", "both drains disagree.", 3), L("四行，不等于正确。", "Four rows is not the same as correct.", 3.5)], 80.16),
  C("s11", "missing_story", "04", "board", "漏了一行", "A missing row", [L("漏掉电源，", "Leave out a supply,", 2.2), L("那叫不完整。", "and the table is incomplete.", 2.6)], 97.19),
  C("s12", "careful_story", "04", "board", "名字要一字不差", "Names must match exactly", [L("名字区分大小写：net_A 不是 net_a。", "Names are case-sensitive: net_A is not net_a.", 4), L("方向不能反：从版图查到原理图。", "Direction matters: look up from layout to schematic.", 4), L("而 G、D、S 要按标签一一比较。", "And G, D, S are compared label by label.", 4)], 102.5),
  C("s13", "nand_story", "04", "board", "大一点的电路", "A larger circuit", [L("与非门 NAND2：12 个端子。", "A NAND2 gate: 12 terminals.", 3.5), L("两个 PMOS 绑反，栅极就对不上。", "Cross the two PMOS, and the gates disagree.", 4)], 119.27),
  C("s14", "chip_story", "05", "wide", "一张表，两层工作", "One table, two layers", [L("复制表：不推断，不验证；", "Copy the table: infer nothing, check nothing;", 3.5), L("排序，只为显示稳定；", "sort, only for a stable display;", 3.2), L("名字存在、一对一、覆盖完整；", "names exist, one-to-one, full coverage;", 3.5), L("类型一致，才比引脚；", "types agree before pins are compared;", 3.2), L("G、D、S 逐个核对；", "G, D, S checked one by one;", 3.2), L("全部干净，才算通过。", "only all-clean is a pass.", 3.5)], 134.16),
  C("s15", "end_story", "05", "title", "去实验台", "To the lab", [L("去实验台，自己绑一绑。", "Go to the lab and bind it yourself.", 3.5), L("音乐：We Never (Remix)（若如初见）· Hi Noise / 秋成", "Music: We Never (Remix) · Hi Noise / Qiucheng", 4)], 170.6),
 ]}

concise = {"id": "concise", "kind": "voice",
 "title": {"zh": "精讲 · 引脚与名字绑定", "en": "Concise · Pin and name binding"},
 "chapters": {"01": {"zh": "问题", "en": "The problem"}, "02": {"zh": "核心：复制与排序", "en": "Core: copy and sort"}, "03": {"zh": "扩展：验证与核对", "en": "Extension: validate and check"},
              "04": {"zh": "错例", "en": "Wrong tables"}, "05": {"zh": "为什么对", "en": "Why it works"}, "06": {"zh": "小结", "en": "Summary"}},
 "cues": [
  C("k01", "title", "01", "title", "开场", "Opening", [
    L("这一讲：LVS 里的引脚与名字绑定。", "This lesson: pin and name binding in LVS.", 2.5),
    L("我们先看源算法到底做了什么，再看要检查一张绑定表，还需要哪几步。", "First what the source algorithm actually does, then what else it takes to check a binding table.", 3)]),
  C("k02", "problem", "01", "board", "两份网表，两套名字", "Two netlists, two sets of names", [
    L("LVS 比较版图和原理图。提取后的版图有自己的名字：器件 X0、X1，网络 net_a、net_y、net_vss、net_vdd。", "LVS compares a layout with its schematic. The extracted layout has its own names: devices X0 and X1, nets net_a, net_y, net_vss and net_vdd.", 3),
    L("原理图里，同样的东西叫 mn1、mp1，以及 a、y、vss、vdd。", "In the schematic the same things are called mn1 and mp1, and a, y, vss and vdd.", 3),
    L("要逐个端子比较，先得知道谁对应谁。", "To compare terminal by terminal, we first need to know what corresponds to what.", 2.5)]),
  C("k03", "contract", "01", "board", "输入与输出", "Input and output", [
    L("输入：一张已经提供的绑定表，包含器件映射和网络映射，方向是版图 id 到原理图名。", "Input: a binding table that is already supplied, with a device map and a net map, pointing from layout id to schematic name.", 3),
    L("输出：两个映射的副本，按键排序的对，以及两个计数。", "Output: copies of both maps, their pairs sorted by key, and two counts.", 3),
    L("它不推断对应关系，不识别几何，也不证明两个电路等价。", "It infers no correspondence, recognises no geometry, and proves no equivalence.", 3)]),
  C("k04", "copy", "02", "board", "复制两张表", "Copy both maps", [
    L("第一步，复制器件表：X0 → mn1，X1 → mp1。", "Step one, copy the device map: X0 → mn1, X1 → mp1.", 3),
    L("第二步，复制网络表：四项，包括两个电源 net_vss 和 net_vdd。", "Step two, copy the net map: four entries, including both supplies, net_vss and net_vdd.", 3)]),
  C("k05", "sort", "02", "board", "排序与计数", "Sort and count", [
    L("第三步，按键排序。net_vdd 排在 net_vss 前面，因为 d 在 s 之前。", "Step three, sort by key. net_vdd comes before net_vss, because d comes before s.", 3),
    L("排序只改变显示顺序，不改变任何一项的含义。", "Sorting changes the display order only, never what an entry means.", 2.5),
    L("结果：2 个器件对，4 个网络对。这就是源算法的全部工作。", "Result: 2 device pairs and 4 net pairs. That is everything the source algorithm does.", 3)]),
  C("k06", "corewrong", "02", "board", "计数不是证据", "A count is not evidence", [
    L("把 net_y 错写成 a，核心照样返回 4 个网络对。", "Write a for net_y by mistake, and the core still returns 4 net pairs.", 3),
    L("所以 4 这个计数，本身不能说明表是对的。", "So the count 4, by itself, says nothing about whether the table is right.", 3)]),
  C("k07", "validate", "03", "board", "扩展：验证这张表", "Extension: validate the table", [
    L("教学扩展：先一次性建好四个集合，版图器件、原理图器件、版图网络、原理图网络。", "The teaching extension first builds four sets once: layout devices, schematic devices, layout nets and schematic nets.", 3),
    L("再检查每一项：键存在吗？值存在吗？值有没有被别的项占用？", "Then each entry: does the key exist? Does the value exist? Is the value already taken by another entry?", 3),
    L("最后看覆盖：每个版图 id 都有一项，每个原理图名都被指到。", "Finally coverage: every layout id has an entry and every schematic name is hit.", 3)]),
  C("k08", "terminals", "03", "board", "逐个端子核对", "Check every terminal", [
    L("然后逐个端子核对。X0 的栅极接 net_a，查表得 a；原理图里 mn1 的栅极也是 a：一致。", "Then every terminal. X0's gate is on net_a; the table gives a; mn1's gate in the schematic is a: a match.", 3),
    L("X0 的漏极 net_y 得 y，源极 net_vss 得 vss，都和 mn1 一致。", "X0's drain net_y gives y and its source net_vss gives vss, both matching mn1.", 3),
    L("X1 同样三项，包括电源 net_vdd 得 vdd。六个端子，全部一致。", "X1 the same three, including the supply net_vdd, which gives vdd. Six terminals, all matching.", 3)]),
  C("k09", "table", "03", "board", "执行表", "The execution table", [
    L("这是完整的执行表：每行一个端子，写着版图网络、查表结果和原理图期望。", "Here is the full execution table: one row per terminal, with the layout net, the lookup result and the schematic expectation.", 3),
    L("器件对的类型先比较：nmos 对 nmos，pmos 对 pmos，然后才比较引脚。", "Device types are compared first: nmos with nmos, pmos with pmos, and only then the pins.", 3)]),
  C("k10", "wrong", "04", "board", "错一个名字", "One wrong name", [
    L("回到错例 net_y → a。验证先报出：a 被两项占用，y 没有被指到。", "Back to the wrong table, net_y → a. Validation reports first: a is taken twice, and y is never hit.", 3),
    L("端子核对在 X0.D 和 X1.D 发现不一致：查表得 a，原理图要的是 y。", "The terminal check finds mismatches at X0.D and X1.D: the table gives a, the schematic expects y.", 3)]),
  C("k11", "cases", "04", "board", "缺项、类型、重复", "Gaps, types, duplicates", [
    L("漏掉 net_vdd：X1 的源极查不到，记为未绑定，结论是不完整，不是通过。", "Leave out net_vdd: X1's source finds nothing, it is unbound, and the verdict is incomplete, not a pass.", 3),
    L("X0 绑到 mp1：nmos 对 pmos，类型不符，这一对的引脚比较被跳过。", "Bind X0 to mp1: an nmos against a pmos, the types differ, and that pair's pins are skipped.", 3),
    L("两个版图器件都指向 mn1：违反本例的一对一要求。", "Point both layout devices at mn1: that breaks this example's one-to-one rule.", 3)]),
  C("k12", "pseudo", "05", "board", "伪代码", "Pseudocode", [
    L("伪代码第一到六行是核心：读表、复制、排序、返回。", "Pseudocode lines one to six are the core: read, copy, sort, return.", 3),
    L("第七到九行建集合、查每一项、看覆盖。", "Lines seven to nine build the sets, check each entry and check coverage.", 3),
    L("第十到十二行比较类型和每个引脚，第十三行给出结论。", "Lines ten to twelve compare the types and every pin, and line thirteen gives the verdict.", 3)]),
  C("k13", "proof", "05", "board", "为什么可信", "Why it can be trusted", [
    L("每个端子只比较一次；未知、重复、缺项和类型错误，各自独立报告，不会互相掩盖。", "Each terminal is compared exactly once; unknown names, duplicates, gaps and type errors are reported separately and never hide each other.", 3),
    L("通过只说明：在这个模型下，这张表让每个端子的名字都对上。它不是完整的 LVS 等价证明。", "A pass only says that, in this model, the table makes every terminal's names agree. It is not a full LVS equivalence proof.", 3)]),
  C("k14", "complexity", "05", "board", "复杂度", "Complexity", [
    L("核心复制是 O(D + B)，排序 O(D log D + B log B)；源代码还会深拷贝整个设计，O(S)。", "The core copy is O(D + B), the sort O(D log D + B log B); the source code also deep-copies the whole design, O(S).", 3),
    L("扩展只建一次集合，O(S)；之后每次查询期望 O(1)，所有项和端子合计 O(D + B + T)。", "The extension builds its sets once, O(S); each lookup is then expected O(1), so all entries and terminals cost O(D + B + T).", 3),
    L("画图、日志和动画，不算进算法的复杂度。", "Drawing, logging and animation are not part of the algorithm's complexity.", 2.5)]),
  C("k15", "takeaway", "06", "board", "小结", "Summary", [
    L("核心只复制和排序一张已有的表；它不会发现错名，也不会补全漏项。", "The core only copies and sorts a table that already exists; it never notices a wrong name and never fills a gap.", 3),
    L("要相信这张表，就要验证名字、覆盖和类型，再逐个端子核对。去实验台亲手试一试。", "To trust the table, validate names, coverage and types, then check every terminal. Try it yourself in the lab.", 3)]),
 ]}

advanced = {"id": "advanced", "kind": "reading",
 "title": {"zh": "进阶 · 边界、反例与局限", "en": "Advanced · Boundaries, counterexamples, limits"},
 "chapters": {"01": {"zh": "约定", "en": "Conventions"}, "02": {"zh": "反例", "en": "Counterexamples"}, "03": {"zh": "更大的例子", "en": "A larger example"}, "04": {"zh": "源代码与局限", "en": "Source code and limits"}},
 "cues": [
  C("a01", "direction", "01", "board", "方向与大小写", "Direction and case", [
    L("查表方向是 版图 id → 原理图名。写反后，6 项全部是“未知”。", "Lookup goes layout id → schematic name. Reversed, all 6 entries are unknown."),
    L("标识符区分大小写：net_A 是未知名字，而 net_a 变成了未绑定。", "Identifiers are case-sensitive: net_A is an unknown name, and net_a becomes unbound."),
    L("未知是错误（写了不存在的名字）；未绑定是缺项（存在的名字没有项）。", "Unknown is an error (a name that does not exist); unbound is a gap (an existing name with no entry).")]),
  C("a02", "order", "01", "board", "排序的含义", "What sorting means", [
    L("同一张表换个书写顺序：排序后的对与结论完全相同。", "The same table written in another order: the sorted pairs and the verdict are identical."),
    L("顺序按 Unicode 码点：net_vdd < net_vss < net_y。", "Order is by Unicode code point: net_vdd < net_vss < net_y."),
    L("排序只为稳定显示；电学含义不随顺序改变。", "Sorting is only for a stable display; electrical meaning does not depend on order.")]),
  C("a03", "swap", "02", "board", "完整 ≠ 正确", "Complete ≠ correct", [
    L("net_a → y，net_y → a：表完整、一对一、类型也都对。", "net_a → y, net_y → a: the table is complete, one-to-one and type-correct."),
    L("可端子核对发现 4 处不一致：两个栅极、两个漏极。", "Yet the terminal check finds 4 mismatches: both gates and both drains."),
    L("覆盖和一对一只是必要条件，不能代替逐个端子的比较。", "Coverage and one-to-one are necessary, not a substitute for comparing every terminal.")]),
  C("a04", "dsswap", "02", "board", "标签固定的代价", "The price of fixed labels", [
    L("提取时把 X0 的 D、S 标反：D = net_vss，S = net_y。", "Extraction labels X0's D and S the other way: D = net_vss, S = net_y."),
    L("MOS 的漏极和源极在电学上通常可以互换，但本模型按固定标签比较：报 2 处不一致。", "A MOS drain and source are usually interchangeable electrically, but this model compares fixed labels: 2 mismatches."),
    L("这是模型的局限，不是电路错误；真实 LVS 会声明可交换的引脚。", "That is a limit of the model, not a circuit error; a real LVS declares swappable pins.")]),
  C("a05", "nand", "03", "board", "NAND2：12 个端子", "NAND2: 12 terminals", [
    L("更大的例子：4 个器件，6 个网络，其中 n1 是两个 NMOS 之间的内部节点。", "A larger example: 4 devices and 6 nets, where n1 is the internal node between the two NMOS."),
    L("版图网络名 net_1 … net_6 与原理图名毫无关系：只能靠表。", "The layout net names net_1 … net_6 have nothing to do with the schematic names: only the table connects them."),
    L("12 个端子全部一致；这个结果由独立的 Python 实现复核。", "All 12 terminals match; an independent Python implementation confirms it.")]),
  C("a06", "nandswap", "03", "board", "器件绑反", "Devices crossed", [
    L("把两个 PMOS 绑反：X2 → mpb，X3 → mpa。类型相同，表也完整。", "Cross the two PMOS: X2 → mpb, X3 → mpa. The types agree and the table is complete."),
    L("漏极、源极都接 y 和 vdd，看不出问题；只有两个栅极不一致。", "Drains and sources are all on y and vdd, so nothing shows there; only the two gates disagree."),
    L("器件映射和网络映射必须一起正确，端子比较才会全部一致。", "The device map and the net map must both be right for every terminal to agree.")]),
  C("a07", "audit", "04", "board", "源代码审计", "Source code audit", [
    L("源 pin_binding 先深拷贝整个设计，再复制两张表：成本 O(S + D + B)，外加排序。", "The source pin_binding deep-copies the whole design, then copies both maps: O(S + D + B) plus the sort."),
    L("下游的 match_devices 遇到未知 id 会直接抛出 KeyError；本课改为报告验证错误。", "Downstream, match_devices raises a KeyError on an unknown id; this lesson reports a validation error instead."),
    L("源 lvs_compare 的 matched_net_count 把表里所有存在的网络都算上：错表也报 4。", "The source lvs_compare's matched_net_count counts every bound net that exists: it reports 4 even for the wrong table.")]),
  C("a08", "edges", "04", "board", "空表与草稿", "Empty tables and drafts", [
    L("空表：0 个器件对、0 个网络对。不会自动推断出一张表。", "Empty tables: 0 device pairs and 0 net pairs. No table is inferred."),
    L("只绑了 X0 和 net_a 的草稿：中间状态，结论是“不完整”，绝不显示通过。", "A draft with only X0 and net_a: an intermediate state, verdict incomplete, never shown as a pass."),
    L("缺项只给“不完整”；只要有一项错误，结论就是“失败”。", "Gaps alone give incomplete; a single error makes the verdict fail.")]),
  C("a09", "limits", "04", "board", "完整 LVS 还要做什么", "What a full LVS adds", [
    L("从多边形提取器件和网络：本课的版图已经标注好，不是提取。", "Extracting devices and nets from polygons: this lesson's layout is already annotated, not extracted."),
    L("自动寻找对应关系：图匹配、对称性、并联器件合并、层次结构。", "Finding the correspondence automatically: graph matching, symmetry, merging parallel devices, hierarchy."),
    L("网络别名、全局大小写规则、可交换引脚：都需要另外声明的模型。", "Net aliases, global case rules, swappable pins: each needs a separately declared model.")]),
 ]}


def W(id, ch, tzh, ten, zh, en, hold, sz=None, se=None):
    return {"id": id, "chapter": ch, "title": {"zh": tzh, "en": ten}, "lines": [L(zh, en, hold, sz, se)], "scene": "walk"}


lab = {"id": "lab", "kind": "voice",
 "title": {"zh": "实验演示 · 绑定实验台", "en": "Lab walkthrough · The binding lab"},
 "chapters": {"01": {"zh": "实验台", "en": "The lab"}, "02": {"zh": "绑定与核对", "en": "Bind and check"}, "03": {"zh": "诊断与修复", "en": "Diagnose and fix"}, "04": {"zh": "手机与 Python", "en": "Phone and Python"}},
 "cues": [
  W("w01", "01", "打开实验台", "Open the lab", "这是实验台。左边是提取后的版图器件，中间是绑定表，右边是原理图。", "This is the lab. On the left the extracted layout devices, in the middle the binding table, on the right the schematic.", 3),
  W("w02", "01", "选例子", "Choose an example", "上面选例子。我们从一张只绑了一半的草稿开始，结论是“不完整”。", "Choose an example at the top. We start from a half-finished draft, and the verdict is incomplete.", 3),
  W("w03", "02", "选目标", "Pick a target", "每一行用下拉框选原理图里的目标，不用拖线，手机上也一样好用。", "Each row picks its schematic target from a menu; no dragging is needed, which also works well on a phone.", 3),
  W("w04", "02", "单步核对", "Step through", "按“单步”：先复制和排序，再验证每一项，然后逐个端子核对，伪代码同步高亮。", "Press Step: copy and sort first, then validate each entry, then check every terminal, with the pseudocode line highlighted.", 3.5),
  W("w05", "03", "发现错误", "Find the error", "换成错例：net_y 绑到了 a。X0.D 和 X1.D 标成不一致，下面写明查表得 a、原理图要 y。", "Switch to the wrong table: net_y is bound to a. X0.D and X1.D are marked as mismatches, with the lookup a against the expected y.", 3.5),
  W("w06", "03", "修复并重查", "Fix and recheck", "把 net_y 改回 y：说明栏列出变化，两个端子从不一致变成一致，覆盖也恢复完整。", "Change net_y back to y: the explanation lists what changed, two terminals go from mismatch to match, and coverage is complete again.", 3.5),
  W("w07", "03", "快照对比", "Snapshot and compare", "存一个快照再修改，前后对比会分别列出覆盖、类型和引脚的变化。", "Save a snapshot and edit again: the before-and-after comparison lists the changes in coverage, types and pins separately.", 3.5),
  W("w08", "04", "带到手机上", "Take it to a phone", "“手机实验台”二维码会带上当前的表、选中的端子和步数，手机上独立计算。", "The phone-lab QR code carries the current table, the selected terminal and the step, and the phone computes on its own.", 3.5),
  W("w09", "04", "在线 Python", "Online Python", "最后是在线 Python：你的函数返回的表和端子记录会被独立检查、画出来，并和参考比较。", "Finally, online Python: the table and terminal records your functions return are checked independently, drawn, and compared with the reference.", 4),
 ]}

out = Path(__file__).resolve().parents[1] / "content" / "films"
out.mkdir(parents=True, exist_ok=True)
for f in (story, concise, advanced, lab):
    (out / f"{f['id']}.json").write_text(json.dumps(f, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("wrote", [f["id"] for f in (story, concise, advanced, lab)])
