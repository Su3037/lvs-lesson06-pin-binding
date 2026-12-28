// The one pseudocode listing used by the lesson text, the lab stepper, the films and the slides. Line numbers match
// the `line` field of every op produced by domain.bindTrace(). Lines 1–6 are the source-compatible core; lines 7–13
// are the teaching extension, kept apart in the API (pinBinding vs bindCheck), the legend and the tests.
export const PSEUDO = {
  zh: [
    'bind ← design.binding           // 已提供的表：版图 id → 原理图名',
    'devices ← 复制(bind.devices)    // 照抄：不推断、不验证',
    'nets ← 复制(bind.nets)',
    'device_pairs ← 排序(devices.items())',
    'net_pairs ← 排序(nets.items())  // 只为稳定显示',
    'return devices, nets, 两组对, 两个计数',
    '扩展：一次建好四个 id 集合      // 版图/原理图的器件与网络',
    '逐项 k → v：k 在？v 在？v 被占用？',
    '覆盖：版图 id 都有项？原理图名都被指到？',
    '每个器件对 (L, S)：type(L) = type(S)？',
    '  pin ∈ G, D, S：m ← nets.get(L.pin)  // 没有 → 未绑定',
    '  m = S.pin ？一致 : 不一致',
    '全部干净 → 通过；只缺项 → 不完整',
  ],
  en: [
    'bind ← design.binding        // supplied: layout id → schematic name',
    'devices ← copy(bind.devices) // as given: nothing inferred or checked',
    'nets ← copy(bind.nets)',
    'device_pairs ← sorted(devices.items())',
    'net_pairs ← sorted(nets.items())  // stable display only',
    'return devices, nets, both pair lists, counts',
    'extension: build four id sets once  // layout/schematic devices, nets',
    'each k → v: k exists? v exists? v taken?',
    'coverage: every layout id bound? every name hit?',
    'each device pair (L, S): type(L) = type(S)?',
    '  pin in G, D, S: m ← nets.get(L.pin)  // none → unbound',
    '  m = S.pin ? match : mismatch',
    'all clean → pass; only gaps → incomplete',
  ],
};
export const PSEUDO_NOTES = {
  zh: [
    '<b>第 1–6 行</b>就是源课程 <code>pin_binding</code> 的全部工作：读表、复制、排序、计数。它不会发现错名，也不会补全漏项。',
    '<b>方向</b>：键是版图 id（如 <code>net_a</code>），值是原理图名（如 <code>a</code>）。查表永远从版图一侧出发。',
    '<b>排序</b>只改变显示顺序，不改变任何一项的含义；同一张表换个书写顺序，排序后的对完全相同。',
    '<b>第 7 行</b>只建一次集合和查找表，之后每次查询是期望 O(1)；不要在网络循环里反复重建原理图网络列表。',
    '<b>第 8–9 行</b>区分两类问题：<i>未知</i>（项里写了不存在的名字）是错误；<i>未绑定</i>（存在的名字没有项）是缺项。',
    '<b>第 10–12 行</b>是下游检查：类型相同才比较引脚；G、D、S 标签固定，不假设 D、S 可互换。',
    '<b>第 13 行</b>的“通过”只说明这张表在本模型下自洽；它不是完整 LVS 的等价证明。',
  ],
  en: [
    '<b>Lines 1–6</b> are everything the source course\'s <code>pin_binding</code> does: read, copy, sort, count. It never notices a wrong name and never fills a gap.',
    '<b>Direction</b>: the key is a layout id (such as <code>net_a</code>), the value a schematic name (such as <code>a</code>). A lookup always starts on the layout side.',
    '<b>Sorting</b> changes the display order only, never what an entry means; the same table written in another order gives exactly the same sorted pairs.',
    '<b>Line 7</b> builds the sets and lookups once; after that each query is expected O(1). Do not rebuild the schematic net list inside the net loop.',
    '<b>Lines 8–9</b> separate two kinds of problem: <i>unknown</i> (an entry names something that does not exist) is an error; <i>unbound</i> (an existing id has no entry) is a gap.',
    '<b>Lines 10–12</b> are downstream checks: pins are compared only when the types agree; the G, D, S labels are fixed, drain and source are not swapped.',
    '<b>Line 13</b>\'s pass only says the table is consistent in this model; it is not a full LVS equivalence proof.',
  ],
};
