/* Learn Tableau: building a step's data source, classifying views, and checking answers. Shared by the page and the tests. */
(function (root) {
  const T = typeof module !== 'undefined' && module.exports ? require('./tab.js') : root.TAB;
  const P = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.TABDATA;
  function build(step) {
    const ds = new T.DataSource(P.DEF());
    (step.params || []).forEach(([n, v, o]) => ds.addParam(n, v, o));
    (step.calcs || []).forEach(([n, e, f]) => ds.addCalc(n, e, f));
    (step.sets || []).forEach(([n, f, ms]) => ds.addSet(n, f, ms));
    (step.groups || []).forEach(([n, f, mp]) => ds.addGroup(n, f, mp));
    return ds;
  }
  const isMeas = (ds, p) => T.pillIsMeasure(ds, p);
  function chartKind(ds, spec) {
    const cont = ps => (ps || []).filter(p => T.isCont(ds, p));
    const cc = cont(spec.cols), cr = cont(spec.rows);
    const measOnAxis = [...cc, ...cr].some(p => isMeas(ds, p));
    if (cc.some(p => isMeas(ds, p)) && cr.some(p => isMeas(ds, p))) return 'scatter';
    if ([...cc, ...cr].some(p => !isMeas(ds, p)) && measOnAxis) return 'line';
    if (measOnAxis) return 'bar';
    return 'text';
  }
  function canon(ds, spec, keepOrder) {
    const r = T.run(ds, spec);
    const labels = r.meas.map(m => T.pillLabel(ds, m.p) + (m.p.tc ? ':' + m.p.tc.type : ''));
    const ord = labels.map((l, j) => [l, j]).sort((a, b) => a[0] < b[0] ? -1 : 1);
    const rows = r.marks.map(mk => { const ds2 = r.dimIds.map((id, j) => [id, T.fmtDim(mk.dims[j])]).sort((a, b) => a[0] < b[0] ? -1 : 1).map(x => x.join('=')).join('&'); return ds2 + ' → ' + ord.map(([l, j]) => l + ':' + (mk.vals[j] === null || mk.vals[j] === undefined ? 'null' : typeof mk.vals[j] === 'number' ? mk.vals[j].toFixed(2) : String(mk.vals[j]))).join(','); });
    return { kind: chartKind(ds, spec), rows: keepOrder ? rows : rows.slice().sort(), n: r.marks.length };
  }
  function checkView(step, ds, spec) {
    const sol = canon(ds, step.sol, step.sorted), mine = (() => { try { return canon(ds, spec, step.sorted); } catch (e) { return { err: e.message }; } })();
    if (mine.err) return { ok: false, m: mine.err };
    if (!spec.rows.length && !spec.cols.length && !spec.label) return { ok: false, m: 'The view is empty: drag fields onto the shelves first.' };
    if (mine.kind !== sol.kind) return { ok: false, m: `This view draws a ${mine.kind === 'text' ? 'text table' : mine.kind + ' chart'}, but the goal needs a ${sol.kind === 'text' ? 'text table' : sol.kind + ' chart'}. Check which shelves the fields are on.` };
    if (JSON.stringify(mine.rows) === JSON.stringify(sol.rows)) return { ok: true, m: 'Correct. Nice work!' };
    if (step.sorted && JSON.stringify(mine.rows.slice().sort()) === JSON.stringify(sol.rows.slice().sort())) return { ok: false, m: 'The numbers are right, but check the sort order.' };
    if (mine.n !== sol.n) return { ok: false, m: `Not quite: your view has ${mine.n} mark${mine.n === 1 ? '' : 's'}, but it should have ${sol.n}.` };
    return { ok: false, m: 'Not quite: the marks have different values than the goal asks for. Check the fields, aggregation, filters and table calculations.' };
  }
  function checkCalc(step, src) {
    const ed = step.ed;
    const mine = build(step), want = build(step);
    try { mine.addCalc(ed.name, src, ed.fmt); } catch (e) { return { ok: false, m: e.message }; }
    want.addCalc(ed.name, ed.sol, ed.fmt);
    const fm = mine.field(ed.name), fw = want.field(ed.name);
    if (fm.kind !== fw.kind) return { ok: false, m: fw.kind === 'row' ? 'This should be a row-level calculation (no aggregation such as SUM).' : fw.kind === 'agg' ? 'This should be an aggregate calculation: aggregate the fields, like SUM([Profit]).' : 'This should be a table calculation.' };
    if (fw.kind === 'row') {
      const e1 = new T.Ev(mine, {}), e2 = new T.Ev(want, {});
      for (let i = 0; i < mine.rows.length; i++) { let a, b; try { a = T.fmtDim(e1.val(mine.rows[i], ed.name)); } catch (e) { return { ok: false, m: e.message }; } b = T.fmtDim(e2.val(want.rows[i], ed.name)); if (typeof e1.val(mine.rows[i], ed.name) === 'number') { a = (+e1.val(mine.rows[i], ed.name)).toFixed(4); b = (+e2.val(want.rows[i], ed.name)).toFixed(4); } if (a !== b) return { ok: false, m: `Not quite: for order ${mine.rows[i]['Order ID']} it gives ${a}, but it should give ${b}.` }; }
    }
    const views = [step.v, { rows: [{ f: 'Category', dim: true }], cols: [], label: null }, { rows: [{ f: 'Customer', dim: true }], cols: [] }, { rows: [{ f: 'Region', dim: true }, { f: 'Segment', dim: true }], cols: [] }];
    for (const v of views) {
      const pill = (v === step.v ? null : (fw.role === 'mea' ? { f: ed.name, agg: fw.kind === 'row' ? 'SUM' : undefined } : { f: ed.name, dim: true }));
      const spec = pill ? { ...v, cols: [pill] } : v;
      let a; try { a = canon(mine, spec); } catch (e) { return { ok: false, m: e.message }; }
      const b = canon(want, spec);
      if (JSON.stringify(a.rows) !== JSON.stringify(b.rows)) return { ok: false, m: v === step.v ? 'Not quite: the view doesn\'t match what was asked yet.' : 'The view matches, but the calculation gives different results at other levels of detail. Check the formula.' };
    }
    if (step.must) { const miss = step.must.find(w => !src.toUpperCase().includes(w.toUpperCase())); if (miss) return { ok: false, m: `The result is right, but this exercise asks you to use ${miss}.` }; }
    return { ok: true, m: 'Correct. Nice work!' };
  }
  const API = { build, chartKind, canon, checkView, checkCalc };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TABC = API;
})(this);
