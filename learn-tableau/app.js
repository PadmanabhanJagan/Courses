/* Learn Tableau: page logic */
{
const { CHAPTERS: CH, LESSONS } = COURSE;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
const ICON = {
  left: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  right: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  check: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><path d="m5 12 5 5 9-10"/></svg>'
};
const COLORS = ['#4e9bff', '#ffb36b', '#5ef2c2', '#ff8fa3', '#b18cff', '#ffd166', '#6fe3ff', '#9aa0c8'];
const SHELVES = [['cols', 'Columns'], ['rows', 'Rows'], ['color', 'Color'], ['label', 'Label'], ['detail', 'Detail'], ['filters', 'Filters']];
const SINGLE = new Set(['color', 'label']);
const S = { l: 0, s: 0, ds: null, spec: null, fb: null, menu: null, pickA: null, done: new Set(store.get('lt-done', [])) };
const step = () => LESSONS[S.l].steps[S.s];
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('lt-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() { $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0); try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ } }
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => fit()); } }
const clone = o => JSON.parse(JSON.stringify(o));
const fieldOf = n => { try { return S.ds.field(n); } catch (e) { return null; } };
const isMeas = p => { const f = fieldOf(p.f); return !!f && f.role === 'mea' && !p.dim; };
const isCont = p => { try { return TAB.isCont(S.ds, p); } catch (e) { return false; } };
const pillLabel = p => { try { return TAB.pillLabel(S.ds, p); } catch (e) { return p.f; } };
function specOf(v) { return { rows: [], cols: [], detail: [], filters: [], ...clone(v || {}) }; }

function go(l, s) {
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s; S.fb = null; S.menu = null; S.pickA = null; S.calcErr = null;
  const st = step();
  S.ds = TABC.build(st);
  S.spec = specOf(st.v);
  S.edName = st.ed ? st.ed.name : 'New Field'; S.edSrc = st.ed ? (st.ed.demo != null ? st.ed.demo : st.ed.start || '') : '';
  S.tool = st.tool ? clone(st.tool) : null;
  if (s === LESSONS[l].steps.length - 1 && st.k !== 'try') markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  render();
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };
function solved() { GAME.solved(S.l, S.s); markDone(); }

/* ---------- formatting ---------- */
function fmtM(p, v) {
  if (v === null || v === undefined) return 'Null';
  if (p.tc && p.tc.type === 'PCT') return TAB.fmt(v, '%');
  if (p.tc && p.tc.type === 'RANK') return TAB.fmt(v, 'int');
  const f = fieldOf(p.f); const ff = f && f.fmt;
  if (p.agg === 'COUNT' || p.agg === 'COUNTD') return TAB.fmt(v, 'int');
  return TAB.fmt(v, ff);
}
const fmtD = v => TAB.fmtDim(v);

/* ---------- the view ---------- */
function pillHTML(p, extra = '') {
  const cls = p.ctx ? 'x' : (p.measure || isMeas(p)) && !(p.f && p.disc) ? (isCont(p) ? 'g' : 'b') : (isCont(p) ? 'g' : 'b');
  const lab = p.measure ? p.measure : p.top ? `${p.f}: Top ${p.top}` : p.values ? `${pillLabel(p)}` : pillLabel(p);
  return `<span class="pill ${cls}${isMeas(p) || p.measure ? ' mea' : ''}" ${extra}>${esc(lab)}</span>`;
}
function renderView(spec, opts = {}) {
  let r, kind;
  try { r = TAB.run(S.ds, spec); kind = TABC.chartKind(S.ds, spec); } catch (e) { return `<div class="errbox"><b>Can't draw this view</b><p>${esc(e.message)}</p></div>`; }
  if (!spec.rows.length && !spec.cols.length && !spec.label) return `<div class="xnote" style="padding:30px 10px;text-align:center">Drag fields onto <b>Columns</b> and <b>Rows</b> to start a view.</div>`;
  const meas = r.meas, dims = r.dims;
  const colorDim = spec.color && !isMeas(spec.color) ? (spec.color.f + (spec.color.dp ? '@' + spec.color.dp : '')) : null;
  const ci = colorDim ? r.dimIds.indexOf(colorDim) : -1;
  const colorVals = ci >= 0 ? [...new Set(r.marks.map(m => TAB.key(m.dims[ci])))] : [];
  const colorOf = m => ci >= 0 ? COLORS[colorVals.indexOf(TAB.key(m.dims[ci])) % COLORS.length] : COLORS[0];
  const colorMeasJ = spec.color && isMeas(spec.color) ? meas.findIndex(x => x.s === 'color') : -1;
  const shade = (m) => { if (colorMeasJ < 0) return colorOf(m); const vs = r.marks.map(x => +x.vals[colorMeasJ] || 0), lo = Math.min(...vs), hi = Math.max(...vs); const t = hi > lo ? ((+m.vals[colorMeasJ] || 0) - lo) / (hi - lo) : 1; return lo < 0 && hi > 0 ? ((+m.vals[colorMeasJ] || 0) < 0 ? `rgba(255,122,122,${0.35 + 0.65 * Math.min(1, -(+m.vals[colorMeasJ]) / -lo)})` : `rgba(94,170,255,${0.35 + 0.65 * Math.min(1, (+m.vals[colorMeasJ]) / hi)})`) : `rgba(94,170,255,${0.25 + 0.75 * t})`; };
  const legend = ci >= 0 ? `<div class="fcard"><b>${esc(pillLabel(spec.color))}</b><div class="legendT">${colorVals.map((k, i) => `<span><i style="background:${COLORS[i % COLORS.length]}"></i>${esc(fmtD(r.marks.find(m => TAB.key(m.dims[ci]) === k).dims[ci]))}</span>`).join('')}</div></div>` : '';
  const hl = opts.highlight; const dim = m => hl && !hl(m);
  let body = '';
  const mkAttr = (m, i) => `class="mk" data-mk="${i}"${dim(m) ? ' opacity="0.18"' : ''}`;
  if (!r.marks.length) body = `<div class="xnote" style="padding:30px 10px;text-align:center">No marks: the filters removed every row.</div>`;
  else if (kind === 'text') {
    const rd = dims.filter(x => x.s === 'rows').map(x => r.dimIds.indexOf(x.p.f + (x.p.dp ? '@' + x.p.dp : ''))), cd = dims.filter(x => x.s === 'cols').map(x => r.dimIds.indexOf(x.p.f + (x.p.dp ? '@' + x.p.dp : '')));
    const rk = m => rd.map(j => fmtD(m.dims[j])).join(' · '), ck = m => cd.map(j => fmtD(m.dims[j])).join(' · ');
    const rows = [...new Set(r.marks.map(rk))], cols = [...new Set(r.marks.map(ck))];
    const cell = (a, b) => { const m = r.marks.find(x => rk(x) === a && ck(x) === b); if (!m) return ''; return meas.map((x, j) => esc(fmtM(x.p, m.vals[j]))).join('<br>') || 'Abc'; };
    body = `<table class="tt"><tr><th></th>${cols.map(c => `<th>${esc(c || '')}</th>`).join('')}</tr>${rows.map(a => `<tr><td class="h">${esc(a || '')}</td>${cols.map(b => `<td${colorMeasJ >= 0 ? ` style="background:${shade(r.marks.find(x => rk(x) === a && ck(x) === b) || { vals: [] })}"` : ''}>${cell(a, b)}</td>`).join('')}</tr>`).join('')}</table>`;
  } else if (kind === 'bar') {
    const horiz = (spec.cols || []).some(p => isMeas(p) && isCont(p));
    const axisSh = horiz ? 'cols' : 'rows', catSh = horiz ? 'rows' : 'cols';
    const panes = meas.map((x, j) => [x, j]).filter(([x]) => x.s === axisSh);
    const catIdx = dims.filter(x => x.s === catSh).map(x => r.dimIds.indexOf(x.p.f + (x.p.dp ? '@' + x.p.dp : '')));
    const ck = m => catIdx.map(j => fmtD(m.dims[j])).join(' · ');
    const cats = [...new Set(r.marks.map(ck))];
    const labJ = spec.label ? meas.findIndex(x => x.s === 'label') : -1;
    if (horiz) {
      const rowH = 26, H = cats.length * rowH + 30, lw = Math.min(170, 12 + Math.max(...cats.map(c => c.length)) * 7.4), pw = panes.length > 1 ? 230 : 380;
      let svg = `<svg width="${lw + panes.length * (pw + 30) + 20}" height="${H}" class="vis">`;
      cats.forEach((c, i) => { svg += `<text x="${lw - 8}" y="${i * rowH + 18}" fill="#eceefe" font-size="12.5" text-anchor="end">${esc(c || '(All)')}</text>`; });
      panes.forEach(([x, j], pi) => {
        const x0 = lw + pi * (pw + 30);
        const sums = cats.map(c => r.marks.filter(m => ck(m) === c).reduce((a, m) => ({ pos: a.pos + Math.max(0, +m.vals[j] || 0), neg: a.neg + Math.min(0, +m.vals[j] || 0) }), { pos: 0, neg: 0 }));
        const mx = Math.max(1e-9, ...sums.map(s => s.pos)), mn = Math.min(0, ...sums.map(s => s.neg)); const span = mx - mn || 1; const zero = x0 + pw * (-mn / span);
        svg += `<text x="${x0 + pw / 2}" y="${H - 6}" fill="#9aa0c8" font-size="11.5" text-anchor="middle">${esc(pillLabel(x.p))}</text><line x1="${zero}" x2="${zero}" y1="2" y2="${H - 22}" stroke="#3a4170"/>`;
        cats.forEach((c, i) => {
          let pos = 0, neg = 0;
          r.marks.forEach((m, mi) => { if (ck(m) !== c) return; const v = +m.vals[j] || 0; const w = Math.abs(v) / span * pw; const xx = v >= 0 ? zero + pos / span * pw : zero - (Math.abs(neg) + Math.abs(v)) / span * pw; if (v >= 0) pos += v; else neg += v; svg += `<rect ${mkAttr(m, mi)} x="${xx}" y="${i * rowH + 5}" width="${Math.max(1, w)}" height="${rowH - 9}" rx="3" fill="${shade(m)}"><title>${esc(c)}: ${esc(fmtM(x.p, m.vals[j]))}</title></rect>`; });
          const tot = sums[i].pos + sums[i].neg; const lm = r.marks.find(m => ck(m) === c);
          if (labJ >= 0 || ci < 0) svg += `<text x="${(tot >= 0 ? zero + sums[i].pos / span * pw + 5 : zero + 5)}" y="${i * rowH + 18}" fill="#9aa0c8" font-size="11.5" text-anchor="start">${esc(fmtM(labJ >= 0 ? meas[labJ].p : x.p, labJ >= 0 && lm ? lm.vals[labJ] : (ci < 0 && lm ? lm.vals[j] : tot)))}</text>`;
        });
      });
      body = svg + '</svg>';
    } else {
      const W = Math.max(360, cats.length * 46 + 80), H = 270, base = 220;
      let svg = `<svg width="${W * panes.length}" height="${H + 40}" class="vis">`;
      panes.forEach(([x, j], pi) => {
        const ox = pi * W;
        const sums = cats.map(c => r.marks.filter(m => ck(m) === c).reduce((a, m) => ({ pos: a.pos + Math.max(0, +m.vals[j] || 0), neg: a.neg + Math.min(0, +m.vals[j] || 0) }), { pos: 0, neg: 0 }));
        const mx = Math.max(1e-9, ...sums.map(s => s.pos)), mn = Math.min(0, ...sums.map(s => s.neg)), span = mx - mn || 1, zy = 20 + (base - 20) * (mx / span);
        const bw = (W - 70) / cats.length * 0.7;
        svg += `<line x1="${ox + 50}" x2="${ox + W - 10}" y1="${zy}" y2="${zy}" stroke="#3a4170"/><text x="${ox + 44}" y="24" fill="#9aa0c8" font-size="11" text-anchor="end">${esc(fmtM(x.p, mx))}</text><text x="${ox + 12}" y="${base / 2}" fill="#9aa0c8" font-size="11.5" transform="rotate(-90 ${ox + 12} ${base / 2})" text-anchor="middle">${esc(pillLabel(x.p))}</text>`;
        cats.forEach((c, i) => {
          const cx = ox + 60 + (W - 70) * (i + 0.5) / cats.length; let pos = 0, neg = 0;
          r.marks.forEach((m, mi) => { if (ck(m) !== c) return; const v = +m.vals[j] || 0; const h = Math.abs(v) / span * (base - 20); const y = v >= 0 ? zy - (pos / span * (base - 20)) - h : zy + Math.abs(neg) / span * (base - 20); if (v >= 0) pos += v; else neg += v; svg += `<rect ${mkAttr(m, mi)} x="${cx - bw / 2}" y="${y}" width="${bw}" height="${Math.max(1, h)}" rx="3" fill="${shade(m)}"><title>${esc(c)}: ${esc(fmtM(x.p, m.vals[j]))}</title></rect>`; });
          svg += `<text x="${cx}" y="${base + 16}" fill="#eceefe" font-size="11.5" text-anchor="middle">${esc((c || '(All)').slice(0, 12))}</text>`;
        });
      });
      body = svg + '</svg>';
    }
  } else if (kind === 'line') {
    const xPill = [...spec.cols, ...spec.rows].find(p => !isMeas(p) && isCont(p)); const xi = r.dimIds.indexOf(xPill.f + '@' + xPill.dp);
    const yMeas = meas.map((x, j) => [x, j]).filter(([x]) => x.s === 'rows' || x.s === 'cols');
    const xs = [...new Set(r.marks.map(m => TAB.key(m.dims[xi])))]; const W = Math.max(480, xs.length * 22 + 80), Hh = 190;
    const sk = m => ci >= 0 ? TAB.key(m.dims[ci]) : '';
    let svg = `<svg width="${W}" height="${yMeas.length * (Hh + 30) + 30}" class="vis">`;
    yMeas.forEach(([x, j], pi) => {
      const oy = pi * (Hh + 30); const vs = r.marks.map(m => +m.vals[j] || 0); const mx = Math.max(...vs, 0), mn = Math.min(...vs, 0), span = mx - mn || 1;
      const X = k => 60 + (W - 80) * (xs.indexOf(k) + 0.5) / xs.length, Y = v => oy + 10 + (Hh - 10) * (mx - v) / span;
      svg += `<line x1="56" x2="${W - 10}" y1="${Y(0)}" y2="${Y(0)}" stroke="#3a4170"/><text x="52" y="${oy + 16}" fill="#9aa0c8" font-size="11" text-anchor="end">${esc(fmtM(x.p, mx))}</text><text x="52" y="${oy + Hh}" fill="#9aa0c8" font-size="11" text-anchor="end">${esc(fmtM(x.p, mn))}</text><text x="10" y="${oy + Hh / 2}" fill="#9aa0c8" font-size="11.5" transform="rotate(-90 10 ${oy + Hh / 2})" text-anchor="middle">${esc(pillLabel(x.p))}</text>`;
      const series = [...new Set(r.marks.map(sk))];
      series.forEach(sv => { const ms = r.marks.map((m, mi) => [m, mi]).filter(([m]) => sk(m) === sv && m.vals[j] !== null); const col = ci >= 0 ? COLORS[colorVals.indexOf(sv) % COLORS.length] : COLORS[0]; svg += `<polyline fill="none" stroke="${col}" stroke-width="2.5" points="${ms.map(([m]) => `${X(TAB.key(m.dims[xi]))},${Y(+m.vals[j])}`).join(' ')}"/>` + ms.map(([m, mi]) => `<circle ${mkAttr(m, mi)} cx="${X(TAB.key(m.dims[xi]))}" cy="${Y(+m.vals[j])}" r="3.5" fill="${col}"><title>${esc(fmtD(m.dims[xi]))}: ${esc(fmtM(x.p, m.vals[j]))}</title></circle>`).join(''); });
    });
    const every = Math.ceil(xs.length / 8);
    xs.forEach((k, i) => { if (i % every) return; const m = r.marks.find(mm => TAB.key(mm.dims[xi]) === k); svg += `<text x="${60 + (W - 80) * (i + 0.5) / xs.length}" y="${yMeas.length * (Hh + 30) + 12}" fill="#eceefe" font-size="11" text-anchor="middle">${esc(fmtD(m.dims[xi]).slice(0, 7))}</text>`; });
    body = svg + '</svg>';
  } else if (kind === 'scatter') {
    const xj = meas.findIndex(x => x.s === 'cols'), yj = meas.findIndex(x => x.s === 'rows');
    const xv = r.marks.map(m => +m.vals[xj] || 0), yv = r.marks.map(m => +m.vals[yj] || 0);
    const W = 460, Hh = 300, x0 = Math.min(0, ...xv), x1 = Math.max(...xv, 1e-9), y0 = Math.min(0, ...yv), y1 = Math.max(...yv, 1e-9);
    const X = v => 60 + (W - 80) * (v - x0) / (x1 - x0 || 1), Y = v => 10 + (Hh - 40) * (y1 - v) / (y1 - y0 || 1);
    const lab = m => r.dimIds.map((id, k) => k === ci ? null : fmtD(m.dims[k])).filter(Boolean).join(' · ');
    body = `<svg width="${W}" height="${Hh}" class="vis"><line x1="${X(0)}" x2="${X(0)}" y1="10" y2="${Hh - 30}" stroke="#3a4170"/><line x1="56" x2="${W - 10}" y1="${Y(0)}" y2="${Y(0)}" stroke="#3a4170"/>${r.marks.map((m, i) => `<circle ${mkAttr(m, i)} cx="${X(xv[i])}" cy="${Y(yv[i])}" r="6" fill="${shade(m)}" fill-opacity=".85"><title>${esc(lab(m))}: ${esc(fmtM(meas[xj].p, m.vals[xj]))}, ${esc(fmtM(meas[yj].p, m.vals[yj]))}</title></circle>`).join('')}<text x="${W / 2}" y="${Hh - 6}" fill="#9aa0c8" font-size="11.5" text-anchor="middle">${esc(pillLabel(meas[xj].p))}</text><text x="12" y="${Hh / 2}" fill="#9aa0c8" font-size="11.5" transform="rotate(-90 12 ${Hh / 2})" text-anchor="middle">${esc(pillLabel(meas[yj].p))}</text></svg>`;
  }
  S.lastRun = r;
  return opts.bare ? body : `${body}`;
}
function filterCards(spec) {
  const st = step(); let out = '';
  (spec.filters || []).forEach((f, i) => {
    if (f.top) out += `<div class="fcard"><b>${esc(f.f)}</b>Top ${esc(typeof f.top === 'string' ? `[${f.top}]` : f.top)} by ${esc(f.by)}${f.ctx ? ' · context' : ''}</div>`;
    else if (f.measure) out += `<div class="fcard"><b>${esc(f.measure)}</b>${f.min !== undefined ? '≥ ' + esc(TAB.fmt(f.min)) : ''}${f.min !== undefined && f.max !== undefined ? ' and ' : ''}${f.max !== undefined ? '≤ ' + esc(TAB.fmt(f.max)) : ''}</div>`;
    else if (f.values) out += `<div class="fcard"><b>${esc(pillLabel(f))}${f.ctx ? ' (context)' : ''}</b>${f.values.map(v => esc(fmtD(v))).join(', ')}</div>`;
  });
  for (const [k, p] of S.ds.params) out += `<div class="fcard"><b>${esc(p.name)}</b><input type="range" data-param="${esc(k)}" min="${p.min ?? 0}" max="${p.max ?? 100}" step="${p.step ?? 1}" value="${p.value}"> <span>${esc(TAB.fmt(p.value))}</span></div>`;
  return out;
}
function viewZone() {
  const sp = S.spec;
  const shelfRow = (k, lab) => { const ps = k === 'filters' ? sp.filters : SINGLE.has(k) ? (sp[k] ? [sp[k]] : []) : (sp[k] || []); return ps.length ? `<div class="vshelf"><span class="lab">${lab}</span>${ps.map(p => pillHTML(p)).join('')}</div>` : ''; };
  const body = renderView(sp);
  const legend = (() => { if (!sp.color || isMeas(sp.color)) return ''; try { const r = S.lastRun; const id = sp.color.f + (sp.color.dp ? '@' + sp.color.dp : ''); const ci = r.dimIds.indexOf(id); const vals = [...new Set(r.marks.map(m => TAB.key(m.dims[ci])))]; return `<div class="fcard"><b>${esc(pillLabel(sp.color))}</b><div class="legendT">${vals.map((k, i) => `<span><i style="background:${COLORS[i % COLORS.length]}"></i>${esc(fmtD(r.marks.find(m => TAB.key(m.dims[ci]) === k).dims[ci]))}</span>`).join('')}</div></div>`; } catch (e) { return ''; } })();
  const cards = filterCards(sp) + legend;
  return `<div class="zone"><h4>SHEET</h4><div class="card viewc">${shelfRow('cols', 'Columns')}${shelfRow('rows', 'Rows')}<div class="vbody"><div>${body}</div>${cards ? `<div class="cardsR">${cards}</div>` : ''}</div></div></div>`;
}
function pipeZone() {
  const sp = S.spec; let r; try { r = TAB.run(S.ds, sp); } catch (e) { return ''; }
  const fs = sp.filters || [];
  const ctx = fs.filter(f => f.ctx), dimf = fs.filter(f => !f.ctx && !f.measure && !f.tcf), mf = fs.filter(f => f.measure);
  const lods = S.ds.fields.filter(f => f.calc && f.calc.k === 'lod');
  const stg = (on, t, sub, n) => `<div class="stg${on ? ' on' : ''}"><b>${t}${n !== undefined ? `<span class="n">${n}</span>` : ''}</b><small>${sub}</small></div>`;
  return `<div class="zone"><h4>ORDER OF OPERATIONS</h4><div class="card pipe">${stg(true, 'All order lines', 'data source', r.rowsAll)}${stg(ctx.length, 'Context filters', ctx.length ? ctx.map(f => esc(pillLabel(f))).join(', ') : 'none', r.rowsCtx)}${stg(lods.some(f => f.calc.kind === 'FIXED'), 'FIXED LOD expressions', lods.filter(f => f.calc.kind === 'FIXED').map(f => esc(f.name)).join(', ') || 'none')}${stg(dimf.length, 'Dimension filters (incl. Top N)', dimf.length ? dimf.map(f => esc(f.top ? `${f.f} Top ${f.top}` : pillLabel(f))).join(', ') : 'none', r.rowsUsed)}${stg(lods.some(f => f.calc.kind !== 'FIXED'), 'INCLUDE / EXCLUDE LODs', lods.filter(f => f.calc.kind !== 'FIXED').map(f => esc(f.name)).join(', ') || 'none')}${stg(mf.length, 'Measure filters', mf.length ? mf.map(f => esc(f.measure)).join(', ') : 'none')}${stg(r.meas.some(m => m.p.tc || (fieldOf(m.p.f) || {}).kind === 'tc'), 'Table calculations', r.meas.filter(m => m.p.tc || (fieldOf(m.p.f) || {}).kind === 'tc').map(m => esc(pillLabel(m.p))).join(', ') || 'none', r.marks.length + ' marks')}</div></div>`;
}
function dashZone() {
  const st = step(), D = st.dash;
  const a = specOf(D.a), b = specOf(D.b);
  let pick = null;
  const ra = TAB.run(S.ds, a); if (S.pickA !== null && ra.marks[S.pickA]) pick = { f: ra.dimIds[0].split('@')[0], v: ra.marks[S.pickA].dims[0] };
  const bView = pick && D.act === 'filter' ? { ...b, filters: [...b.filters, { f: pick.f, values: [pick.v] }] } : b;
  const hl = pick && D.act === 'highlight' ? (m) => true : null;
  const viewA = renderView(a, { highlight: S.pickA !== null ? (m) => TAB.key(m.dims[0]) === TAB.key(pick.v) : null });
  let viewB;
  if (pick && D.act === 'highlight') { const ev = new TAB.Ev(S.ds, {}); const rb = TAB.run(S.ds, b); const okKeys = new Set(S.ds.rows.filter(r => TAB.key(ev.val(r, pick.f)) === TAB.key(pick.v)).map(r => TAB.key(ev.val(r, rb.dimIds[0].split('@')[0])))); viewB = renderView(b, { highlight: m => okKeys.has(TAB.key(m.dims[0])) }); }
  else viewB = renderView(bView);
  return `<div class="zone"><h4>DASHBOARD · ${D.act === 'filter' ? 'FILTER' : 'HIGHLIGHT'} ACTION</h4><div class="card dashw"><div data-dash="a"><div class="vshelf">SOURCE · ${esc(pillLabel(D.a.rows[0]))}${pick ? ` = <b style="color:var(--gold)">${esc(fmtD(pick.v))}</b>` : ''}</div>${viewA}</div><div><div class="vshelf">TARGET</div>${viewB}</div></div></div>`;
}
function renderWorld() {
  const st = step(); const parts = [];
  if (st.dash) parts.push(dashZone());
  else { parts.push(viewZone()); if (st.ops) parts.push(pipeZone()); }
  $('lay').innerHTML = parts.join('');
  requestAnimationFrame(() => { if (fitted) fit(); });
}

/* ---------- worksheet panel ---------- */
function defaultPill(name) {
  const f = S.ds.field(name);
  if (f.role === 'mea') return f.calc && f.kind !== 'row' ? { f: f.name } : { f: f.name, agg: 'SUM' };
  return f.type === 'date' ? { f: f.name, dp: 'YEAR', dim: true } : { f: f.name, dim: true };
}
function addTo(shelf, name) {
  const sp = S.spec; const f = S.ds.field(name); let p = defaultPill(name);
  if (shelf === 'filters') {
    if (f.role === 'mea' && !(f.calc && f.kind === 'tc')) { const a = f.calc && f.kind !== 'row' ? `[${f.name}]` : `SUM([${f.name}])`; sp.filters.push({ measure: a }); }
    else { const ev = new TAB.Ev(S.ds, {}); const vals = [...new Map(S.ds.rows.map(r => { const v = f.type === 'date' ? TAB.datePiece(ev.val(r, f.name), 'YEAR') : ev.val(r, f.name); return [TAB.key(v), v]; })).values()]; sp.filters.push({ f: f.name, ...(f.type === 'date' ? { dp: 'YEAR' } : {}), values: vals }); }
    S.menu = { shelf: 'filters', i: sp.filters.length - 1 };
  } else if (SINGLE.has(shelf)) sp[shelf] = p;
  else sp[shelf].push(p);
  afterEdit();
}
function afterEdit() { S.fb = null; renderWorld(); renderWS(); }
function renderWS() {
  const st = step(), el = $('wsPanel');
  if (!st.ws) { el.hidden = true; return; }
  el.hidden = false; const sp = S.spec;
  const fl = (f, cls) => `<div class="fld ${cls}" draggable="true" data-fld="${esc(f.name)}"><span class="ty">${f.set ? '◎' : f.group ? '⧉' : f.type === 'date' ? '📅' : f.type === 'num' ? '#' : 'Abc'}</span>${esc(f.name)}${f.calc ? '<span class="cx">=</span>' : ''}</div>`;
  const fs = S.ds.fields;
  let h = `<div class="ph"><span style="font-weight:700">Data pane</span><span style="font-size:12.5px;color:var(--mute)">drag to a shelf, or tap a field</span></div><div class="dp"><h6>DIMENSIONS</h6>${fs.filter(f => f.role === 'dim').map(f => fl(f, 'dim')).join('')}<h6>MEASURES</h6>${fs.filter(f => f.role === 'mea').map(f => fl(f, 'mea')).join('')}${S.ds.params.size ? `<h6>PARAMETERS</h6>${[...S.ds.params.values()].map(p => `<div class="fld"><span class="ty">#</span>${esc(p.name)}</div>`).join('')}` : ''}</div>`;
  if (S.menu && S.menu.field) h += `<div class="menu"><h5>Add ${esc(S.menu.field)} to…</h5><div class="chipz">${SHELVES.map(([k, l]) => `<button data-addto="${k}">${l}</button>`).join('')}</div></div>`;
  for (const [k, lab] of SHELVES) {
    const ps = k === 'filters' ? sp.filters : SINGLE.has(k) ? (sp[k] ? [sp[k]] : []) : (sp[k] || []);
    h += `<div class="shelf" data-shelf="${k}"><b>${lab.toUpperCase()}</b>${ps.length ? ps.map((p, i) => pillHTML(p, `data-pill="${k}|${i}" draggable="true"${S.menu && S.menu.shelf === k && S.menu.i === i ? ' class-sel' : ''}`)).join('') : '<span class="ph2">drop fields here</span>'}</div>`;
    if (S.menu && S.menu.shelf === k) h += pillMenu(k, S.menu.i);
  }
  h += `<div class="tools"><button data-sort="desc" class="${sp.sort && sp.sort.dir === 'desc' ? 'on' : ''}">Sort ↓</button><button data-sort="asc" class="${sp.sort && sp.sort.dir === 'asc' ? 'on' : ''}">Sort ↑</button><button data-sort="">No sort</button><button id="swapBtn">⇄ Swap</button><button id="clearBtn">Clear</button>${st.sol ? '<button id="viewCheck" style="margin-left:auto;background:var(--gold);color:#3a2800;border-color:var(--gold)">Check my view</button>' : ''}</div>`;
  el.innerHTML = h;
}
function pillMenu(shelf, i) {
  const sp = S.spec; const p = shelf === 'filters' ? sp.filters[i] : SINGLE.has(shelf) ? sp[shelf] : sp[shelf][i]; if (!p) return '';
  let h = `<div class="menu"><h5>${esc(p.measure || pillLabel(p))}</h5>`;
  if (shelf === 'filters') {
    if (p.measure) {
      h += `<div class="row">Keep marks where <code>${esc(p.measure)}</code> is</div><div class="row">at least <input type="number" data-mf="min" value="${p.min ?? ''}"> at most <input type="number" data-mf="max" value="${p.max ?? ''}"></div>`;
      const base = /\[([^\]]+)\]/.exec(p.measure); if (base && fieldOf(base[1]) && !fieldOf(base[1]).calc) h += `<div class="chipz">${['SUM', 'AVG', 'MIN', 'MAX'].map(a => `<button data-magg="${a}" class="${p.measure.startsWith(a + '(') ? 'on' : ''}">${a}</button>`).join('')}</div>`;
    } else {
      const f = S.ds.field(p.f), ev = new TAB.Ev(S.ds, {});
      const all = [...new Map(S.ds.rows.map(r => { const v = p.dp ? TAB.datePiece(ev.val(r, p.f), p.dp) : ev.val(r, p.f); return [TAB.key(v), v]; })).values()].sort((a, b) => typeof a === 'number' ? a - b : String(a).localeCompare(String(b)));
      h += `<div class="chipz"><button data-fmode="list" class="${!p.top ? 'on' : ''}">Pick members</button><button data-fmode="top" class="${p.top ? 'on' : ''}">Top N</button></div>`;
      if (p.top) { const meas = S.ds.fields.filter(x => x.role === 'mea' && !(x.calc && x.kind === 'tc')); h += `<div class="row">Top <input type="number" min="1" data-topn value="${typeof p.top === 'number' ? p.top : 5}"${typeof p.top === 'string' ? ' disabled' : ''}> by <select data-topby>${meas.map(x => { const a = x.calc && x.kind !== 'row' ? `[${x.name}]` : `SUM([${x.name}])`; return `<option${p.by === a ? ' selected' : ''}>${esc(a)}</option>`; }).join('')}</select></div>`; }
      else h += `<div class="vals">${all.map((v, k) => `<label><input type="checkbox" data-fv="${k}"${(p.values || []).some(x => TAB.key(x) === TAB.key(v)) ? ' checked' : ''}> ${esc(fmtD(v))}</label>`).join('')}</div><div class="row"><button class="chipz" data-fall="1">All</button><button data-fnone="1">None</button></div>`;
      S.menuVals = all;
      h += `<label><input type="checkbox" data-ctx${p.ctx ? ' checked' : ''}> Add to Context (grey pill: runs before other filters)</label>`;
    }
  } else if (isMeas(p)) {
    const f = S.ds.field(p.f);
    if (!(f.calc && f.kind !== 'row')) h += `<div class="chipz">${['SUM', 'AVG', 'MIN', 'MAX', 'COUNT', 'COUNTD'].map(a => `<button data-agg="${a}" class="${(p.agg || 'SUM') === a ? 'on' : ''}">${a}</button>`).join('')}</div>`;
    if (!(f.calc && f.kind === 'tc')) {
      h += `<div style="font-size:12.5px;color:var(--mute);margin:4px 0">Quick table calculation</div><div class="chipz">${[['', 'None'], ['RT', 'Running total'], ['PCT', 'Percent of total'], ['RANK', 'Rank'], ['DIFF', 'Difference']].map(([t, l]) => `<button data-tc="${t}" class="${(p.tc ? p.tc.type : '') === t ? 'on' : ''}">${l}</button>`).join('')}</div>`;
      if (p.tc) { let ids = []; try { ids = TAB.run(S.ds, sp).dimIds; } catch (e) { /* view not runnable yet */ } h += `<div class="row">Compute using <select data-tcby><option value="">Table</option>${ids.map(id => `<option value="${esc(id)}"${p.tc.by === id ? ' selected' : ''}>${esc(id.includes('@') ? `${id.split('@')[1].replace(/^T/, '')}(${id.split('@')[0]})` : id)}</option>`).join('')}</select></div>`; }
    }
  } else {
    const f = S.ds.field(p.f);
    if (f.type === 'date') h += `<div style="font-size:12.5px;color:var(--mute);margin:4px 0">Discrete (blue)</div><div class="chipz">${[['YEAR', 'Year'], ['QUARTER', 'Quarter'], ['MONTH', 'Month']].map(([d, l]) => `<button data-dp="${d}" class="${p.dp === d ? 'on' : ''}">${l}</button>`).join('')}</div><div style="font-size:12.5px;color:var(--mute);margin:4px 0">Continuous (green)</div><div class="chipz">${[['TYEAR', 'Year'], ['TQUARTER', 'Quarter'], ['TMONTH', 'Month']].map(([d, l]) => `<button data-dp="${d}" class="${p.dp === d ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  }
  h += `<div class="row"><button data-rm="1" class="del">Remove</button><button data-close="1">Done</button></div></div>`;
  return h;
}
function getPill(shelf, i) { const sp = S.spec; return shelf === 'filters' ? sp.filters[i] : SINGLE.has(shelf) ? sp[shelf] : sp[shelf][i]; }
function removePill(shelf, i) { const sp = S.spec; if (shelf === 'filters') sp.filters.splice(i, 1); else if (SINGLE.has(shelf)) sp[shelf] = null; else sp[shelf].splice(i, 1); }

/* ---------- calc editor & tools ---------- */
function renderEditor() {
  const st = step(), el = $('edPanel');
  if (!st.ed) { el.hidden = true; return; }
  el.hidden = false;
  if (document.activeElement !== $('edName')) $('edName').value = S.edName;
  if (document.activeElement !== $('ed')) $('ed').value = S.edSrc;
  const f = fieldOf(S.edName); const info = f && f.calc ? `<div class="xnote" style="padding:0 14px 12px">[${esc(f.name)}] is a <b>${f.kind === 'row' ? 'row-level' : f.kind === 'agg' ? 'aggregate' : 'table'}</b> calculation (${f.role === 'mea' ? 'measure' : 'dimension'}).</div>` : '';
  $('rsBody').innerHTML = S.calcErr ? `<div class="errbox"><b>The calculation contains errors</b><p>${esc(S.calcErr)}</p></div>` : info;
  $('edName').disabled = !!(st.ed.sol != null);
}
function renderTool() {
  const T = S.tool, el = $('toolPanel');
  if (!T) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="tp"><div class="quiz"><h3>${esc(T.q)}</h3>${T.opts.map((o, i) => `<button class="opt${T.pick === i ? (i === T.ans ? ' right' : ' wrong') : ''}" data-opt="${i}">${esc(o)}</button>`).join('')}${T.pick != null ? `<p style="font-size:14px;margin:8px 2px 0">${T.pick === T.ans ? '✓ ' + esc(T.why) : 'Not quite. Have another look and try again.'}</p>` : ''}</div></div>`;
}
function render() {
  const Ls = LESSONS[S.l], st = step(), n = Ls.steps.length;
  $('cNum').textContent = String(Ls.c + 1).padStart(2, '0'); $('cChap').textContent = CH[Ls.c]; $('cLes').textContent = Ls.t;
  renderWorld(); renderWS(); renderEditor(); renderTool();
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const goal = st.goal ? `<div class="goal">${st.goal}</div><div class="fb ${S.fb ? (S.fb.ok ? 'ok' : 'no') : ''}">${S.fb ? (S.fb.ok ? ICON.check + ' ' : '') + '<span>' + esc(S.fb.m) + '</span>' : st.ed ? '<span>Write the calculation below and press <b>Apply</b>.</span>' : st.tool ? '<span>Choose an answer below.</span>' : '<span>Build the view with the worksheet below, then press <b>Check my view</b>.</span>'}</div><div class="mini"><button id="hintBtn">Show a hint</button>${st.ed ? '<button id="ansBtn">Show the answer</button>' : ''}</div><div class="fb" id="hintOut" hidden></div>` : '';
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${st.k === 'try' ? 'Try it' : st.k === 'change' ? 'gotcha' : st.k}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;
  $('srcs').innerHTML = 'Sources: ' + Ls.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ') + '<br>Sample data is made up.';
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => { const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci); return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` + ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join(''); }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';
}
function applyCalc() {
  const st = step(); S.edSrc = $('ed').value; S.edName = ($('edName').value || '').trim() || 'New Field';
  S.calcErr = null;
  try { S.ds.addCalc(S.edName, S.edSrc, st.ed.fmt); } catch (e) { S.calcErr = e.message; }
  if (st.ed.sol != null) {
    if (S.calcErr) { S.fb = { ok: false, m: 'The calculation has an error: see the message under the editor.' }; GAME.error(); }
    else { S.fb = TABC.checkCalc(st, S.edSrc); if (S.fb.ok) solved(); else GAME.error(); }
  } else if (S.calcErr) GAME.error();
  render();
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target; const b = t.closest('button,[data-fld],[data-pill],.mk'); if (!b) return;
  const st = step();
  if (b.id === 'nextBtn') return next();
  if (b.id === 'backBtn') return back();
  if (b.id === 'runBtn') return applyCalc();
  if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + st.hint; return; }
  if (b.id === 'ansBtn') { GAME.hinted(S.l, S.s); $('ed').value = st.ed.sol; S.edSrc = st.ed.sol; $('ed').focus(); return; }
  if (b.id === 'viewCheck') { S.fb = TABC.checkView(st, S.ds, S.spec); if (S.fb.ok) solved(); else GAME.error(); render(); return; }
  if (b.id === 'swapBtn') { const sp = S.spec; [sp.rows, sp.cols] = [sp.cols, sp.rows]; S.menu = null; return afterEdit(); }
  if (b.id === 'clearBtn') { S.spec = specOf({}); S.menu = null; return afterEdit(); }
  if (b.dataset.sort !== undefined) { S.spec.sort = b.dataset.sort ? { dir: b.dataset.sort } : null; return afterEdit(); }
  if (b.dataset.opt != null) { const T = S.tool; T.pick = +b.dataset.opt; if (T.pick === T.ans) { S.fb = { ok: true, m: 'Correct.' }; solved(); } else GAME.error(); render(); return; }
  if (b.classList.contains('mk') && b.closest('[data-dash="a"]')) { const i = +b.dataset.mk; S.pickA = S.pickA === i ? null : i; renderWorld(); return; }
  if (b.dataset.fld) { S.menu = S.menu && S.menu.field === b.dataset.fld ? null : { field: b.dataset.fld }; renderWS(); return; }
  if (b.dataset.addto) { const f = S.menu.field; S.menu = null; addTo(b.dataset.addto, f); return; }
  if (b.dataset.pill) { const [sh, i] = b.dataset.pill.split('|'); S.menu = S.menu && S.menu.shelf === sh && S.menu.i === +i ? null : { shelf: sh, i: +i }; renderWS(); return; }
  if (S.menu && S.menu.shelf) {
    const p = getPill(S.menu.shelf, S.menu.i); if (!p) return;
    if (b.dataset.rm) { removePill(S.menu.shelf, S.menu.i); S.menu = null; return afterEdit(); }
    if (b.dataset.close) { S.menu = null; return renderWS(); }
    if (b.dataset.agg) { p.agg = b.dataset.agg; return afterEdit(); }
    if (b.dataset.tc !== undefined) { p.tc = b.dataset.tc ? { type: b.dataset.tc } : undefined; if (!p.tc) delete p.tc; return afterEdit(); }
    if (b.dataset.dp) { p.dp = b.dataset.dp; return afterEdit(); }
    if (b.dataset.fmode) { if (b.dataset.fmode === 'top') { p.top = 5; p.by = p.by || 'SUM([Sales])'; delete p.values; } else { delete p.top; delete p.by; p.values = S.menuVals.slice(); } return afterEdit(); }
    if (b.dataset.fall) { p.values = S.menuVals.slice(); return afterEdit(); }
    if (b.dataset.fnone) { p.values = []; return afterEdit(); }
    if (b.dataset.magg) { const base = /\[([^\]]+)\]/.exec(p.measure)[1]; p.measure = `${b.dataset.magg}([${base}])`; return afterEdit(); }
  }
  if (b.dataset.i != null && b.closest('#stepList')) return go(S.l, +b.dataset.i);
  if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.param) { S.ds.params.get(t.dataset.param).value = +t.value; renderWorld(); return; }
  if (!S.menu || !S.menu.shelf) return;
  const p = getPill(S.menu.shelf, S.menu.i); if (!p) return;
  if (t.dataset.fv !== undefined) { const v = S.menuVals[+t.dataset.fv]; p.values = (p.values || []).filter(x => TAB.key(x) !== TAB.key(v)); if (t.checked) p.values.push(v); return afterEdit(); }
  if (t.dataset.ctx !== undefined) { p.ctx = t.checked; if (!p.ctx) delete p.ctx; return afterEdit(); }
  if (t.dataset.topn !== undefined) { p.top = Math.max(1, +t.value || 1); return afterEdit(); }
  if (t.dataset.topby !== undefined) { p.by = t.value; return afterEdit(); }
  if (t.dataset.mf) { const v = t.value === '' ? undefined : +t.value; if (v === undefined) delete p[t.dataset.mf]; else p[t.dataset.mf] = v; return afterEdit(); }
  if (t.dataset.tcby !== undefined) { p.tc.by = t.value || undefined; if (!p.tc.by) delete p.tc.by; return afterEdit(); }
});
document.addEventListener('input', e => { if (e.target.dataset.param) { const p = S.ds.params.get(e.target.dataset.param); p.value = +e.target.value; e.target.nextElementSibling.textContent = TAB.fmt(p.value); } });
/* drag and drop */
document.addEventListener('dragstart', e => { const f = e.target.closest('[data-fld]'), p = e.target.closest('[data-pill]'); if (f) e.dataTransfer.setData('text/plain', 'f:' + f.dataset.fld); else if (p) e.dataTransfer.setData('text/plain', 'p:' + p.dataset.pill); });
document.addEventListener('dragover', e => { const sh = e.target.closest('[data-shelf]'); if (sh) { e.preventDefault(); document.querySelectorAll('.shelf.over').forEach(x => x.classList.remove('over')); sh.classList.add('over'); } });
document.addEventListener('dragleave', e => { const sh = e.target.closest('[data-shelf]'); if (sh && !sh.contains(e.relatedTarget)) sh.classList.remove('over'); });
document.addEventListener('drop', e => {
  const sh = e.target.closest('[data-shelf]'); if (!sh) return; e.preventDefault();
  const d = e.dataTransfer.getData('text/plain'), target = sh.dataset.shelf; S.menu = null;
  if (d.startsWith('f:')) addTo(target, d.slice(2));
  else if (d.startsWith('p:')) { const [from, i] = d.slice(2).split('|'); if (from === target) return renderWS(); const p = getPill(from, +i); if (!p || from === 'filters' || target === 'filters') { if (target === 'filters' && p && p.f) { removePill(from, +i); addTo('filters', p.f); } return renderWS(); } removePill(from, +i); if (SINGLE.has(target)) S.spec[target] = p; else S.spec[target].push(p); afterEdit(); }
});
$('ed').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); applyCalc(); } });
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
  const s = Math.max(0.25, Math.min(aw / W, ah / H, 1.1));
  view.s = s; view.x = (r.width - W * s) / 2; view.y = 56 + Math.max(0, (ah - H * s) / 2); applyV(); fitted = true; $('fitBtn').classList.add('on');
}
function zoomAt(mx, my, k) { const ns = Math.min(2.5, Math.max(0.2, view.s * k)); view.x = mx - (mx - view.x) * (ns / view.s); view.y = my - (my - view.y) * (ns / view.s); view.s = ns; applyV(); fitted = false; $('fitBtn').classList.remove('on'); }
let drag = null, pinch = null, moved = false; const pts = new Map();
const pinchState = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('.ui') || e.button !== 0 || e.target.closest('button,input,.mk')) return;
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
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui') && !e.target.closest('button,input,.mk')) fit(); });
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
GAME.init({ key: 'lt-game', title: 'Learn Tableau', tagline: `Your quest through Tableau: ${LESSONS.length} levels in ${CH.length} worlds, from blue and green pills to LOD expressions, table calculations, the order of operations and dashboard actions. Earn XP for every step, and badges as you clear each world.`, chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
fromHash();
}
