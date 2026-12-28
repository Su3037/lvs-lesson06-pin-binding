"""Source of content/slides.json (12 slides, zh + en, with speaker notes)."""
import json
from pathlib import Path
S = []
def s(zh, en, fig=None, code=None):
    d = {"zh": {"title": zh[0], "bullets": zh[1], "notes": zh[2]}, "en": {"title": en[0], "bullets": en[1], "notes": en[2]}}
    if fig: d["fig"] = fig
    if code: d["code"] = code
    S.append(d)
s(("引脚与名字绑定", ["LVS 第 6 课 · learn_lvs · module02-03", "核心：复制、排序、计数一张给定的表", "扩展：验证这张表，并逐个比较端子", "Su3037 · 代码 MIT · 内容 CC BY 4.0"], "这一课讲 LVS 里的名字绑定：先讲清源课程的 pin_binding 真正做的事，再讲怎样检查一张绑定表。"),
  ("Pin and Name Binding", ["LVS Lesson 6 · learn_lvs · module02-03", "Core: copy, sort and count a supplied table", "Extension: validate the table and compare every terminal", "Su3037 · code MIT · content CC BY 4.0"], "This lesson is about name binding in LVS: first what the source course's pin_binding really does, then how to check a binding table."),
  fig={"scene": "tiny", "view": "symbol"})
s(("两份网表，两套名字", ["版图提取器：X0、X1；net_a、net_y、net_vss、net_vdd", "原理图：mn1、mp1；a、y、vss、vdd", "名字不同，不能直接比较连接", "需要一张对照表：绑定"], "提取后的版图和原理图描述同一个反相器，但名字完全不同。要比较连接，先要知道谁对应谁。"),
  ("Two netlists, two sets of names", ["Layout extractor: X0, X1; net_a, net_y, net_vss, net_vdd", "Schematic: mn1, mp1; a, y, vss, vdd", "Different names: connections cannot be compared directly", "We need a correspondence table: the binding"], "The extracted layout and the schematic describe the same inverter with completely different names. To compare connections we first need to know what corresponds to what."),
  fig={"scene": "tiny", "view": "geometry"})
s(("契约：核心做什么", ["输入：已经给定的 binding.devices、binding.nets", "键是版图 id，值是原理图名（有方向）", "输出：两张表的副本、排序后的对、两个计数", "不推断、不验证、不证明等价"], "这是源课程 pin_binding 的全部契约。它只读表。表缺失时报错，其余情况一律正常返回。"),
  ("The contract: what the core does", ["Input: the supplied binding.devices and binding.nets", "Keys are layout ids, values schematic names (directional)", "Output: copies of both maps, sorted pairs, two counts", "It infers, validates and proves nothing"], "This is the whole contract of the source pin_binding. It only reads the table. A missing table raises; everything else returns normally."),
  fig={"scene": "tiny", "view": "table"})
s(("一个完整的例子", ["复制 2 + 4 项，按码位排序：net_vdd < net_vss < net_y", "扩展：每个端子改名后比较", "X0.G：net_a → a，mn1.G = a：一致", "6 个端子全部一致：通过"], "核心返回 2 和 4。扩展把每个版图端子的网络查表改名，再和原理图同一端子比较。"),
  ("A complete example", ["Copy 2 + 4 entries, sort by code point: net_vdd < net_vss < net_y", "Extension: rename each terminal and compare", "X0.G: net_a → a, mn1.G = a: match", "All 6 terminals match: pass"], "The core returns 2 and 4. The extension renames the net of every layout terminal through the table and compares it with the same schematic terminal."),
  fig={"scene": "tiny", "view": "check", "sel": "X0.G"})
s(("伪代码", ["第 1–6 行：核心", "第 7–9 行：建集合、逐项检查、覆盖", "第 10–12 行：类型、逐个端子", "第 13 行：全部干净才通过"], "实验台和影片都按这 13 行单步执行，并高亮当前行。"),
  ("Pseudocode", ["Lines 1–6: the core", "Lines 7–9: build sets, check entries, coverage", "Lines 10–12: types, every terminal", "Line 13: only all-clean is a pass"], "The lab and the films step through these 13 lines and highlight the current one."),
  code="pseudo")
s(("计数对了，表却错了", ["net_y 误写成 → a：核心仍返回 2 + 4", "a 被指两次，y 没人指", "X0.D、X1.D 不一致", "计数不是正确性"], "核心不验证，所以错表的计数和正确的表一样。只有逐个比较端子才能发现问题。"),
  ("Right counts, wrong table", ["net_y written → a: the core still returns 2 + 4", "a is targeted twice, y never", "X0.D and X1.D mismatch", "A count is not correctness"], "The core does not validate, so a wrong table counts the same as the right one. Only comparing terminals reveals it."),
  fig={"scene": "wrongNet", "view": "check", "sel": "X0.D"})
s(("四个分开的结论", ["覆盖：缺项 → 不完整", "名字与一对一：未知、重名 → 不通过", "器件类型：nmos 对 pmos → 跳过并不通过", "端子：输入输出对调时前三个都干净"], "四个结论分开报告，不合成一个绿灯。输入输出对调的例子里，表完整、一对一、类型都对，但 4 个端子不一致。"),
  ("Four separate verdicts", ["Coverage: gaps → incomplete", "Names and one-to-one: unknown, duplicate → fail", "Device types: nmos vs pmos → skipped and fail", "Terminals: with input and output swapped the first three are clean"], "The four verdicts are reported separately, never merged into one green light. With input and output swapped, the table is complete, one-to-one and type-correct, yet 4 terminals mismatch."),
  fig={"scene": "swapIO", "view": "check", "sel": "X0.G"})
s(("为什么可以相信这个检查", ["每个器件要么说明原因地跳过，要么每个引脚比较一次", "任何一个错误都会让结论不通过", "只缺项是不完整，永远不显示为通过", "它不是完整的 LVS 等价证明"], "通过只说明：在这张表和本模型下，名字全部对上。表是否是设计者想要的、电路是否真正等价，不在模型里。"),
  ("Why the check can be trusted", ["Every device is skipped with a reason, or each of its pins is compared once", "Any single error makes the verdict fail", "Gaps alone are incomplete, never shown as a pass", "It is not a full LVS equivalence proof"], "A pass only says that, with this table and in this model, all the names agree. Whether the table is the intended one and the circuits truly equivalent is outside the model."))
s(("复杂度", ["核心复制 O(D + B)，排序 O(D log D + B log B)", "源代码深拷贝整个设计 O(S)", "扩展：一次建集合 O(S)，之后查找期望 O(1)", "反例：循环里重建列表 O(B · S)"], "不要把整个流程说成线性：排序有对数因子，深拷贝与表大小无关。"),
  ("Complexity", ["Core copy O(D + B), sort O(D log D + B log B)", "The source deep-copies the whole design, O(S)", "Extension: build sets once, O(S); lookups expected O(1)", "Counter-example: rebuilding a list per entry, O(B · S)"], "Do not call the whole workflow linear: sorting has a log factor and the deep copy does not depend on the table size."),
  code="complexity")
s(("更大的例子：与非门", ["4 个器件、6 个网络、内部节点 n1", "名字之间没有字面联系", "X2、X3 对调：类型都对、表完整", "只有两个栅极不一致"], "并联的两个 pmos 只有栅极不同，所以对调后只有 X2.G、X3.G 报不一致。"),
  ("A bigger example: NAND2", ["4 devices, 6 nets, internal node n1", "Nothing in the names connects them", "X2 and X3 swapped: types agree, table complete", "Only the two gates mismatch"], "The two parallel pmos differ only at the gate, so after the swap only X2.G and X3.G mismatch."),
  fig={"scene": "nandSwap", "view": "check", "sel": "X2.G"})
s(("源代码审读", ["pin_binding：深拷贝、复制、sorted、len", "match_devices / lvs_compare 遇到未知 id 抛 KeyError", "空表时 lvs_compare 返回 ok = True", "matched_net_count 在错表上也可能是 4"], "本课的核心与源代码输出逐项相同；扩展把这些情况报告为验证结果，而不是崩溃或误报通过。"),
  ("Reading the source code", ["pin_binding: deep copy, copy, sorted, len", "match_devices / lvs_compare raise KeyError on an unknown id", "With empty tables lvs_compare returns ok = True", "matched_net_count can be 4 on a wrong table"], "This lesson's core matches the source output exactly; the extension reports these situations as validation results instead of crashing or passing by mistake."))
s(("局限与下一步", ["D、S 按固定标签比较（真实工具可交换）", "没有器件参数、并联合并、层次化", "不负责寻找对照表（图匹配问题）", "去实验台：从空表开始绑定一个或非门"], "绑定是 LVS 的前置步骤。下一步可以在实验台里从空表开始，靠类型和连接把或非门绑完整。"),
  ("Limits and next steps", ["D and S are compared by fixed labels (real tools swap them)", "No device parameters, parallel merging or hierarchy", "It does not search for the table (a graph-matching problem)", "Go to the lab: bind a NOR gate from empty tables"], "Binding is a preliminary step of LVS. Next, in the lab, start from empty tables and bind the NOR gate completely from types and connections."),
  fig={"scene": "nor", "view": "input"})
Path(__file__).resolve().parents[1].joinpath("content/slides.json").write_text(json.dumps({"slides": S}, ensure_ascii=False, indent=1) + "\n")
print(len(S), "slides")
