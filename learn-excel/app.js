/* Learn Excel: page logic */
{
const { CHAPTERS: CH, LESSONS } = COURSE;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
const ICON = {
  left: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  right: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  check: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><path d="m5 12 5 5 9-10"/></svg>'
};
const COLORS = ['#5ef2c2', '#8fb3ff', '#ffd166', '#ff8fa3', '#b18cff', '#6fe3ff', '#ffb36b'];
const ERRTXT = {
  '#DIV/0!': 'Something is divided by zero, or by an empty cell.',
  '#NAME?': 'Excel doesn\'t recognise a name in the formula: often a misspelt function, or text without quotes.',
  '#VALUE!': 'A value of the wrong type was used, for example text in arithmetic.',
  '#N/A': 'A lookup didn\'t find what it was looking for.',
  '#REF!': 'The formula refers to cells that don\'t exist.',
  '#NUM!': 'A number is invalid for this calculation.',
  '#SPILL!': 'The result needs more cells, but something is in the way.',
  '#CALC!': 'The calculation produced an empty result.'
};

/* ---------- state ---------- */
const S = { l: 0, s: 0, book: null, sel: 'A1', fb: null, showF: false, tool: null, done: new Set(store.get('lx-done', [])) };
const ed = $('ed');
function buildBook(st) {
  const b = new XL.Book();
  if (st.names) for (const [k, v] of Object.entries(st.names)) b.names.set(k, v);
  b.load(st.data || {});
  if (st.fmt) for (const [r, f] of Object.entries(st.fmt)) b.setFmt(r, f);
  if (st.fill) b.fill(...st.fill);
  return b;
}
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('lx-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() { $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0); try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ } }
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => fit()); } }

function initTool(st) {
  const t = st.tool; if (!t) return null;
  const T = JSON.parse(JSON.stringify(t));
  if (t.type === 'cf') T.rules = T.rules || [];
  if (t.type === 'pq') { T.view = T.steps.length; }
  if (t.type === 'sort') { T.col = null; T.dir = 1; T.hidden = new Set(); T.fcol = null; T.fval = ''; }
  if (t.type === 'goal') T.msg = '';
  return T;
}
function go(l, s) {
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s; S.fb = null;
  const L = LESSONS[l], st = L.steps[s];
  S.book = buildBook(st);
  S.tool = initTool(st);
  S.sel = (st.target || st.sel || (st.tool && st.tool.range && st.tool.range.split(':')[0]) || 'A1').toUpperCase();
  if (st.goal && st.start != null && st.target) { S.book.set(st.target, st.start); if (st.fillTo) S.book.fill(st.target, st.fillTo); }
  ed.value = S.book.raw(S.sel);
  if (s === L.steps.length - 1 && !st.goal) markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  render();
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };

/* ---------- committing a cell ---------- */
function commit() {
  const st = LESSONS[S.l].steps[S.s];
  const v = ed.value.trim();
  if (S.tool && S.tool.type === 'dv' && S.tool.list && inRange(S.sel, S.tool.range) && v !== '') {
    const items = S.tool.list.split(',').map(x => x.trim().toLowerCase());
    if (!items.includes(v.toLowerCase())) { S.fb = { ok: false, m: `"${v}" isn't allowed here: this cell only accepts ${S.tool.list.split(',').map(x => x.trim()).join(', ')}.` }; render(); return; }
  }
  S.book.set(S.sel, v);
  if (st.goal && st.target && S.sel === st.target.toUpperCase() && st.fillTo) S.book.fill(st.target, st.fillTo);
  if ([...S.book.cells.keys()].some(a => XL.isErr(S.book.get(a)))) GAME.error();
  if (st.goal && !st.tool && st.target && S.sel === st.target.toUpperCase()) checkFormula(st);
  render();
}
function rangeDisplay(b, r) { return b.addrs(r).map(a => [a, b.display(a)]); }
function checkFormula(st) {
  const rng = st.checkRange || st.fillTo || st.target;
  const want = buildBook(st); want.set(st.target, st.sol); if (st.fillTo) want.fill(st.target, st.fillTo);
  const W = rangeDisplay(want, rng), U = rangeDisplay(S.book, rng);
  const raw = S.book.raw(st.target).toUpperCase();
  let m = null;
  if (st.check === 'text') { if (String(S.book.get(st.target)).trim().toUpperCase() !== String(st.sol).toUpperCase()) m = `Not quite: ${st.target} holds "${S.book.display(st.target)}".`; }
  else {
    const bad = U.findIndex(([, v], i) => v !== W[i][1]);
    if (bad >= 0) m = `Not quite yet: ${U[bad][0]} shows ${U[bad][1] === '' ? 'nothing' : U[bad][1]}, but it should show ${W[bad][1] === '' ? 'nothing' : W[bad][1]}.`;
    else if (!raw.startsWith('=')) m = 'The value is right, but type a formula (starting with =) so it updates when the data changes.';
    else if (st.must) { const miss = st.must.find(f => !raw.includes(f.toUpperCase())); if (miss) m = `The result is right, but this exercise asks you to use ${miss}.`; }
  }
  S.fb = m ? { ok: false, m } : { ok: true, m: 'Correct. Nice work!' };
  if (!m) { GAME.solved(S.l, S.s); markDone(); }
}
function inRange(a, r) { if (!r) return false; return S.book.addrs(r).includes(a.toUpperCase()); }

/* ---------- tools ---------- */
function headerCols(range) { const [a, b] = range.split(':'); const A = XL.parseAddr(a), B = XL.parseAddr(b); const out = []; for (let c = A.c; c <= B.c; c++) out.push({ col: XL.colName(c), name: S.book.display(XL.colName(c) + A.r) }); return { A, B, cols: out }; }
function tableOf(book, range) { const [a, b] = range.split(':'); const A = XL.parseAddr(a), B = XL.parseAddr(b); const rows = []; for (let r = A.r; r <= B.r; r++) { const row = []; for (let c = A.c; c <= B.c; c++) row.push(book.get(XL.colName(c) + r)); rows.push(row); } return rows; }
function applySort(book, range, col, dir) {
  const { A, B } = headerCols(range); const ci = XL.colNum(col) - A.c;
  const rows = []; for (let r = A.r + 1; r <= B.r; r++) { const row = []; for (let c = A.c; c <= B.c; c++) row.push(book.raw(XL.colName(c) + r)); rows.push(row); }
  const val = x => { const n = +x; return x !== '' && !isNaN(n) ? n : String(x).toLowerCase(); };
  rows.sort((x, y) => { const a = val(x[ci]), b = val(y[ci]); const t = typeof a === typeof b ? (a < b ? -1 : a > b ? 1 : 0) : (typeof a === 'number' ? -1 : 1); return dir * t; });
  rows.forEach((row, i) => row.forEach((v, j) => { const ad = XL.colName(A.c + j) + (A.r + 1 + i); if (v === '') book.cells.delete(ad); else book.cells.set(ad, { raw: v, ast: null, perr: null }); }));
  book.recalc();
}
function cfHits(book, range, rule) {
  const addrs = book.addrs(range); const vals = addrs.map(a => book.get(a)); const nums = vals.filter(v => typeof v === 'number');
  const hit = new Set();
  const avg = nums.reduce((s, v) => s + v, 0) / (nums.length || 1);
  const sorted = [...nums].sort((a, b) => b - a);
  addrs.forEach((a, i) => {
    const v = vals[i]; const n = typeof v === 'number';
    const x = +rule.v, y = +rule.v2;
    let h = false;
    switch (rule.rule) {
      case 'gt': h = n && v > x; break; case 'lt': h = n && v < x; break;
      case 'between': h = n && v >= Math.min(x, y) && v <= Math.max(x, y); break;
      case 'eq': h = String(v).toLowerCase() === String(rule.v).toLowerCase(); break;
      case 'text': h = v != null && String(v).toLowerCase().includes(String(rule.v).toLowerCase()); break;
      case 'top': h = n && v >= (sorted[Math.min(x, sorted.length) - 1] ?? Infinity); break;
      case 'bottom': h = n && v <= ([...sorted].reverse()[Math.min(x, sorted.length) - 1] ?? -Infinity); break;
      case 'above': h = n && v > avg; break;
      case 'dupes': h = v != null && vals.filter(w => String(w).toLowerCase() === String(v).toLowerCase()).length > 1; break;
    }
    if (h) hit.add(a);
  });
  return hit;
}
function pivotOf(book, T) {
  if (!T.val) return null;
  const rows = tableOf(book, T.range); const head = rows.shift().map(String);
  const ri = T.rows ? head.indexOf(T.rows) : -1, ci = T.cols ? head.indexOf(T.cols) : -1, vi = head.indexOf(T.val);
  const keyR = r => ri >= 0 ? String(r[ri]) : 'Total', keyC = r => ci >= 0 ? String(r[ci]) : T.val;
  const R = [...new Set(rows.map(keyR))].sort(), Cc = [...new Set(rows.map(keyC))].sort();
  const aggf = vs => { const n = vs.filter(v => typeof v === 'number'); switch (T.agg) { case 'count': return vs.filter(v => v != null && v !== '').length; case 'average': return n.length ? n.reduce((s, v) => s + v, 0) / n.length : null; case 'max': return n.length ? Math.max(...n) : null; case 'min': return n.length ? Math.min(...n) : null; default: return n.reduce((s, v) => s + v, 0); } };
  const cell = (r, c) => { const m = rows.filter(x => (r == null || keyR(x) === r) && (c == null || keyC(x) === c)); return m.length ? aggf(m.map(x => x[vi])) : null; };
  const body = R.map(r => [r, ...Cc.map(c => cell(r, c)), ...(ci >= 0 ? [cell(r, null)] : [])]);
  const total = ['Grand Total', ...Cc.map(c => cell(null, c)), ...(ci >= 0 ? [cell(null, null)] : [])];
  const aggName = { sum: 'Sum', count: 'Count', average: 'Average', max: 'Max', min: 'Min' }[T.agg];
  return { head: [T.rows || '', ...(ci >= 0 ? Cc : [`${aggName} of ${T.val}`]), ...(ci >= 0 ? ['Grand Total'] : [])], body: ri >= 0 ? body : [], total, title: `${aggName} of ${T.val}` };
}
const PQ = {
  trim: ['Trim text', rows => rows.map(r => r.map(v => typeof v === 'string' ? v.trim().replace(/ +/g, ' ') : v))],
  proper: ['Capitalize Each Word', rows => rows.map(r => r.map(v => typeof v === 'string' ? v.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, a, b) => a + b.toUpperCase()) : v))],
  upper: ['UPPERCASE', rows => rows.map(r => r.map(v => typeof v === 'string' ? v.toUpperCase() : v))],
  lower: ['lowercase', rows => rows.map(r => r.map(v => typeof v === 'string' ? v.toLowerCase() : v))],
  blank: ['Remove blank rows', rows => rows.filter(r => r.some(v => v != null && String(v).trim() !== ''))],
  dupes: ['Remove duplicates', rows => { const seen = new Set(); return rows.filter(r => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }); }],
  number: ['Change type: number', rows => rows.map(r => r.map(v => typeof v === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? +v : v))]
};
function pqRun(book, steps, upto) {
  const all = tableOf(book, usedRange(book)); const head = all.shift();
  let rows = all.map(r => r.map(v => v == null ? '' : v));
  steps.slice(0, upto).forEach(s => { rows = PQ[s][1](rows); });
  return { head, rows };
}
function usedRange(book) { let mr = 1, mc = 1; for (const a of book.cells.keys()) { const p = XL.parseAddr(a); mr = Math.max(mr, p.r); mc = Math.max(mc, p.c); } return `A1:${XL.colName(mc)}${mr}`; }
function goalSeek(book, set, to, change) {
  const f = x => { book.set(change, String(x)); const v = book.get(set); return typeof v === 'number' ? v - to : NaN; };
  let x0 = +book.get(change) || 0, x1 = x0 === 0 ? 1 : x0 * 1.1, f0 = f(x0), f1 = f(x1);
  for (let i = 0; i < 100 && isFinite(f1); i++) {
    if (Math.abs(f1) < 1e-9) break;
    const d = f1 - f0; if (d === 0) break;
    const x2 = x1 - f1 * (x1 - x0) / d; x0 = x1; f0 = f1; x1 = x2; f1 = f(x1);
  }
  const ok = isFinite(f1) && Math.abs(f1) < 1e-6;
  book.set(change, String(+x1.toPrecision(12)));
  return ok;
}

/* ---------- render ---------- */
function extent() {
  let mr = 6, mc = 4;
  const bump = a => { const p = XL.parseAddr(a); if (p) { mr = Math.max(mr, p.r); mc = Math.max(mc, p.c); } };
  for (const a of S.book.cells.keys()) bump(a);
  for (const k of S.book.spill.keys()) if (!k.startsWith('#')) bump(k);
  const st = LESSONS[S.l].steps[S.s];
  [st.target, st.fillTo && st.fillTo.split(':')[1], st.checkRange && st.checkRange.split(':')[1], S.sel].filter(Boolean).forEach(bump);
  return { mr: Math.min(mr + 1, 22), mc: Math.min(mc + 1, 14) };
}
function renderSheet() {
  const st = LESSONS[S.l].steps[S.s], b = S.book, { mr, mc } = extent();
  const tgt = new Set(st.goal && st.target ? b.addrs(st.checkRange || st.fillTo || st.target) : []);
  const T = S.tool;
  const cfSet = new Set(); let bars = null;
  const scale = new Map();
  if (T && T.type === 'cf') for (const r of T.rules) { if (r.rule === 'scale') { const as = b.addrs(T.range).filter(a => typeof b.get(a) === 'number'); const ns = as.map(a => b.get(a)); const lo = Math.min(...ns), hi = Math.max(...ns); as.forEach(a => { const f = hi > lo ? (b.get(a) - lo) / (hi - lo) : 1; scale.set(a, `rgba(94,242,194,${(0.08 + f * 0.55).toFixed(2)})`); }); } else if (r.rule === 'bars') { const ns = b.addrs(T.range).map(a => b.get(a)).filter(v => typeof v === 'number'); bars = { max: Math.max(...ns, 0) }; } else cfHits(b, T.range, r).forEach(a => cfSet.add(a)); }
  const dvSet = new Set(T && T.type === 'dv' && T.list ? b.addrs(T.range) : []);
  const hidden = T && T.type === 'sort' ? T.hidden : new Set();
  let html = '<table class="grid"><thead><tr><th></th>';
  for (let c = 1; c <= mc; c++) html += `<th>${XL.colName(c)}</th>`;
  html += '</tr></thead><tbody>';
  for (let r = 1; r <= mr; r++) {
    if (hidden.has(r)) continue;
    html += `<tr><th>${r}</th>`;
    for (let c = 1; c <= mc; c++) {
      const a = XL.addr(c, r), raw = b.raw(a), v = b.get(a);
      const isF = raw.startsWith('='), spl = !b.cells.has(a) && b.spill.has(a);
      let txt = S.showF && isF ? raw : b.display(a);
      const cls = [typeof v === 'number' && !(S.showF && isF) ? 'n' : '', typeof v === 'boolean' ? 'b' : '', XL.isErr(v) ? 'e' : '', isF ? 'f' : '', r === 1 && typeof v === 'string' && !isF ? 'hd' : '', spl ? 'spl' : '', a === S.sel ? 'sel' : '', tgt.has(a) ? 'tgt' : '', cfSet.has(a) ? 'cfh' : ''].filter(Boolean).join(' ');
      const bar = bars && T.range && inRange(a, T.range) && typeof v === 'number' ? `<i class="bar" style="width:${Math.max(4, v / (bars.max || 1) * 92)}%"></i>` : '';
      html += `<td class="${cls}" data-a="${a}"${scale.has(a) ? ` style="background:${scale.get(a)}"` : ''}>${bar}<span>${esc(txt)}</span>${dvSet.has(a) ? '<span class="dd">▾</span>' : ''}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table>';
  world.classList.toggle('wide', mc > 9);
  $('sheetCard').innerHTML = `<div class="ch"><span class="ic"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/></svg></span><strong>Sheet1</strong><span class="badge acc">${S.sel}</span></div><div style="position:relative" id="gridWrap">${html}</div>`;
  requestAnimationFrame(drawBoxes);
}
function drawBoxes() {
  const wrap = $('gridWrap'); if (!wrap) return;
  wrap.querySelectorAll('.rbox').forEach(x => x.remove());
  const b = S.book;
  const td = a => wrap.querySelector(`td[data-a="${a}"]`);
  const box = (a1, a2, cls, color) => {
    const t1 = td(a1), t2 = td(a2 || a1); if (!t1 || !t2) return;
    const d = document.createElement('div'); d.className = 'rbox' + (cls ? ' ' + cls : '');
    d.style.left = t1.offsetLeft + 'px'; d.style.top = t1.offsetTop + 'px';
    d.style.width = (t2.offsetLeft + t2.offsetWidth - t1.offsetLeft) + 'px'; d.style.height = (t2.offsetTop + t2.offsetHeight - t1.offsetTop) + 'px';
    if (color) d.style.borderColor = color; wrap.appendChild(d);
  };
  b.refsOf(S.sel).forEach((r, i) => {
    if (r.spill) { const s = b.spill.get('#' + r.a); if (s) { const p = XL.parseAddr(r.a); box(r.a, XL.addr(p.c + s.w - 1, p.r + s.h - 1), '', COLORS[i % COLORS.length]); return; } }
    box(r.a, r.b, '', COLORS[i % COLORS.length]);
  });
  let anchor = S.sel; const sp = b.spill.get(S.sel); if (sp && !b.cells.has(S.sel)) anchor = sp.anchor;
  const s = b.spill.get('#' + anchor);
  if (s) { const p = XL.parseAddr(anchor); box(anchor, XL.addr(p.c + s.w - 1, p.r + s.h - 1), 'sp'); }
}
function fmtVal(v) {
  if (XL.isArr(v) && (v.w === 1 || v.h === 1)) {
    const items = v.rows.flat(), sep = v.w === 1 ? '; ' : ', ';
    return '{' + items.slice(0, 6).map(fmtVal).join(sep) + (items.length > 6 ? sep + `… ${items.length} items` : '') + '}';
  }
  if (XL.isArr(v)) {
    const rows = v.rows.slice(0, 3);
    return `<table class="mini2">${rows.map(r => `<tr>${r.slice(0, 4).map(x => `<td>${esc(fmtVal(x))}</td>`).join('')}${r.length > 4 ? '<td>…</td>' : ''}</tr>`).join('')}${v.h > 3 ? `<tr><td colspan="5">… ${v.h} rows</td></tr>` : ''}</table>`;
  }
  if (XL.isErr(v)) return v.code;
  if (v == null) return '(empty)';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'string') return `"${v}"`;
  if (typeof v === 'number') return XL.formatNum(v);
  if (v && v.params) return `LAMBDA(${v.params.join(', ').toLowerCase()})`;
  return String(v);
}
function renderSide() {
  const T = S.tool, b = S.book;
  if (T && T.type === 'pivot') {
    $('sideTitle').textContent = 'PIVOTTABLE';
    const p = pivotOf(b, T);
    $('xray').innerHTML = !p ? '<div class="xnote">Choose a field for Values to build the PivotTable.</div>' : `<div class="chartbox"><table class="pvt"><tr>${p.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${p.body.map(r => `<tr>${r.map((v, i) => `<td class="${i ? 'nm' : ''}">${esc(i ? fmtNum(v) : v)}</td>`).join('')}</tr>`).join('')}<tr class="tot">${p.total.map((v, i) => `<td class="${i ? 'nm' : ''}">${esc(i ? fmtNum(v) : v)}</td>`).join('')}</tr></table></div>`;
    return;
  }
  if (T && T.type === 'chart') { $('sideTitle').textContent = 'CHART'; $('xray').innerHTML = `<div class="chartbox">${chartSvg(T)}</div>`; return; }
  if (T && T.type === 'pq') {
    $('sideTitle').textContent = 'POWER QUERY PREVIEW';
    const { head, rows } = pqRun(b, T.steps, T.view);
    $('xray').innerHTML = `<div class="chartbox"><div style="font-size:12.5px;color:var(--mute);margin-bottom:6px">${T.view === 0 ? 'Source (no steps applied)' : `After step ${T.view}: ${esc(PQ[T.steps[T.view - 1]][0])}`} · ${plural(rows.length, 'row')}</div><table class="pvt"><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(v => `<td class="${typeof v === 'number' ? 'nm' : ''}">${esc(v === '' ? '·' : typeof v === 'number' ? v : `"${v}"`)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    return;
  }
  $('sideTitle').textContent = 'FORMULA X-RAY';
  const raw = b.raw(S.sel);
  if (!raw.startsWith('=')) {
    const sp = b.spill.get(S.sel);
    $('xray').innerHTML = `<div class="xnote">${sp ? `<b>${S.sel}</b> is part of the spill from <b>${sp.anchor}</b>. Select ${sp.anchor} to see its formula.` : raw ? `<b>${S.sel}</b> holds a constant: ${esc(fmtVal(b.get(S.sel)))}. Select a cell with a formula to see how Excel calculates it, step by step.` : `<b>${S.sel}</b> is empty. Select a cell with a formula to see how Excel calculates it.`}</div>`;
    return;
  }
  const x = b.explain(S.sel);
  const seen = new Map(); (x.steps || []).forEach((s, i) => seen.set(s.at + ':' + s.end, { ...s, i }));
  const steps = [...seen.values()].sort((p, q) => p.i - q.i);
  const src = x.src;
  const plain = s => /^\$?[A-Z]{1,3}\$?\d+(:\$?[A-Z]{1,3}\$?\d+)?#?$/i.test(src.slice(s.at, s.end).trim()) || /^("[^"]*"|-?\d+(\.\d+)?|TRUE|FALSE)$/i.test(src.slice(s.at, s.end).trim());
  let shown = steps.filter(s => !plain(s) || (s.at === 0 && s.end === src.length));
  if (shown.length < 2) shown = steps; shown = shown.slice(-10);
  $('xray').innerHTML = `<div class="xr">${shown.map((s, i) => { const top = s.at === 0 && s.end === src.length; return `<div class="xs${top ? ' top' : ''}"><span class="ix">${top ? '=' : i + 1}</span><code>${esc(src.slice(s.at, s.end))}</code><b>→ ${XL.isArr(s.v) && s.v.w > 1 && s.v.h > 1 ? fmtVal(s.v) : esc(fmtVal(s.v))}</b></div>`; }).join('')}</div><div class="xnote" style="padding-top:6px">Excel works from the inside out: each line is one piece of the formula and its result, ending with the whole formula.</div>`;
}
const fmtNum = v => v == null ? '' : typeof v === 'number' ? XL.formatNum(Math.round(v * 100) / 100) : v;
function chartSvg(T) {
  const cats = S.book.addrs(T.cats).map(a => S.book.display(a)), vals = S.book.addrs(T.vals).map(a => +S.book.get(a) || 0);
  const W = 460, H = 300, P = 40, max = Math.max(...vals, 1);
  const col = i => COLORS[i % COLORS.length];
  if (T.chart === 'pie') {
    const tot = vals.reduce((s, v) => s + v, 0) || 1; let a0 = -Math.PI / 2;
    const arcs = vals.map((v, i) => { const a1 = a0 + v / tot * Math.PI * 2; const r = 110, cx = 150, cy = 150; const large = a1 - a0 > Math.PI ? 1 : 0; const d = `M${cx} ${cy} L${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z`; a0 = a1; return `<path d="${d}" fill="${col(i)}" stroke="#0d1024" stroke-width="2"/>`; }).join('');
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${arcs}${cats.map((c, i) => `<rect x="290" y="${70 + i * 26}" width="14" height="14" rx="3" fill="${col(i)}"/><text x="312" y="${82 + i * 26}" fill="#eceefe" font-size="13">${esc(c)} (${Math.round(vals[i] / (vals.reduce((s, v) => s + v, 0) || 1) * 100)}%)</text>`).join('')}</svg>`;
  }
  const n = vals.length, iw = W - P - 20, ih = H - P - 30;
  const grid = [0, 0.25, 0.5, 0.75, 1].map(f => `<line x1="${P}" x2="${W - 20}" y1="${20 + ih * (1 - f)}" y2="${20 + ih * (1 - f)}" stroke="#2c3263"/><text x="${P - 6}" y="${24 + ih * (1 - f)}" fill="#9aa0c8" font-size="11" text-anchor="end">${Math.round(max * f)}</text>`).join('');
  if (T.chart === 'bar') {
    const bh = (H - 40) / n * 0.7;
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${vals.map((v, i) => `<text x="80" y="${30 + i * (H - 40) / n + bh / 2 + 4}" fill="#eceefe" font-size="12" text-anchor="end">${esc(cats[i])}</text><rect x="88" y="${24 + i * (H - 40) / n}" width="${(W - 120) * v / max}" height="${bh}" rx="4" fill="${col(0)}"/><text x="${92 + (W - 120) * v / max}" y="${28 + i * (H - 40) / n + bh / 2}" fill="#9aa0c8" font-size="11">${v}</text>`).join('')}</svg>`;
  }
  const x = i => P + iw * (i + 0.5) / n, y = v => 20 + ih * (1 - v / max);
  const labels = cats.map((c, i) => `<text x="${x(i)}" y="${H - 10}" fill="#eceefe" font-size="12" text-anchor="middle">${esc(c)}</text>`).join('');
  if (T.chart === 'line') return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${grid}<polyline fill="none" stroke="${col(0)}" stroke-width="3" points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${col(0)}"/>`).join('')}${labels}</svg>`;
  const bw = iw / n * 0.6;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${grid}${vals.map((v, i) => `<rect x="${x(i) - bw / 2}" y="${y(v)}" width="${bw}" height="${20 + ih - y(v)}" rx="4" fill="${col(0)}"/>`).join('')}${labels}</svg>`;
}
function renderCell() {
  const b = S.book, a = S.sel, raw = b.raw(a), v = b.get(a);
  $('addrBox').textContent = a;
  $('cellKind').textContent = raw.startsWith('=') ? 'formula' : raw ? (typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'logical' : 'text') : (b.spill.has(a) ? 'spilled value' : 'empty');
  if (document.activeElement !== ed) ed.value = raw;
  const T = S.tool;
  let extra = '';
  if (T && T.type === 'dv' && T.list && inRange(a, T.range)) extra = `<div class="tp" style="padding-top:0"><label>Pick from the list</label><select id="dvPick"><option value="">—</option>${T.list.split(',').map(x => `<option${String(v).toLowerCase() === x.trim().toLowerCase() ? ' selected' : ''}>${esc(x.trim())}</option>`).join('')}</select></div>`;
  const line = raw.startsWith('=') ? colorFormula(raw) : '';
  let msg = '';
  if (XL.isErr(v)) msg = `<div class="errbox"><b>${esc(v.code)}</b><p>${esc(v.why || ERRTXT[v.code] || '')}</p></div>`;
  else if (b.circular && b.circular.includes(a)) msg = `<div class="errbox"><b>Circular reference</b><p>${esc(b.circular.join(' → '))} refer to each other in a loop. Excel warns about this and can't calculate a proper result.</p></div>`;
  $('rsBody').innerHTML = (line ? `<div class="fline">${line}</div>` : '') + msg + extra;
  const pick = $('dvPick'); if (pick) pick.onchange = () => { ed.value = pick.value; commit(); };
}
function colorFormula(raw) {
  const refs = S.book.refsOf(S.sel); const src = raw.slice(1); let out = '', p = 0;
  refs.map((r, i) => ({ ...r, i })).sort((x, y) => x.at - y.at).forEach(r => { if (r.at < p) return; out += esc(src.slice(p, r.at)) + `<span style="color:${COLORS[r.i % COLORS.length]};font-weight:700">${esc(src.slice(r.at, r.end))}</span>`; p = r.end; });
  return '=' + out + esc(src.slice(p));
}
function renderTool() {
  const T = S.tool, el = $('toolPanel'), st = LESSONS[S.l].steps[S.s];
  if (!T) { el.hidden = true; return; }
  el.hidden = false;
  const fields = T.range ? headerCols(T.range).cols : [];
  let h = '';
  if (T.type === 'sort') {
    h = `<h3>Sort ${T.filter ? '& filter' : ''}</h3><label>Sort by column</label><select id="sCol">${fields.map(f => `<option value="${f.col}"${T.col === f.col ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select><div class="chipz" style="margin-top:8px"><button data-sd="1">Smallest to largest / A→Z</button><button data-sd="-1">Largest to smallest / Z→A</button></div>`;
    if (T.filter) { const col = T.fcol || fields[1].col; const vals = [...new Set(S.book.addrs(`${col}2:${col}${headerCols(T.range).B.r}`).map(a => S.book.display(a)))]; h += `<label>Filter column</label><select id="fCol">${fields.map(f => `<option value="${f.col}"${col === f.col ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select><label>Show only</label><select id="fVal"><option value="">(Select all)</option>${vals.map(v => `<option${T.fval === v ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select><div style="font-size:12.5px;color:var(--mute);margin-top:8px">${T.hidden.size ? `${plural(T.hidden.size, 'row')} hidden, not deleted.` : 'No rows hidden.'}</div>`; }
  } else if (T.type === 'cf') {
    h = `<h3>Conditional formatting · ${esc(T.range)}</h3><label>Rule</label><select id="cfRule"><option value="gt">Greater than</option><option value="lt">Less than</option><option value="between">Between</option><option value="eq">Equal to</option><option value="text">Text that contains</option><option value="top">Top N items</option><option value="bottom">Bottom N items</option><option value="above">Above average</option><option value="dupes">Duplicate values</option><option value="bars">Data bars</option><option value="scale">Colour scale</option></select><div class="row2"><div><label>Value</label><input id="cfV" placeholder="e.g. 50"></div><div><label>And (between)</label><input id="cfV2" placeholder=""></div></div><button class="go2" id="cfApply">Apply rule</button><div class="steplist">${T.rules.map((r, i) => `<button data-rm="${i}">${esc(cfLabel(r))}<span>✕</span></button>`).join('')}</div>`;
  } else if (T.type === 'chart') {
    h = `<h3>Chart type</h3><div class="chipz">${['column', 'bar', 'line', 'pie'].map(c => `<button data-ch="${c}" class="${T.chart === c ? 'on' : ''}">${c[0].toUpperCase() + c.slice(1)}</button>`).join('')}</div><div style="font-size:13px;color:var(--mute);margin-top:10px">Data: categories ${esc(T.cats)}, values ${esc(T.vals)}</div>`;
  } else if (T.type === 'pivot') {
    const opt = (sel, none) => (none ? '<option value="">(none)</option>' : '') + fields.map(f => `<option${sel === f.name ? ' selected' : ''}>${esc(f.name)}</option>`).join('');
    h = `<h3>PivotTable fields</h3><label>Rows</label><select id="pvR">${opt(T.rows, true)}</select><label>Columns</label><select id="pvC">${opt(T.cols, true)}</select><div class="row2"><div><label>Values</label><select id="pvV">${opt(T.val, true)}</select></div><div><label>Summarize by</label><select id="pvA">${['sum', 'count', 'average', 'max', 'min'].map(a => `<option value="${a}"${T.agg === a ? ' selected' : ''}>${a[0].toUpperCase() + a.slice(1)}</option>`).join('')}</select></div></div>`;
  } else if (T.type === 'dv') {
    h = `<h3>Data validation · ${esc(T.range)}</h3><label>Allow</label><select disabled><option>List</option></select><label>Source (items separated by commas)</label><input id="dvSrc" value="${esc(T.list)}" placeholder="Yes,No,Maybe"><button class="go2" id="dvApply">Apply</button>`;
  } else if (T.type === 'goal') {
    h = `<h3>Goal Seek</h3><div class="row2"><div><label>Set cell</label><input id="gsSet" value="${esc(T.set)}"></div><div><label>To value</label><input id="gsTo" value="${esc(T.to)}"></div></div><label>By changing cell</label><input id="gsCh" value="${esc(T.change)}"><button class="go2" id="gsGo">Seek</button><div style="font-size:13.5px;margin-top:10px;color:var(--mute)">${esc(T.msg || '')}</div>`;
  } else if (T.type === 'pq') {
    h = `<h3>Power Query · Applied Steps</h3><div class="steplist"><button data-view="0" class="${T.view === 0 ? 'on' : ''}">Source</button>${T.steps.map((s, i) => `<button data-view="${i + 1}" class="${T.view === i + 1 ? 'on' : ''}">${esc(PQ[s][0])}${i === T.steps.length - 1 ? '<span data-undo="1">✕</span>' : ''}</button>`).join('')}</div><label>Add a step</label><div class="chipz">${Object.entries(PQ).map(([k, v]) => `<button data-pq="${k}">${esc(v[0])}</button>`).join('')}</div>`;
  }
  if (st.goal) h += `<button class="go2" id="toolCheck" style="background:var(--gold);color:#3a2800">Check my answer</button>`;
  el.innerHTML = `<div class="tp">${h}</div>`;
  bindTool();
}
const cfLabel = r => ({ gt: `Greater than ${r.v}`, lt: `Less than ${r.v}`, between: `Between ${r.v} and ${r.v2}`, eq: `Equal to ${r.v}`, text: `Text contains "${r.v}"`, top: `Top ${r.v}`, bottom: `Bottom ${r.v}`, above: 'Above average', dupes: 'Duplicate values', bars: 'Data bars', scale: 'Colour scale (low → high)' })[r.rule];
function bindTool() {
  const T = S.tool, on = (id, ev, f) => { const e = $(id); if (e) e[ev] = f; };
  on('sCol', 'onchange', e => { T.col = e.target.value; });
  document.querySelectorAll('[data-sd]').forEach(b => { b.onclick = () => { T.col = $('sCol').value; T.dir = +b.dataset.sd; applySort(S.book, T.range, T.col, T.dir); render(); }; });
  on('fCol', 'onchange', e => { T.fcol = e.target.value; T.fval = ''; T.hidden = new Set(); render(); });
  on('fVal', 'onchange', e => { T.fval = e.target.value; const col = $('fCol').value; T.fcol = col; T.hidden = new Set(); const { A, B } = headerCols(T.range); if (T.fval) for (let r = A.r + 1; r <= B.r; r++) if (S.book.display(col + r) !== T.fval) T.hidden.add(r); render(); });
  on('cfApply', 'onclick', () => { T.rules.push({ rule: $('cfRule').value, v: $('cfV').value, v2: $('cfV2').value }); render(); });
  document.querySelectorAll('[data-rm]').forEach(b => { b.onclick = () => { T.rules.splice(+b.dataset.rm, 1); render(); }; });
  document.querySelectorAll('[data-ch]').forEach(b => { b.onclick = () => { T.chart = b.dataset.ch; render(); }; });
  const pv = () => { T.rows = $('pvR').value || null; T.cols = $('pvC').value || null; T.val = $('pvV').value || null; T.agg = $('pvA').value; render(); };
  ['pvR', 'pvC', 'pvV', 'pvA'].forEach(id => on(id, 'onchange', pv));
  on('dvApply', 'onclick', () => { T.list = $('dvSrc').value; render(); });
  on('gsGo', 'onclick', () => { T.set = $('gsSet').value.toUpperCase(); T.to = +$('gsTo').value; T.change = $('gsCh').value.toUpperCase(); const ok = goalSeek(S.book, T.set, T.to, T.change); T.msg = ok ? `Goal Seek found a solution: ${T.change} = ${S.book.display(T.change)}, so ${T.set} = ${S.book.display(T.set)}.` : 'Goal Seek may not have found a solution.'; S.sel = T.change; render(); });
  document.querySelectorAll('[data-pq]').forEach(b => { b.onclick = () => { T.steps.push(b.dataset.pq); T.view = T.steps.length; render(); }; });
  document.querySelectorAll('[data-view]').forEach(b => { b.onclick = e => { if (e.target.dataset.undo) { T.steps.pop(); T.view = T.steps.length; } else T.view = +b.dataset.view; render(); }; });
  on('toolCheck', 'onclick', checkTool);
}
function checkTool() {
  const st = LESSONS[S.l].steps[S.s], T = S.tool, sol = st.sol; let m = null;
  if (T.type === 'sort') { const want = buildBook(st); applySort(want, T.range, sol.col, sol.dir); if (JSON.stringify(tableOf(want, T.range)) !== JSON.stringify(tableOf(S.book, T.range))) m = 'Not quite: the rows aren\'t in the requested order yet.'; }
  if (T.type === 'cf') { const want = [...cfHits(S.book, T.range, sol)].sort().join(); const got = new Set(); T.rules.forEach(r => cfHits(S.book, T.range, r).forEach(a => got.add(a))); if (!T.rules.length) m = 'Apply a rule first.'; else if ([...got].sort().join() !== want) m = `Not quite: the highlighted cells should be ${want || 'none'}.`; }
  if (T.type === 'chart' && T.chart !== sol.chart) m = `A ${T.chart} chart can show this, but there's a better fit for parts of one whole.`;
  if (T.type === 'pivot') { const want = pivotOf(S.book, { ...T, ...sol }); const got = pivotOf(S.book, T); if (!got || JSON.stringify(want) !== JSON.stringify(got)) m = 'Not quite: check which field is in Rows, which is in Values, and how it\'s summarized.'; }
  if (T.type === 'dv') { const n = s => s.split(',').map(x => x.trim().toLowerCase()).filter(Boolean).sort().join(); if (n(T.list) !== n(sol.list)) m = `Not quite: the list should contain exactly ${sol.list.split(',').join(', ')}.`; }
  if (T.type === 'goal') { const want = buildBook(st); goalSeek(want, sol.set, sol.to, sol.change); const a = +want.get(sol.change), b = +S.book.get(sol.change); if (!(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a)))) m = `Not quite: ${sol.change} isn't at the value that makes ${sol.set} equal ${sol.to} yet. Run Goal Seek with those settings.`; }
  if (T.type === 'pq') { const a = pqRun(S.book, T.steps, T.steps.length), b = pqRun(S.book, sol.steps, sol.steps.length); if (JSON.stringify(a.rows) !== JSON.stringify(b.rows)) m = `Not quite: the result still has ${plural(a.rows.length, 'row')}; it should end with ${plural(b.rows.length, 'clean row')}.`; }
  S.fb = m ? { ok: false, m } : { ok: true, m: 'Correct. Nice work!' };
  if (!m) { GAME.solved(S.l, S.s); markDone(); }
  render();
}
function render() {
  const Ls = LESSONS[S.l], st = Ls.steps[S.s], n = Ls.steps.length;
  $('cNum').textContent = String(Ls.c + 1).padStart(2, '0'); $('cChap').textContent = CH[Ls.c]; $('cLes').textContent = Ls.t;
  renderSheet(); renderSide(); renderCell(); renderTool();
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const goal = st.goal ? `<div class="goal">${st.goal}</div><div class="fb ${S.fb ? (S.fb.ok ? 'ok' : 'no') : ''}">${S.fb ? (S.fb.ok ? ICON.check + ' ' : '') + esc(S.fb.m) : st.tool ? 'Use the tool below, then press Check my answer.' : `Select <b>${esc(st.target)}</b>, type in the formula bar and press Enter.`}</div><div class="mini"><button id="hintBtn">Show a hint</button>${st.tool ? '' : '<button id="ansBtn">Show the answer</button>'}</div><div class="fb" id="hintOut" hidden></div>` : (S.fb && !S.fb.ok ? `<div class="fb no">${esc(S.fb.m)}</div>` : '');
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${st.k === 'try' ? 'Try it' : st.k === 'change' ? 'error' : st.k}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;
  $('srcs').innerHTML = 'Sources: ' + Ls.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ') + '<br>Sample data is made up.';
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => {
    const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci);
    return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` + ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join('');
  }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';
  $('showF').classList.toggle('on', S.showF);
  requestAnimationFrame(() => { if (fitted) fit(); });
}

/* ---------- canvas pan & zoom ---------- */
const stage = $('stage'), world = $('world');
const view = { x: 0, y: 0, s: 1 };
const apply = () => { world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`; };
let fitted = true;
function fit() {
  const r = stage.getBoundingClientRect(); world.classList.toggle('narrow', r.width < 760);
  const W = world.offsetWidth, H = world.offsetHeight, aw = r.width - 30, ah = r.height - 170;
  const s = Math.max(0.25, Math.min(aw / W, ah / H, 1.05));
  view.s = s; view.x = (r.width - W * s) / 2; view.y = 56 + Math.max(0, (ah - H * s) / 2); apply(); fitted = true; $('fitBtn').classList.add('on');
}
function zoomAt(mx, my, k) { const ns = Math.min(2.5, Math.max(0.2, view.s * k)); view.x = mx - (mx - view.x) * (ns / view.s); view.y = my - (my - view.y) * (ns / view.s); view.s = ns; apply(); fitted = false; $('fitBtn').classList.remove('on'); }
let drag = null, pinch = null, moved = false; const pts = new Map();
const pinchState = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('.ui') || e.button !== 0) return;
  moved = false; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) { drag = null; pinch = pinchState(); } else drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
});
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size === 2) { const n = pinchState(), r = stage.getBoundingClientRect(); zoomAt(n.mx - r.left, n.my - r.top, n.d / pinch.d); view.x += n.mx - pinch.mx; view.y += n.my - pinch.my; apply(); pinch = n; moved = true; return; }
  if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) { moved = true; stage.classList.add('drag'); }
  if (moved) { view.x = drag.vx + e.clientX - drag.x; view.y = drag.vy + e.clientY - drag.y; apply(); fitted = false; $('fitBtn').classList.remove('on'); }
});
const endDrag = e => {
  pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
  if (drag && !moved) { const td = document.elementFromPoint(e.clientX, e.clientY); const c = td && td.closest && td.closest('td[data-a]'); if (c) { S.sel = c.dataset.a; ed.value = S.book.raw(S.sel); renderSheet(); renderSide(); renderCell(); } }
  drag = null; stage.classList.remove('drag');
};
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', e => { pts.delete(e.pointerId); drag = null; });
stage.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui') && !e.target.closest('td')) fit(); });
const stageRO = new ResizeObserver(() => { if (fitted) fit(); }); stageRO.observe(stage);
const zc = k => { const r = stage.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, k); };
$('ziBtn').onclick = () => zc(1.2); $('zoBtn').onclick = () => zc(1 / 1.2); $('fitBtn').onclick = fit;
$('resetBtn').onclick = () => go(S.l, S.s);
$('showF').onclick = () => { S.showF = !S.showF; render(); };

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'nextBtn') next();
  else if (b.id === 'backBtn') back();
  else if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + LESSONS[S.l].steps[S.s].hint; }
  else if (b.id === 'ansBtn') { GAME.hinted(S.l, S.s); const st = LESSONS[S.l].steps[S.s]; S.sel = st.target.toUpperCase(); ed.value = st.sol; renderSheet(); renderCell(); ed.value = st.sol; ed.focus(); }
  else if (b.dataset.i != null && b.closest('#stepList')) go(S.l, +b.dataset.i);
  else if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
$('stepNext').onclick = next;
$('runBtn').onclick = commit;
ed.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } else if (e.key === 'Escape') { ed.value = S.book.raw(S.sel); ed.blur(); } });
document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  const p = XL.parseAddr(S.sel); if (!p) return;
  const mv = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
  if (mv) { e.preventDefault(); S.sel = XL.addr(Math.max(1, p.c + mv[0]), Math.max(1, p.r + mv[1])); ed.value = S.book.raw(S.sel); renderSheet(); renderSide(); renderCell(); }
  else if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); ed.focus(); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { ed.value = ''; commit(); }
  else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { ed.value = ''; ed.focus(); }
});
const drawer = $('drawer');
const toggleDrawer = v => drawer.classList.toggle('open', v);
$('drawerBtn').onclick = () => toggleDrawer(); $('drawerClose').onclick = () => toggleDrawer(false); $('learnBtn').onclick = showMap;
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('search').classList.add('open'); $('q').focus(); showSearch(); }
  else if (e.key === 'Escape') { toggleDrawer(false); $('sr').classList.remove('on'); $('search').classList.remove('open'); }
});

/* search */
let hits = [], hi = 0;
function showSearch() {
  const v = $('q').value.trim().toLowerCase(); hits = [];
  LESSONS.forEach((L, li) => {
    if (!v || L.t.toLowerCase().includes(v) || CH[L.c].toLowerCase().includes(v)) hits.push({ li, si: 0, t: L.t, sub: CH[L.c] });
    else L.steps.forEach((s, si) => { if (s.t.toLowerCase().includes(v) || (s.b || '').replace(/<[^>]+>/g, '').toLowerCase().includes(v)) hits.push({ li, si, t: s.t, sub: L.t }); });
  });
  hits = hits.slice(0, 8); hi = 0;
  $('sr').innerHTML = hits.length ? hits.map((h, i) => `<button data-h="${i}" class="${i === hi ? 'on' : ''}">${esc(h.t)}<small>${esc(h.sub)}</small></button>`).join('') : '<div style="padding:10px;color:var(--mute);font-size:14px">No lessons match.</div>';
  $('sr').classList.add('on');
}
$('q').addEventListener('input', showSearch); $('q').addEventListener('focus', showSearch);
$('q').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(hits.length, 1); [...$('sr').children].forEach((c, i) => c.classList.toggle('on', i === hi)); }
  else if (e.key === 'Enter' && hits[hi]) pick(hits[hi]);
});
const pick = h => { go(h.li, h.si); $('sr').classList.remove('on'); $('q').value = ''; $('q').blur(); $('search').classList.remove('open'); };
$('sr').addEventListener('mousedown', e => { const b = e.target.closest('[data-h]'); if (b) { e.preventDefault(); pick(hits[+b.dataset.h]); } });
$('q').addEventListener('blur', () => setTimeout(() => { $('sr').classList.remove('on'); $('search').classList.remove('open'); }, 120));
$('search').querySelector('label').addEventListener('click', () => { $('search').classList.add('open'); });

/* routing + start */
function fromHash() {
  const m = /^#l(\d+)-s(\d+)$/.exec(location.hash);
  if (!m) return showMap();
  const l = Math.min(LESSONS.length, Math.max(1, +m[1])) - 1; const s = Math.min(LESSONS[l].steps.length, Math.max(1, +m[2])) - 1; go(l, s);
}
addEventListener('hashchange', fromHash);
GAME.init({ key: 'lx-game', title: 'Learn Excel', tagline: 'Your quest through the spreadsheet: 39 levels in 9 worlds, from your first formula to XLOOKUP, dynamic arrays, PivotTables and Power Query. Earn XP for every step, and badges as you clear each world.', chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
fromHash();
}
