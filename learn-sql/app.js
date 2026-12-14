/* Learn SQL: page logic */
{
const { DATA, SCHEMA, CHAPTERS: CH, LESSONS } = COURSE;
const TITLES = { products: 'Products', customers: 'Customers', orders: 'Orders' };
const title = t => TITLES[t] || (t ? t[0].toUpperCase() + t.slice(1).replace(/_/g, ' ') : 'Results');

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = v => v === null ? 'NULL' : typeof v === 'number' ? String(Number.isInteger(v) ? v : Math.round(v * 100) / 100) : String(v);
const cell = v => `<td${v === null ? ' class="nul"' : ''}>${esc(fmt(v))}</td>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
const ICON = {
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4.5v15l12-7.5z"/></svg>',
  pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M8 5v14M16 5v14"/></svg>',
  moon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  sun: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  left: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  right: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  table: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/></svg>',
  check: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><path d="m5 12 5 5 9-10"/></svg>'
};
const tablesIn = (sql, db) => { try { return [...new Set(SQL.parseScript(sql).flatMap(st => SQL.tablesOfStmt(st, db)))]; } catch (e) { return []; } };
const defTables = L => { for (const s of L.steps) { const q = s.sql || s.sol; const t = q ? tablesIn(q, null).filter(x => DATA[x]) : []; if (t.length) return t; } return ['products']; };
LESSONS.forEach(L => { L.tables = defTables(L); });
const TYPED = new Set([CH.indexOf('Changing Data'), CH.indexOf('Designing Tables')]);

/* ---------- state ---------- */
const S = { l: 0, s: 0, db: null, res: null, err: null, msgs: [], status: 'none', picked: {}, sel: new Set(), hl: {}, tables: ['products'], fb: null, q: null, reads: null, main: null, done: new Set(store.get('ls-done', [])) };
const ed = $('ed');
function freshDb() {
  const db = SQL.newDb(); SQL.exec(SCHEMA, db);
  for (const [t, rows] of Object.entries(DATA)) db.tables[t].rows = rows.map(r => ({ ...r }));
  return db;
}
function stepDb(st) {
  const db = freshDb();
  if (st.setup) SQL.exec(st.setup, db);
  if (st.mut) db.tables[st.mut.t].rows[st.mut.i][st.mut.c] = st.mut.v;
  return db;
}
function exec(sql) {
  const before = SQL.snap(S.db);
  let results = [], err = null;
  try { results = SQL.exec(sql, S.db); }
  catch (e) {
    if (!e.sql) console.error(e);
    results = e.results || [];
    err = !e.sql ? 'Something went wrong running that query.' : (e.count > 1 ? `Statement ${e.at + 1} of ${e.count}: ` : '') + e.message;
  }
  const diff = SQL.diff(before, S.db);
  const last = [...results].reverse().find(r => r.type === 'rows') || null;
  const lastMsg = results.length ? results[results.length - 1] : null;
  const touched = [...new Set([...tablesIn(sql, S.db), ...results.flatMap(r => r.tables)])].filter(t => S.db.tables[t]);
  const changedTabs = Object.keys(diff).filter(t => diff[t].created || diff[t].added.size || diff[t].changed.size || diff[t].deleted.length);
  const tabs = [...new Set([...touched, ...changedTabs])].filter(t => S.db.tables[t]);
  Object.assign(S, {
    res: err ? null : last, err, hl: diff,
    msgs: results.filter(r => r.type === 'msg').map(r => r.msg),
    picked: last ? last.picked : (lastMsg && lastMsg.picked) || {},
    sel: last ? last.sel : new Set(), q: last ? last.q : null, reads: last ? last.reads : null,
    status: err ? 'error' : last ? 'run' : 'done',
    tables: tabs.length ? tabs : LESSONS[S.l].tables.filter(t => S.db.tables[t]),
    main: last && last.q.kind !== 'set' && last.q.from && last.q.from.kind === 'table' && S.db.tables[last.q.from.name] ? last.q.from.name : (tabs[0] || null)
  });
  if (!last && !err && lastMsg && lastMsg.tables && lastMsg.tables[0]) S.main = lastMsg.tables[0];
}
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('ls-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() {
  stopPlay(); $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0);
  try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ }
}
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => { fit(); }); } }
function go(l, s) {
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s;
  const L = LESSONS[l], st = L.steps[s];
  Object.assign(S, { db: stepDb({ ...st, mut: st.mode === 'stale' ? null : st.mut }), hl: {}, res: null, err: null, msgs: [], picked: {}, sel: new Set(), status: 'none', fb: null, q: null, reads: null, main: null });
  S.tables = L.tables.filter(t => S.db.tables[t]);
  ed.value = st.goal ? (st.start || '') : (st.sql || '');
  if (st.mode === 'stale') {
    exec(st.sql); S.status = 'stale';
    S.db.tables[st.mut.t].rows[st.mut.i][st.mut.c] = st.mut.v;
    S.hl = { [st.mut.t]: { added: new Set(), changed: new Set([`${st.mut.i}:${st.mut.c}`]), deleted: [] } };
  } else if (!st.goal && st.sql && st.mode !== 'none') { exec(st.sql); if (st.mode === 'sent') { S.res = null; S.status = 'sent'; } }
  if (s === L.steps.length - 1 && !st.goal) markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  render(); fly();
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const lastRows = (sql, db) => [...SQL.exec(sql, db)].reverse().find(r => r.type === 'rows');
function probe(p, db) {
  if (p.startsWith('?index ')) { const [, t, c] = p.split(' '); return { ok: Object.values(db.indexes).some(ix => ix.t === t && ix.cols[0] === c) }; }
  const sn = SQL.snap(db), tx = db.tx;
  try { const r = SQL.exec(p, db); const rows = [...r].reverse().find(x => x.type === 'rows'); return { ok: true, rows }; }
  catch (e) { return { ok: false }; }
  finally { SQL.restoreSnap(db, sn); db.tx = tx; }
}
function checkGoal(st) {
  if (st.probes) {
    const want = stepDb(st); SQL.exec(st.sol, want);
    for (const p of st.probes) {
      const a = probe(p, S.db), b = probe(p, want);
      if (p.startsWith('?index ')) { if (!a.ok) return 'There\'s no index on that column yet.'; continue; }
      if (a.ok !== b.ok) return b.ok ? 'Not quite yet: something the table should allow is being refused.' : 'Not quite yet: the table accepts a value that a rule should refuse. Check your constraints.';
      if (b.rows && (!a.rows || a.rows.cols.join() !== b.rows.cols.join() || !SQL.sameResult(a.rows, b.rows, true))) return 'Not quite yet: the data or columns don\'t match what was asked. Compare with the goal above.';
    }
    return null;
  }
  if (!S.res) return 'Your script didn\'t end with a SELECT, so there\'s no result to check.';
  const want = lastRows(st.sol, stepDb(st));
  if (SQL.sameResult(S.res, want, /order\s+by\s+\w+\s*(desc|asc)?\s*(limit\s+\d+)?\s*$/i.test(st.sol))) return null;
  const a = S.res, same = a.rows.length === want.rows.length && a.cols.length === want.cols.length;
  return `Not quite yet. Your result has ${plural(a.rows.length, 'row')} × ${plural(a.cols.length, 'column')}; the expected one has ${want.rows.length} × ${want.cols.length}${same ? ', but the values differ' : ''}.`;
}
function runEditor() {
  const st = LESSONS[S.l].steps[S.s];
  S.db = stepDb(st);
  exec(ed.value);
  if (st.goal) {
    if (S.status === 'error') S.fb = { ok: false, m: 'Fix the error shown in the result set, then run again.' };
    else { const m = checkGoal(st); S.fb = m ? { ok: false, m } : { ok: true, m: 'Correct. Nice work!' }; if (!m) { GAME.solved(S.l, S.s); markDone(); } }
  }
  if (S.status === 'error') GAME.error();
  render(); fly();
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };

/* ---------- render ---------- */
function tbl(cols, rows, opt = {}) {
  const shown = opt.max ? rows.slice(0, opt.max) : rows;
  const h = opt.hl || { added: new Set(), changed: new Set(), deleted: [] };
  const body = shown.map((r, i) => ({ r, i, cls: h.added.has(i) ? 'add' : opt.pk && opt.pk.has(i) ? 'pk' : '' }));
  [...h.deleted].reverse().forEach(d => body.splice(Math.min(d.at, body.length), 0, { r: cols.map(c => d.row[c] ?? null), i: -1, cls: 'del' }));
  const td = (b, v, j) => b.i >= 0 && h.changed.has(`${b.i}:${cols[j]}`) ? `<td class="chg">${esc(fmt(v))}</td>` : cell(v);
  const types = opt.types ? `<tr class="ty">${opt.types.map(x => `<th>${esc(x)}</th>`).join('')}</tr>` : '';
  return `<table class="t"><thead><tr>${cols.map(c => `<th${opt.sel && opt.sel.has(opt.t + '.' + c) ? ' class="on"' : ''}>${esc(c)}</th>`).join('')}</tr>${types}</thead><tbody>${body.map(b => `<tr${b.cls ? ` class="${b.cls}"` : ''}>${b.r.map((v, j) => td(b, v, j)).join('')}</tr>`).join('')}</tbody></table>${!rows.length && !h.deleted.length ? '<div class="more">no rows yet</div>' : ''}${rows.length > shown.length ? `<div class="more">+ ${plural(rows.length - shown.length, 'more row')}</div>` : ''}`;
}
function render() {
  const Ls = LESSONS[S.l], st = Ls.steps[S.s], n = Ls.steps.length;
  $('cNum').textContent = String(Ls.c + 1).padStart(2, '0'); $('cChap').textContent = CH[Ls.c]; $('cLes').textContent = Ls.t;

  // database tables
  const showSel = ['run', 'sent', 'stale'].includes(S.status);
  const typed = TYPED.has(Ls.c);
  $('dbTables').innerHTML = S.tables.map(t => {
    const T = S.db.tables[t], cols = T.cols.map(c => c.name);
    const idx = Object.entries(S.db.indexes).filter(([, x]) => x.t === t).map(([k]) => k);
    return `<div class="card"><div class="ch"><span class="ic">${ICON.table}</span><strong>${esc(t)}</strong>${idx.length ? `<span class="badge acc" title="Indexes">${esc(idx.join(', '))}</span>` : ''}<span class="badge">${plural(T.rows.length, 'row')}</span></div>${tbl(cols, T.rows.map(r => cols.map(c => r[c] ?? null)), { t, pk: S.status === 'stale' ? null : S.picked[t], sel: showSel ? S.sel : null, hl: S.hl[t], types: typed ? T.cols.map(c => SQL.typeLabel(c) + (T.cons.pk.includes(c.name) ? ' · pk' : '')) : null })}</div>`;
  }).join('') || '<div class="empty">No tables to show.</div>';

  // result
  const badge = S.status === 'none' ? ['no query yet', ''] : S.status === 'sent' ? ['not run yet', 'acc'] : S.status === 'error' ? ['error', 'err'] : S.status === 'stale' ? ['old copy', 'acc'] : S.status === 'done' ? ['done', 'acc'] : [plural(S.res.rows.length, 'row'), 'acc'];
  const msgs = S.msgs.length && S.status !== 'sent' ? `<div class="msgs">${S.msgs.map(m => `<div>${ICON.check}<span>${esc(m)}</span></div>`).join('')}</div>` : '';
  const reads = S.reads && S.status === 'run' ? `<div class="reads">Read ${S.reads.n} of ${plural(S.reads.total, 'row')} in ${esc(S.reads.table)}${S.reads.via ? ` using the index <b>${esc(S.reads.via)}</b>` : ' (full scan)'}</div>` : '';
  const body = max => S.status === 'none' ? `<div class="empty">No query yet. The tables are just sitting there.</div>`
    : S.status === 'sent' ? `<div class="empty"><span class="spin"></span>Query sent, waiting for the rows.</div>`
    : S.status === 'error' ? msgs + `<div class="empty e">${esc(S.err)}</div>`
    : S.status === 'done' ? msgs
    : msgs + (S.res.rows.length ? tbl(S.res.cols, S.res.rows, { max }) : `<div class="empty">The query ran fine and returned 0 rows.</div>`) + reads;
  $('resCard').innerHTML = `<div class="ch"><span class="ic">${ICON.table}</span><strong>result</strong><span class="badge ${badge[1]}">${badge[0]}</span></div>${body(8)}`;
  $('rsBadge').textContent = badge[0]; $('rsBadge').className = 'badge ' + (S.status === 'error' ? 'err' : 'dark');
  $('rsBody').innerHTML = body(0);

  renderApp();

  // stepper
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');

  // step card
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const goal = st.goal ? `<div class="goal">${st.goal}</div><div class="fb ${S.fb ? (S.fb.ok ? 'ok' : 'no') : ''}">${S.fb ? (S.fb.ok ? ICON.check + ' ' : '') + esc(S.fb.m) : 'Write your query in the SQL editor below, then press Run (Ctrl+Enter).'}</div><div class="mini"><button id="hintBtn">Show a hint</button><button id="ansBtn">Show the answer</button></div><div class="fb" id="hintOut" hidden></div>` : '';
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${st.k === 'try' ? 'Try it' : st.k}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;

  // lesson list
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => {
    const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci);
    return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` +
      ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join('');
  }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';

  gutter(); clauses();
  requestAnimationFrame(() => { wires(); if (fitted) fit(); });
}
function renderApp() {
  const st = S.status, q = S.q;
  const main = S.main || S.tables[0];
  const tipTxt = { none: 'nothing loaded yet', sent: 'waiting for the database', run: S.res ? `${plural(S.res.rows.length, 'row')} loaded` : '', stale: 'showing an old copy', error: 'the change was refused', done: 'saved' }[st];
  const chips = [];
  if (st === 'done') chips.push('Refreshed');
  else if (q && q.kind !== 'set' && (st === 'run' || st === 'stale')) {
    chips.push(q.where ? 'Filtered' : 'All');
    if (q.joins.length) chips.push('Joined'); if (q.group) chips.push('Grouped'); if (q.order) chips.push('Sorted');
    if (q.limit != null) chips.push('Top ' + q.limit); if (q.distinct) chips.push('Unique');
  } else chips.push('All');
  let list;
  if (st === 'none' || st === 'sent') list = Array.from({ length: 5 }, () => `<div class="ap sk"><i></i><span></span><em></em></div>`).join('') + `<div class="wait">${st === 'sent' ? '<span class="spin"></span>waiting for data…' : 'nothing requested yet'}</div>`;
  else if (st === 'error') list = `<div class="empty e" style="margin:8px 0">${esc(S.err && S.msgs.length === 0 && !S.q ? 'Nothing was saved.' : 'Something went wrong.')}</div>`;
  else {
    const T = st === 'done' && main ? S.db.tables[main] : null;
    const { cols, rows } = T ? { cols: T.cols.map(c => c.name), rows: T.rows.map(r => T.cols.map(c => r[c.name] ?? null)) } : S.res;
    let ni = cols.indexOf('name'); if (ni < 0) ni = cols.indexOf('customer'); const byId = ni < 0 && cols.indexOf('id') >= 0; if (byId) ni = cols.indexOf('id'); if (ni < 0) ni = rows.length ? rows[0].findIndex(v => typeof v === 'string' && !/^\d{4}-/.test(v)) : -1; if (ni < 0) ni = 0;
    list = rows.length ? rows.slice(0, 8).map(r => {
      const title = (byId ? '#' : '') + fmt(r[ni]);
      const meta = cols.map((c, j) => j === ni || (c === 'id' && cols.length > 2) ? '' : c === 'price' ? `<b>$${esc(fmt(r[j]))}</b>` : c === 'rating' ? `<span>${r[j] === null ? 'no rating' : '★ ' + esc(fmt(r[j]))}</span>` : `<span>${c === '?column?' ? '' : esc(c) + ' '}<b>${esc(fmt(r[j]))}</b></span>`).join('');
      return `<div class="ap"><i>${esc(byId ? '#' : String(title).slice(0, 1))}</i><div><strong>${esc(title)}</strong></div><em>${meta}</em></div>`;
    }).join('') + (rows.length > 8 ? `<div class="wait">+ ${rows.length - 8} more</div>` : '') : `<div class="wait">Nothing matches.</div>`;
  }
  const ttl = title(main);
  $('appWrap').innerHTML = `<div class="aptip ${st}">${esc(tipTxt)}</div><div class="card brw"><div class="bar2"><i></i><i></i><i></i><span>shop.app/${esc(main || 'data')}</span></div><div class="apb"><h3>${esc(ttl)}</h3><p>${st === 'run' ? plural(S.res.rows.length, 'item') : st === 'done' ? (main && S.db.tables[main] ? plural(S.db.tables[main].rows.length, 'item') : 'Saved') : st === 'stale' ? 'Last loaded a moment ago' : st === 'error' ? 'Error' : 'Loading…'}</p><div class="chips">${chips.map((c, i) => `<span${i === 0 ? ' class="on"' : ''}>${esc(c)}</span>`).join('')}</div>${list}</div></div>`;
}
function gutter() {
  const lines = ed.value.split('\n').length, n = Math.max(lines, 5);
  $('gut').innerHTML = Array.from({ length: n }, (_, i) => `<div${S.status !== 'error' && i < lines && ed.value.trim() ? ' class="on"' : ''}>${i + 1}</div>`).join('');
}
function clauses() {
  let list = null, n = 0; try { const st = SQL.parseScript(ed.value); n = st.length; list = SQL.clauses(st[st.length - 1]); } catch (e) { /* incomplete query */ }
  $('clauses').innerHTML = (n > 1 ? `${n} statements · last runs as ` : 'Runs as ') + (list ? list.map(c => `<b>${c}</b>`).join(' › ') : ['FROM', 'WHERE', 'SELECT', 'ORDER BY', 'LIMIT'].map(c => `<b class="o">${c}</b>`).join(' › '));
}

/* ---------- connectors & query pill ---------- */
const world = $('world'), stage = $('stage');
const box = el => { let x = 0, y = 0, e = el; while (e && e !== world) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
function wires() {
  const db = box($('dbZone')), rz = box($('resZone')), ap = box($('appZone'));
  const svg = $('wires'); svg.setAttribute('width', world.offsetWidth); svg.setAttribute('height', world.offsetHeight);
  const y1 = db.y + Math.min(db.h / 2, 200), y2 = rz.y + Math.min(rz.h / 2, 120), ax = ap.x;
  $('w1').setAttribute('d', `M${db.x + db.w} ${y1} C ${(db.x + db.w + ax) / 2} ${y1}, ${(db.x + db.w + ax) / 2} ${y1}, ${ax} ${y1}`);
  $('w2').setAttribute('d', `M${rz.x + rz.w} ${y2} C ${(rz.x + rz.w + ax) / 2} ${y2}, ${(rz.x + rz.w + ax) / 2} ${Math.min(y2, ap.y + ap.h - 40)}, ${ax} ${Math.min(y2, ap.y + ap.h - 40)}`);
  $('w1').classList.toggle('live', ['run', 'sent', 'done'].includes(S.status)); $('w2').classList.toggle('live', S.status === 'run');
  $('pill').style.left = Math.max(10, ax - 380) + 'px';
}
let flyT;
function fly() {
  const p = $('pill'); clearTimeout(flyT); p.className = 'pill'; p.style.paddingRight = '';
  const sql = (ed.value || '').replace(/\s+/g, ' ').trim();
  if (['sent', 'run', 'done'].includes(S.status)) {
    p.innerHTML = `<i>${ICON.left}</i><span>${esc(sql)}</span>`; void p.offsetWidth; p.className = 'pill on q';
    if (S.status === 'done') flyT = setTimeout(() => { p.innerHTML = `<span style="padding-left:8px">${esc(S.msgs[S.msgs.length - 1] || 'done')}</span><i>${ICON.check}</i>`; p.style.paddingRight = '7px'; void p.offsetWidth; p.className = 'pill on r'; }, 900);
    if (S.status === 'run') flyT = setTimeout(() => { p.innerHTML = `<span style="padding-left:8px">${plural(S.res.rows.length, 'row')}</span><i>${ICON.right}</i>`; p.style.paddingRight = '7px'; void p.offsetWidth; p.className = 'pill on r'; }, 900);
  }
}

/* ---------- canvas pan & zoom ---------- */
const view = { x: 0, y: 0, s: 1 };
const apply = () => { world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`; };
let fitted = true;
function fit() {
  const r = stage.getBoundingClientRect(), W = world.offsetWidth, H = world.offsetHeight;
  const aw = r.width - 30, ah = r.height - 170;
  const s = Math.max(0.2, Math.min(aw / W, ah / H, 1.1));
  view.s = s; view.x = (r.width - W * s) / 2; view.y = 56 + Math.max(0, (ah - H * s) / 2);
  apply(); fitted = true; $('fitBtn').classList.add('on');
}
function zoomAt(mx, my, k) {
  const ns = Math.min(2.5, Math.max(0.2, view.s * k));
  view.x = mx - (mx - view.x) * (ns / view.s); view.y = my - (my - view.y) * (ns / view.s); view.s = ns;
  apply(); fitted = false; $('fitBtn').classList.remove('on');
}
let drag = null, pinch = null;
const pts = new Map();
const pinchState = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('.ui') || e.button !== 0) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); stage.setPointerCapture(e.pointerId);
  if (pts.size === 2) { drag = null; pinch = pinchState(); }
  else { drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; stage.classList.add('drag'); }
});
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size === 2) {
    const n = pinchState(), r = stage.getBoundingClientRect();
    zoomAt(n.mx - r.left, n.my - r.top, n.d / pinch.d);
    view.x += n.mx - pinch.mx; view.y += n.my - pinch.my; apply(); pinch = n; return;
  }
  if (!drag) return;
  view.x = drag.vx + e.clientX - drag.x; view.y = drag.vy + e.clientY - drag.y; apply(); fitted = false; $('fitBtn').classList.remove('on');
});
const endDrag = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; drag = null; stage.classList.remove('drag'); };
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui')) fit(); });
const stageRO = new ResizeObserver(() => { if (fitted) fit(); }); stageRO.observe(stage);
const zc = k => { const r = stage.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, k); };
$('ziBtn').onclick = () => zc(1.2); $('zoBtn').onclick = () => zc(1 / 1.2); $('fitBtn').onclick = fit;
$('fsBtn').onclick = () => { try { const p = document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed */ } };
$('resetBtn').onclick = () => { stopPlay(); go(S.l, 0); };

/* autoplay */
let playT = null;
const setPlayIcon = () => { $('playBtn').innerHTML = playT ? ICON.pause : ICON.play; $('playBtn').classList.toggle('on', !!playT); $('playBtn').setAttribute('aria-label', playT ? 'Pause autoplay' : 'Autoplay steps'); };
function stopPlay() { clearInterval(playT); playT = null; setPlayIcon(); }
$('playBtn').onclick = () => {
  if (playT) return stopPlay();
  if (S.s === LESSONS[S.l].steps.length - 1) go(S.l, 0);
  playT = setInterval(() => { const L = LESSONS[S.l]; if (S.s >= L.steps.length - 1 || L.steps[S.s + 1].goal) return stopPlay(); go(S.l, S.s + 1); }, 4500);
  setPlayIcon();
};

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'nextBtn') { stopPlay(); next(); }
  else if (b.id === 'backBtn') { stopPlay(); back(); }
  else if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + LESSONS[S.l].steps[S.s].hint; }
  else if (b.id === 'ansBtn') { GAME.hinted(S.l, S.s); ed.value = LESSONS[S.l].steps[S.s].sol + ';'; gutter(); clauses(); ed.focus(); }
  else if (b.dataset.i != null && b.closest('#stepList')) { stopPlay(); go(S.l, +b.dataset.i); }
  else if (b.dataset.l != null) { stopPlay(); go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
$('stepNext').onclick = () => { stopPlay(); next(); };
$('runBtn').onclick = runEditor;
ed.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runEditor(); }
  else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ed.setRangeText('  ', ed.selectionStart, ed.selectionEnd, 'end'); gutter(); }
});
ed.addEventListener('input', () => { gutter(); clauses(); });
const drawer = $('drawer');
const toggleDrawer = v => drawer.classList.toggle('open', v);
$('drawerBtn').onclick = () => toggleDrawer(); $('drawerClose').onclick = () => toggleDrawer(false); $('learnBtn').onclick = showMap;
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('search').classList.add('open'); $('q').focus(); showSearch(); }
  else if (e.key === 'Escape') { toggleDrawer(false); $('sr').classList.remove('on'); $('search').classList.remove('open'); }
  else if (!/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { if (e.key === 'ArrowRight') { stopPlay(); next(); } else if (e.key === 'ArrowLeft') { stopPlay(); back(); } }
});

/* search */
let hits = [], hi = 0;
function showSearch() {
  const v = $('q').value.trim().toLowerCase();
  hits = [];
  LESSONS.forEach((L, li) => {
    if (!v || L.t.toLowerCase().includes(v) || CH[L.c].toLowerCase().includes(v)) hits.push({ li, si: 0, t: L.t, sub: CH[L.c] });
    else L.steps.forEach((s, si) => { if (s.t.toLowerCase().includes(v) || (s.b || '').replace(/<[^>]+>/g, '').toLowerCase().includes(v) || (s.sql || '').toLowerCase().includes(v)) hits.push({ li, si, t: s.t, sub: L.t }); });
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
const pick = h => { stopPlay(); go(h.li, h.si); $('sr').classList.remove('on'); $('q').value = ''; $('q').blur(); $('search').classList.remove('open'); };
$('sr').addEventListener('mousedown', e => { const b = e.target.closest('[data-h]'); if (b) { e.preventDefault(); pick(hits[+b.dataset.h]); } });
$('q').addEventListener('blur', () => setTimeout(() => { $('sr').classList.remove('on'); $('search').classList.remove('open'); }, 120));
$('search').querySelector('label').addEventListener('click', () => { $('search').classList.add('open'); });


/* hash routing */
function fromHash() {
  const m = /^#l(\d+)-s(\d+)$/.exec(location.hash);
  if (!m) return showMap();
  if (m) { const l = Math.min(LESSONS.length, Math.max(1, +m[1])) - 1; const s = Math.min(LESSONS[l].steps.length, Math.max(1, +m[2])) - 1; go(l, s); }
  else go(0, 0);
}
addEventListener('hashchange', fromHash);
GAME.init({ key: 'ls-game', title: 'Learn SQL', tagline: 'Your quest across the database: 46 levels in 9 worlds, from your first SELECT to designing tables. Earn XP for every step, and badges as you clear each world.', chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
setPlayIcon();
fromHash();
}
