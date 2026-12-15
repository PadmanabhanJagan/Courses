/* Learn Power BI: building a step's model, running its visual, and checking answers. Shared by the page and the tests. */
(function (root) {
  const D = typeof module !== 'undefined' && module.exports ? require('./dax.js') : root.DAX;
  const P = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.PBIDATA;
  function build(step, extra) {
    const def = P.DEF(); const s = step.setup || {};
    if (s.drop) def.rels = def.rels.filter(r => !s.drop.includes(r.from));
    if (s.both) def.rels.forEach(r => { if (s.both.includes(r.from)) r.both = true; });
    const m = new D.Model(def);
    (s.cols || []).forEach(([t, n, e]) => m.addColumn(t, n, e));
    (s.measures || []).forEach(([n, e, f]) => m.setMeasure(n, e, f));
    if (step.role) m.setRLS(step.role.table, step.role.expr);
    if (extra) extra(m);
    return m;
  }
  /* apply what the learner wrote to a model */
  function apply(m, ed, src) {
    if (ed.kind === 'measure') m.setMeasure(ed.name, src, ed.fmt);
    else if (ed.kind === 'column') m.addColumn(ed.table, ed.name, src);
    else if (ed.kind === 'role') { if (src.trim()) m.setRLS(ed.table, src); else m.clearRLS(); }
  }
  const fmtv = (m, name, v) => D.fmtNum(v, m.mfmt[String(name).toLowerCase()]);
  function visualText(m, spec) {
    const out = D.runVisual(m, spec);
    const f = (v, j) => fmtv(m, out.names[j], v);
    if (out.cells) return JSON.stringify([out.rowKeys.map(String), out.cells.map(r => r.map(v => f(v, 0))), out.colTotals.map(v => f(v, 0))]);
    if (out.groups) return JSON.stringify([out.groups.map(g => [String(g.key), g.vals.map(f)]), out.total.map(f)]);
    return JSON.stringify(out.total.map(f));
  }
  /* compare the learner's answer with the solution in the step's visual and in a few other contexts */
  function check(step, src) {
    const ed = step.ed;
    const mine = build(step), want = build(step);
    try { apply(mine, ed, src); } catch (e) { return { ok: false, m: e.message }; }
    apply(want, ed, ed.sol);
    const U = src.toUpperCase();
    if (ed.kind === 'column') {
      const a = mine.tables[mine.tableName(ed.table)].data[ed.name].map(v => D.fmtNum(v)), b = want.tables[want.tableName(ed.table)].data[ed.name].map(v => D.fmtNum(v));
      const bad = a.findIndex((x, i) => x !== b[i]);
      if (bad >= 0) return { ok: false, m: `Not quite: row ${bad + 1} gives ${a[bad] || '(blank)'}, but it should be ${b[bad] || '(blank)'}.` };
    } else if (ed.kind === 'role') {
      for (const t of ['Sales', 'Product', 'Customer']) { const ev1 = new D.Ev(mine), ev2 = new D.Ev(want); const a = ev1.allIdx(t).length, b = ev2.allIdx(t).length; if (a !== b) return { ok: false, m: `Not quite: members of this role would see ${a} ${t} rows, but they should see ${b}.` }; }
    } else {
      const specs = [step.v, { ...step.v, slicers: {} }, { ...step.v, rows: 'Product[Category]', cols: null, slicers: { 'Date[Year]': [2025] } }, { ...step.v, rows: 'Customer[Customer]', cols: null, slicers: {} }];
      for (const sp of specs) {
        const s2 = { ...sp, values: [ed.name] };
        let a; try { a = visualText(mine, s2); } catch (e) { return { ok: false, m: e.message }; }
        const b = visualText(want, s2);
        if (a !== b) return { ok: false, m: sp === step.v ? 'Not quite: the values in the visual don\'t match what was asked yet.' : 'The visual matches, but the measure gives different results when the filters change. Check that it works for any selection, not just this one.' };
      }
    }
    if (step.must) { const miss = step.must.find(w => !U.includes(w.toUpperCase())); if (miss) return { ok: false, m: `The result is right, but this exercise asks you to use ${miss}.` }; }
    return { ok: true, m: 'Correct. Nice work!' };
  }
  const API = { build, apply, check, visualText };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PBI = API;
})(this);
