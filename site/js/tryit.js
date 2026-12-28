// Checkpoint questions for the four films, and the small binding bench in the "Try it" panel.
// Every count, status and verdict the panel shows comes from domain.js (the same code as the lab).
// The panel works on its own copy of a scene; it never changes the film or the main lab.
import {bindTrace, stateAtOp, verdicts, choices, clone, setEntry, termId, pinBinding} from './domain.js';
import {BindBoard, escapeText as E} from './board.js';

const t2 = (zh, en) => ({zh, en});

// after: the cue whose end is the pause point. answer: index of the correct option. `check` lets
// tests/checkpoints.test.mjs (and evaluate() below) recompute the answer from the model.
export const CHECKPOINTS = {
  story: [
    {id: 'xg', after: 's06', short: t2('X0.G 改名后是什么？', 'What does X0.G become?'),
      q: t2('X0 的栅极 G 接在版图网络 net_a 上。按网络表查一次，它对应原理图的哪个网络？', 'X0\'s gate G is on layout net net_a. Looking it up once in the net map, which schematic net does it correspond to?'),
      options: [t2('a', 'a'), t2('net_a', 'net_a'), t2('mn1', 'mn1'), t2('y', 'y')], answer: 0, check: {kind: 'mapped', scene: 'tiny', term: 'X0.G', options: ['a', 'net_a', 'mn1', 'y']},
      hints: [null, t2('net_a 是版图一侧的名字：查表就是要把它换掉。', 'net_a is the layout-side name: the lookup exists to replace it.'), t2('mn1 是器件名，不是网络名。', 'mn1 is a device name, not a net name.'), t2('y 是 net_y 的目标。', 'y is the target of net_y.')],
      explain: t2('网络表里有 net_a → a，所以 X0.G 改名为 a，再和 mn1.G 的 a 比较。', 'The net map has net_a → a, so X0.G is renamed to a and then compared with mn1.G, which is a.'),
      try: {title: t2('改网络表的一项，看 X0.G 怎样变', 'Change a net entry and watch X0.G'), scene: 'tiny', sel: 'X0.G', parts: ['nets']}},
    {id: 'rows', after: 's09', short: t2('写错一项，几个端子不一致？', 'One wrong entry: how many mismatches?'),
      q: t2('网络表把 net_y 写成了 → a，其余都对。6 个端子里有几个不一致？', 'The net map says net_y → a; everything else is right. How many of the 6 terminals mismatch?'),
      options: [t2('2', '2'), t2('0：表还是 4 行', '0: the table still has 4 rows'), t2('1', '1'), t2('4', '4')], answer: 0, check: {kind: 'mismatchCount', scene: 'wrongNet', options: [2, 0, 1, 4]},
      hints: [null, t2('行数没变，但内容错了：要看端子。', 'The row count is the same, but the content is wrong: look at the terminals.'), t2('哪些端子接在 net_y 上？X0 和 X1 各有一个。', 'Which terminals are on net_y? X0 and X1 have one each.'), t2('4 是“输入输出对调”那个例子。', '4 is the "input and output swapped" example.')],
      explain: t2('net_y 接着 X0.D 和 X1.D：两者都查到 a，期望 y，所以 2 个不一致。', 'net_y is on X0.D and X1.D: both look up a where y is expected, so 2 mismatches.'),
      try: {title: t2('把 net_y 改回来，看端子怎样变', 'Change net_y back and watch the terminals'), scene: 'wrongNet', parts: ['nets']}},
  ],
  concise: [
    {id: 'count', after: 'k05', short: t2('错表的计数', 'The count of a wrong table'),
      q: t2('如果网络表把 net_y 误写成 → a，核心返回的网络对数是多少？', 'If the net map wrongly says net_y → a, how many net pairs does the core return?'),
      options: [t2('4', '4'), t2('3', '3'), t2('2', '2'), t2('报错', 'an error')], answer: 0, check: {kind: 'netCount', scene: 'wrongNet', options: [4, 3, 2, 'error']},
      hints: [null, t2('核心只数项数；错的项也是一项。', 'The core only counts entries; a wrong entry is still an entry.'), t2('核心不验证，只复制。', 'The core does not validate; it copies.'), t2('核心只在表缺失时报错。', 'The core only raises when the table is missing.')],
      explain: t2('核心照样复制 4 项、返回 4。计数说明不了表对不对。', 'The core copies 4 entries and returns 4 all the same. A count says nothing about correctness.'),
      try: {title: t2('改网络表，看核心计数和结论', 'Edit the net map and watch the counts and the verdict'), scene: 'tiny', parts: ['nets']}},
    {id: 'vdd', after: 'k07', short: t2('X1.S 的结果', 'The result at X1.S'),
      q: t2('正确的表下，X1 的源极 S 接 net_vdd。它的比较结果是什么？', 'With the correct table, X1\'s source S is on net_vdd. What is its comparison result?'),
      options: [t2('一致', 'match'), t2('不一致', 'mismatch'), t2('未绑定', 'unbound')], answer: 0, check: {kind: 'status', scene: 'tiny', term: 'X1.S', options: ['match', 'mismatch', 'unbound']},
      hints: [null, t2('net_vdd → vdd；mp1.S 是 vdd。', 'net_vdd → vdd; mp1.S is vdd.'), t2('表里有 net_vdd 这一项吗？', 'Does the table have an entry for net_vdd?')],
      explain: t2('net_vdd 查表得 vdd，等于 mp1.S 的 vdd：一致。', 'net_vdd looks up vdd, equal to mp1.S\'s vdd: a match.'),
      try: {title: t2('删掉 net_vdd 这一项，看 X1.S', 'Remove the net_vdd entry and watch X1.S'), scene: 'tiny', sel: 'X1.S', parts: ['nets']}},
    {id: 'which', after: 'k09', short: t2('哪些端子不一致？', 'Which terminals mismatch?'),
      q: t2('回到错表 net_y → a。哪些端子会不一致？', 'Back to the wrong table, net_y → a. Which terminals mismatch?'),
      options: [t2('X0.D 和 X1.D', 'X0.D and X1.D'), t2('X0.G 和 X1.G', 'X0.G and X1.G'), t2('只有 X0.D', 'only X0.D'), t2('没有', 'none')], answer: 0, check: {kind: 'mismatchSet', scene: 'wrongNet', options: [['X0.D', 'X1.D'], ['X0.G', 'X1.G'], ['X0.D'], []]},
      hints: [null, t2('两个 G 接的是 net_a，它的项没错。', 'Both G pins are on net_a, whose entry is right.'), t2('X1 也有一个端子接 net_y。', 'X1 also has a terminal on net_y.'), t2('错的项总会在用到它的端子上露出来。', 'A wrong entry always shows at the terminals that use it.')],
      explain: t2('用到 net_y 的端子是 X0.D 和 X1.D：查到 a，期望 y。', 'The terminals that use net_y are X0.D and X1.D: they look up a where y is expected.'),
      try: {title: t2('点端子，看查表和期望', 'Tap terminals and compare lookup with expectation'), scene: 'wrongNet', sel: 'X0.D', parts: ['nets']}},
  ],
  advanced: [
    {id: 'swap', after: 'a02', short: t2('对调输入输出', 'Input and output swapped'),
      q: t2('net_a → y、net_y → a，其余正确。表完整、一对一、类型都对。有几个端子不一致？', 'net_a → y and net_y → a, the rest correct. The table is complete, one-to-one and type-correct. How many terminals mismatch?'),
      options: [t2('4', '4'), t2('0', '0'), t2('2', '2'), t2('6', '6')], answer: 0, check: {kind: 'mismatchCount', scene: 'swapIO', options: [4, 0, 2, 6]},
      hints: [null, t2('完整、一对一和类型都看不到连接。', 'Completeness, one-to-one and types never look at connections.'), t2('两个 G 接 net_a，两个 D 接 net_y。', 'Both G are on net_a and both D on net_y.'), t2('两个 S 接电源，它们的项没变。', 'Both S are on a supply, whose entries did not change.')],
      explain: t2('两个 G 和两个 D 都接反了：4 个不一致。前三个结论都是干净的。', 'Both gates and both drains are crossed: 4 mismatches, while the first three verdicts are clean.'),
      try: {title: t2('把两项换回来', 'Swap the two entries back'), scene: 'swapIO', parts: ['nets']}},
    {id: 'ds', after: 'a03', short: t2('D、S 接反', 'D and S reversed'),
      q: t2('版图 X0 的 D 接 net_vss、S 接 net_y，表是正确的那张。按固定标签比较，有几个不一致？', 'Layout X0 has D on net_vss and S on net_y, and the table is the correct one. Comparing fixed labels, how many mismatches?'),
      options: [t2('2', '2'), t2('0：D、S 可以互换', '0: D and S are interchangeable'), t2('1', '1'), t2('4', '4')], answer: 0, check: {kind: 'mismatchCount', scene: 'dsSwap', options: [2, 0, 1, 4]},
      hints: [null, t2('本模型不交换 D、S。', 'This model does not swap D and S.'), t2('X0.D 和 X0.S 各自和 mn1 的同名引脚比较。', 'X0.D and X0.S are each compared with mn1\'s pin of the same label.'), t2('X1 没有变。', 'X1 did not change.')],
      explain: t2('X0.D 查到 vss、期望 y；X0.S 查到 y、期望 vss：2 个不一致。这是模型约定。', 'X0.D looks up vss where y is expected; X0.S looks up y where vss is expected: 2 mismatches, by the model\'s convention.'),
      try: {title: t2('点 X0.D、X0.S 看比较', 'Tap X0.D and X0.S to see the comparison'), scene: 'dsSwap', sel: 'X0.D', parts: ['nets']}},
    {id: 'nand', after: 'a05', short: t2('与非门对调 pmos', 'Crossed pmos in the NAND'),
      q: t2('与非门里把 X2、X3 的器件项对调（X2 → mpb，X3 → mpa）。哪种引脚会不一致？', 'In the NAND, swap the device entries of X2 and X3 (X2 → mpb, X3 → mpa). Which kind of pin mismatches?'),
      options: [t2('只有 G', 'only G'), t2('只有 D', 'only D'), t2('只有 S', 'only S'), t2('G、D、S 都有', 'G, D and S')], answer: 0, check: {kind: 'mismatchPins', scene: 'nandSwap', options: [['G'], ['D'], ['S'], ['D', 'G', 'S']]},
      hints: [null, t2('两个并联 pmos 的 D 都接 y。', 'Both parallel pmos have D on y.'), t2('两个 pmos 的 S 都接 vdd。', 'Both pmos have S on vdd.'), t2('它们只有栅极不同：一个接 a，一个接 b。', 'Only their gates differ: one on a, one on b.')],
      explain: t2('并联的两个 pmos 只有栅极不同，所以只有 X2.G、X3.G 不一致。', 'The two parallel pmos differ only at the gate, so only X2.G and X3.G mismatch.'),
      try: {title: t2('改器件表，修好与非门', 'Edit the device map to fix the NAND'), scene: 'nandSwap', parts: ['devices']}},
  ],
  lab: [
    {id: 'partial', after: 'w01', short: t2('草稿的结论', 'A draft\'s verdict'),
      q: t2('一张只填了 X0 → mn1 和 net_a → a 的草稿表，结论是什么？', 'A draft table with only X0 → mn1 and net_a → a: what is the verdict?'),
      options: [t2('不完整', 'incomplete'), t2('不通过', 'fail'), t2('通过：填了的都对', 'pass: what is there is right')], answer: 0, check: {kind: 'verdict', scene: 'partial', options: ['incomplete', 'fail', 'pass']},
      hints: [null, t2('缺项不是错误。', 'A gap is not an error.'), t2('只有全部干净才是通过。', 'Only all-clean is a pass.')],
      explain: t2('已填的项都有效，只是有缺项：不完整，永远不会显示为通过。', 'Every entry is valid, there are just gaps: incomplete, never shown as a pass.'),
      try: {title: t2('把草稿补完整', 'Complete the draft'), scene: 'partial', parts: ['devices', 'nets']}},
    {id: 'fix', after: 'w05', short: t2('改哪一项？', 'Which entry to change?'),
      q: t2('错表里 X0.D、X1.D 不一致（查到 a，期望 y）。改哪一项能让结论通过？', 'In the wrong table X0.D and X1.D mismatch (lookup a, expected y). Which change makes the verdict pass?'),
      options: [t2('net_y → y', 'net_y → y'), t2('net_a → y', 'net_a → y'), t2('X0 → mp1', 'X0 → mp1'), t2('删掉 net_y', 'remove net_y')], answer: 0,
      check: {kind: 'fixPass', scene: 'wrongNet', options: [['nets', 'net_y', 'y'], ['nets', 'net_a', 'y'], ['devices', 'X0', 'mp1'], ['nets', 'net_y', null]]},
      hints: [null, t2('那会把 G 弄错。', 'That breaks the gates.'), t2('类型会不符。', 'The types would differ.'), t2('删掉只会变成未绑定：不完整。', 'Removing it only makes it unbound: incomplete.')],
      explain: t2('把 net_y 指回 y：重名、漏指和两个不一致一起消失。', 'Point net_y back at y: the duplicate, the missed target and both mismatches disappear together.'),
      try: {title: t2('试试每一个选项', 'Try each option'), scene: 'wrongNet', parts: ['devices', 'nets']}},
  ],
};

/** Recompute a checkpoint's correct option index from the model (used by tests and as a self-check). */
export function evaluate(check, FX) {
  const d = FX[check.scene].design;
  const v = verdicts(d, d.binding);
  const T = v.check.pins.terminals;
  const pick = val => check.options.findIndex(o => JSON.stringify(o) === JSON.stringify(val));
  switch (check.kind) {
    case 'mapped': return pick(T.find(r => termId(r) === check.term)?.mapped);
    case 'status': return pick(T.find(r => termId(r) === check.term)?.status);
    case 'mismatchCount': return pick(v.check.pins.mismatch);
    case 'mismatchSet': return pick(T.filter(r => r.status === 'mismatch').map(termId).sort());
    case 'mismatchPins': return pick([...new Set(T.filter(r => r.status === 'mismatch').map(r => r.pin))].sort());
    case 'netCount': { let n; try { n = pinBinding(d).netCount; } catch { n = 'error'; } return pick(n); }
    case 'verdict': return pick(v.verdict);
    case 'fixPass': {
      const ok = check.options.map(([part, key, val]) => verdicts(d, setEntry(d.binding, part, key, val)).verdict === 'pass');
      return ok.filter(Boolean).length === 1 ? ok.indexOf(true) : -1;
    }
    default: return -1;
  }
}

const L = {
  zh: {step: '单步', back: '后退', end: '走完', restart: '从头', core: '核心计数', verdict: '结论', terms: '端子', op: '当前步骤', unbound: '（未绑定）', reset: '恢复', vv: {pass: '通过', incomplete: '不完整', fail: '不通过'}, sel: '选中', hint: '点左边的端子可以选中它。'},
  en: {step: 'step', back: 'back', end: 'finish', restart: 'restart', core: 'core counts', verdict: 'verdict', terms: 'terminals', op: 'current step', unbound: '(unbound)', reset: 'reset', vv: {pass: 'pass', incomplete: 'incomplete', fail: 'fail'}, sel: 'selected', hint: 'Tap a terminal on the left to select it.'},
};
const OPS = {zh: {read: '读取表', copy: '复制', sort: '排序', return: '返回', index: '建集合', entries: '逐项检查', coverage: '覆盖', device: '器件对', pin: '端子', verdict: '结论'},
  en: {read: 'read', copy: 'copy', sort: 'sort', return: 'return', index: 'build sets', entries: 'check entries', coverage: 'coverage', device: 'device pair', pin: 'terminal', verdict: 'verdict'}};

/** Mount the small binding bench for one checkpoint into `el`. All numbers come from domain.js. */
export function createTryMount(fixtures) {
  return function mountTry(el, spec, lang) {
    const l = L[lang];
    const base = fixtures[spec.scene];
    const d = base.design;
    const C = choices(d);
    const st = {binding: clone(d.binding), step: null, sel: spec.sel ?? null};
    let alive = true;
    function render() {
      if (!alive) return;
      const tr = bindTrace(d, st.binding), n = tr.ops.length - 1;
      const k = st.step === null ? n : st.step;
      const s = stateAtOp(tr, k);
      const v = verdicts(d, st.binding);
      const view = {design: d, binding: st.binding, sel: st.sel ?? (s.op.op === 'pin' ? termId(s.op.terminal) : null)};
      if (s.complete) view.check = tr.check; else if (s.phase === 'extension') { view.state = s; view.types = s.devices.map(o => o.type).filter(Boolean); } else { view.state = s; view.copiedOnly = true; }
      if (!s.complete) view.partial = {k, n};
      const big = d.layout.devices.length > 2;
      const svg = BindBoard(view, {width: 560, height: big ? 470 : 330, lang, font: big ? 12 : 14, id: 'try-board', pickable: true});
      const rows = part => (part === 'devices' ? C.layDevices : C.layNets).map(key => {
        const opts = part === 'devices' ? C.schDevices : C.schNets;
        const has = Object.prototype.hasOwnProperty.call(st.binding[part], key);
        const cur = has ? st.binding[part][key] : '';
        return `<label class="try-row"><code>${E(key)}</code> → <select data-part="${part}" data-key="${E(key)}"><option value=""${has ? '' : ' selected'}>${E(l.unbound)}</option>${opts.map(o => `<option${cur === o ? ' selected' : ''}>${E(o)}</option>`).join('')}${has && !opts.includes(cur) ? `<option selected>${E(cur)}</option>` : ''}</select></label>`;
      }).join('');
      const selT = st.sel ? tr.check.pins.terminals.find(r => termId(r) === st.sel) : null;
      el.innerHTML = `
        <div class="try-svg-wrap">${svg.replace('<svg ', '<svg class="try-svg" ')}</div>
        <div class="try-ctl"><span class="try-step"><button type="button" class="btn small" data-s="restart">${l.restart}</button><button type="button" class="btn small" data-s="back">${l.back}</button><button type="button" class="btn small" data-s="step">${l.step}</button><button type="button" class="btn small" data-s="end">${l.end}</button><button type="button" class="btn small" data-s="reset">${l.reset}</button></span></div>
        <div class="try-edit">${spec.parts.map(rows).join('')}</div>
        <p class="try-sel">${selT ? `${E(l.sel)} ${E(st.sel)}: <code>${E(selT.layoutNet)} → ${E(selT.mapped ?? '—')}</code> · ${E(selT.schematic)}.${E(selT.pin)} = <code>${E(selT.expected ?? '—')}</code>` : E(l.hint)}</p>
        <dl class="try-out" aria-live="polite">
          <div><dt>${l.op}</dt><dd>${k} / ${n} · ${E(OPS[lang][s.op.op])}</dd></div>
          <div><dt>${l.core}</dt><dd class="big">${v.core.deviceCount} + ${v.core.netCount}</dd></div>
          <div><dt>${l.terms}</dt><dd>${s.complete ? `${v.check.pins.match}✓ ${v.check.pins.mismatch}× ${v.check.pins.unbound}?` : '…'}</dd></div>
          <div><dt>${l.verdict}</dt><dd class="${s.complete ? (v.verdict === 'pass' ? 'ok' : v.verdict === 'fail' ? 'bad' : 'gap') : ''}">${s.complete ? E(l.vv[v.verdict]) : '…'}</dd></div>
        </dl>`;
    }
    const onClick = e => {
      const s = e.target.closest('[data-s]');
      if (s) {
        const n = bindTrace(d, st.binding).ops.length - 1, k = st.step === null ? n : st.step;
        const a = s.dataset.s;
        if (a === 'reset') { st.binding = clone(d.binding); st.step = null; }
        else st.step = a === 'restart' ? 0 : a === 'end' ? null : a === 'back' ? Math.max(0, k - 1) : (k + 1 >= n ? null : k + 1);
        render(); return;
      }
      const t = e.target.closest('[data-term]');
      if (t) { st.sel = st.sel === t.dataset.term ? null : t.dataset.term; render(); }
    };
    const onChange = e => { const t = e.target; if (t.dataset.part) { st.binding = setEntry(st.binding, t.dataset.part, t.dataset.key, t.value || null); st.step = null; render(); } };
    el.addEventListener('click', onClick); el.addEventListener('change', onChange);
    render();
    return {destroy() { alive = false; el.removeEventListener('click', onClick); el.removeEventListener('change', onChange); }, state: () => clone(st)};
  };
}
