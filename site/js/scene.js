// Film scene composition: board(s) + panel + caption for one semantic state. Used by render.html (frame export) and
// by the in-page scene preview. Pure string output from state; no timing logic here. Every number on a panel
// comes from the resolved boards (computed by domain.js in timeline.resolveBoard).
import {BindBoard, GeometryBoard, SymbolBoard, escapeText as E, THEME} from './board.js';
import {pinBinding, bindCheck, legacyCompare, netlists, sortedPairs, verdicts, termId} from './domain.js';
import {traceOf, verdictStrip} from './timeline.js';
import {PSEUDO} from './pseudo.js';

const TXT = {
  zh: {
    brand: 'Su3037 · LVS Module 06', titleWords: ['引脚', '与', '名字', '绑定'], titleSub: '版图 id → 原理图名', kicker2: 'LVS · 第 6 课', formula: 'X0 → mn1',
    terms: ['版图：器件 X0、X1，网络 net_a、net_y、net_vss、net_vdd', '原理图：器件 mn1、mp1，网络 a、y、vss、vdd', '端子 = 器件.引脚，例如 X0.G（栅极）', '绑定表：两张映射，版图 id → 原理图名'],
    contract: ['输入：design.binding 中已提供的器件表与网络表', '输出：两张表的副本、排序后的对、两个计数', '不推断、不识别几何、不证明等价', '扩展另行验证：名字、一对一、覆盖、类型、端子'],
    copy: {head: ['表', '已复制的项'], dev: '器件', net: '网络', of: (a, b) => `${a} / ${b}`},
    sorted: {head: ['#', '键（版图）', '值（原理图）'], dev: '器件对', net: '网络对', counts: (d, n) => `device_count = ${d}\nnet_count = ${n}`, warn: '计数不变，内容却错了：核心不检查。'},
    sets: {head: ['集合', '个数', '元素'], ld: '版图器件', sd: '原理图器件', ln: '版图网络', sn: '原理图网络', entries: '逐项检查：问题', coverage: '覆盖检查：问题', none: '无'},
    term: {head: ['端子', '版图网络', '查表', '原理图', ''], types: '类型：', pending: '待核对'},
    issue: {head: ['问题', 'id', '说明']},
    codes: {'unknown-layout-device': '版图器件不存在', 'unknown-schematic-device': '原理图器件不存在', 'unknown-layout-net': '版图网络不存在', 'unknown-schematic-net': '原理图网络不存在',
      'duplicate-device-target': '器件目标重复', 'duplicate-net-target': '网络目标重复', 'unbound-layout-device': '版图器件未绑定', 'unbound-layout-net': '版图网络未绑定',
      'untargeted-schematic-device': '原理图器件没被指到', 'untargeted-schematic-net': '原理图网络没被指到'},
    cases: [['漏掉 net_vdd', 'X1.S 未绑定 → 不完整'], ['X0 → mp1', 'nmos ≠ pmos → 类型不符，引脚跳过'], ['X0、X1 → mn1', 'mn1 重复，mp1 没被指到 → 失败']],
    notes: {
      proof: ['每个端子恰好比较一次（按器件、再按 G、D、S）', '未知、重复、缺项、类型：各自独立报告', '“通过”= 本模型下每个端子名字一致', '不是完整 LVS 的等价证明'],
      summary: ['核心：复制、排序、计数一张已有的表', '计数和排序都不是正确性的证据', '扩展：名字存在、一对一、覆盖、类型', '再逐个端子核对；只缺项 → 不完整'],
      direction: ['方向：版图 id → 原理图名', '写反：6 项全部未知', '大小写不同：net_A 未知，net_a 未绑定', '未知 = 错误；未绑定 = 缺项'],
      swap: ['net_a → y，net_y → a', '完整 ✓ · 一对一 ✓ · 类型 ✓', '端子：4 处不一致', '覆盖 ≠ 正确'],
      dsswap: ['X0：D = net_vss，S = net_y（标签对调）', '固定标签比较：2 处不一致', '电学上常可互换：这是模型的局限', '真实 LVS 声明可交换引脚'],
      nand: ['4 个器件 · 6 个网络 · 12 个端子', '内部节点 n1 ← net_6', '网络名与原理图名毫无关系', '12 个端子全部一致（Python 复核）'],
      nandswap: ['X2 → mpb，X3 → mpa（PMOS 绑反）', '类型相同，表完整', 'D、S 都在 y / vdd：看不出', '两个栅极不一致'],
      edges: ['空表：0 对，不推断', '草稿：只绑 X0 与 net_a', '中间状态 → 不完整，绝不显示通过', '只缺项 → 不完整；有错误 → 失败'],
      limits: ['本课版图已标注：不是多边形提取', '不自动找对应：图匹配、对称、并联合并、层次', '别名、大小写规则、可交换引脚：需另行声明', '“通过”≠ 完整 LVS 等价'],
    },
    cx: ['核心复制：O(D + B)', '排序：O(D log D + B log B)', '源代码深拷贝设计：O(S)', '扩展：建集合 O(S)，查询期望 O(1)', '全部项与端子：O(D + B + T)', '绘图、日志：不算在内'],
    order: {head: ['书写顺序', '排序后'], note: '同一张表 → 同样的对与结论', cp: 'Unicode 码点：d (100) < s (115) < y (121)'},
    audit: {head: ['实现', '对错表的报告'], srcPin: '源 pin_binding', srcCmp: '源 lvs_compare', srcMatch: '源 match_devices（未知 X9）', mine: '本课扩展',
      pinVal: (n) => `net_count = ${n}，不检查`, cmpVal: (m, c, ok) => `不一致 ${m} · matched_net_count ${c} · ${ok ? 'ok' : 'not ok'}`, mineVal: (m, k, v) => `不一致端子 ${m} · 问题 ${k} → ${v}`, verdict: {pass: '通过', incomplete: '不完整', fail: '失败'}},
    story: {
      two: ['原理图：接什么', '版图：画在哪'], same: ['同一个电路吗？'],
      names: ['X0、net_a ↔ mn1、a', '名字对不上', '先要一张对照表'],
      devmap: ['方向：版图 → 原理图', 'X0 → mn1 · X1 → mp1'], netmap: ['4 个网络，含两个电源'],
      check: ['X0.G = net_a', '查表 → a', 'mn1.G = a ✓'], allok: ['6 个端子', '全部一致'],
      wrong: ['表不会自查', 'net_y → a', '照样 4 行'], found: ['核对端子', 'X0.D、X1.D ×', '4 行 ≠ 正确'],
      missing: ['漏掉 net_vdd', '不完整，不是通过'], careful: ['net_A ≠ net_a', '方向：版图 → 原理图', 'G、D、S 按标签比较'],
      nand: ['NAND2：12 个端子', 'PMOS 绑反 → 栅极 ×'],
      chip: ['复制：不推断、不验证', '排序：只为显示', '名字存在 · 一对一 · 覆盖', '类型一致再比引脚', 'G、D、S 逐个核对', '全部干净才算通过'],
    },
    end: {lab: '实验台 · 挑战 · 在线 Python', site: 'su3037.github.io/lvs-lesson06-pin-binding', credit: '音乐：We Never (Remix)（若如初见）· Hi Noise / 秋成 · 不在本课的开放许可内'},
    verdict: {pass: '通过', incomplete: '不完整', fail: '失败'}, status: {match: '一致', mismatch: '不一致', unbound: '未绑定', 'pin-missing': '缺引脚'}, skipped: {'type-mismatch': '类型不符，跳过', 'device-unbound': '器件未绑定', 'unknown-target': '目标不存在'},
  },
  en: {
    brand: 'Su3037 · LVS Module 06', titleWords: ['Pin', ' and', ' name', ' binding'], titleSub: 'layout id → schematic name', kicker2: 'LVS · Lesson 6', formula: 'X0 → mn1',
    terms: ['Layout: devices X0, X1; nets net_a, net_y, net_vss, net_vdd', 'Schematic: devices mn1, mp1; nets a, y, vss, vdd', 'A terminal = device.pin, e.g. X0.G (the gate)', 'Binding table: two maps, layout id → schematic name'],
    contract: ['Input: the device and net maps supplied in design.binding', 'Output: copies of both maps, sorted pairs, two counts', 'Infers nothing, reads no geometry, proves no equivalence', 'The extension validates separately: names, 1-to-1, coverage, types, terminals'],
    copy: {head: ['map', 'entries copied'], dev: 'devices', net: 'nets', of: (a, b) => `${a} of ${b}`},
    sorted: {head: ['#', 'key (layout)', 'value (schematic)'], dev: 'device pairs', net: 'net pairs', counts: (d, n) => `device_count = ${d}\nnet_count = ${n}`, warn: 'Same count, wrong table: no check.'},
    sets: {head: ['set', 'size', 'members'], ld: 'layout devices', sd: 'schematic devices', ln: 'layout nets', sn: 'schematic nets', entries: 'per-entry check: issues', coverage: 'coverage check: issues', none: 'none'},
    term: {head: ['terminal', 'layout net', 'lookup', 'schematic', ''], types: 'types: ', pending: 'not yet checked'},
    issue: {head: ['issue', 'id', 'detail']},
    codes: {'unknown-layout-device': 'layout device does not exist', 'unknown-schematic-device': 'schematic device does not exist', 'unknown-layout-net': 'layout net does not exist', 'unknown-schematic-net': 'schematic net does not exist',
      'duplicate-device-target': 'device target used twice', 'duplicate-net-target': 'net target used twice', 'unbound-layout-device': 'layout device unbound', 'unbound-layout-net': 'layout net unbound',
      'untargeted-schematic-device': 'schematic device never hit', 'untargeted-schematic-net': 'schematic net never hit'},
    cases: [['net_vdd left out', 'X1.S unbound → incomplete'], ['X0 → mp1', 'nmos ≠ pmos → types differ, pins skipped'], ['X0, X1 → mn1', 'mn1 twice, mp1 never hit → fail']],
    notes: {
      proof: ['each terminal compared exactly once (by device, then G, D, S)', 'unknown, duplicate, gap, type: reported separately', 'pass = every terminal\'s names agree in this model', 'not a full LVS equivalence proof'],
      summary: ['core: copy, sort and count a table that already exists', 'neither the count nor the order is evidence', 'extension: names exist, one-to-one, coverage, types', 'then every terminal; only gaps → incomplete'],
      direction: ['direction: layout id → schematic name', 'reversed: all 6 entries unknown', 'case differs: net_A unknown, net_a unbound', 'unknown = error; unbound = gap'],
      swap: ['net_a → y, net_y → a', 'complete ✓ · one-to-one ✓ · types ✓', 'terminals: 4 mismatches', 'coverage ≠ correctness'],
      dsswap: ['X0: D = net_vss, S = net_y (labels swapped)', 'fixed-label comparison: 2 mismatches', 'often interchangeable electrically: a model limit', 'a real LVS declares swappable pins'],
      nand: ['4 devices · 6 nets · 12 terminals', 'internal node n1 ← net_6', 'net names unrelated to the schematic', 'all 12 terminals match (Python confirms)'],
      nandswap: ['X2 → mpb, X3 → mpa (PMOS crossed)', 'types agree, table complete', 'D and S all on y / vdd: hidden', 'both gates mismatch'],
      edges: ['empty tables: 0 pairs, nothing inferred', 'draft: only X0 and net_a bound', 'intermediate → incomplete, never a pass', 'only gaps → incomplete; any error → fail'],
      limits: ['this layout is annotated: no polygon extraction', 'no automatic matching: graphs, symmetry, parallel merge, hierarchy', 'aliases, case rules, swappable pins: declare separately', 'pass ≠ full LVS equivalence'],
    },
    cx: ['core copy: O(D + B)', 'sort: O(D log D + B log B)', 'source deep copy of the design: O(S)', 'extension: build sets O(S), lookups expected O(1)', 'all entries and terminals: O(D + B + T)', 'drawing, logging: not included'],
    order: {head: ['written order', 'sorted'], note: 'same table → same pairs, same verdict', cp: 'Unicode code points: d (100) < s (115) < y (121)'},
    audit: {head: ['implementation', 'what it reports for the wrong table'], srcPin: 'source pin_binding', srcCmp: 'source lvs_compare', srcMatch: 'source match_devices (unknown X9)', mine: 'this lesson\'s extension',
      pinVal: (n) => `net_count = ${n}, no check`, cmpVal: (m, c, ok) => `mismatch ${m} · matched_net_count ${c} · ${ok ? 'ok' : 'not ok'}`, mineVal: (m, k, v) => `${m} mismatched terminals · ${k} issues → ${v}`, verdict: {pass: 'pass', incomplete: 'incomplete', fail: 'fail'}},
    story: {
      two: ['schematic: what connects', 'layout: where it is drawn'], same: ['the same circuit?'],
      names: ['X0, net_a ↔ mn1, a', 'the names differ', 'first, a table'],
      devmap: ['direction: layout → schematic', 'X0 → mn1 · X1 → mp1'], netmap: ['4 nets, both supplies included'],
      check: ['X0.G = net_a', 'lookup → a', 'mn1.G = a ✓'], allok: ['6 terminals', 'all agree'],
      wrong: ['a table cannot check itself', 'net_y → a', 'still 4 rows'], found: ['check the terminals', 'X0.D, X1.D ×', '4 rows ≠ correct'],
      missing: ['net_vdd left out', 'incomplete, not a pass'], careful: ['net_A ≠ net_a', 'direction: layout → schematic', 'G, D, S by label'],
      nand: ['NAND2: 12 terminals', 'PMOS crossed → gates ×'],
      chip: ['copy: infer nothing, check nothing', 'sort: display only', 'names exist · 1-to-1 · coverage', 'types agree, then pins', 'G, D, S one by one', 'only all-clean is a pass'],
    },
    end: {lab: 'Lab · Challenges · Online Python', site: 'su3037.github.io/lvs-lesson06-pin-binding', credit: 'Music: We Never (Remix) · Hi Noise / Qiucheng · not covered by this lesson\'s open licence'},
    verdict: {pass: 'pass', incomplete: 'incomplete', fail: 'fail'}, status: {match: 'match', mismatch: 'mismatch', unbound: 'unbound', 'pin-missing': 'pin missing'}, skipped: {'type-mismatch': 'types differ, skipped', 'device-unbound': 'device unbound', 'unknown-target': 'target does not exist'},
  },
};

const list = (items, reveal, cls = 'notes') => `<ul class="${cls}">${items.map((x, i) => `<li class="${i < reveal ? 'on' : 'off'}">${E(x)}</li>`).join('')}</ul>`;
const tbl = (head, rows, cls = 'tbl') => `<table class="${cls}"><tr>${head.map(h => `<th>${E(h)}</th>`).join('')}</tr>${rows.join('')}</table>`;
const code = (lang, active) => `<pre class="code">${PSEUDO[lang].map((line, i) => `<div class="${active.includes(i + 1) ? 'hl' : ''}"><i>${i + 1}</i>${E(line.split('//')[0].trimEnd())}</div>`).join('')}</pre>`;
const mark = s => ({match: '<span class="okc">✓</span>', mismatch: '<span class="badv">×</span>', unbound: '<span class="gapc">?</span>', 'pin-missing': '<span class="badv">!</span>'}[s] ?? '');
const verdictTag = (v, t) => `<span class="vtag ${v}">${E(t.verdict[v])}</span>`;

function boardInfo(s) { return s.board?.info ?? null; }
const PANELS = {
  walk: (s) => `<p class="walk-step num">${E(s.lang === 'zh' ? `第 ${Number(s.panel.step.slice(1))} 步，共 ${s.panel.n} 步` : `Step ${Number(s.panel.step.slice(1))} of ${s.panel.n}`)}</p>`,
  title(s, t) {
    const n = s.panel.shown === undefined ? Infinity : s.panel.shown;
    const head = t.titleWords.map((w, i) => `<span class="${i < n ? 'on' : 'off'}">${E(w)}</span>`).join('');
    return `<div class="title-card"><div class="kicker">${E(s.filmTitle)}</div><h1 class="latin">${head}</h1><div class="hpwl" style="opacity:${n > 3 ? 1 : 0}">${E(t.formula)}</div><p style="opacity:${n > 4 ? 1 : 0}">${E(t.kicker2)} · ${E(t.titleSub)}</p></div>`;
  },
  story: (s, t) => list(t.story[s.panel.set], s.panel.reveal, 'story'),
  end: (s, t) => `<div class="end-card"><div class="kicker">${E(s.filmTitle)}</div><h1>${E(t.end.lab)}</h1><p class="site">${E(t.end.site)}</p>${s.panel.credit ? `<p class="credit">${E(t.end.credit)}</p>` : ''}</div>`,
  terms: (s, t) => list(t.terms, s.panel.reveal),
  contract: (s, t) => list(t.contract, s.panel.reveal),
  copy(s, t) {
    const st = boardInfo(s).state;
    const d = s.fixtures.tiny.design.binding;
    const row = (part, label) => { const got = Object.entries(st.copied[part]); const all = Object.keys(d[part]).length; return `<tr><td>${E(label)} <small class="muted">${E(t.copy.of(got.length, all))}</small></td><td>${got.map(([k, v]) => `${E(k)} → ${E(v)}`).join('<br>') || '—'}</td></tr>`; };
    return tbl(t.copy.head, [row('devices', t.copy.dev), row('nets', t.copy.net)], 'tbl wide');
  },
  sorted(s, t) {
    const i = boardInfo(s);
    const core = pinBinding({...s.fixtures[i.scene].design, binding: i.binding});
    const st = i.state;
    const shown = part => (st?.sorted[part] ?? null);
    const rows = (pairs, label) => pairs ? [`<tr class="sum"><td colspan="3">${E(label)}</td></tr>`, ...pairs.map(([k, v], j) => `<tr class="${s.board.view.hiRow?.key === k ? 'cur' : ''}"><td>${j + 1}</td><td>${E(k)}</td><td>${E(v)}</td></tr>`)] : [];
    return `${tbl(t.sorted.head, [...rows(shown('devices'), t.sorted.dev), ...rows(shown('nets'), t.sorted.net)])}${s.panel.counts ? `<p class="eq big">${E(t.sorted.counts(core.deviceCount, core.netCount)).replace('\n', '<br>')}</p>` : ''}${s.panel.warn ? `<p class="warn">${E(t.sorted.warn)}</p>` : ''}`;
  },
  sets(s, t) {
    const i = boardInfo(s), st = i.state, N = netlists(s.fixtures[i.scene].design);
    const show = arr => E([...arr].sort().join(', '));
    const rows = [[t.sets.ld, N.lay.keys()], [t.sets.sd, N.sch.keys()], [t.sets.ln, N.lnets], [t.sets.sn, N.snets]].map(([a, set]) => `<tr><td>${E(a)}</td><td class="num">${[...set].length}</td><td class="small">${show(set)}</td></tr>`);
    const iss = (label, arr) => arr === null ? '' : `<p class="${arr.length ? 'warn' : 'note'}">${E(label)}：${arr.length ? arr.map(x => E(`${t.codes[x.code]} · ${x.id}`)).join('<br>') : E(t.sets.none)}</p>`;
    return `${tbl(t.sets.head, rows)}${iss(t.sets.entries, st.entryIssues)}${iss(t.sets.coverage, st.coverageIssues)}`;
  },
  termtable(s, t) {
    const i = boardInfo(s);
    const design = s.fixtures[i.scene].design;
    const st = i.state;
    const done = new Map((st.complete ? i.trace.check.pins.terminals : st.terminals).map(r => [termId(r), r]));
    const all = bindCheck(design, i.binding).pins.terminals;
    const rows = all.map(r => {
      const d = done.get(termId(r));
      const cur = s.board.view.sel === termId(r);
      return `<tr class="${cur ? 'cur' : ''}${d ? '' : ' off'}"><td>${E(termId(r))}</td><td>${E(r.layoutNet ?? '—')}</td><td>${d ? E(d.mapped ?? '?') : ''}</td><td>${E(`${r.schematic}.${r.pin} = ${r.expected}`)}</td><td>${d ? mark(d.status) : ''}</td></tr>`;
    });
    const types = s.panel.types ? `<p class="eq">${E(t.term.types)}${i.trace.check.types.map(x => E(`${x.layout}:${x.layoutType} = ${x.schematic}:${x.schematicType}`) + (x.ok ? ' <span class="okc">✓</span>' : ' <span class="badv">×</span>')).join(' · ')}</p>` : '';
    return `${types}${tbl(t.term.head, rows, 'tbl compact')}`;
  },
  issues(s, t) {
    const i = boardInfo(s), st = i.state;
    const arr = [...(st.entryIssues ?? []), ...(st.coverageIssues ?? [])];
    return tbl(t.issue.head, arr.map(x => `<tr><td class="${x.code.startsWith('unbound') || x.code.startsWith('untargeted') ? 'gapc' : 'badv'}">${E(t.codes[x.code])}</td><td>${E(x.id)}</td><td>${E(x.target ? `→ ${x.target}${x.other ? ` (${x.other})` : ''}` : '')}</td></tr>`));
  },
  cases(s, t) {
    const scenes = ['missingVdd', 'typeSwap', 'dupDevice'];
    return `<div class="names">${t.cases.map(([a, b], j) => { const v = bindCheck(s.fixtures[scenes[j]].design).verdict; return `<div class="${j < s.panel.reveal ? '' : 'off'} ${v === 'fail' ? 'bad' : ''}"><span class="mark">${j + 1}</span><span><b>${E(a)}</b><br><small>${E(b)}</small></span>${verdictTag(v, t)}</div>`; }).join('')}</div>`;
  },
  code: (s) => code(s.lang, s.panel.lines),
  notes: (s, t) => list(t.notes[s.panel.set], s.panel.reveal),
  complexity: (s, t) => list(t.cx, s.panel.reveal * 2),
  order(s, t) {
    const d = s.fixtures.keyOrder.design.binding;
    const left = Object.entries(d.nets), right = sortedPairs(d.nets);
    const rows = left.map(([k, v], j) => `<tr><td>${E(`${k} → ${v}`)}</td><td class="${s.panel.reveal >= 2 ? '' : 'off'}">${E(`${right[j][0]} → ${right[j][1]}`)}</td></tr>`);
    const same = JSON.stringify(pinBinding(s.fixtures.keyOrder.design).netPairs) === JSON.stringify(pinBinding(s.fixtures.tiny.design).netPairs);
    return `${tbl(t.order.head, rows, 'tbl wide')}<p class="note ${s.panel.reveal >= 1 ? '' : 'off'}">${E(t.order.note)} ${same ? '✓' : '×'}</p><p class="eq ${s.panel.reveal >= 2 ? '' : 'off'}">${E(t.order.cp)}</p>`;
  },
  audit(s, t) {
    const w = s.fixtures.wrongNet.design;
    const core = pinBinding(w), lc = legacyCompare(w), mine = bindCheck(w);
    const unk = JSON.parse(JSON.stringify(s.fixtures.tiny.design)); unk.binding.devices.X9 = 'mn1';
    let err = '';
    try { legacyCompare(unk); } catch (e) { err = String(e.message); }
    const rows = [
      [t.audit.srcPin, t.audit.pinVal(core.netCount)],
      [t.audit.srcCmp, t.audit.cmpVal(lc.mismatchCount, lc.matchedNetCount, lc.ok)],
      [t.audit.srcMatch, err || '—'],
      [t.audit.mine, t.audit.mineVal(mine.pins.mismatch, mine.validation.issues.length, t.audit.verdict[mine.verdict])],
    ].map((r, j) => `<tr class="${j < s.panel.reveal + 1 ? '' : 'off'}">${r.map(c => `<td>${E(c)}</td>`).join('')}</tr>`);
    return tbl(t.audit.head, rows, 'tbl audit');
  },
};

function drawBoard(b, size, lang, id) {
  if (b.kind === 'geometry') return GeometryBoard(b.view, {...size, lang, id});
  if (b.kind === 'symbol') return SymbolBoard(b.view, {...size, lang, id});
  const view = b.view.stripData ? {...b.view, strip: verdictStrip(b.view.stripData, lang)} : b.view;
  return BindBoard(view, {...size, lang, id});
}

export function Scene(state, script, {lang = 'zh', captions = true, fixtures = null} = {}) {
  const t = TXT[lang];
  const cue = script.cues[state.cueIndex];
  const chapter = script.chapters[state.chapter][lang];
  const s = {...state, lang, filmTitle: script.title[lang], fixtures};
  let boards = '';
  if (state.panel.kind === 'walk') boards = walkStage(state, lang);
  else if (state.boards2) boards = `<div class="boards two">${state.boards2.map((b, i) => `<figure>${drawBoard(b, {width: 530, height: 600, font: 19}, lang, `film-board-${i}`)}</figure>`).join('')}</div>`;
  else if (state.board && state.layout === 'wide') boards = `<div class="boards wide${state.dim ? ' faded' : ''}">${drawBoard(state.board, {width: 1110, height: 776, font: 22}, lang, 'film-board')}</div>`;
  else if (state.board) boards = `<div class="boards one ${state.layout === 'title' || state.dim ? 'faded' : ''}">${drawBoard(state.board, {width: 1060, height: 706, font: 22}, lang, 'film-board')}</div>`;
  const panel = PANELS[state.panel.kind](s, t);
  const cap = captions && state.caption ? `<div class="caption"><div class="shade"></div><p class="main">${E(state.caption[lang])}</p>${lang === 'zh' && state.caption.en ? `<p class="second">${E(state.caption.en)}</p>` : ''}</div>` : '';
  const pcls = state.panel.kind === 'walk' ? ' walk' : !state.board && !state.boards2 ? ' full' : state.layout === 'wide' ? ' narrow' : '';
  return `<section class="film-frame layout-${state.layout}" data-cue="${state.cueId}" lang="${lang === 'zh' ? 'zh-CN' : 'en'}"><header><span class="brand">${E(t.brand)}</span><span class="chap">${E(chapter)}</span><span class="film">${E(script.title[lang].split(' · ')[0])}</span></header>${boards}<div class="panel${pcls}"><h2>${E(cue.title[lang])}</h2>${panel}</div>${cap}</section>`;
}

const WALK = {zh: {missing: '（实验台截图尚未录制：运行 scripts/record-walk.mjs）'}, en: {missing: '(Lab screenshots not recorded yet: run scripts/record-walk.mjs)'}};
const CURSOR = '<path d="M0 0 L0 30 L8 23 L13.5 35 L18.5 33 L13 21.5 L23 21.5 Z" fill="#fffdf8" stroke="#0b1b1f" stroke-width="2" stroke-linejoin="round"/>';
function walkStage(state, lang) {
  const w = state.walk;
  if (!w) return `<div class="walk-stage"><div class="walk-missing">${E(WALK[lang].missing)}</div></div>`;
  const W = 1280, H = Math.round(W * w.viewport.h / w.viewport.w);
  const [fx, fy, fw] = w.focus ?? [0, 0, w.viewport.w, w.viewport.h];
  const k = W / fw;
  const [cx0, cy0] = w.cursor ?? [w.viewport.w / 2, w.viewport.h / 2];
  const cx = (cx0 - fx) * k, cy = (cy0 - fy) * k;
  const ring = w.click == null ? '' : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(12 + 40 * w.click).toFixed(1)}" fill="none" stroke="#ddbd78" stroke-width="4" opacity="${(1 - w.click).toFixed(3)}"/>`;
  return `<div class="walk-stage"><div class="walk-chrome"><i></i><i></i><i></i><span>su3037.github.io/lvs-lesson06-pin-binding/${lang === 'en' ? '?lang=en' : ''}</span></div>
    <div class="walk-shot" style="width:${W}px;height:${H}px"><img src="${E(w.img)}" style="left:${(-fx * k).toFixed(1)}px;top:${(-fy * k).toFixed(1)}px;width:${(w.viewport.w * k).toFixed(1)}px;height:${(w.viewport.h * k).toFixed(1)}px" alt="">
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${ring}<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(1.25)">${CURSOR}</g></svg></div></div>`;
}

export {TXT as SCENE_TEXT};
