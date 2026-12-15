/* Learn Power BI: page logic */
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
const FIELDS = ['Product[Category]', 'Product[Product]', 'Product[Color]', 'Customer[Region]', 'Customer[Customer]', 'Customer[Segment]', 'Date[Year]', 'Date[Quarter]', 'Date[Month]', 'Date[YearMonth]'];
const POS = { Product: [0, 0], Customer: [0, 250], Sales: [320, 70], Date: [650, 40] };

/* ---------- Power Query simulator ---------- */
const Q1 = [['5001', 'Helmet', 'South', 2], ['5002', 'Trail Bike', 'West', 1], ['5003', 'Gloves', 'North', 4]];
const proper = s => s.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const PQOPS = {
  skip1: ['Remove top rows (1)', t => ({ head: t.head, rows: t.rows.slice(1) })],
  promote: ['Use first row as headers', t => ({ head: t.rows[0].map(String), rows: t.rows.slice(1) })],
  trim: ['Trim', t => ({ head: t.head, rows: t.rows.map(r => r.map(v => typeof v === 'string' ? v.trim() : v)) })],
  proper: ['Capitalize Each Word', t => ({ head: t.head, rows: t.rows.map(r => r.map(v => typeof v === 'string' ? proper(v) : v)) })],
  blank: ['Remove blank rows', t => ({ head: t.head, rows: t.rows.filter(r => r.some(v => String(v).trim() !== '')) })],
  dupes: ['Remove duplicates', t => { const seen = new Set(); return { head: t.head, rows: t.rows.filter(r => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }) }; }],
  number: ['Change type: Qty to whole number', t => { const j = t.head.indexOf('Qty'); return { head: t.head, rows: t.rows.map(r => r.map((v, i) => i === j && /^\s*-?\d+\s*$/.test(String(v)) ? +v : v)) }; }],
  filterQty: ['Filter rows: Qty > 0', t => { const j = t.head.indexOf('Qty'); return { head: t.head, rows: t.rows.filter(r => j >= 0 && +r[j] > 0) }; }],
  appendQ1: ['Append queries: Q1 orders', t => ({ head: t.head, rows: [...Q1.map(r => r.slice()), ...t.rows] })],
  mergeCat: ['Merge queries: Product → Category', t => { if (t.head.includes('Category')) return t; const j = t.head.indexOf('Product'); return { head: [...t.head, 'Category'], rows: t.rows.map(r => { const p = PBIDATA.PRODUCTS.find(x => j >= 0 && x[1].toLowerCase() === String(r[j]).trim().toLowerCase()); return [...r, p ? p[2] : null]; }) }; }]
};
function pqRun(pq, steps, upto) {
  let t = pq.header ? { head: pq.raw[0].slice(), rows: pq.raw.slice(1).map(r => r.slice()) } : { head: pq.raw[0].map((_, j) => 'Column' + (j + 1)), rows: pq.raw.map(r => r.slice()) };
  steps.slice(0, upto).forEach(s => { t = PQOPS[s][1](t); });
  return t;
}

/* ---------- state ---------- */
const S = { l: 0, s: 0, model: null, spec: null, fb: null, pick: null, tool: null, edSrc: '', err: null, done: new Set(store.get('lp-bi-done', [])) };
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('lp-bi-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() { $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0); try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ } }
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => fit()); } }
const step = () => LESSONS[S.l].steps[S.s];

function rebuild() {
  const st = step();
  S.model = PBI.build(st, m => {
    if (S.relEdit) {
      const r = S.relEdit; const [mt, mc] = m.splitRef(r.many), [ot, oc] = m.splitRef(r.one);
      m.rels = m.rels.filter(x => !(x.many === mt && x.mcol === mc));
      m.rels.push({ many: mt, mcol: mc, one: ot, ocol: oc, active: r.active, both: r.both });
    }
  });
  S.err = null;
  if (st.ed && S.edSrc.trim() && (S.edRan || st.ed.demo)) { try { PBI.apply(S.model, st.ed, S.edSrc); } catch (e) { S.err = e.message; } }
}
function go(l, s) {
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s; S.fb = null; S.pick = null; S.relEdit = null; S.edRan = false;
  const st = step();
  S.spec = st.v ? JSON.parse(JSON.stringify({ slicers: {}, ...st.v })) : null;
  S.edSrc = st.ed ? (st.ed.demo != null ? st.ed.demo : st.ed.start || '') : '';
  if (st.ed && st.ed.demo != null) S.edRan = true;
  S.tool = st.tool ? JSON.parse(JSON.stringify(st.tool)) : null;
  if (st.pq) S.pq = { steps: st.pq.steps.slice(), view: st.pq.steps.length };
  if (S.tool && S.tool.type === 'rel') {
    if (S.tool.edit) { const r = PBIDATA.DEF().rels.find(x => x.from === S.tool.edit); S.tool.form = { many: r.from, one: r.to, card: 'm1', both: !!(st.setup.both || []).includes(r.from), active: r.active !== false }; }
    else S.tool.form = { many: 'Sales[OrderID]', one: 'Customer[CustomerKey]', card: 'm1', both: false, active: true };
  }
  rebuild();
  if (s === LESSONS[l].steps.length - 1 && st.k !== 'try') markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  render();
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };
function solved() { GAME.solved(S.l, S.s); markDone(); }

/* ---------- zones ---------- */
function zone(title, inner, id) { return `<div class="zone"${id ? ` id="${id}"` : ''}><h4>${esc(title)}</h4><div class="card">${inner}</div></div>`; }
function modelHTML() {
  const m = S.model; const st = step();
  const cards = m.order.map(t => {
    const tb = m.tables[t]; const [x, y] = POS[t] || [0, 0];
    const keys = new Set(m.rels.flatMap(r => [r.many === t ? r.mcol : null, r.one === t ? r.ocol : null]).filter(Boolean));
    const calc = new Set(m.calcCols.filter(c => c.t === t).map(c => c.name));
    const cols = tb.cols.filter(c => !(t === 'Date' && !['Date', 'Year', 'Month', 'Quarter', 'YearMonth'].includes(c)));
    const ms = t === 'Sales' ? Object.values(m.measures) : [];
    return `<div class="tcard card" data-t="${t}" style="left:${x}px;top:${y}px"><div class="th${t === 'Sales' ? ' fact' : ''}">${esc(t)}<i>${t === 'Sales' ? 'fact' : 'dimension'} · ${tb.n} rows</i></div>${cols.map(c => `<div class="cl${keys.has(c) ? ' key' : ''}${calc.has(c) ? ' calc' : ''}" data-c="${t}|${c}">${calc.has(c) ? 'ƒx' : keys.has(c) ? '🔑' : '·'} ${esc(c)}${m.rls && m.rls.t === t && c === tb.cols[0] ? '<small>RLS</small>' : ''}</div>`).join('')}${ms.map(x => `<div class="cl ms">▦ ${esc(x.name)}<small>measure</small></div>`).join('')}</div>`;
  }).join('');
  return `<div class="modelwrap" id="modelWrap">${cards}<svg id="relSvg"></svg></div>${st.setup && st.role ? '' : ''}`;
}
function drawRels() {
  const wrap = $('modelWrap'), svg = $('relSvg'); if (!wrap || !svg) return;
  const m = S.model; let out = '<defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8fb3ff"/></marker></defs>';
  const pos = (t, c) => { const el = wrap.querySelector(`[data-c="${t}|${c}"]`); const card = wrap.querySelector(`[data-t="${t}"]`); if (!el || !card) return null; return { x: card.offsetLeft, w: card.offsetWidth, y: card.offsetTop + el.offsetTop + el.offsetHeight / 2 }; };
  for (const r of m.rels) {
    const a = pos(r.many, r.mcol), b = pos(r.one, r.ocol); if (!a || !b) continue;
    const aRight = b.x > a.x; const x1 = aRight ? a.x + a.w : a.x, x2 = aRight ? b.x : b.x + b.w;
    const mx = (x1 + x2) / 2, my = (a.y + b.y) / 2;
    const dash = r.active ? '' : ' stroke-dasharray="6 5"';
    out += `<path d="M${x1} ${a.y} C${mx} ${a.y}, ${mx} ${b.y}, ${x2} ${b.y}" stroke="#8fb3ff" stroke-width="2" fill="none"${dash} opacity="${r.active ? 1 : .7}"/>`;
    out += `<text x="${x1 + (aRight ? 8 : -14)}" y="${a.y - 6}" fill="#ffd166" font-size="14" font-weight="700">*</text><text x="${x2 + (aRight ? -14 : 8)}" y="${b.y - 6}" fill="#ffd166" font-size="13" font-weight="700">1</text>`;
    const dir = aRight ? -1 : 1; /* filters flow from the one side (b) to the many side (a) */
    out += `<path d="M${mx + dir * 10} ${my} L${mx - dir * 10} ${my}" stroke="#8fb3ff" stroke-width="2" marker-end="url(#arr)"${r.both ? ' marker-start="url(#arr)"' : ''}/>`;
  }
  svg.innerHTML = out;
}
function dataHTML() {
  const st = step();
  if (st.pq) {
    const t = pqRun(st.pq, S.pq.steps, S.pq.view);
    return `<div class="tp" style="padding:10px 12px 0;font-size:12.5px;color:var(--mute)">${S.pq.view === 0 ? 'Source' : 'After: ' + esc(PQOPS[S.pq.steps[S.pq.view - 1]][0])} · ${plural(t.rows.length, 'row')}</div><div style="padding:10px"><table class="dv"><tr>${t.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${t.rows.map(r => `<tr>${r.map(v => `<td class="${typeof v === 'number' ? 'n' : ''}">${v === null ? '<i style="color:var(--mute)">null</i>' : esc(typeof v === 'string' ? v.replace(/ /g, '·') : v)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  }
  const m = S.model, t = m.tableName(st.data || (st.ed && st.ed.table) || 'Sales'), tb = m.tables[t];
  const hl = st.hl || (st.ed && st.ed.name);
  const n = Math.min(tb.n, 12), allow = m.rls ? new DAX.Ev(m).allIdx(t) : [...Array(tb.n).keys()];
  const rows = allow.slice(0, n);
  return `<div style="padding:10px"><table class="dv"><tr>${tb.cols.map(c => `<th class="${c === hl ? 'hl' : ''}">${esc(c)}</th>`).join('')}</tr>${rows.map(i => `<tr>${tb.cols.map(c => { const v = tb.data[c][i]; return `<td class="${typeof v === 'number' ? 'n' : ''}${c === hl ? ' hl' : ''}">${esc(typeof v === 'number' && !Number.isInteger(v) ? DAX.fmtNum(v) : DAX.fmtKey(v))}</td>`; }).join('')}</tr>`).join('')}${allow.length > n ? `<tr class="more"><td colspan="${tb.cols.length}">… ${allow.length - n} more rows (${allow.length} in all)</td></tr>` : ''}</table></div>`;
}
const fmtM = (name, v) => DAX.fmtNum(v, S.model.mfmt[String(name).toLowerCase()]);
function runSpec() {
  const sp = S.spec; const have = sp.values.filter(n => S.model.measures[n.toLowerCase()]);
  if (!have.length) return { missing: sp.values, out: null };
  return { have, out: DAX.runVisual(S.model, { ...sp, values: have }) };
}
function reportHTML() {
  const sp = S.spec; if (!sp) return '';
  let slz = '';
  if (sp.sl && sp.sl.length) slz = `<div class="slz">${sp.sl.map(f => { const [t, c] = S.model.splitRef(f); const ev = new DAX.Ev(S.model); let vals = ev.distinctTab([[t, c]], ev.allIdx(t), t).rows.map(r => r.vals[0]); vals = vals.sort((a, b) => typeof a === 'number' ? a - b : String(a).localeCompare(String(b))); const sel = sp.slicers[f] || []; return `<div class="sl"><b>${esc(c)}</b>${vals.map(v => `<button data-sl="${esc(f)}" data-v="${esc(JSON.stringify(v))}" class="${sel.some(x => x === v) ? 'on' : ''}">${esc(DAX.fmtKey(v))}</button>`).join('')}</div>`; }).join('')}</div>`;
  const role = S.model.rls ? `<div class="rolebar">Viewing as role: <b>${esc(S.model.rls.t)}</b> filter <code>${esc(S.model.rls.src)}</code></div>` : '';
  let body;
  try {
    const { have, out } = runSpec();
    const label = sp.rows ? S.model.splitRef(sp.rows)[1] : '';
    const cell = (name, v) => have.includes(name) ? fmtM(name, v) : '';
    const valsOf = (row) => sp.values.map(n => { const j = have.indexOf(n); return j < 0 ? '<td class="miss">—</td>' : `<td>${esc(fmtM(n, row[j]))}</td>`; }).join('');
    if (!out) body = `<div class="xnote">Create the measure ${sp.values.map(v => `<b>${esc(v)}</b>`).join(', ')} to see it here.</div>`;
    else if (sp.type === 'card' || !sp.rows) body = `<div class="cards">${sp.values.map(n => { const j = have.indexOf(n); return `<div class="kpi"><b>${j < 0 ? '—' : esc(fmtM(n, out.total[j]) || '(Blank)')}</b><span>${esc(n)}</span></div>`; }).join('')}</div>`;
    else if (sp.type === 'matrix' && out.cells) {
      const n0 = have[0]; const cl = S.model.splitRef(sp.cols)[1];
      body = `<table class="vt"><tr><th>${esc(label)} \\ ${esc(cl)}</th>${out.colKeys.map(k => `<th>${esc(DAX.fmtKey(k))}</th>`).join('')}<th>Total</th></tr>${out.rowKeys.map((k, i) => `<tr class="g" data-g="${i}"><td>${esc(DAX.fmtKey(k))}</td>${out.cells[i].map(v => `<td>${esc(fmtM(n0, v))}</td>`).join('')}</tr>`).join('')}<tr class="tot"><td>Total</td>${out.colTotals.map(v => `<td>${esc(fmtM(n0, v))}</td>`).join('')}</tr></table>`;
    }
    else if (sp.type === 'table' || sp.type === 'matrix') body = `<table class="vt"><tr><th>${esc(label)}</th>${sp.values.map(n => `<th>${esc(n)}</th>`).join('')}</tr>${out.groups.map((g, i) => `<tr class="g${S.pick === i ? ' pick' : ''}" data-g="${i}"><td>${esc(DAX.fmtKey(g.key))}</td>${valsOf(g.vals)}</tr>`).join('')}<tr class="tot g${S.pick === 'T' ? ' pick' : ''}" data-g="T"><td>Total</td>${valsOf(out.total)}</tr></table>`;
    else body = chartSvg(sp.type, out, have[0], label);
  } catch (e) { body = `<div class="errbox"><b>Visual error</b><p>${esc(e.message)}</p></div>`; }
  return `<div class="rep">${role}${slz}${body}</div>`;
}
function chartSvg(type, out, name, label) {
  const g = out.groups, vals = g.map(x => +x.vals[0] || 0), max = Math.max(...vals, 1);
  if (type === 'pie') {
    const tot = vals.reduce((s, v) => s + v, 0) || 1; let a0 = -Math.PI / 2;
    const arcs = vals.map((v, i) => { const a1 = a0 + v / tot * Math.PI * 2; const r = 110, cx = 130, cy = 130; const d = `M${cx} ${cy} L${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z`; a0 = a1; return `<path class="b" data-g="${i}" d="${d}" fill="${COLORS[i % 7]}" stroke="#0d1024" stroke-width="2"/>`; }).join('');
    return `<svg width="440" height="270" class="vis">${arcs}${g.map((x, i) => `<rect x="270" y="${30 + i * 24}" width="13" height="13" rx="3" fill="${COLORS[i % 7]}"/><text x="290" y="${41 + i * 24}" fill="#eceefe" font-size="13">${esc(DAX.fmtKey(x.key))}</text>`).join('')}</svg>`;
  }
  if (type === 'bar') {
    const H = Math.max(140, g.length * 34 + 20);
    return `<svg width="520" height="${H}" class="vis">${g.map((x, i) => `<text x="110" y="${24 + i * 34}" fill="#eceefe" font-size="13" text-anchor="end">${esc(DAX.fmtKey(x.key))}</text><rect class="b" data-g="${i}" x="118" y="${10 + i * 34}" width="${Math.max(2, 320 * vals[i] / max)}" height="22" rx="5" fill="${S.pick === i ? '#ffd166' : COLORS[0]}"/><text x="${124 + 320 * vals[i] / max}" y="${25 + i * 34}" fill="#9aa0c8" font-size="12">${esc(fmtM(name, x.vals[0]))}</text>`).join('')}</svg>`;
  }
  const W = Math.max(460, g.length * 34 + 80), H = 280, P = 50, iw = W - P - 20, ih = H - 70;
  const X = i => P + iw * (i + 0.5) / g.length, Y = v => 20 + ih * (1 - v / max);
  const grid = [0, .5, 1].map(f => `<line x1="${P}" x2="${W - 20}" y1="${20 + ih * (1 - f)}" y2="${20 + ih * (1 - f)}" stroke="#2c3263"/><text x="${P - 6}" y="${24 + ih * (1 - f)}" fill="#9aa0c8" font-size="11" text-anchor="end">${esc(DAX.fmtNum(Math.round(max * f)))}</text>`).join('');
  const every = Math.ceil(g.length / 12);
  const labels = g.map((x, i) => i % every ? '' : `<text x="${X(i)}" y="${H - 28}" fill="#eceefe" font-size="11.5" text-anchor="middle">${esc(DAX.fmtKey(x.key))}</text>`).join('');
  if (type === 'line') return `<svg width="${W}" height="${H}" class="vis">${grid}<polyline fill="none" stroke="${COLORS[0]}" stroke-width="3" points="${vals.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>${vals.map((v, i) => `<circle class="b" data-g="${i}" cx="${X(i)}" cy="${Y(v)}" r="5" fill="${S.pick === i ? '#ffd166' : COLORS[0]}"/>`).join('')}${labels}</svg>`;
  const bw = iw / g.length * 0.6;
  return `<svg width="${W}" height="${H}" class="vis">${grid}${vals.map((v, i) => `<rect class="b" data-g="${i}" x="${X(i) - bw / 2}" y="${Y(v)}" width="${bw}" height="${20 + ih - Y(v)}" rx="4" fill="${S.pick === i ? '#ffd166' : COLORS[0]}"/>`).join('')}${labels}</svg>`;
}
function inspectHTML() {
  const sp = S.spec; if (!sp || S.pick == null) return `<div class="insp"><h5>FILTER CONTEXT</h5><p style="color:var(--mute);margin:0">Click a ${sp && /bar|column|line|pie/.test(sp.type) ? 'bar' : 'row'} in the visual to see the filters behind that number.</p></div>`;
  try {
    const { have, out } = runSpec(); if (!out) return '';
    const name = have[have.length - 1 >= 0 ? (S.inspectCol != null ? S.inspectCol : have.length - 1) : 0];
    const key = S.pick === 'T' ? undefined : out.groups[S.pick].key;
    const r = DAX.inspect(S.model, { ...sp, rows: S.pick === 'T' ? null : sp.rows, values: [name] }, key, 'Sales');
    const calc = (r.trace || []).filter(x => x.what === 'CALCULATE');
    return `<div class="insp"><h5>FILTER CONTEXT · ${esc(S.pick === 'T' ? 'Total row' : DAX.fmtKey(key))}</h5>${r.filters.length ? `<ul>${r.filters.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : '<p style="color:var(--mute);margin:4px 0 10px">No filters: the whole model.</p>'}<div>Sales rows visible: <b>${r.rows}</b></div><div class="big">${esc(name)} = ${esc(r.err ? 'error' : fmtM(name, r.value) || '(Blank)')}</div>${calc.length ? calc.slice(0, 3).map(c => `<div class="calc"><b style="font-size:12px;color:#ffb36b">INSIDE CALCULATE</b>${c.filters.length ? `<ul style="margin:4px 0 0">${c.filters.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : '<div style="font:13px var(--mono)">no filters</div>'}</div>`).join('') : ''}${have.length > 1 ? `<div class="chipz" style="margin-top:8px">${have.map((h, i) => `<button data-ic="${i}" class="${(S.inspectCol != null ? S.inspectCol : have.length - 1) === i ? 'on' : ''}">${esc(h)}</button>`).join('')}</div>` : ''}</div>`;
  } catch (e) { return `<div class="insp"><h5>FILTER CONTEXT</h5><p>${esc(e.message)}</p></div>`; }
}
function renderWorld() {
  const st = step(), show = st.show || ['report'];
  const parts = [];
  if (show.includes('model')) parts.push(zone('MODEL VIEW', modelHTML()));
  if (show.includes('data')) parts.push(zone(st.pq ? 'POWER QUERY PREVIEW' : `TABLE VIEW · ${S.model.tableName(st.data || (st.ed && st.ed.table) || 'Sales')}`, dataHTML()));
  if (show.includes('report') && S.spec) { parts.push(zone('REPORT', reportHTML())); parts.push(zone('INSPECTOR', inspectHTML(), 'inspZone')); }
  $('lay').innerHTML = parts.join('');
  requestAnimationFrame(() => { drawRels(); if (fitted) fit(); });
}

/* ---------- side panel ---------- */
function renderEditor() {
  const st = step(), ed = st.ed, el = $('edPanel');
  if (!ed) { el.hidden = true; return; }
  el.hidden = false;
  $('edKind').textContent = ed.kind === 'measure' ? 'New measure' : ed.kind === 'column' ? `New column · ${ed.table}` : `Role filter · ${ed.table}`;
  $('edName').textContent = ed.kind === 'role' ? '' : `${ed.name} =`;
  if (document.activeElement !== $('ed')) $('ed').value = S.edSrc;
  const msg = S.err ? `<div class="errbox"><b>DAX error</b><p>${esc(S.err)}</p></div>` : (ed.demo != null && S.edRan ? `<div class="xnote" style="padding:0 14px 12px">Edit the formula and press Run to see what changes.</div>` : '');
  $('rsBody').innerHTML = msg;
}
function renderTool() {
  const T = S.tool, el = $('toolPanel'), st = step();
  if (!T && !st.pq) { el.hidden = true; return; }
  el.hidden = false; let h = '';
  if (st.pq) h = `<h3>Applied steps</h3><div class="steplist"><button data-view="0" class="${S.pq.view === 0 ? 'on' : ''}">Source</button>${S.pq.steps.map((s, i) => `<button data-view="${i + 1}" class="${S.pq.view === i + 1 ? 'on' : ''}">${esc(PQOPS[s][0])}${i === S.pq.steps.length - 1 && st.k === 'try' ? '<span data-undo="1">✕</span>' : ''}</button>`).join('')}</div>${st.k === 'try' ? `<label>Add a step</label><div class="chipz">${st.pq.ops.map(k => `<button data-pq="${k}">${esc(PQOPS[k][0])}</button>`).join('')}</div><button class="go2" id="toolCheck">Close & Apply (check)</button>` : ''}`;
  else if (T.type === 'quiz') h = `<div class="quiz"><h3>${esc(T.q)}</h3>${T.opts.map((o, i) => `<button class="opt${T.pick === i ? (i === T.ans ? ' right' : ' wrong') : ''}" data-opt="${i}">${esc(o)}</button>`).join('')}${T.pick != null ? `<p style="font-size:14px;margin:8px 2px 0">${T.pick === T.ans ? '✓ ' : ''}${esc(T.pick === T.ans ? T.why : 'Not quite. Have another look at the explanation above and try again.')}</p>` : ''}</div>`;
  else if (T.type === 'visual') {
    const sp = S.spec;
    h = `<h3>Visualizations</h3><div class="chipz">${['table', 'matrix', 'bar', 'column', 'line', 'pie', 'card'].map(t => `<button data-vt="${t}" class="${sp.type === t ? 'on' : ''}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div><label>${sp.type === 'matrix' || sp.type === 'table' ? 'Rows' : 'Axis / Category'}</label><select id="vRows"><option value="">(none)</option>${FIELDS.map(f => `<option${sp.rows === f ? ' selected' : ''}>${f}</option>`).join('')}</select>${sp.type === 'matrix' ? `<label>Columns</label><select id="vCols"><option value="">(none)</option>${FIELDS.map(f => `<option${sp.cols === f ? ' selected' : ''}>${f}</option>`).join('')}</select>` : ''}<label>Values</label><input type="text" value="${esc(sp.values.join(', '))}" disabled><button class="go2" id="toolCheck">Check my visual</button>`;
  } else if (T.type === 'rel') {
    const f = T.form, cols = t => S.model.tables[t].cols.map(c => `${t}[${c}]`);
    const all = S.model.order.flatMap(cols);
    h = `<h3>${T.edit ? 'Edit relationship' : 'New relationship'}</h3><label>From (many side)</label><select id="rMany">${all.map(c => `<option${f.many === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><label>To (one side)</label><select id="rOne">${all.map(c => `<option${f.one === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><div class="row2"><div><label>Cardinality</label><select id="rCard"><option value="m1"${f.card === 'm1' ? ' selected' : ''}>Many to one (*:1)</option><option value="11"${f.card === '11' ? ' selected' : ''}>One to one (1:1)</option><option value="mm"${f.card === 'mm' ? ' selected' : ''}>Many to many (*:*)</option></select></div><div><label>Cross filter direction</label><select id="rDir"><option value="single"${!f.both ? ' selected' : ''}>Single</option><option value="both"${f.both ? ' selected' : ''}>Both</option></select></div></div><label class="ck"><input type="checkbox" id="rAct"${f.active ? ' checked' : ''}> Make this relationship active</label><button class="go2" id="toolCheck">Apply</button>`;
  }
  el.innerHTML = `<div class="tp">${h}</div>`;
}
function render() {
  const Ls = LESSONS[S.l], st = step(), n = Ls.steps.length;
  $('cNum').textContent = String(Ls.c + 1).padStart(2, '0'); $('cChap').textContent = CH[Ls.c]; $('cLes').textContent = Ls.t;
  renderWorld(); renderEditor(); renderTool();
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const dax = st.ed && st.ed.kind !== 'role';
  const goal = st.goal ? `<div class="goal">${st.goal}</div><div class="fb ${S.fb ? (S.fb.ok ? 'ok' : 'no') : ''}">${S.fb ? (S.fb.ok ? ICON.check + ' ' : '') + esc(S.fb.m) : st.ed ? `Write the ${st.ed.kind === 'role' ? 'filter' : 'formula'} below and press <b>Run</b>.` : 'Use the panel below, then check your answer.'}</div><div class="mini"><button id="hintBtn">Show a hint</button>${st.ed ? '<button id="ansBtn">Show the answer</button>' : ''}</div><div class="fb" id="hintOut" hidden></div>` : (st.tool && st.tool.type === 'quiz' && st.k === 'try' ? '' : '');
  const kind = st.k === 'try' ? 'Try it' : st.k === 'change' ? 'gotcha' : st.k;
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${kind}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;
  $('srcs').innerHTML = 'Sources: ' + Ls.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ') + '<br>Sample data is made up.' + (dax ? '' : '');
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => { const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci); return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` + ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join(''); }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';
}

/* ---------- actions ---------- */
function runEditor() {
  const st = step(); if (!st.ed) return;
  S.edSrc = $('ed').value; S.edRan = true; S.pick = null;
  rebuild();
  if (st.ed.sol != null && !S.err) {
    const r = PBI.check(st, S.edSrc);
    S.fb = r; if (r.ok) solved(); else GAME.error();
  } else if (S.err) { GAME.error(); if (st.ed.sol != null) S.fb = { ok: false, m: 'There\'s an error in the formula: see the message under the editor.' }; }
  render();
}
function checkTool() {
  const st = step(), T = S.tool;
  if (st.pq) {
    const a = pqRun(st.pq, S.pq.steps, S.pq.steps.length), b = pqRun(st.pq, T.sol, T.sol.length);
    const ok = JSON.stringify(a) === JSON.stringify(b);
    S.fb = ok ? { ok: true, m: 'Correct. Nice work!' } : { ok: false, m: `Not quite: the result has ${plural(a.rows.length, 'row')} and columns ${a.head.join(', ')}. Compare it with what the goal asks for.` };
  } else if (T.type === 'visual') {
    const sp = S.spec, sol = T.sol; let m = null;
    if (sp.type !== sol.type) m = `A ${sp.type} visual can show this, but the goal asks for a different type.`;
    else if (sp.rows !== sol.rows) m = 'Check the field on the axis or rows.';
    else if (sol.cols && sp.cols !== sol.cols) m = 'Check the field on columns.';
    S.fb = m ? { ok: false, m } : { ok: true, m: 'Correct. Nice work!' };
  } else if (T.type === 'rel') {
    const f = T.form, sol = T.sol;
    S.relEdit = { many: f.many, one: f.one, both: f.both, active: f.active };
    try { rebuild(); } catch (e) { S.relEdit = null; rebuild(); S.fb = { ok: false, m: e.message }; render(); return; }
    let m = null;
    if (f.many === f.one) m = 'A relationship needs two different columns.';
    else if (f.many !== sol.many || f.one !== sol.one) m = f.many === sol.one && f.one === sol.many ? 'Swap the two ends: the key column of the fact table (many side) goes in From.' : 'Those columns don\'t match the keys the goal asks for. Relationships join a key column in one table to the matching key in another.';
    else if (f.card !== 'm1') m = 'Each customer appears once in its table and many times in Sales, so the cardinality is many to one.';
    else if (f.both !== sol.both) m = sol.both ? 'The relationship works, but Products is still 8 for everyone. Which cross filter direction lets Sales filter Product?' : 'Use the single direction here: Microsoft recommends single unless you need both.';
    else if (f.active !== sol.active) m = 'The relationship must be active to filter by default.';
    S.fb = m ? { ok: false, m } : { ok: true, m: 'Correct. Nice work!' };
  }
  if (S.fb.ok) solved(); else GAME.error();
  render();
}
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-g]'); if (!b) return;
  const st = step();
  if (b.id === 'nextBtn') next();
  else if (b.id === 'backBtn') back();
  else if (b.id === 'runBtn') runEditor();
  else if (b.id === 'toolCheck') checkTool();
  else if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + st.hint; }
  else if (b.id === 'ansBtn') { GAME.hinted(S.l, S.s); $('ed').value = st.ed.sol; S.edSrc = st.ed.sol; $('ed').focus(); }
  else if (b.dataset.sl) { const f = b.dataset.sl, v = JSON.parse(b.dataset.v); const cur = S.spec.slicers[f] || []; S.spec.slicers[f] = cur.some(x => x === v) ? cur.filter(x => x !== v) : [...cur, v]; S.pick = null; renderWorld(); }
  else if (b.dataset.g != null && b.closest('#lay')) { S.pick = b.dataset.g === 'T' ? 'T' : +b.dataset.g; renderWorld(); }
  else if (b.dataset.ic != null) { S.inspectCol = +b.dataset.ic; renderWorld(); }
  else if (b.dataset.opt != null) { const T = S.tool; T.pick = +b.dataset.opt; if (T.pick === T.ans) { S.fb = { ok: true, m: 'Correct.' }; solved(); } else GAME.error(); render(); }
  else if (b.dataset.vt) { S.spec.type = b.dataset.vt; S.pick = null; render(); }
  else if (b.dataset.pq) { S.pq.steps.push(b.dataset.pq); S.pq.view = S.pq.steps.length; render(); }
  else if (b.dataset.view != null) { if (e.target.dataset.undo) { S.pq.steps.pop(); S.pq.view = S.pq.steps.length; } else S.pq.view = +b.dataset.view; render(); }
  else if (b.dataset.i != null && b.closest('#stepList')) go(S.l, +b.dataset.i);
  else if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
document.addEventListener('change', e => {
  const T = S.tool; if (!T) return;
  const id = e.target.id;
  if (id === 'vRows') { S.spec.rows = e.target.value || null; S.pick = null; renderWorld(); }
  if (id === 'vCols') { S.spec.cols = e.target.value || null; renderWorld(); }
  if (T.form) { if (id === 'rMany') T.form.many = e.target.value; if (id === 'rOne') T.form.one = e.target.value; if (id === 'rCard') T.form.card = e.target.value; if (id === 'rDir') T.form.both = e.target.value === 'both'; if (id === 'rAct') T.form.active = e.target.checked; }
});
$('ed').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runEditor(); } });
$('ed').addEventListener('input', () => { S.edSrc = $('ed').value; });
$('stepNext').onclick = next;

/* ---------- canvas pan & zoom ---------- */
const stage = $('stage'), world = $('world');
const view = { x: 0, y: 0, s: 1 };
const applyV = () => { world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`; };
let fitted = true;
function fit() {
  const r = stage.getBoundingClientRect(); world.classList.toggle('narrow', r.width < 760);
  const W = world.offsetWidth, H = world.offsetHeight, aw = r.width - 30, ah = r.height - 170;
  const s = Math.max(0.25, Math.min(aw / W, ah / H, 1.05));
  view.s = s; view.x = (r.width - W * s) / 2; view.y = 56 + Math.max(0, (ah - H * s) / 2); applyV(); fitted = true; $('fitBtn').classList.add('on');
}
function zoomAt(mx, my, k) { const ns = Math.min(2.5, Math.max(0.2, view.s * k)); view.x = mx - (mx - view.x) * (ns / view.s); view.y = my - (my - view.y) * (ns / view.s); view.s = ns; applyV(); fitted = false; $('fitBtn').classList.remove('on'); }
let drag = null, pinch = null, moved = false; const pts = new Map();
const pinchState = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('.ui') || e.button !== 0 || e.target.closest('button,[data-g]')) return;
  moved = false; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) { drag = null; pinch = pinchState(); } else drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
});
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size === 2) { const n = pinchState(), r = stage.getBoundingClientRect(); zoomAt(n.mx - r.left, n.my - r.top, n.d / pinch.d); view.x += n.mx - pinch.mx; view.y += n.my - pinch.my; applyV(); pinch = n; moved = true; return; }
  if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) { moved = true; stage.classList.add('drag'); }
  if (moved) { view.x = drag.vx + e.clientX - drag.x; view.y = drag.vy + e.clientY - drag.y; applyV(); fitted = false; $('fitBtn').classList.remove('on'); }
});
const endDrag = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; drag = null; stage.classList.remove('drag'); };
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui') && !e.target.closest('button,[data-g]')) fit(); });
new ResizeObserver(() => { if (fitted) fit(); }).observe(stage);
const zc = k => { const r = stage.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, k); };
$('ziBtn').onclick = () => zc(1.2); $('zoBtn').onclick = () => zc(1 / 1.2); $('fitBtn').onclick = fit;
$('resetBtn').onclick = () => go(S.l, S.s);

/* ---------- drawer, search, routing ---------- */
const drawer = $('drawer');
const toggleDrawer = v => drawer.classList.toggle('open', v);
$('drawerBtn').onclick = () => toggleDrawer(); $('drawerClose').onclick = () => toggleDrawer(false); $('learnBtn').onclick = showMap;
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('search').classList.add('open'); $('q').focus(); showSearch(); }
  else if (e.key === 'Escape') { toggleDrawer(false); $('sr').classList.remove('on'); $('search').classList.remove('open'); }
});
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
function fromHash() {
  const m = /^#l(\d+)-s(\d+)$/.exec(location.hash);
  if (!m) return showMap();
  const l = Math.min(LESSONS.length, Math.max(1, +m[1])) - 1; const s = Math.min(LESSONS[l].steps.length, Math.max(1, +m[2])) - 1; go(l, s);
}
addEventListener('hashchange', fromHash);
GAME.init({ key: 'lp-bi-game', title: 'Learn Power BI', tagline: `Your quest through Power BI: ${LESSONS.length} levels in ${CH.length} worlds, from shaping data and modeling a star schema to DAX, CALCULATE, time intelligence and row-level security. Earn XP for every step, and badges as you clear each world.`, chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
fromHash();
}
