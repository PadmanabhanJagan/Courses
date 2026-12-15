/* A small DAX engine for teaching: tables, relationships, filter context, row context,
   context transition, CALCULATE modifiers, iterators, time intelligence and RLS.
   Behaviour follows Microsoft's DAX reference (learn.microsoft.com/dax). */
(function (root) {
  'use strict';
  class DaxErr extends Error { constructor(m) { super(m); this.dax = true; } }
  const E = m => { throw new DaxErr(m); };
  class DT { constructor(n) { this.n = n; } valueOf() { return this.n; } toString() { return fmtDate(this.n, 'yyyy-mm-dd'); } }
  const isDT = v => v instanceof DT;
  /* dates are day numbers in the 1899-12-30 system (same as Excel) */
  const toSerial = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5);
  const fromSerial = n => { const t = new Date(Date.UTC(1899, 11, 30) + n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
  const parseDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m ? new DT(toSerial(+m[1], +m[2], +m[3])) : null; };
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  function fmtDate(n, f) {
    const p = fromSerial(n);
    return f.replace(/yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d|q/gi, t => {
      switch (t.toLowerCase()) {
        case 'yyyy': return p.y; case 'yy': return pad(p.y % 100); case 'mmmm': return MON[p.m - 1]; case 'mmm': return MON[p.m - 1].slice(0, 3);
        case 'mm': return pad(p.m); case 'm': return p.m; case 'dddd': return DAYS[p.w]; case 'ddd': return DAYS[p.w].slice(0, 3);
        case 'dd': return pad(p.d); case 'd': return p.d; case 'q': return Math.ceil(p.m / 3);
      }
      return t;
    });
  }
  const addMonths = (n, k) => { const p = fromSerial(n); let m = p.m - 1 + k; const y = p.y + Math.floor(m / 12); m = ((m % 12) + 12) % 12; const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return toSerial(y, m + 1, Math.min(p.d, last)); };
  const isBlank = v => v === null || v === undefined;
  const fmtKey = v => isBlank(v) ? '(Blank)' : isDT(v) ? fmtDate(v.n, 'yyyy-mm-dd') : String(v);
  const keyOf = v => isBlank(v) ? 'b' : isDT(v) ? 'n' + v.n : typeof v === 'number' ? 'n' + v : typeof v === 'boolean' ? 'l' + v : 's' + String(v).toLowerCase();

  /* ---------- number formatting (format strings used by measures and FORMAT) ---------- */
  function fmtNum(v, f) {
    if (isBlank(v)) return '';
    if (isDT(v)) return fmtDate(v.n, f && /[ymd]/i.test(f) ? f : 'yyyy-mm-dd');
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (typeof v !== 'number') return String(v);
    if (!isFinite(v)) return isNaN(v) ? 'NaN' : (v > 0 ? 'Infinity' : '-Infinity');
    if (!f) { const r = Math.round(v * 100) / 100; return Number.isInteger(r) ? r.toLocaleString('en-US') : r.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
    if (/^currency$/i.test(f)) f = '$#,##0.00';
    if (/^percent$/i.test(f)) f = '0.00%';
    const pct = f.includes('%'); let x = pct ? v * 100 : v;
    const m = /([#0,]+)(\.(0+))?/.exec(f); const dec = m && m[3] ? m[3].length : 0;
    const neg = x < 0; x = Math.abs(x);
    let s = x.toFixed(dec); if (m && m[1].includes(',')) { const [a, b] = s.split('.'); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); }
    const pre = f.slice(0, m ? m.index : 0).replace(/"/g, ''), post = f.slice(m ? m.index + m[0].length : f.length).replace(/"/g, '');
    return (neg ? '-' : '') + pre + s + post;
  }

  /* ---------- lexer ---------- */
  function lex(src) {
    const out = []; let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/' || c === '-' && src[i + 1] === '-') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const j = src.indexOf('*/', i + 2); i = j < 0 ? src.length : j + 2; continue; }
      const at = i;
      if (/[0-9]/.test(c) || c === '.' && /[0-9]/.test(src[i + 1])) { let j = i; while (j < src.length && /[0-9.]/.test(src[j])) j++; if (/[eE]/.test(src[j] || '')) { j++; if (/[+-]/.test(src[j])) j++; while (/[0-9]/.test(src[j] || '')) j++; } out.push({ t: 'num', v: +src.slice(i, j), at }); i = j; continue; }
      if (c === '"') { let j = i + 1, s = ''; for (;;) { if (j >= src.length) E('A text value is missing its closing quote (").'); if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j += 2; continue; } break; } s += src[j++]; } out.push({ t: 'str', v: s, at }); i = j + 1; continue; }
      if (c === "'") { const j = src.indexOf("'", i + 1); if (j < 0) E("A table name is missing its closing quote (')."); out.push({ t: 'tbl', v: src.slice(i + 1, j), at }); i = j + 1; continue; }
      if (c === '[') { const j = src.indexOf(']', i + 1); if (j < 0) E('A column or measure name is missing its closing bracket (]).'); out.push({ t: 'col', v: src.slice(i + 1, j), at }); i = j + 1; continue; }
      if (/[A-Za-z_]/.test(c)) { let j = i; while (j < src.length && /[A-Za-z0-9_.]/.test(src[j])) j++; out.push({ t: 'id', v: src.slice(i, j), at }); i = j; continue; }
      const two = src.slice(i, i + 2);
      if (['<=', '>=', '<>', '==', '&&', '||'].includes(two)) { out.push({ t: 'op', v: two, at }); i += 2; continue; }
      if ('+-*/^&=<>(),{}'.includes(c)) { out.push({ t: 'op', v: c, at }); i++; continue; }
      E(`DAX doesn't understand the character "${c}".`);
    }
    out.push({ t: 'eof', at: src.length });
    return out;
  }

  /* ---------- parser ---------- */
  function parse(src) {
    const T = lex(src); let p = 0;
    const peek = () => T[p], next = () => T[p++];
    const isOp = v => T[p].t === 'op' && T[p].v === v;
    const isKw = v => T[p].t === 'id' && T[p].v.toUpperCase() === v;
    const eat = v => { if (!isOp(v)) E(T[p].t === 'eof' ? `The formula ended early: a "${v}" is missing.` : `Expected "${v}" near "${src.slice(T[p].at, T[p].at + 12)}".`); return next(); };
    function expr() {
      if (isKw('VAR')) {
        const vars = [];
        while (isKw('VAR')) { next(); const n = next(); if (n.t !== 'id') E('VAR needs a name, like VAR TotalSales = …'); eat('='); vars.push([n.v.toUpperCase(), expr()]); }
        if (!isKw('RETURN')) E('Every VAR block must end with RETURN and the result expression.');
        next(); return { k: 'let', vars, body: expr() };
      }
      return or();
    }
    function or() { let l = and(); while (isOp('||')) { const at = next().at; l = { k: 'bin', op: '||', l, r: and(), at }; } return l; }
    function and() { let l = not(); while (isOp('&&')) { const at = next().at; l = { k: 'bin', op: '&&', l, r: not(), at }; } return l; }
    function not() { if (isKw('NOT') && !(T[p + 1].t === 'op' && T[p + 1].v === '(')) { next(); return { k: 'fn', name: 'NOT', args: [not()] }; } return cmp(); }
    function cmp() {
      let l = cat();
      for (;;) {
        if (T[p].t === 'op' && ['=', '==', '<>', '<', '>', '<=', '>='].includes(T[p].v)) { const op = next().v; l = { k: 'bin', op, l, r: cat() }; }
        else if (isKw('IN')) { next(); l = { k: 'in', l, r: cat() }; }
        else return l;
      }
    }
    function cat() { let l = add(); while (isOp('&')) { next(); l = { k: 'bin', op: '&', l, r: add() }; } return l; }
    function add() { let l = mul(); while (isOp('+') || isOp('-')) { const op = next().v; l = { k: 'bin', op, l, r: mul() }; } return l; }
    function mul() { let l = sign(); while (isOp('*') || isOp('/')) { const op = next().v; l = { k: 'bin', op, l, r: sign() }; } return l; }
    function sign() { if (isOp('-')) { next(); return { k: 'neg', e: sign() }; } if (isOp('+')) { next(); return sign(); } return pow(); }
    function pow() { let l = prim(); while (isOp('^')) { next(); l = { k: 'bin', op: '^', l, r: sign() }; } return l; }
    function prim() {
      const t = peek();
      if (t.t === 'num') { next(); return { k: 'lit', v: t.v }; }
      if (t.t === 'str') { next(); return { k: 'lit', v: t.v }; }
      if (t.t === 'col') { next(); return { k: 'ref', name: t.v }; }
      if (t.t === 'tbl') { next(); if (peek().t === 'col') return { k: 'col', t: t.v, c: next().v }; return { k: 'tab', name: t.v }; }
      if (t.t === 'op' && t.v === '(') { next(); const e = expr(); eat(')'); return e; }
      if (t.t === 'op' && t.v === '{') {
        next(); const items = [];
        if (!isOp('}')) { do { if (isOp('(')) { next(); const tup = [expr()]; while (isOp(',')) { next(); tup.push(expr()); } eat(')'); items.push(tup); } else items.push([expr()]); } while (isOp(',') && next()); }
        eat('}'); return { k: 'tcons', items };
      }
      if (t.t === 'id') {
        next();
        if (isOp('(')) {
          next(); const args = [];
          if (!isOp(')')) { do { if (isOp(',') || isOp(')')) args.push(null); else args.push(expr()); } while (isOp(',') && next()); }
          eat(')'); return { k: 'fn', name: t.v.toUpperCase(), args, at: t.at };
        }
        if (peek().t === 'col') return { k: 'col', t: t.v, c: next().v };
        const u = t.v.toUpperCase();
        if (u === 'TRUE' || u === 'FALSE') return { k: 'lit', v: u === 'TRUE' };
        return { k: 'name', name: t.v };
      }
      if (t.t === 'eof') E('The formula ended early. Is something missing after an operator or comma?');
      E(`Unexpected "${src.slice(t.at, t.at + 10)}".`);
    }
    const e = expr();
    if (peek().t !== 'eof') E(`Unexpected "${src.slice(peek().at, peek().at + 12)}" after the end of the expression. Is a comma or operator missing?`);
    return e;
  }

  /* ---------- tables produced by table expressions ---------- */
  class Tab {
    constructor(base, cols, rows) { this.base = base; this.cols = cols; this.rows = rows; } /* cols: [{t,c}], rows: [{i, vals}] */
  }

  /* ---------- model ---------- */
  class Model {
    constructor(def) {
      this.tables = {}; this.order = [];
      for (const [name, t] of Object.entries(def.tables)) this.addTable(name, t);
      this.rels = (def.rels || []).map(r => this.mkRel(r));
      this.measures = {}; this.mfmt = {}; this.mdef = {};
      this.dateTable = def.dateTable || null; /* {t:'Date', c:'Date'} */
      this.rls = null; this.user = def.user || 'asha@contoso.com';
      this.calcCols = [];
      (def.measures || []).forEach(m => this.setMeasure(m.name, m.expr, m.fmt));
      (def.columns || []).forEach(c => this.addColumn(c.t, c.name, c.expr));
    }
    addTable(name, t) {
      const cols = t.cols.slice(); const data = {}; const types = {};
      cols.forEach((c, j) => { data[c] = t.rows.map(r => r[j]); });
      cols.forEach(c => {
        const sample = data[c].find(v => !isBlank(v));
        if (typeof sample === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sample)) { data[c] = data[c].map(v => isBlank(v) ? null : parseDate(v)); types[c] = 'date'; }
        else types[c] = typeof sample === 'number' ? 'num' : 'text';
      });
      this.tables[name] = { name, cols, data, types, n: t.rows.length, sortBy: t.sortBy || {}, hidden: t.hidden || [] };
      this.order.push(name); this._idx = {};
    }
    tableName(n) { const k = Object.keys(this.tables).find(x => x.toLowerCase() === String(n).toLowerCase()); if (!k) E(`There's no table called '${n}' in this model.`); return k; }
    colName(t, c) { const tb = this.tables[t]; const k = tb.cols.find(x => x.toLowerCase() === String(c).toLowerCase()); if (!k) E(`Table '${t}' has no column called [${c}].`); return k; }
    mkRel(r) {
      const [mt, mc] = this.splitRef(r.from), [ot, oc] = this.splitRef(r.to);
      return { many: mt, mcol: mc, one: ot, ocol: oc, active: r.active !== false, both: !!r.both };
    }
    splitRef(s) { const m = /^'?([^'[]+)'?\[([^\]]+)\]$/.exec(s.trim()); if (!m) E(`"${s}" isn't a column reference like Table[Column].`); const t = this.tableName(m[1]); return [t, this.colName(t, m[2])]; }
    index(t, c) { const k = t + '|' + c; if (!this._idx[k]) { const m = new Map(); this.tables[t].data[c].forEach((v, i) => { const kk = keyOf(v); if (!m.has(kk)) m.set(kk, i); }); this._idx[k] = m; } return this._idx[k]; }
    setMeasure(name, src, fmt) { const ast = parse(src); this.measures[name.toLowerCase()] = { name, ast, src }; if (fmt) this.mfmt[name.toLowerCase()] = fmt; }
    addColumn(t, name, src) {
      t = this.tableName(t); const tb = this.tables[t]; const ast = parse(src);
      if (!tb.cols.includes(name)) tb.cols.push(name);
      tb.data[name] = new Array(tb.n).fill(null);
      const ev = new Ev(this);
      const tab = this.baseTab(t, [...Array(tb.n).keys()]);
      const vals = tab.rows.map(row => ev.val(ast, { filters: [], rcs: [{ tab, row }], vars: new Map(), userel: [] }));
      tb.data[name] = vals; tb.types[name] = vals.some(isDT) ? 'date' : vals.some(v => typeof v === 'number') ? 'num' : 'text';
      this._idx = {}; this.calcCols.push({ t, name, src });
      return vals;
    }
    baseTab(t, idx) { const tb = this.tables[t]; return new Tab(t, tb.cols.map(c => ({ t, c })), idx.map(i => ({ i, vals: null }))); }
    setRLS(t, src) { t = this.tableName(t); const ast = parse(src); const ev = new Ev(this); const tab = this.baseTab(t, [...Array(this.tables[t].n).keys()]); const ok = new Set(); tab.rows.forEach(row => { const v = ev.val(ast, { filters: [], rcs: [{ tab, row }], vars: new Map(), userel: [] }); if (v === true) ok.add(row.i); else if (v !== false && !isBlank(v)) E('A role filter must return TRUE or FALSE for each row.'); }); this.rls = { t, src, ok }; this._allow = {}; }
    clearRLS() { this.rls = null; this._allow = {}; }
    evaluate(src, filters, opts = {}) { const ev = new Ev(this, opts); return ev.measureValue(parse(src), filters || []); }
  }

  /* ---------- evaluator ---------- */
  const AGG = { SUM: 1, AVERAGE: 1, MIN: 1, MAX: 1, COUNT: 1, COUNTA: 1, COUNTBLANK: 1, DISTINCTCOUNT: 1, MEDIAN: 1 };
  class Ev {
    constructor(model, opts = {}) { this.m = model; this.trace = opts.trace ? [] : null; this.depth = 0; }
    /* effective relationships, honouring USERELATIONSHIP */
    rels(ctx) {
      const R = this.m.rels;
      if (!ctx.userel.length) return R.filter(r => r.active);
      return R.filter(r => {
        const u = ctx.userel.find(x => (x.many === r.many && x.one === r.one) || (x.many === r.one && x.one === r.many));
        return u ? u === r : r.active;
      });
    }
    /* row of table `to` related to row i of table `from`, following many-to-one relationships */
    related(from, i, to, rels, seen = new Set()) {
      if (from === to) return i;
      seen.add(from);
      for (const r of rels) {
        if (r.many !== from || seen.has(r.one)) continue;
        const v = this.m.tables[from].data[r.mcol][i];
        const j = this.m.index(r.one, r.ocol).get(keyOf(v));
        if (j === undefined) { if (r.one === to || this.reach(r.one, to, rels)) return null; continue; }
        const k = this.related(r.one, j, to, rels, new Set(seen));
        if (k !== undefined) return k;
      }
      return undefined;
    }
    reach(from, to, rels, seen = new Set()) { if (from === to) return true; seen.add(from); return rels.some(r => r.many === from && !seen.has(r.one) && this.reach(r.one, to, rels, seen)); }
    expanded(t, rels) { const out = new Set([t]); const walk = x => rels.forEach(r => { if (r.many === x && !out.has(r.one)) { out.add(r.one); walk(r.one); } }); walk(t); return out; }
    allowed(t) {
      const m = this.m; if (!m.rls) return null;
      m._allow = m._allow || {}; if (m._allow[t]) return m._allow[t];
      const rels = m.rels.filter(r => r.active), tb = m.tables[t]; const ok = new Set();
      for (let i = 0; i < tb.n; i++) { const r = this.related(t, i, m.rls.t, rels); if (r === undefined || (r !== null && m.rls.ok.has(r))) ok.add(i); }
      return (m._allow[t] = ok);
    }
    visible(t, ctx, skipBoth) {
      const tb = this.m.tables[t], rels = this.rels(ctx), allow = this.allowed(t);
      const fs = ctx.filters.map(f => ({ f, direct: f.t === t, reach: f.t !== t && this.reach(t, f.t, rels) })).filter(x => x.direct || x.reach);
      /* bi-directional relationships: a "one" side table is filtered by the rows of the "many" side */
      const back = [];
      if (!skipBoth) for (const r of rels) if (r.both && r.one === t) { const touches = ctx.filters.some(f => f.t !== t && (f.t === r.many || this.reach(r.many, f.t, rels))); if (touches) { const keys = new Set(this.visible(r.many, { ...ctx, filters: ctx.filters.filter(f => f.t !== t) }, true).map(i => keyOf(this.m.tables[r.many].data[r.mcol][i]))); back.push(i => keys.has(keyOf(tb.data[r.ocol][i]))); } }
      const out = [];
      outer: for (let i = 0; i < tb.n; i++) {
        if (allow && !allow.has(i)) continue;
        for (const x of fs) {
          if (x.direct) { if (!x.f.test(i)) continue outer; }
          else { const j = this.related(t, i, x.f.t, rels); if (j === null || j === undefined || !x.f.test(j)) continue outer; }
        }
        for (const b of back) if (!b(i)) continue outer;
        out.push(i);
      }
      return out;
    }
    colVal(t, c, i) { return this.m.tables[t].data[c][i]; }
    /* ---- scalar evaluation ---- */
    val(n, ctx) {
      const v = this.ev(n, ctx);
      if (v instanceof Tab) {
        if (v.rows.length === 0) return null;
        if (v.rows.length === 1 && v.cols.length === 1) return this.cell(v, v.rows[0], 0);
        E('A table of multiple values was supplied where a single value was expected.');
      }
      return v;
    }
    cell(tab, row, j) { if (row.vals) return row.vals[j]; const c = tab.cols[j]; return this.colVal(c.t, c.c, row.i); }
    tab(n, ctx) { const v = this.ev(n, ctx); if (!(v instanceof Tab)) E('This argument must be a table, such as Sales or FILTER(…).'); return v; }
    colRef(n) {
      if (!n || n.k !== 'col') E('This argument must be a column reference, like Sales[Quantity].');
      const t = this.m.tableName(n.t); return [t, this.m.colName(t, n.c)];
    }
    lookupRow(t, c, ctx) {
      for (let k = ctx.rcs.length - 1; k >= 0; k--) {
        const { tab, row } = ctx.rcs[k];
        if (tab.base === t && row.i >= 0 && !row.vals) return this.colVal(t, c, row.i);
        const j = tab.cols.findIndex(x => x.t === t && x.c === c); if (j >= 0) return this.cell(tab, row, j);
        if (tab.base === t && row.i >= 0) return this.colVal(t, c, row.i);
      }
      E(`A single value for column '${c}' in table '${t}' can't be determined here. Use it inside an aggregation like SUM(${t}[${c}]), or in a row context (a calculated column or an iterator like SUMX).`);
    }
    ev(n, ctx) {
      switch (n.k) {
        case 'lit': return n.v;
        case 'neg': { const v = this.val(n.e, ctx); return isBlank(v) ? null : -this.num(v); }
        case 'col': { const [t, c] = this.colRef(n); return this.lookupRow(t, c, ctx); }
        case 'ref': {
          const ms = this.m.measures[n.name.toLowerCase()];
          if (ms) return this.callMeasure(ms, ctx);
          for (let k = ctx.rcs.length - 1; k >= 0; k--) { const { tab } = ctx.rcs[k]; const base = tab.base; if (base && this.m.tables[base].cols.some(c => c.toLowerCase() === n.name.toLowerCase())) return this.lookupRow(base, this.m.colName(base, n.name), ctx); const j = tab.cols.findIndex(x => x.c.toLowerCase() === n.name.toLowerCase()); if (j >= 0) return this.cell(tab, ctx.rcs[k].row, j); }
          E(`There's no measure called [${n.name}]. If you meant a column, write it with its table name, like Sales[${n.name}].`);
        }
        case 'name': {
          const u = n.name.toUpperCase(); if (ctx.vars.has(u)) return ctx.vars.get(u);
          const t = this.m.tableName(n.name); return this.m.baseTab(t, this.visible(t, ctx));
        }
        case 'tab': { const t = this.m.tableName(n.name); return this.m.baseTab(t, this.visible(t, ctx)); }
        case 'let': { const vars = new Map(ctx.vars); const c2 = { ...ctx, vars }; for (const [k, e] of n.vars) vars.set(k, this.ev(e, c2)); return this.ev(n.body, c2); }
        case 'tcons': return new Tab(null, n.items[0] ? n.items[0].map((_, j) => ({ t: '', c: j === 0 ? 'Value' : 'Value' + (j + 1) })) : [{ t: '', c: 'Value' }], n.items.map(tup => ({ i: -1, vals: tup.map(e => this.val(e, ctx)) })));
        case 'in': { const v = this.val(n.l, ctx); const t = this.tab(n.r, ctx); return t.rows.some(r => this.eq(v, this.cell(t, r, 0))); }
        case 'bin': return this.bin(n, ctx);
        case 'fn': return this.call(n, ctx);
      }
      E('Unknown expression.');
    }
    num(v) { if (isBlank(v)) return 0; if (typeof v === 'number') return v; if (isDT(v)) return v.n; if (typeof v === 'boolean') return v ? 1 : 0; const x = Number(v); if (v === '' || isNaN(x)) E(`Cannot convert value "${v}" of type Text to type Number.`); return x; }
    eq(a, b) {
      if (isBlank(a) && isBlank(b)) return true;
      if (isBlank(a)) return b === 0 || b === '' || b === false; if (isBlank(b)) return a === 0 || a === '' || a === false;
      if (typeof a === 'string' && typeof b === 'string') return a.toLowerCase() === b.toLowerCase();
      if ((typeof a === 'string') !== (typeof b === 'string')) E(`DAX comparison operations do not support comparing values of type Text with values of type Number. "${a}" and "${b}" have different types.`);
      return +a === +b;
    }
    cmp(a, b) {
      if (isBlank(a)) a = typeof b === 'string' ? '' : 0; if (isBlank(b)) b = typeof a === 'string' ? '' : 0;
      if (typeof a === 'string' && typeof b === 'string') { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }
      if ((typeof a === 'string') !== (typeof b === 'string')) E(`DAX comparison operations do not support comparing values of type Text with values of type Number. "${a}" and "${b}" have different types.`);
      return +a - +b;
    }
    bin(n, ctx) {
      const op = n.op;
      if (op === '&&') return this.bool(this.val(n.l, ctx)) && this.bool(this.val(n.r, ctx));
      if (op === '||') return this.bool(this.val(n.l, ctx)) || this.bool(this.val(n.r, ctx));
      const a = this.val(n.l, ctx), b = this.val(n.r, ctx);
      switch (op) {
        case '&': return (isBlank(a) ? '' : this.text(a)) + (isBlank(b) ? '' : this.text(b));
        case '=': return this.eq(a, b);
        case '==': return isBlank(a) || isBlank(b) ? isBlank(a) && isBlank(b) : this.eq(a, b);
        case '<>': return !this.eq(a, b);
        case '<': return this.cmp(a, b) < 0; case '>': return this.cmp(a, b) > 0;
        case '<=': return this.cmp(a, b) <= 0; case '>=': return this.cmp(a, b) >= 0;
      }
      if (isBlank(a) && isBlank(b)) return null;
      const x = this.num(a), y = this.num(b);
      switch (op) {
        case '+': { const r = x + y; return isDT(a) || isDT(b) ? new DT(r) : r; }
        case '-': { const r = x - y; return isDT(a) && !isDT(b) ? new DT(r) : r; }
        case '*': return isBlank(a) || isBlank(b) ? null : x * y;
        case '/': if (isBlank(a)) return null; return y === 0 ? (x === 0 ? NaN : x > 0 ? Infinity : -Infinity) : x / y;
        case '^': return Math.pow(x, y);
      }
    }
    bool(v) { if (isBlank(v)) return false; if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; E(`Cannot convert value "${v}" of type Text to type True/False.`); }
    text(v) { if (isBlank(v)) return ''; if (isDT(v)) return fmtDate(v.n, 'm/d/yyyy'); if (typeof v === 'boolean') return v ? 'True' : 'False'; return String(v); }
    /* ---- measures and context transition ---- */
    transition(ctx) {
      if (!ctx.rcs.length) return ctx.filters;
      let filters = ctx.filters.slice();
      for (const { tab, row } of ctx.rcs) {
        let f;
        if (tab.base && row.i >= 0 && !row.vals) { const i = row.i; f = { t: tab.base, cols: new Set(this.m.tables[tab.base].cols), test: j => j === i, d: `${tab.base}: the current row` }; }
        else {
          const groups = {}; tab.cols.forEach((c, j) => { if (c.t) (groups[c.t] = groups[c.t] || []).push([c.c, this.cell(tab, row, j)]); });
          for (const [t, pairs] of Object.entries(groups)) { const fr = { t, cols: new Set(pairs.map(p => p[0])), test: i => pairs.every(([c, v]) => keyOf(this.colVal(t, c, i)) === keyOf(v)), d: pairs.map(([c, v]) => `${t}[${c}] = ${fmtKey(v)}`).join(', ') }; filters = this.override(filters, fr); }
          continue;
        }
        filters = this.override(filters, f);
      }
      return filters;
    }
    override(filters, f) {
      let fs = filters.filter(x => !(x.t === f.t && [...x.cols].some(c => f.cols.has(c))));
      const dt = this.m.dateTable; if (dt && f.t === dt.t && f.cols.has(dt.c)) fs = fs.filter(x => x.t !== dt.t);
      return [...fs, f];
    }
    callMeasure(ms, ctx) {
      if (this.depth > 40) E(`A circular dependency was detected in measure [${ms.name}].`);
      this.depth++;
      try { return this.val(ms.ast, { filters: this.transition(ctx), rcs: [], vars: new Map(), userel: ctx.userel }); }
      finally { this.depth--; }
    }
    measureValue(ast, filters) { return this.val(ast, { filters, rcs: [], vars: new Map(), userel: [] }); }
    /* ---- CALCULATE ---- */
    calc(args, ctx, asTable) {
      if (!args[0]) E('CALCULATE needs an expression as its first argument.');
      let filters = this.transition(ctx); let userel = ctx.userel.slice();
      const adds = [], removes = [], keeps = [];
      for (const a of args.slice(1)) {
        if (!a) continue;
        const r = this.filterArg(a, ctx);
        r.forEach(x => { if (x.remove) removes.push(x.remove); else if (x.userel) userel.push(x.userel); else if (x.keep) keeps.push(x.f); else adds.push(x.f); });
      }
      const rels = this.rels({ userel });
      for (const rm of removes) {
        if (rm.all) filters = [];
        else if (rm.cols) filters = filters.filter(f => !(f.t === rm.t && [...f.cols].every(c => rm.cols.has(c))));
        else { const ex = this.expanded(rm.t, rels); filters = filters.filter(f => !ex.has(f.t) || (rm.except && f.t === rm.t && [...f.cols].every(c => rm.except.has(c)))); }
      }
      for (const f of adds) filters = this.override(filters, f);
      filters = filters.concat(keeps);
      const c2 = { filters, rcs: [], vars: ctx.vars, userel };
      if (this.trace) this.trace.push({ what: 'CALCULATE', filters: filters.map(f => f.d) });
      return asTable ? this.tab(args[0], c2) : this.val(args[0], c2);
    }
    filterArg(a, ctx) {
      if (a.k === 'fn') {
        const F = a.name;
        if (F === 'ALL' || F === 'REMOVEFILTERS') {
          if (!a.args.length || !a.args[0]) return [{ remove: { all: true } }];
          if (a.args[0].k === 'col') { const cs = a.args.map(x => this.colRef(x)); return [{ remove: { t: cs[0][0], cols: new Set(cs.map(x => x[1])) } }]; }
          const t = this.m.tableName(a.args[0].name); return [{ remove: { t } }];
        }
        if (F === 'ALLEXCEPT') { const t = this.m.tableName(a.args[0].name); const keep = new Set(a.args.slice(1).map(x => this.colRef(x)[1])); return [{ remove: { t, except: keep } }]; }
        if (F === 'USERELATIONSHIP') {
          const [t1, c1] = this.colRef(a.args[0]), [t2, c2] = this.colRef(a.args[1]);
          const r = this.m.rels.find(r => (r.many === t1 && r.mcol === c1 && r.one === t2 && r.ocol === c2) || (r.many === t2 && r.mcol === c2 && r.one === t1 && r.ocol === c1));
          if (!r) E(`USERELATIONSHIP: there's no relationship between ${t1}[${c1}] and ${t2}[${c2}] in the model.`);
          return [{ userel: r }];
        }
        if (F === 'KEEPFILTERS') return this.filterArg(a.args[0], ctx).map(x => x.f ? { keep: true, f: x.f } : x);
      }
      /* Boolean filter: a predicate over columns of one table */
      const cols = []; const walk = n => { if (!n || typeof n !== 'object') return; if (n.k === 'col') cols.push(this.colRef(n)); if (n.k === 'ref' && this.m.measures[n.name.toLowerCase()]) E('A Boolean filter in CALCULATE can\'t reference a measure. Use FILTER(…) instead.'); if (n.k === 'fn' && ['CALCULATE', 'CALCULATETABLE'].includes(n.name)) E('A Boolean filter in CALCULATE can\'t contain another CALCULATE.'); ['l', 'r', 'e'].forEach(k => walk(n[k])); (n.args || []).forEach(walk); };
      const isTableExpr = a.k === 'tab' || (a.k === 'name' && !ctx.vars.has(a.name.toUpperCase())) || (a.k === 'name' && ctx.vars.get(a.name.toUpperCase()) instanceof Tab) || (a.k === 'fn' && TABLEFN.has(a.name));
      if (!isTableExpr) {
        walk(a);
        const ts = [...new Set(cols.map(c => c[0]))];
        if (ts.length !== 1) E(ts.length ? 'A Boolean filter in CALCULATE can only use columns from one table.' : 'This CALCULATE filter doesn\'t refer to any column. Filters look like Product[Color] = "Red".');
        const t = ts[0], tab = this.m.baseTab(t, []);
        const test = i => this.bool(this.val(a, { filters: [], rcs: [{ tab, row: { i, vals: null } }], vars: ctx.vars, userel: [] }));
        const memo = new Map();
        return [{ f: { t, cols: new Set(cols.map(c => c[1])), test: i => { if (!memo.has(i)) memo.set(i, test(i)); return memo.get(i); }, d: srcOf(a) } }];
      }
      const tb = this.tab(a, ctx);
      return this.tabFilters(tb, srcOf(a));
    }
    tabFilters(tb, d) {
      if (tb.base && tb.rows.every(r => r.i >= 0 && !r.vals)) { const s = new Set(tb.rows.map(r => r.i)); return [{ f: { t: tb.base, cols: new Set(this.m.tables[tb.base].cols), test: i => s.has(i), d: `${d} (${tb.rows.length} rows)` } }]; }
      const groups = {}; tb.cols.forEach((c, j) => { if (c.t) (groups[c.t] = groups[c.t] || []).push(j); });
      return Object.entries(groups).map(([t, js]) => {
        const keys = new Set(tb.rows.map(r => js.map(j => keyOf(this.cell(tb, r, j))).join('|')));
        const cs = js.map(j => tb.cols[j].c);
        return { f: { t, cols: new Set(cs), test: i => keys.has(cs.map(c => keyOf(this.colVal(t, c, i))).join('|')), d: `${d} (${keys.size} value${keys.size === 1 ? '' : 's'})` } };
      });
    }
    /* ---- iteration helpers ---- */
    each(tab, ctx, f) { return tab.rows.map(row => f({ ...ctx, rcs: [...ctx.rcs, { tab, row }] })); }
    colValues(t, c, ctx, all) { const idx = all ? this.allIdx(t) : this.visible(t, ctx); return idx.map(i => this.colVal(t, c, i)); }
    allIdx(t) { const a = this.allowed(t); return [...Array(this.m.tables[t].n).keys()].filter(i => !a || a.has(i)); }
    distinctTab(cols, idxOf, base) {
      const seen = new Map();
      for (const i of idxOf) { const vals = cols.map(([t, c]) => this.colVal(t, c, i)); const k = vals.map(keyOf).join('|'); if (!seen.has(k)) seen.set(k, vals); }
      return new Tab(base, cols.map(([t, c]) => ({ t, c })), [...seen.values()].map(vals => ({ i: -1, vals })));
    }
    agg(F, vals) {
      const nums = vals.filter(v => typeof v === 'number' || isDT(v)).map(Number);
      switch (F) {
        case 'SUM': return nums.length ? nums.reduce((s, v) => s + v, 0) : null;
        case 'AVERAGE': return nums.length ? nums.reduce((s, v) => s + v, 0) / nums.length : null;
        case 'MIN': case 'MAX': { const keep = vals.filter(v => !isBlank(v)); if (!keep.length) return null; let best = keep[0]; for (const v of keep) if (F === 'MIN' ? this.cmp(v, best) < 0 : this.cmp(v, best) > 0) best = v; return best; }
        case 'COUNT': return nums.length || null;
        case 'COUNTA': return vals.filter(v => !isBlank(v)).length || null;
        case 'COUNTBLANK': return vals.filter(isBlank).length || null;
        case 'DISTINCTCOUNT': return new Set(vals.map(keyOf)).size || null;
        case 'MEDIAN': { if (!nums.length) return null; const s = nums.sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }
      }
    }
    dateCol(a) { const [t, c] = this.colRef(a); if (this.m.tables[t].types[c] !== 'date') E(`${t}[${c}] must be a column of dates for time intelligence.`); return [t, c]; }
    dateTab(t, c, serials, d) { const idx = this.m.index(t, c); const rows = []; const seen = new Set(); for (const n of serials) { const i = idx.get('n' + n); if (i !== undefined && !seen.has(n)) { seen.add(n); rows.push({ i: -1, vals: [new DT(n)] }); } } const tb = new Tab(t, [{ t, c }], rows); tb.d = d; return tb; }
    visibleDates(a, ctx) { const [t, c] = this.dateCol(a); return [t, c, this.colValues(t, c, ctx).filter(isDT).map(v => v.n).sort((x, y) => x - y)]; }
    shift(a, k, unit, ctx) {
      const [t, c, ds] = this.visibleDates(a, ctx);
      if (!ds.length) return this.dateTab(t, c, [], '');
      const u = unit.toUpperCase();
      if (u === 'DAY') return this.dateTab(t, c, ds.map(n => n + k));
      const months = u === 'YEAR' ? 12 * k : u === 'QUARTER' ? 3 * k : k;
      /* whole months shift to whole months (so Feb ↔ the full target month) */
      const first = fromSerial(ds[0]), last = fromSerial(ds[ds.length - 1]);
      const fullStart = first.d === 1, fullEnd = fromSerial(ds[ds.length - 1] + 1).d === 1;
      const contiguous = ds.length === ds[ds.length - 1] - ds[0] + 1;
      if (fullStart && fullEnd && contiguous) {
        const s = addMonths(toSerial(first.y, first.m, 1), months), e = addMonths(toSerial(last.y, last.m, 1), months);
        const eEnd = toSerial(fromSerial(e).y, fromSerial(e).m + 1, 1) - 1; const out = []; for (let n = s; n <= eEnd; n++) out.push(n); return this.dateTab(t, c, out);
      }
      return this.dateTab(t, c, ds.map(n => addMonths(n, months)));
    }
    toDate(v) { if (isDT(v)) return v.n; if (typeof v === 'number') return v; if (typeof v === 'string') { const d = parseDate(v); if (d) return d.n; } E(`"${v}" isn't a date.`); }
    call(n, ctx) {
      const F = n.name, A = n.args, v = i => A[i] ? this.val(A[i], ctx) : null, need = (k, sig) => { if (A.length < k) E(`${F} needs ${sig}.`); };
      if (AGG[F]) {
        need(1, 'a column, like ' + F + '(Sales[Quantity])');
        if (A[0].k !== 'col') E(`${F} takes a column reference, like ${F}(Sales[Quantity]). To ${F.toLowerCase()} an expression row by row, use ${F === 'DISTINCTCOUNT' ? 'COUNTROWS(VALUES(…))' : F + 'X'}.`);
        const [t, c] = this.colRef(A[0]); return this.agg(F, this.colValues(t, c, ctx));
      }
      switch (F) {
        case 'SUMX': case 'AVERAGEX': case 'MINX': case 'MAXX': case 'COUNTX': case 'MEDIANX': {
          need(2, 'a table and an expression, like ' + F + '(Sales, Sales[Quantity] * Sales[Price])');
          const tb = this.tab(A[0], ctx); const vals = this.each(tb, ctx, c => this.val(A[1], c));
          if (this.trace) this.trace.push({ what: F, rows: tb.rows.length });
          return this.agg({ SUMX: 'SUM', AVERAGEX: 'AVERAGE', MINX: 'MIN', MAXX: 'MAX', COUNTX: 'COUNTA', MEDIANX: 'MEDIAN' }[F], vals);
        }
        case 'COUNTROWS': { const tb = A[0] ? this.tab(A[0], ctx) : E('COUNTROWS needs a table, like COUNTROWS(Sales).'); return tb.rows.length || null; }
        case 'DIVIDE': { need(2, 'a numerator and a denominator'); const a = v(0), b = v(1); if (isBlank(b) || this.num(b) === 0) return A[2] ? v(2) : null; if (isBlank(a)) return null; return this.num(a) / this.num(b); }
        case 'CALCULATE': return this.calc(A, ctx, false);
        case 'CALCULATETABLE': return this.calc(A, ctx, true);
        case 'FILTER': {
          need(2, 'a table and a condition, like FILTER(Product, Product[Price] > 100)');
          const tb = this.tab(A[0], ctx); const keep = tb.rows.filter(row => this.bool(this.val(A[1], { ...ctx, rcs: [...ctx.rcs, { tab: tb, row }] })));
          const out = new Tab(tb.base, tb.cols, keep); return out;
        }
        case 'ALL': case 'REMOVEFILTERS': {
          if (!A.length || !A[0]) E('Use ALL with a table or column, like ALL(Product).');
          if (A[0].k === 'col') { const cs = A.map(x => this.colRef(x)); return this.distinctTab(cs, this.allIdx(cs[0][0]), cs[0][0]); }
          const t = this.m.tableName(A[0].name || A[0].t); return this.m.baseTab(t, this.allIdx(t));
        }
        case 'ALLEXCEPT': {
          const t = this.m.tableName(A[0].name); const keep = new Set(A.slice(1).map(x => this.colRef(x)[1]));
          const ex = this.expanded(t, this.rels(ctx)); const fs = ctx.filters.filter(f => !ex.has(f.t) || (f.t === t && [...f.cols].every(c => keep.has(c))));
          return this.m.baseTab(t, this.visible(t, { ...ctx, filters: fs }));
        }
        case 'VALUES': case 'DISTINCT': {
          if (A[0].k === 'col') { const [t, c] = this.colRef(A[0]); return this.distinctTab([[t, c]], this.visible(t, ctx), t); }
          return this.tab(A[0], ctx);
        }
        case 'SELECTEDVALUE': { const [t, c] = this.colRef(A[0]); const s = this.distinctTab([[t, c]], this.visible(t, ctx), t); return s.rows.length === 1 ? s.rows[0].vals[0] : (A[1] ? v(1) : null); }
        case 'HASONEVALUE': { const [t, c] = this.colRef(A[0]); return this.distinctTab([[t, c]], this.visible(t, ctx), t).rows.length === 1; }
        case 'ISFILTERED': { if (A[0].k === 'col') { const [t, c] = this.colRef(A[0]); return ctx.filters.some(f => f.t === t && f.cols.has(c)); } const t = this.m.tableName(A[0].name); return ctx.filters.some(f => f.t === t); }
        case 'RELATED': {
          const [t, c] = this.colRef(A[0]); const rels = this.rels(ctx);
          for (let k = ctx.rcs.length - 1; k >= 0; k--) { const { tab, row } = ctx.rcs[k]; if (!tab.base || row.i < 0) continue; const j = this.related(tab.base, row.i, t, rels); if (j === null) return null; if (j !== undefined) return this.colVal(t, c, j); }
          E(`RELATED(${t}[${c}]) needs a row context on a table with a many-to-one relationship to '${t}'. Use it in a calculated column or inside an iterator such as SUMX.`);
        }
        case 'RELATEDTABLE': { const t = this.m.tableName(A[0].name); return this.calc([{ k: 'tab', name: t }], ctx, true); }
        case 'USERELATIONSHIP': case 'KEEPFILTERS': E(`${F} can only be used as a filter argument of CALCULATE or CALCULATETABLE.`);
        case 'RANKX': {
          need(2, 'a table and an expression');
          const tb = this.tab(A[0], ctx); const vals = this.each(tb, ctx, c => this.val(A[1], c));
          const me = A[2] ? v(2) : this.val(A[1], ctx);
          const asc = A[3] ? this.bool(v(3)) || String(v(3)).toUpperCase() === 'ASC' : false;
          const dense = A[4] && /dense/i.test(String(A[4].k === 'name' ? A[4].name : v(4)));
          const nums = vals.map(x => isBlank(x) ? 0 : this.num(x)); const x = isBlank(me) ? 0 : this.num(me);
          if (dense) { const u = [...new Set(nums.concat([x]))].sort((p, q) => asc ? p - q : q - p); return u.indexOf(x) + 1; }
          return nums.filter(y => asc ? y < x : y > x).length + 1;
        }
        case 'TOPN': {
          const k = this.num(v(0)); const tb = this.tab(A[1], ctx); const vals = this.each(tb, ctx, c => this.val(A[2], c));
          const asc = A[3] ? this.bool(v(3)) || String(v(3)).toUpperCase() === 'ASC' : false;
          const ord = tb.rows.map((r, j) => [r, isBlank(vals[j]) ? -Infinity : this.num(vals[j])]).sort((p, q) => asc ? p[1] - q[1] : q[1] - p[1]);
          if (!ord.length) return new Tab(tb.base, tb.cols, []);
          const cut = ord[Math.min(k, ord.length) - 1][1]; return new Tab(tb.base, tb.cols, ord.filter(([, y], j) => j < k || y === cut).map(p => p[0]));
        }
        case 'CONCATENATEX': { const tb = this.tab(A[0], ctx); const vals = this.each(tb, ctx, c => this.text(this.val(A[1], c))); return vals.join(A[2] ? this.text(v(2)) : ''); }
        case 'IF': { need(2, 'a condition and a value'); return this.bool(v(0)) ? v(1) : (A[2] ? v(2) : null); }
        case 'SWITCH': { const x = v(0); for (let k = 1; k + 1 < A.length; k += 2) if (this.eq(x, v(k))) return v(k + 1); return A.length % 2 === 0 ? v(A.length - 1) : null; }
        case 'AND': return this.bool(v(0)) && this.bool(v(1));
        case 'OR': return this.bool(v(0)) || this.bool(v(1));
        case 'NOT': return !this.bool(v(0));
        case 'TRUE': return true; case 'FALSE': return false;
        case 'BLANK': return null;
        case 'ISBLANK': return isBlank(v(0));
        case 'COALESCE': for (let k = 0; k < A.length; k++) { const x = v(k); if (!isBlank(x)) return x; } return null;
        case 'IFERROR': try { return v(0); } catch (e) { if (e.dax) return v(1); throw e; }
        case 'ROUND': { const x = v(0), d = this.num(v(1)); if (isBlank(x)) return null; const f = Math.pow(10, d); return Math.sign(x) * Math.round(Math.abs(this.num(x)) * f + 1e-9) / f; }
        case 'ABS': return isBlank(v(0)) ? null : Math.abs(this.num(v(0)));
        case 'INT': return isBlank(v(0)) ? null : Math.floor(this.num(v(0)));
        case 'MOD': return this.num(v(0)) % this.num(v(1));
        case 'YEAR': { const x = v(0); return isBlank(x) ? null : fromSerial(this.toDate(x)).y; }
        case 'MONTH': { const x = v(0); return isBlank(x) ? null : fromSerial(this.toDate(x)).m; }
        case 'DAY': { const x = v(0); return isBlank(x) ? null : fromSerial(this.toDate(x)).d; }
        case 'QUARTER': { const x = v(0); return isBlank(x) ? null : Math.ceil(fromSerial(this.toDate(x)).m / 3); }
        case 'WEEKDAY': { const x = v(0); return isBlank(x) ? null : fromSerial(this.toDate(x)).w + 1; }
        case 'DATE': return new DT(addMonths(toSerial(this.num(v(0)), 1, 1), this.num(v(1)) - 1) + this.num(v(2)) - 1);
        case 'EOMONTH': { const s = addMonths(this.toDate(v(0)), this.num(v(1))); const p = fromSerial(s); return new DT(toSerial(p.y, p.m + 1, 1) - 1); }
        case 'DATEDIFF': { const a = this.toDate(v(0)), b = this.toDate(v(1)); const u = (A[2].k === 'name' ? A[2].name : String(v(2))).toUpperCase(); const pa = fromSerial(a), pb = fromSerial(b); if (u === 'DAY') return b - a; if (u === 'MONTH') return (pb.y - pa.y) * 12 + pb.m - pa.m; if (u === 'YEAR') return pb.y - pa.y; if (u === 'QUARTER') return (pb.y - pa.y) * 4 + Math.ceil(pb.m / 3) - Math.ceil(pa.m / 3); E('DATEDIFF interval must be DAY, MONTH, QUARTER or YEAR.'); }
        case 'FORMAT': { const x = v(0), f = this.text(v(1)); if (isDT(x) || (/^[ymdq\s\-/,]+$/i.test(f) && typeof x === 'number')) return fmtDate(this.toDate(x), f.replace(/q/gi, 'q')); return fmtNum(x, f); }
        case 'LEFT': return this.text(v(0)).slice(0, A[1] ? this.num(v(1)) : 1);
        case 'RIGHT': { const s = this.text(v(0)); const k = A[1] ? this.num(v(1)) : 1; return s.slice(Math.max(0, s.length - k)); }
        case 'LEN': return this.text(v(0)).length;
        case 'UPPER': return this.text(v(0)).toUpperCase();
        case 'LOWER': return this.text(v(0)).toLowerCase();
        case 'CONCATENATE': return this.text(v(0)) + this.text(v(1));
        case 'USERPRINCIPALNAME': case 'USERNAME': return this.m.user;
        case 'LOOKUPVALUE': { const [t, c] = this.colRef(A[0]); const pairs = []; for (let k = 1; k + 1 < A.length; k += 2) pairs.push([this.colRef(A[k]), v(k + 1)]); const hits = this.allIdx(t).filter(i => pairs.every(([[tt, cc], x]) => this.eq(this.colVal(tt, cc, i), x))); const vals = new Set(hits.map(i => keyOf(this.colVal(t, c, i)))); if (vals.size > 1) E('LOOKUPVALUE found more than one different value.'); return hits.length ? this.colVal(t, c, hits[0]) : null; }
        /* time intelligence (needs a date table) */
        case 'DATESYTD': case 'DATESMTD': case 'DATESQTD': {
          const [t, c, ds] = this.visibleDates(A[0], ctx); if (!ds.length) return this.dateTab(t, c, []);
          const last = ds[ds.length - 1], p = fromSerial(last);
          const start = F === 'DATESYTD' ? toSerial(p.y, 1, 1) : F === 'DATESMTD' ? toSerial(p.y, p.m, 1) : toSerial(p.y, (Math.ceil(p.m / 3) - 1) * 3 + 1, 1);
          const out = []; for (let k = start; k <= last; k++) out.push(k); return this.dateTab(t, c, out);
        }
        case 'TOTALYTD': case 'TOTALMTD': case 'TOTALQTD': {
          need(2, 'an expression and a date column, like ' + F + '([Total Sales], \'Date\'[Date])');
          const dfn = { k: 'fn', name: { TOTALYTD: 'DATESYTD', TOTALMTD: 'DATESMTD', TOTALQTD: 'DATESQTD' }[F], args: [A[1]] };
          return this.calc([A[0], dfn, ...(A[2] ? [A[2]] : [])], ctx, false);
        }
        case 'SAMEPERIODLASTYEAR': return this.shift(A[0], -1, 'YEAR', ctx);
        case 'DATEADD': { const unit = A[2].k === 'name' ? A[2].name : this.text(v(2)); return this.shift(A[0], this.num(v(1)), unit, ctx); }
        case 'PREVIOUSMONTH': case 'PREVIOUSYEAR': case 'NEXTMONTH': {
          const [t, c, ds] = this.visibleDates(A[0], ctx); if (!ds.length) return this.dateTab(t, c, []);
          const p = fromSerial(F === 'NEXTMONTH' ? ds[ds.length - 1] : ds[0]);
          let s, e; if (F === 'PREVIOUSYEAR') { s = toSerial(p.y - 1, 1, 1); e = toSerial(p.y, 1, 1) - 1; } else { s = addMonths(toSerial(p.y, p.m, 1), F === 'NEXTMONTH' ? 1 : -1); const q = fromSerial(s); e = toSerial(q.y, q.m + 1, 1) - 1; }
          const out = []; for (let k = s; k <= e; k++) out.push(k); return this.dateTab(t, c, out);
        }
        case 'DATESBETWEEN': { const [t, c] = this.dateCol(A[0]); const s = this.toDate(v(1)), e = this.toDate(v(2)); const out = []; for (let k = s; k <= e; k++) out.push(k); return this.dateTab(t, c, out); }
        case 'FIRSTDATE': case 'LASTDATE': { const [t, c, ds] = this.visibleDates(A[0], ctx); return ds.length ? new DT(F === 'FIRSTDATE' ? ds[0] : ds[ds.length - 1]) : null; }
      }
      E(`DAX doesn't have a function called ${F} (or this course doesn't cover it).`);
    }
  }
  const TABLEFN = new Set(['FILTER', 'ALL', 'VALUES', 'DISTINCT', 'CALCULATETABLE', 'RELATEDTABLE', 'DATESYTD', 'DATESMTD', 'DATESQTD', 'SAMEPERIODLASTYEAR', 'DATEADD', 'PREVIOUSMONTH', 'PREVIOUSYEAR', 'NEXTMONTH', 'DATESBETWEEN', 'TOPN', 'ALLEXCEPT']);
  function srcOf(n) {
    switch (n.k) {
      case 'lit': return typeof n.v === 'string' ? `"${n.v}"` : String(n.v).toUpperCase();
      case 'col': return `${/\s/.test(n.t) ? `'${n.t}'` : n.t}[${n.c}]`;
      case 'ref': return `[${n.name}]`; case 'name': return n.name; case 'tab': return `'${n.name}'`;
      case 'neg': return '-' + srcOf(n.e);
      case 'bin': return `${srcOf(n.l)} ${n.op} ${srcOf(n.r)}`;
      case 'in': return `${srcOf(n.l)} IN ${srcOf(n.r)}`;
      case 'tcons': return '{' + n.items.map(t => t.length > 1 ? '(' + t.map(srcOf).join(', ') + ')' : srcOf(t[0])).join(', ') + '}';
      case 'fn': return `${n.name}(${n.args.map(a => a ? srcOf(a) : '').join(', ')})`;
      case 'let': return 'VAR …';
    }
    return '';
  }

  /* ---------- visuals: group by columns, evaluate measures per group, plus a total ---------- */
  function filterFor(model, t, c, vals, d) {
    const keys = new Set(vals.map(keyOf));
    return { t, cols: new Set([c]), test: i => keys.has(keyOf(model.tables[t].data[c][i])), d: d || `${t}[${c}] = ${vals.map(fmtKey).join(', ')}` };
  }
  function slicerFilters(model, slicers) {
    const out = [];
    for (const [ref, vals] of Object.entries(slicers || {})) { if (!vals || !vals.length) continue; const [t, c] = model.splitRef(ref); out.push(filterFor(model, t, c, vals, `${t}[${c}] = ${vals.join(', ')} (slicer)`)); }
    return out;
  }
  function sortVals(model, t, c, vals) {
    const by = model.tables[t].sortBy[c];
    if (by) { const order = new Map(); model.tables[t].data[c].forEach((v, i) => { const k = keyOf(v); if (!order.has(k)) order.set(k, model.tables[t].data[by][i]); }); return vals.sort((a, b) => order.get(keyOf(a)) - order.get(keyOf(b))); }
    return vals.sort((a, b) => isBlank(a) ? 1 : isBlank(b) ? -1 : typeof a === 'string' ? a.localeCompare(b) : +a - +b);
  }
  function runVisual(model, spec) {
    /* spec: {rows:'T[c]', cols:'T[c]'?, values:['Measure name' | {name, expr}], slicers:{}, filters:[] } */
    const base = slicerFilters(model, spec.slicers).concat(spec.filters || []);
    const asts = spec.values.map(x => typeof x === 'string' ? { name: x, ast: (model.measures[x.toLowerCase()] || E(`There's no measure called [${x}].`)).ast, fmt: model.mfmt[x.toLowerCase()] } : { name: x.name, ast: parse(x.expr), fmt: x.fmt });
    const evalAt = filters => asts.map(m => new Ev(model).measureValue(m.ast, filters));
    const groupVals = ref => { const [t, c] = model.splitRef(ref); const ev = new Ev(model); return [t, c, sortVals(model, t, c, ev.distinctTab([[t, c]], ev.allIdx(t), t).rows.map(r => r.vals[0]))]; };
    const out = { names: asts.map(a => a.name), fmts: asts.map(a => a.fmt) };
    if (!spec.rows) { out.total = evalAt(base); return out; }
    const [t, c, gv] = groupVals(spec.rows);
    if (spec.cols) {
      const [t2, c2, cv] = groupVals(spec.cols);
      out.colKeys = cv; out.rowKeys = []; out.cells = [];
      for (const g of gv) { const f = filterFor(model, t, c, [g]); const line = cv.map(h => evalAt([...base, f, filterFor(model, t2, c2, [h])])[0]); const tot = evalAt([...base, f])[0]; if (line.some(x => !isBlank(x)) || !isBlank(tot)) { out.rowKeys.push(g); out.cells.push([...line, tot]); } }
      out.colTotals = [...cv.map(h => evalAt([...base, filterFor(model, t2, c2, [h])])[0]), evalAt(base)[0]];
      return out;
    }
    out.groups = [];
    for (const g of gv) { const vals = evalAt([...base, filterFor(model, t, c, [g])]); if (vals.some(x => !isBlank(x))) out.groups.push({ key: g, vals }); }
    out.total = evalAt(base);
    return out;
  }
  /* which filters are in effect for one cell, and how many fact rows they leave */
  function inspect(model, spec, key, fact) {
    const base = slicerFilters(model, spec.slicers).concat(spec.filters || []);
    const fs = base.slice(); if (spec.rows && key !== undefined) { const [t, c] = model.splitRef(spec.rows); fs.push(filterFor(model, t, c, [key])); }
    const ev = new Ev(model, { trace: true });
    const name = spec.values[0]; const ms = typeof name === 'string' ? model.measures[name.toLowerCase()] : { ast: parse(name.expr) };
    let value, err; try { value = ev.measureValue(ms.ast, fs); } catch (e) { err = e.message; }
    const rows = fact ? new Ev(model).visible(fact, { filters: fs, rcs: [], vars: new Map(), userel: [] }).length : null;
    return { filters: fs.map(f => f.d), rows, value, err, trace: ev.trace };
  }

  const API = { fmtKey, parse, lex, Model, Ev, Tab, DT, DaxErr, runVisual, inspect, fmtNum, fmtDate, keyOf, isBlank, toSerial, fromSerial, srcOf, slicerFilters };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DAX = API;
})(this);
