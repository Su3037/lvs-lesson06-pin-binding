// Live binding lab. Draws with the shared BindBoard() and recomputes with domain.js after every edit.
// State = one scene (the netlists, read-only) + one binding table (editable) + an op index (null = complete) + a
// selected layout terminal. Every count, issue and status shown is computed from that state; nothing is typed in.
import {BindBoard, escapeText as E, STATUS} from './board.js';
import {bindTrace, stateAtOp, verdicts, choices, clone, explainChange, setEntry, emptyBinding, termId, cmpCp} from './domain.js';
import {PSEUDO} from './pseudo.js';

export const LAB_SCENES = ['tiny', 'wrongNet', 'missingVdd', 'swapIO', 'typeSwap', 'dupDevice', 'unknownId', 'caseSens', 'reversed', 'dsSwap', 'empty', 'partial', 'keyOrder', 'nand', 'nandSwap', 'nor'];

const LT = {
  zh: {scene: '例子', clear: '清空表', restore: '恢复例子的表', devices: '器件表 devices', nets: '网络表 nets', key: '版图 id', value: '→ 原理图名', unbound: '（未绑定）', unknownOpt: v => `${v}（不存在）`, remove: '删除这一项', extra: '表里多出的键（不是版图 id）',
    step: '单步', stepBack: '后退一步', all: '走完', restart: '从头', undo: '撤销', redo: '重做', reset: '重置', snap: '存快照', export: '导出 JSON',
    sel: '选中的端子', none: '无', pickHint: '点图里左边的一个端子，或点下表的一行，看它怎样被改名、和谁比较。',
    termHead: ['端子', '版图网络', '查表得到', '原理图端子', '期望', '结果'], skipped: {"device-unbound": '器件未绑定，跳过', 'unknown-target': '目标不存在，跳过', 'type-mismatch': '类型不符，跳过'}, pending: '还没比较到',
    status: {match: '一致', mismatch: '不一致', unbound: '未绑定', 'pin-missing': '缺引脚'},
    verdict: {pass: '通过', incomplete: '不完整', fail: '不通过'}, overall: '总结论',
    v: {core: '核心计数', coverage: '覆盖', endpoints: '名字 · 一对一', types: '器件类型', pins: '端子'},
    vv: {ok: '✓ 干净', incomplete: '? 有缺项', fail: '× 有错误', none: '— 没有可比的'},
    issuesTitle: '问题清单', noIssues: '没有问题。',
    issue: {
      'unknown-layout-device': i => `器件表的键 ${i.id} 不是版图器件`, 'unknown-schematic-device': i => `${i.id} → ${i.target}：原理图里没有 ${i.target}`, 'duplicate-device-target': i => `${i.id} 和 ${i.other} 都指向 ${i.target}`,
      'unbound-layout-device': i => `版图器件 ${i.id} 没有项`, 'untargeted-schematic-device': i => `原理图器件 ${i.id} 没有被指到`,
      'unknown-layout-net': i => `网络表的键 ${i.id} 不是版图网络`, 'unknown-schematic-net': i => `${i.id} → ${i.target}：原理图里没有 ${i.target}`, 'duplicate-net-target': i => `${i.id} 和 ${i.other} 都指向 ${i.target}`,
      'unbound-layout-net': i => `版图网络 ${i.id} 没有项`, 'untargeted-schematic-net': i => `原理图网络 ${i.id} 没有被指到`},
    ops: {read: o => `读取表：器件 ${o.devices} 项，网络 ${o.nets} 项`, copy: o => `复制 ${o.key} → ${o.value}`, sort: o => `排序 ${o.part}：${o.pairs.map(p => p.join('→')).join(', ') || '（空）'}`, return: o => `返回：器件 ${o.deviceCount} 对，网络 ${o.netCount} 对（核心到此结束）`,
      index: o => `建集合：版图器件 ${o.layDevices}、原理图器件 ${o.schDevices}、版图网络 ${o.layNets}、原理图网络 ${o.schNets}`, entries: o => `逐项检查：${o.issues.length} 个错误`, coverage: o => `覆盖检查：${o.issues.length} 个缺项或漏指`,
      device: o => (o.skipped ? `${o.device} → ${o.schematic ?? '（无）'}：${({'device-unbound': '未绑定', 'unknown-target': '目标不存在', 'type-mismatch': `类型 ${o.type?.layoutType} ≠ ${o.type?.schematicType}`})[o.skipped]}，跳过` : `${o.device} → ${o.schematic}：类型 ${o.type.layoutType} = ${o.type.schematicType}`),
      pin: o => { const r = o.terminal; return r.status === 'unbound' ? `${r.device}.${r.pin}：${r.layoutNet} 没有项 → 未绑定` : r.status === 'pin-missing' ? `${r.device}.${r.pin}：缺引脚` : `${r.device}.${r.pin}：${r.layoutNet} → ${r.mapped}，期望 ${r.schematic}.${r.pin} = ${r.expected} → ${r.status === 'match' ? '一致' : '不一致'}`; },
      verdict: o => `结论：${({pass: '通过', incomplete: '不完整', fail: '不通过'})[o.verdict]}`},
    progress: (k, n) => `第 ${k} / ${n} 步（执行到一半：结论要等走完）`, done: '已走完。',
    why: {start: '改表里的一项，这里会用实际的端子说明变了什么、为什么。', edit: e => `${e.key}：${e.from ?? '（无）'} → ${e.to ?? '（无）'}`, terms: list => `端子变化：${list}`, noTerms: '没有端子的结果改变。', added: list => `新出现的问题：${list}`, removed: list => `消失的问题：${list}`, counts: (a, b) => `核心计数 ${a} → ${b}`, verdict: (a, b) => `结论 ${a} → ${b}`},
    snapTitle: '快照对比（之前 → 现在）', snapNone: '还没有快照。按“存快照”记住当前的表，再改它。', snapScene: '注意：快照来自另一个例子，比较没有意义。',
    fromFilm: (cue, t, partial) => `来自影片 ${cue}（${t}）的画面${partial ? '，执行到一半，保持部分状态' : ''}。`, back: '回到影片', challenge: t => `挑战：${t}。`, locked: '这个挑战不允许改这一项。',
    undone: '已撤销。', redone: '已重做。', resetDone: '已重置。', snapSaved: '已保存快照。', cleared: '已清空两张表。', restored: '已恢复例子的表。', exported: '已导出。'},
  en: {scene: 'Example', clear: 'Clear the table', restore: 'Restore the example\'s table', devices: 'Device map', nets: 'Net map', key: 'layout id', value: '→ schematic name', unbound: '(unbound)', unknownOpt: v => `${v} (does not exist)`, remove: 'Remove this entry', extra: 'Keys in the table that are not layout ids',
    step: 'Step', stepBack: 'Step back', all: 'Finish', restart: 'Restart', undo: 'Undo', redo: 'Redo', reset: 'Reset', snap: 'Snapshot', export: 'Export JSON',
    sel: 'Selected terminal', none: 'none', pickHint: 'Tap a terminal on the left of the picture, or a row of the table below, to see how it is renamed and what it is compared with.',
    termHead: ['terminal', 'layout net', 'looked up', 'schematic terminal', 'expected', 'result'], skipped: {'device-unbound': 'device unbound: skipped', 'unknown-target': 'target does not exist: skipped', 'type-mismatch': 'type mismatch: skipped'}, pending: 'not compared yet',
    status: {match: 'match', mismatch: 'mismatch', unbound: 'unbound', 'pin-missing': 'pin missing'},
    verdict: {pass: 'pass', incomplete: 'incomplete', fail: 'fail'}, overall: 'Overall',
    v: {core: 'core counts', coverage: 'coverage', endpoints: 'names · one-to-one', types: 'device types', pins: 'terminals'},
    vv: {ok: '✓ clean', incomplete: '? gaps', fail: '× errors', none: '— nothing to compare'},
    issuesTitle: 'Issues', noIssues: 'No issues.',
    issue: {
      'unknown-layout-device': i => `device key ${i.id} is not a layout device`, 'unknown-schematic-device': i => `${i.id} → ${i.target}: the schematic has no ${i.target}`, 'duplicate-device-target': i => `${i.id} and ${i.other} both point to ${i.target}`,
      'unbound-layout-device': i => `layout device ${i.id} has no entry`, 'untargeted-schematic-device': i => `schematic device ${i.id} is nobody's target`,
      'unknown-layout-net': i => `net key ${i.id} is not a layout net`, 'unknown-schematic-net': i => `${i.id} → ${i.target}: the schematic has no ${i.target}`, 'duplicate-net-target': i => `${i.id} and ${i.other} both point to ${i.target}`,
      'unbound-layout-net': i => `layout net ${i.id} has no entry`, 'untargeted-schematic-net': i => `schematic net ${i.id} is nobody's target`},
    ops: {read: o => `read the tables: ${o.devices} device entries, ${o.nets} net entries`, copy: o => `copy ${o.key} → ${o.value}`, sort: o => `sort ${o.part}: ${o.pairs.map(p => p.join('→')).join(', ') || '(empty)'}`, return: o => `return: ${o.deviceCount} device pairs, ${o.netCount} net pairs (the core ends here)`,
      index: o => `build sets: ${o.layDevices} layout devices, ${o.schDevices} schematic devices, ${o.layNets} layout nets, ${o.schNets} schematic nets`, entries: o => `check each entry: ${o.issues.length} errors`, coverage: o => `check coverage: ${o.issues.length} gaps or missed targets`,
      device: o => (o.skipped ? `${o.device} → ${o.schematic ?? '(none)'}: ${({'device-unbound': 'unbound', 'unknown-target': 'target does not exist', 'type-mismatch': `type ${o.type?.layoutType} ≠ ${o.type?.schematicType}`})[o.skipped]}, skipped` : `${o.device} → ${o.schematic}: type ${o.type.layoutType} = ${o.type.schematicType}`),
      pin: o => { const r = o.terminal; return r.status === 'unbound' ? `${r.device}.${r.pin}: ${r.layoutNet} has no entry → unbound` : r.status === 'pin-missing' ? `${r.device}.${r.pin}: pin missing` : `${r.device}.${r.pin}: ${r.layoutNet} → ${r.mapped}, expected ${r.schematic}.${r.pin} = ${r.expected} → ${r.status}`; },
      verdict: o => `verdict: ${o.verdict}`},
    progress: (k, n) => `step ${k} of ${n} (half-way: the verdict waits until the end)`, done: 'Finished.',
    why: {start: 'Change one entry of the table and this note explains, with the actual terminals, what changed and why.', edit: e => `${e.key}: ${e.from ?? '(none)'} → ${e.to ?? '(none)'}`, terms: list => `Terminals that changed: ${list}`, noTerms: 'No terminal result changed.', added: list => `New issues: ${list}`, removed: list => `Issues gone: ${list}`, counts: (a, b) => `Core counts ${a} → ${b}`, verdict: (a, b) => `Verdict ${a} → ${b}`},
    snapTitle: 'Snapshot comparison (before → now)', snapNone: 'No snapshot yet. Press Snapshot to remember this table, then change it.', snapScene: 'Note: the snapshot comes from another example, so the comparison means nothing.',
    fromFilm: (cue, t, partial) => `Frame from film cue ${cue} (${t})${partial ? ', half-run: kept as a partial state' : ''}.`, back: 'Back to the film', challenge: t => `Challenge: ${t}.`, locked: 'This challenge does not allow changing that.',
    undone: 'Undone.', redone: 'Redone.', resetDone: 'Reset.', snapSaved: 'Snapshot saved.', cleared: 'Both maps cleared.', restored: 'The example\'s table is back.', exported: 'Exported.'},
};

const counts = v => `${v.core.deviceCount} + ${v.core.netCount}`;
const tone = s => (s === 'ok' ? 'ok' : s === 'fail' ? 'bad' : s === 'none' ? 'muted' : 'gap');

export function createLab(root, {fixtures, lang, onChange = () => {}}) {
  const T = LT[lang];
  const fromScene = id => ({scene: id, binding: clone(fixtures[id].design.binding), step: null, sel: null});
  let st = fromScene('tiny');
  let ui = {why: null, message: '', banner: '', snapshot: null, returnTo: null, pane: 'table'};
  const undo = [], redo = [];
  let spec = null; // active challenge spec

  root.innerHTML = `
  <div class="lab-controls">
    <label>${E(T.scene)} <select data-k="scene">${LAB_SCENES.map(id => `<option value="${id}">${E(fixtures[id].title[lang])}</option>`).join('')}</select></label>
    <button type="button" class="btn small" data-a="clear">${E(T.clear)}</button><button type="button" class="btn small" data-a="restore">${E(T.restore)}</button>
  </div>
  <div class="lab-banner" data-k="banner" hidden></div>
  <div class="lab-tabs" role="tablist">${['table', 'board', 'steps', 'checks'].map(p => `<button type="button" role="tab" data-pane="${p}">${E((lang === 'zh' ? {table: '表', board: '图', steps: '步骤', checks: '结论'} : {table: 'Table', board: 'Picture', steps: 'Steps', checks: 'Verdicts'})[p])}</button>`).join('')}</div>
  <div class="lab-verdicts" data-k="verdicts" aria-live="polite"></div>
  <div class="lab-main">
    <div class="lab-col lab-col-a">
      <div class="lab-pane" data-p="board"><div class="lab-board" data-k="board"></div>
        <p class="small muted" data-k="selline"></p></div>
      <div class="lab-pane" data-p="table"><div class="lab-edit" data-k="edit"></div></div>
    </div>
    <div class="lab-col lab-col-b">
      <div class="lab-pane" data-p="steps">
        <div class="lab-row"><button type="button" class="btn small" data-a="restart">${E(T.restart)}</button><button type="button" class="btn small" data-a="back">${E(T.stepBack)}</button><button type="button" class="btn small primary" data-a="step">${E(T.step)}</button><button type="button" class="btn small" data-a="all">${E(T.all)}</button></div>
        <p class="scanlog" data-k="steplog"></p>
        <div class="code lab-code" data-k="code"></div>
      </div>
      <div class="lab-pane" data-p="checks">
        <div class="table-wrap"><table class="contrib terms" data-k="terms"></table></div>
        <h4>${E(T.issuesTitle)}</h4><ul class="lab-issues" data-k="issues"></ul>
      </div>
      <div class="lab-pane lab-pane-always">
        <div class="lab-row"><button type="button" class="btn small" data-a="undo">${E(T.undo)}</button><button type="button" class="btn small" data-a="redo">${E(T.redo)}</button><button type="button" class="btn small" data-a="reset">${E(T.reset)}</button>
          <button type="button" class="btn small" data-a="snap">${E(T.snap)}</button><button type="button" class="btn small" data-a="export">${E(T.export)}</button></div>
        <p class="lab-status" data-k="status" aria-live="polite"></p>
        <div class="lab-why" data-k="why"></div>
        <div class="lab-snap" data-k="snapout"></div>
        <div class="lab-share" data-k="share"></div>
      </div>
    </div>
  </div>`;
  const $ = k => root.querySelector(`[data-k="${k}"]`);

  const design = () => fixtures[st.scene].design;
  const trace = () => bindTrace(design(), st.binding);
  const commit = (next, why = null, msg = '') => {
    undo.push(clone(st)); if (undo.length > 200) undo.shift(); redo.length = 0;
    st = next; ui.why = why; ui.message = msg; render(); onChange(api);
  };

  function editRows() {
    const d = design(), C = choices(d), b = st.binding;
    const lock = part => spec?.lockPart === part;
    const sel = (part, key, opts) => {
      const has = Object.prototype.hasOwnProperty.call(b[part], key);
      const v = has ? b[part][key] : '';
      const extra = has && !opts.includes(v) ? `<option value="${E(v)}" selected>${E(T.unknownOpt(v))}</option>` : '';
      return `<select data-part="${part}" data-key="${E(key)}"${lock(part) ? ' disabled' : ''} aria-label="${E(key)}"><option value=""${has ? '' : ' selected'}>${E(T.unbound)}</option>${opts.map(o => `<option value="${E(o)}"${has && v === o ? ' selected' : ''}>${E(o)}</option>`).join('')}${extra}</select>`;
    };
    const v = verdicts(d, b);
    const flagged = new Map();
    for (const i of v.check.validation.issues) {
      const part = i.code.endsWith('device') || i.code.includes('-device') ? 'devices' : 'nets';
      if (i.code.startsWith('unknown') || i.code.startsWith('duplicate') || i.code.startsWith('unbound')) flagged.set(`${part}|${i.id}`, i.code.startsWith('unbound') ? 'gap' : 'bad');
    }
    const block = (part, keys, opts, title) => `<div><h4>${E(title)}</h4><table class="contrib bindtab"><thead><tr><th>${E(T.key)}</th><th>${E(T.value)}</th></tr></thead><tbody>${keys.map(k => `<tr class="${flagged.get(`${part}|${k}`) ?? ''}"><td><code>${E(k)}</code></td><td>${sel(part, k, opts)}</td></tr>`).join('')}</tbody></table></div>`;
    const extraKeys = ['devices', 'nets'].flatMap(part => Object.keys(b[part]).filter(k => !(part === 'devices' ? C.layDevices : C.layNets).includes(k)).sort(cmpCp).map(k => ({part, k})));
    return `<div class="bind-blocks">${block('devices', C.layDevices, C.schDevices, T.devices)}${block('nets', C.layNets, C.schNets, T.nets)}</div>
      ${extraKeys.length ? `<h4>${E(T.extra)}</h4><table class="contrib bindtab"><tbody>${extraKeys.map(({part, k}) => `<tr class="bad"><td><code>${E(k)}</code></td><td><code>→ ${E(b[part][k])}</code> <button type="button" class="btn small" data-rm="${part}" data-key="${E(k)}"${lock(part) ? ' disabled' : ''} aria-label="${E(T.remove)} ${E(k)}">×</button></td></tr>`).join('')}</tbody></table>` : ''}`;
  }

  function render() {
    const d = design(), tr = trace(), n = tr.ops.length - 1;
    const k = st.step === null ? n : Math.min(st.step, n);
    const s = stateAtOp(tr, k);
    const v = verdicts(d, st.binding);
    const complete = s.complete;
    root.querySelector('[data-k="scene"]').value = st.scene;
    root.querySelector('[data-k="scene"]').disabled = Boolean(spec?.lockScene);
    // verdict strip: four separate verdicts plus the core counts and the overall verdict (only when complete)
    const vs = [['core', counts(v), 'muted'], ['coverage', T.vv[v.coverage === 'ok' ? 'ok' : 'incomplete'], tone(v.coverage)], ['endpoints', T.vv[v.endpoints], tone(v.endpoints)], ['types', T.vv[v.types], tone(v.types)],
      ['pins', `${v.check.pins.match}✓ ${v.check.pins.mismatch}× ${v.check.pins.unbound}?`, tone(v.pins)]];
    $('verdicts').innerHTML = `${vs.map(([key, val, t]) => `<div class="vb ${complete ? t : 'muted'}"><span>${E(T.v[key])}</span><b>${E(complete || key === 'core' ? val : '…')}</b></div>`).join('')}
      <div class="vb overall ${complete ? (v.verdict === 'pass' ? 'ok' : v.verdict === 'fail' ? 'bad' : 'gap') : 'muted'}" data-k="overall"><span>${E(T.overall)}</span><b>${E(complete ? T.verdict[v.verdict] : '…')}</b></div>`;
    // board
    const view = {design: d, binding: st.binding, sel: st.sel ?? (s.op.op === 'pin' ? termId(s.op.terminal) : null)};
    if (complete) view.check = tr.check; else if (s.phase === 'extension') { view.state = s; view.types = s.devices.map(o => o.type).filter(Boolean); } else { view.state = s; view.copiedOnly = true; }
    if (!complete) view.partial = {k, n};
    if (s.op.op === 'copy') view.hiRow = {part: s.op.part, key: s.op.key};
    const big = d.layout.devices.length > 2;
    $('board').innerHTML = BindBoard(view, {width: 760, height: big ? 640 : 440, lang, compact: false, font: big ? 15 : 17, id: 'lab-board', pickable: true});
    const selT = st.sel ? tr.check.pins.terminals.find(r => termId(r) === st.sel) : null;
    $('selline').textContent = st.sel ? `${T.sel}: ${st.sel}${selT ? ` · ${selT.layoutNet} → ${selT.mapped ?? '—'} · ${selT.schematic}.${selT.pin} = ${selT.expected ?? '—'} · ${T.status[selT.status]}` : ''}` : T.pickHint;
    // editor
    $('edit').innerHTML = editRows();
    // stepper
    $('steplog').textContent = `${k} / ${n} · ${T.ops[s.op.op](s.op)}${complete ? '' : ` · ${T.progress(k, n)}`}`;
    $('code').innerHTML = PSEUDO[lang].map((l, i) => `<div class="${s.op.line === i + 1 ? 'hl' : ''}${i === 6 ? ' ext-start' : ''}"><i>${i + 1}</i>${E(l)}</div>`).join('');
    // terminals: compared so far (partial) or all (complete); skipped devices listed with their reason
    const shown = complete ? tr.check.pins.terminals : s.terminals;
    const shownIds = new Set(shown.map(termId));
    const all = tr.check.pins.terminals;
    const rows = all.map(r => {
      const on = shownIds.has(termId(r));
      const stt = STATUS[r.status];
      return `<tr data-term="${E(termId(r))}" class="${st.sel === termId(r) ? 'sel' : ''}${on ? '' : ' pending'}"><td><code>${E(termId(r))}</code></td><td><code>${E(r.layoutNet ?? '—')}</code></td><td><code>${on ? E(r.mapped ?? '—') : '…'}</code></td><td><code>${E(`${r.schematic}.${r.pin}`)}</code></td><td><code>${E(r.expected ?? '—')}</code></td><td>${on ? `<span style="color:${stt.c}">${stt.mark} ${E(T.status[r.status])}</span>` : `<span class="muted">${E(T.pending)}</span>`}</td></tr>`;
    }).join('');
    const sk = tr.check.pins.skipped.filter(x => complete || s.devices.some(o => o.device === x.device)).map(x => `<tr class="skip"><td><code>${E(x.device)}.*</code></td><td colspan="5">${E(T.skipped[x.reason])}${x.schematic ? ` (${E(x.device)} → ${E(x.schematic)})` : ''}</td></tr>`).join('');
    $('terms').innerHTML = `<thead><tr>${T.termHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows}${sk}</tbody>`;
    const issues = v.check.validation.issues;
    $('issues').innerHTML = issues.length ? issues.slice(0, 40).map(i => `<li class="${i.code.startsWith('unbound') || i.code.startsWith('untargeted') ? 'gap' : 'bad'}">${E(T.issue[i.code](i))}</li>`).join('') + (issues.length > 40 ? `<li>… +${issues.length - 40}</li>` : '') : `<li class="ok">${E(T.noIssues)}</li>`;
    // status, why, snapshot, banner
    $('status').textContent = ui.message || (complete ? T.done : T.progress(k, n));
    $('why').innerHTML = ui.why ? ui.why : E(T.why.start);
    if (ui.snapshot) {
      const same = ui.snapshot.scene === st.scene;
      const ex = same ? explainChange(d, ui.snapshot.binding, st.binding) : null;
      $('snapout').innerHTML = `<h4>${E(T.snapTitle)}</h4>${same ? describe(ex) : `<p class="badc">${E(T.snapScene)}</p>`}`;
    } else $('snapout').innerHTML = `<p class="small muted">${E(T.snapNone)}</p>`;
    const banner = $('banner');
    banner.hidden = !ui.banner;
    banner.innerHTML = ui.banner ? `${E(ui.banner)}${ui.returnTo ? ` <button type="button" class="btn small" data-a="return">${E(T.back)}</button>` : ''}` : '';
    root.dataset.pane = ui.pane;
    root.querySelectorAll('.lab-tabs [data-pane]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.pane === ui.pane)));
    root.querySelectorAll('[data-a="undo"]').forEach(b => { b.disabled = !undo.length; });
    root.querySelectorAll('[data-a="redo"]').forEach(b => { b.disabled = !redo.length; });
    api.onRender?.(api);
  }

  function describe(ex) {
    const st2 = s => T.status[s] ?? (lang === 'zh' ? '跳过' : 'skipped');
    const parts = [];
    if (ex.edits.length) parts.push(ex.edits.map(T.why.edit).join('; '));
    parts.push(ex.terminals.length ? T.why.terms(ex.terminals.map(x => `${x.terminal} ${st2(x.from)} → ${st2(x.to)}`).join(', ')) : T.why.noTerms);
    const iss = list => list.slice(0, 6).map(i => T.issue[i.code]?.(i) ?? i.code).join('; ') + (list.length > 6 ? ` … +${list.length - 6}` : '');
    if (ex.issuesAdded.length) parts.push(T.why.added(iss(ex.issuesAdded)));
    if (ex.issuesRemoved.length) parts.push(T.why.removed(iss(ex.issuesRemoved)));
    parts.push(T.why.counts(`${ex.counts.before.deviceCount} + ${ex.counts.before.netCount}`, `${ex.counts.after.deviceCount} + ${ex.counts.after.netCount}`));
    parts.push(T.why.verdict(T.verdict[ex.verdict.before], T.verdict[ex.verdict.after]));
    return parts.map(p => `<p>${E(p)}</p>`).join('');
  }

  function editEntry(part, key, value) {
    if (spec?.lockPart === part) { ui.message = T.locked; render(); return; }
    const before = st.binding;
    const after = setEntry(before, part, key, value || null);
    commit({...st, binding: after, step: null}, describe(explainChange(design(), before, after)));
  }

  root.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.k === 'scene') { if (spec?.lockScene) { ui.message = T.locked; render(); return; } commit(fromScene(t.value), null, ''); return; }
    if (t.dataset.part) editEntry(t.dataset.part, t.dataset.key, t.value);
  });
  root.addEventListener('click', e => {
    const tab = e.target.closest('.lab-tabs [data-pane]');
    if (tab) { ui.pane = tab.dataset.pane; render(); return; }
    const term = e.target.closest('[data-term]');
    if (term) { st = {...st, sel: st.sel === term.dataset.term ? null : term.dataset.term}; ui.message = ''; render(); onChange(api); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) { editEntry(rm.dataset.rm, rm.dataset.key, null); return; }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    const n = trace().ops.length - 1, k = st.step === null ? n : st.step;
    if (a === 'step') { st = {...st, step: k + 1 >= n ? null : k + 1}; ui.message = ''; render(); }
    else if (a === 'back') { st = {...st, step: Math.max(0, k - 1)}; ui.message = ''; render(); }
    else if (a === 'restart') { st = {...st, step: 0}; ui.message = ''; render(); }
    else if (a === 'all') { st = {...st, step: null}; ui.message = ''; render(); }
    else if (a === 'undo' && undo.length) { redo.push(clone(st)); st = undo.pop(); ui.why = null; ui.message = T.undone; render(); onChange(api); }
    else if (a === 'redo' && redo.length) { undo.push(clone(st)); st = redo.pop(); ui.why = null; ui.message = T.redone; render(); onChange(api); }
    else if (a === 'reset') commit(spec ? {...fromScene(spec.scene), binding: clone(spec.start ?? fixtures[spec.scene].design.binding)} : fromScene(st.scene), null, T.resetDone);
    else if (a === 'clear') { if (spec?.lockPart) { ui.message = T.locked; render(); return; } commit({...st, binding: emptyBinding(), step: null}, describe(explainChange(design(), st.binding, emptyBinding())), T.cleared); }
    else if (a === 'restore') { if (spec?.lockPart) { ui.message = T.locked; render(); return; } const b = clone(fixtures[st.scene].design.binding); commit({...st, binding: b, step: null}, describe(explainChange(design(), st.binding, b)), T.restored); }
    else if (a === 'snap') { ui.snapshot = {scene: st.scene, binding: clone(st.binding)}; ui.message = T.snapSaved; render(); }
    else if (a === 'export') {
      const v = verdicts(design(), st.binding);
      const blob = new Blob([JSON.stringify({lesson: 'lvs-lesson06-pin-binding', scene: st.scene, binding: st.binding, result: v.result, verdict: v.verdict, terminals: v.check.pins.terminals, issues: v.check.validation.issues}, null, 2)], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement('a'), {href: url, download: `lvs06-${st.scene}.json`});
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      ui.message = T.exported; render();
    } else if (a === 'return' && ui.returnTo) { const back = ui.returnTo; ui.returnTo = null; ui.banner = ''; render(); back(); }
  });
  root.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('rect[data-term]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', {bubbles: true})); }
  });

  const api = {
    getState: () => clone(st),
    snapshot: () => ({scene: st.scene, binding: clone(st.binding), step: st.step, sel: st.sel}),
    ops: () => ({undo: undo.length}),
    activeChallenge: () => spec?.id ?? null,
    /** Frame-to-lab handoff from a film (timeline.labHandoff) or a phone link (snapshot.js). */
    load(h, {returnTo = null, banner = null} = {}) {
      if (!h || !fixtures[h.scene]) return false;
      spec = null;
      commit({scene: h.scene, binding: clone(h.binding ?? fixtures[h.scene].design.binding), step: Number.isInteger(h.step) ? h.step : null, sel: h.sel ?? null}, null, '');
      ui.returnTo = returnTo;
      ui.banner = banner ?? (h.cueId ? T.fromFilm(h.cueId, `${Number(h.time ?? 0).toFixed(2)} s`, h.step !== null && h.step !== undefined) : '');
      render();
      return true;
    },
    setup(ch) {
      spec = ch;
      commit({scene: ch.scene, binding: clone(ch.start ?? fixtures[ch.scene].design.binding), step: null, sel: null}, null, '');
      ui.banner = T.challenge(ch.title?.[lang] ?? ch.id); ui.returnTo = null; render();
    },
    clearChallenge() { spec = null; ui.banner = ''; render(); },
    save: () => ({st: clone(st), snapshot: ui.snapshot, pane: ui.pane}),
    restore(s) {
      if (!s?.st || !fixtures[s.st.scene] || !s.st.binding?.devices || !s.st.binding?.nets) return;
      st = {scene: s.st.scene, binding: s.st.binding, step: Number.isInteger(s.st.step) ? s.st.step : null, sel: typeof s.st.sel === 'string' ? s.st.sel : null};
      ui.snapshot = s.snapshot ?? null; ui.pane = s.pane ?? 'table'; render();
    },
    setMessage(m) { ui.message = m; render(); },
    shareHost: () => $('share'),
    onRender: null,
    edit: editEntry,
  };
  render();
  return api;
}
