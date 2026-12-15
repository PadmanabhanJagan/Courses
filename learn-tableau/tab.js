/* A small Tableau-style analysis engine for teaching: fields with roles, shelves, calculated fields,
   LOD expressions, table calculations and filters applied in Tableau's order of operations
   (context → FIXED LOD → dimension → INCLUDE/EXCLUDE → measure → table calc), per help.tableau.com. */
(function (root) {
  'use strict';
  class TErr extends Error { constructor(m) { super(m); this.tab = true; } }
  const E = m => { throw new TErr(m); };
  const isNull = v => v === null || v === undefined;
  /* dates: day numbers since 1970-01-01 (UTC) */
  const toDay = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
  const parts = n => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const pad = n => String(n).padStart(2, '0');
  const isoDay = n => { const p = parts(n); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
  class D { constructor(n) { this.n = n; } valueOf() { return this.n; } toString() { return isoDay(this.n); } }
  const isD = v => v instanceof D;
  const key = v => isNull(v) ? '∅' : isD(v) ? 'd' + v.n : typeof v + ':' + v;
  const fmtDim = v => isNull(v) ? 'Null' : isD(v) ? isoDay(v.n) : String(v);
  function fmt(v, f) {
    if (isNull(v)) return 'Null';
    if (isD(v)) return isoDay(v.n);
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (typeof v !== 'number') return String(v);
    if (!isFinite(v)) return String(v);
    if (f === '%') return (v * 100).toFixed(1) + '%';
    if (f === 'int') return Math.round(v).toLocaleString('en-US');
    const a = Math.abs(v);
    return a >= 100 ? Math.round(v).toLocaleString('en-US') : (Math.round(v * 100) / 100).toLocaleString('en-US');
  }

  /* ---------- lexer & parser for calculated fields ---------- */
  const KW = new Set(['IF', 'THEN', 'ELSEIF', 'ELSE', 'END', 'CASE', 'WHEN', 'AND', 'OR', 'NOT', 'IN', 'TRUE', 'FALSE', 'NULL', 'FIXED', 'INCLUDE', 'EXCLUDE']);
  function lex(src) {
    const out = []; let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      const at = i;
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) { let j = i; while (/[0-9.]/.test(src[j] || '')) j++; out.push({ t: 'num', v: +src.slice(i, j), at }); i = j; continue; }
      if (c === '"' || c === "'") { const j = src.indexOf(c, i + 1); if (j < 0) E('A text value is missing its closing quote.'); out.push({ t: 'str', v: src.slice(i + 1, j), at }); i = j + 1; continue; }
      if (c === '[') { const j = src.indexOf(']', i + 1); if (j < 0) E('A field name is missing its closing bracket ].'); out.push({ t: 'fld', v: src.slice(i + 1, j), at }); i = j + 1; continue; }
      if (c === '#') { const j = src.indexOf('#', i + 1); const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(src.slice(i + 1, j).trim()); if (j < 0 || !m) E('Write date literals like #2025-01-31#.'); out.push({ t: 'date', v: new D(toDay(+m[1], +m[2], +m[3])), at }); i = j + 1; continue; }
      if (/[A-Za-z_]/.test(c)) { let j = i; while (/[A-Za-z0-9_]/.test(src[j] || '')) j++; const w = src.slice(i, j); out.push(KW.has(w.toUpperCase()) ? { t: 'kw', v: w.toUpperCase(), at } : { t: 'id', v: w.toUpperCase(), at }); i = j; continue; }
      const two = src.slice(i, i + 2);
      if (['<=', '>=', '<>', '!=', '=='].includes(two)) { out.push({ t: 'op', v: two, at }); i += 2; continue; }
      if ('+-*/%=<>(),{}:^'.includes(c)) { out.push({ t: 'op', v: c, at }); i++; continue; }
      E(`Tableau doesn't understand the character "${c}".`);
    }
    out.push({ t: 'eof', at: src.length }); return out;
  }
  function parse(src) {
    const T = lex(src); let p = 0;
    const isOp = v => T[p].t === 'op' && T[p].v === v, isKw = v => T[p].t === 'kw' && T[p].v === v;
    const eat = v => { if (!isOp(v)) E(T[p].t === 'eof' ? `The calculation ended early: "${v}" is missing.` : `Expected "${v}" near "${src.slice(T[p].at, T[p].at + 12)}".`); p++; };
    const need = v => { if (!isKw(v)) E(`Expected ${v}${T[p].t === 'eof' ? ' before the end of the calculation' : ` near "${src.slice(T[p].at, T[p].at + 12)}"`}.`); p++; };
    const expr = () => or();
    const or = () => { let l = and(); while (isKw('OR')) { p++; l = { k: 'bin', op: 'OR', l, r: and() }; } return l; };
    const and = () => { let l = not(); while (isKw('AND')) { p++; l = { k: 'bin', op: 'AND', l, r: not() }; } return l; };
    const not = () => { if (isKw('NOT')) { p++; return { k: 'not', e: not() }; } return cmp(); };
    const cmp = () => {
      let l = add();
      if (T[p].t === 'op' && ['=', '==', '!=', '<>', '<', '>', '<=', '>='].includes(T[p].v)) { const op = T[p++].v; return { k: 'bin', op: op === '==' ? '=' : op === '!=' ? '<>' : op, l, r: add() }; }
      if (isKw('IN')) { p++; eat('('); const items = [expr()]; while (isOp(',')) { p++; items.push(expr()); } eat(')'); return { k: 'in', l, items }; }
      return l;
    };
    const add = () => { let l = mul(); while (isOp('+') || isOp('-')) { const op = T[p++].v; l = { k: 'bin', op, l, r: mul() }; } return l; };
    const mul = () => { let l = un(); while (isOp('*') || isOp('/') || isOp('%')) { const op = T[p++].v; l = { k: 'bin', op, l, r: un() }; } return l; };
    const un = () => { if (isOp('-')) { p++; return { k: 'neg', e: un() }; } return pow(); };
    const pow = () => { let l = prim(); if (isOp('^')) { p++; l = { k: 'bin', op: '^', l, r: un() }; } return l; };
    function prim() {
      const t = T[p];
      if (t.t === 'num' || t.t === 'str' || t.t === 'date') { p++; return { k: 'lit', v: t.v }; }
      if (t.t === 'fld') { p++; return { k: 'fld', name: t.v }; }
      if (t.t === 'kw') {
        if (t.v === 'TRUE' || t.v === 'FALSE') { p++; return { k: 'lit', v: t.v === 'TRUE' }; }
        if (t.v === 'NULL') { p++; return { k: 'lit', v: null }; }
        if (t.v === 'IF') {
          p++; const arms = []; let c = expr(); need('THEN'); arms.push([c, expr()]);
          while (isKw('ELSEIF')) { p++; c = expr(); need('THEN'); arms.push([c, expr()]); }
          let els = null; if (isKw('ELSE')) { p++; els = expr(); }
          need('END'); return { k: 'if', arms, els };
        }
        if (t.v === 'CASE') {
          p++; const subj = expr(); const arms = [];
          while (isKw('WHEN')) { p++; const w = expr(); need('THEN'); arms.push([w, expr()]); }
          let els = null; if (isKw('ELSE')) { p++; els = expr(); }
          need('END'); return { k: 'case', subj, arms, els };
        }
        E(`Unexpected ${t.v}.`);
      }
      if (t.t === 'op' && t.v === '(') { p++; const e = expr(); eat(')'); return e; }
      if (t.t === 'op' && t.v === '{') {
        p++; let kind = null, dims = [];
        if (isKw('FIXED') || isKw('INCLUDE') || isKw('EXCLUDE')) {
          kind = T[p++].v;
          if (!isOp(':')) { do { if (T[p].t !== 'fld') E('List the dimensions in brackets, like {FIXED [Region] : SUM([Sales])}.'); dims.push(T[p++].v); } while (isOp(',') && ++p); }
          eat(':');
        }
        const e = expr(); eat('}'); return { k: 'lod', kind: kind || 'FIXED', dims, e };
      }
      if (t.t === 'id') {
        p++; if (!isOp('(')) E(`"${t.v}" isn't a field. Put field names in square brackets, like [Sales].`);
        p++; const args = []; if (!isOp(')')) { do { args.push(expr()); } while (isOp(',') && ++p); } eat(')');
        return { k: 'fn', name: t.v, args };
      }
      if (t.t === 'eof') E('The calculation ended early.');
      E(`Unexpected "${src.slice(t.at, t.at + 10)}".`);
    }
    const e = expr(); if (T[p].t !== 'eof') E(`Unexpected "${src.slice(T[p].at, T[p].at + 12)}". Is an operator or END missing?`); return e;
  }

  const AGGS = new Set(['SUM', 'AVG', 'MIN', 'MAX', 'COUNT', 'COUNTD', 'MEDIAN', 'ATTR']);
  const TCS = new Set(['RUNNING_SUM', 'RUNNING_AVG', 'WINDOW_SUM', 'WINDOW_AVG', 'WINDOW_MAX', 'WINDOW_MIN', 'RANK', 'RANK_DENSE', 'INDEX', 'FIRST', 'LAST', 'LOOKUP', 'TOTAL', 'SIZE']);
  /* what kind of calculation is this: row-level, aggregate, or table calculation */
  function kindOf(n, ds, inAgg) {
    let k = 'row';
    const up = x => { const r = { row: 0, agg: 1, tc: 2 }; if (r[x] > r[k]) k = x; };
    const walk = (n, agg) => {
      if (!n || typeof n !== 'object') return;
      if (n.k === 'fn') {
        if (TCS.has(n.name)) { up('tc'); n.args.forEach(a => walk(a, false)); return; }
        if (AGGS.has(n.name)) { if (agg) E(`${n.name} is inside another aggregation. Aggregations can't be nested (use an LOD expression instead).`); up('agg'); n.args.forEach(a => walk(a, true)); return; }
      }
      if (n.k === 'lod') { if (n.kind !== 'FIXED') up('agg'); return; }
      if (n.k === 'fld') { const f = ds.field(n.name); if (f.calc) { const fk = f.kind; if (fk === 'agg' || fk === 'tc') { if (agg && fk === 'agg') E(`[${f.name}] is already aggregated, so it can't go inside another aggregation.`); up(fk); } } return; }
      ['l', 'r', 'e', 'subj', 'els'].forEach(x => walk(n[x], agg)); (n.args || []).forEach(a => walk(a, agg)); (n.items || []).forEach(a => walk(a, agg));
      (n.arms || []).forEach(([a, b]) => { walk(a, agg); walk(b, agg); });
    };
    walk(n, inAgg);
    /* Tableau refuses to mix aggregate and row-level values in one expression */
    const lvl = n => {
      if (!n || typeof n !== 'object') return 'c';
      if (n.k === 'lit') return 'c';
      if (n.k === 'fld') { const f = ds.field(n.name); if (f.param) return 'c'; return f.calc && f.kind !== 'row' ? 'a' : 'r'; }
      if (n.k === 'lod') return n.kind === 'FIXED' ? 'r' : 'a';
      if (n.k === 'fn' && (AGGS.has(n.name) || TCS.has(n.name))) return 'a';
      const parts = [];
      ['l', 'r', 'e', 'subj', 'els'].forEach(x => n[x] && parts.push(lvl(n[x])));
      (n.args || []).forEach(a => parts.push(lvl(a))); (n.items || []).forEach(a => parts.push(lvl(a)));
      (n.arms || []).forEach(([a, b]) => { parts.push(lvl(a)); parts.push(lvl(b)); });
      if (parts.includes('a') && parts.includes('r')) E('Cannot mix aggregate and non-aggregate arguments. Either aggregate every field, like SUM([Profit]) / SUM([Sales]), or none of them.');
      return parts.includes('a') ? 'a' : parts.includes('r') ? 'r' : 'c';
    };
    lvl(n);
    return k;
  }

  /* ---------- data source ---------- */
  class DataSource {
    constructor(def) {
      this.fields = []; this.byName = new Map(); this.params = new Map(); this.sets = new Map(); this.groups = new Map();
      def.fields.forEach(f => this.addRaw(f));
      this.rows = def.rows.map(r => { const o = {}; def.fields.forEach((f, j) => { let v = r[j]; if (f.type === 'date' && typeof v === 'string') { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); v = new D(toDay(+m[1], +m[2], +m[3])); } o[f.name] = v; }); return o; });
    }
    addRaw(f) { const x = { name: f.name, role: f.role, type: f.type, fmt: f.fmt }; this.fields.push(x); this.byName.set(f.name.toLowerCase(), x); }
    field(n) { const f = this.byName.get(String(n).toLowerCase()); if (!f) { if (this.params.has(String(n).toLowerCase())) return { name: n, param: true, role: 'param' }; E(`There's no field called [${n}].`); } return f; }
    addCalc(name, src, fmtHint) {
      const ast = parse(src);
      const tmp = { name, calc: ast, src, kind: 'row', role: 'dim', type: 'str', fmt: fmtHint };
      const old = this.byName.get(name.toLowerCase()); if (old && !old.calc) E(`A field called [${name}] already exists in the data.`);
      this.byName.set(name.toLowerCase(), tmp);
      try {
        const deps = new Set(); const chk = n => { if (!n || typeof n !== 'object') return; if (n.k === 'fld') { if (n.name.toLowerCase() === name.toLowerCase()) E(`[${name}] refers to itself.`); deps.add(n.name); this.field(n.name); } Object.values(n).forEach(v => Array.isArray(v) ? v.forEach(x => Array.isArray(x) ? x.forEach(chk) : chk(x)) : chk(v)); };
        chk(ast);
        tmp.kind = kindOf(ast, this, false);
        if (tmp.kind === 'row' && ast.k === 'lod' && ast.kind !== 'FIXED') tmp.kind = 'agg';
        /* role and type from a sample evaluation */
        const ev = new Ev(this, {});
        if (tmp.kind === 'row') {
          const vals = this.rows.slice(0, 40).map(r => ev.row(ast, r));
          const s = vals.find(v => !isNull(v));
          tmp.type = isD(s) ? 'date' : typeof s === 'number' ? 'num' : typeof s === 'boolean' ? 'bool' : 'str';
          tmp.role = tmp.type === 'num' && !(ast.k === 'lod') ? 'mea' : (ast.k === 'lod' && tmp.type === 'num' ? 'mea' : 'dim');
        } else { tmp.role = 'mea'; tmp.type = 'num'; }
      } catch (e) { if (old) this.byName.set(name.toLowerCase(), old); else this.byName.delete(name.toLowerCase()); throw e; }
      if (old) this.fields[this.fields.indexOf(old)] = tmp; else this.fields.push(tmp);
      this._lod = null; return tmp;
    }
    removeCalc(name) { const f = this.byName.get(name.toLowerCase()); if (f && f.calc) { this.fields.splice(this.fields.indexOf(f), 1); this.byName.delete(name.toLowerCase()); } }
    addParam(name, value, opts = {}) { this.params.set(name.toLowerCase(), { name, value, ...opts }); }
    addSet(name, field, members) { const f = this.field(field); this.sets.set(name.toLowerCase(), { name, field: f.name, members: new Set(members.map(key)) }); const x = { name, role: 'dim', type: 'str', set: true }; this.fields.push(x); this.byName.set(name.toLowerCase(), x); }
    addGroup(name, field, map) { const f = this.field(field); const m = new Map(); for (const [g, ms] of Object.entries(map)) ms.forEach(x => m.set(key(x), g)); const x = { name, role: 'dim', type: 'str', group: { field: f.name, map: m } }; this.fields.push(x); this.byName.set(name.toLowerCase(), x); }
  }

  /* ---------- evaluator ---------- */
  class Ev {
    constructor(ds, ctx) { this.ds = ds; this.ctx = ctx; /* ctx: { rowsC (after context filters), rowsD (after dim filters), viewDims } */ }
    val(row, name) {
      const f = this.ds.field(name);
      if (f.param) return this.ds.params.get(String(name).toLowerCase()).value;
      if (f.set) { const s = this.ds.sets.get(f.name.toLowerCase()); return s.members.has(key(this.val(row, s.field))) ? 'In' : 'Out'; }
      if (f.group) { const v = this.val(row, f.group.field); return f.group.map.get(key(v)) || fmt(v); }
      if (!f.calc) return row[f.name];
      if (f.kind !== 'row') E(`[${f.name}] is an aggregate calculation, so it can't be used row by row here.`);
      return this.row(f.calc, row);
    }
    num(v) { if (isNull(v)) return null; if (typeof v === 'number') return v; if (isD(v)) return v.n; if (typeof v === 'boolean') return v ? 1 : 0; const x = Number(v); if (isNaN(x)) E(`"${v}" is text and can't be used as a number. Use FLOAT() or INT() to convert.`); return x; }
    cmp(a, b) { if (typeof a === 'string' || typeof b === 'string') { if (typeof a !== typeof b) E('Can\'t compare text with a number. Check the types in the comparison.'); return a < b ? -1 : a > b ? 1 : 0; } return +a - +b; }
    eq(a, b) { if (isNull(a) || isNull(b)) return null; if (typeof a === 'string' && typeof b === 'string') return a === b; return this.cmp(a, b) === 0; }
    truthy(v) { return v === true; }
    /* row-level evaluation */
    row(n, r) {
      switch (n.k) {
        case 'lit': return n.v;
        case 'fld': return this.val(r, n.name);
        case 'neg': { const v = this.row(n.e, r); return isNull(v) ? null : -this.num(v); }
        case 'not': { const v = this.row(n.e, r); return isNull(v) ? null : !v; }
        case 'bin': return this.bin(n.op, () => this.row(n.l, r), () => this.row(n.r, r));
        case 'in': { const v = this.row(n.l, r); return n.items.some(x => this.eq(v, this.row(x, r))); }
        case 'if': { for (const [c, t] of n.arms) if (this.truthy(this.row(c, r))) return this.row(t, r); return n.els ? this.row(n.els, r) : null; }
        case 'case': { const s = this.row(n.subj, r); for (const [w, t] of n.arms) if (this.eq(s, this.row(w, r))) return this.row(t, r); return n.els ? this.row(n.els, r) : null; }
        case 'lod': return this.lodRow(n, r);
        case 'fn': if (AGGS.has(n.name)) E(`${n.name}() is an aggregation; it needs a view or an aggregate calculation, not a row-level one.`); if (TCS.has(n.name)) E(`${n.name}() is a table calculation and needs a view.`); return this.fn(n, x => this.row(x, r));
      }
    }
    bin(op, A, B) {
      if (op === 'AND') { const a = A(); if (a === false) return false; const b = B(); return isNull(a) || isNull(b) ? null : a && b; }
      if (op === 'OR') { const a = A(); if (a === true) return true; const b = B(); return isNull(a) || isNull(b) ? null : a || b; }
      const a = A(), b = B();
      if (isNull(a) || isNull(b)) return null;
      switch (op) {
        case '=': return this.eq(a, b); case '<>': return !this.eq(a, b);
        case '<': return this.cmp(a, b) < 0; case '>': return this.cmp(a, b) > 0; case '<=': return this.cmp(a, b) <= 0; case '>=': return this.cmp(a, b) >= 0;
        case '+': if (typeof a === 'string' && typeof b === 'string') return a + b; if (typeof a === 'string' || typeof b === 'string') E('Can\'t add text and a number. Use STR() to turn the number into text.'); return isD(a) ? new D(a.n + this.num(b)) : this.num(a) + this.num(b);
        case '-': if (isD(a) && isD(b)) return a.n - b.n; return isD(a) ? new D(a.n - this.num(b)) : this.num(a) - this.num(b);
        case '*': return this.num(a) * this.num(b);
        case '/': { const y = this.num(b); return y === 0 ? null : this.num(a) / y; }
        case '%': return this.num(a) % this.num(b);
        case '^': return Math.pow(this.num(a), this.num(b));
      }
    }
    fn(n, E1) {
      const A = n.args, v = i => A[i] === undefined ? undefined : E1(A[i]), F = n.name;
      const dpart = (p, d) => { if (isNull(d)) return null; const q = parts(this.num(d)); switch (String(p).toLowerCase()) { case 'year': return q.y; case 'quarter': return Math.ceil(q.m / 3); case 'month': return q.m; case 'day': return q.d; case 'weekday': return q.w + 1; } E(`Unknown date part '${p}'. Use 'year', 'quarter', 'month' or 'day'.`); };
      switch (F) {
        case 'ZN': { const x = v(0); return isNull(x) ? 0 : x; }
        case 'IFNULL': { const x = v(0); return isNull(x) ? v(1) : x; }
        case 'ISNULL': return isNull(v(0));
        case 'IIF': { const c = v(0); return c === true ? v(1) : c === false ? v(2) : (A[3] ? v(3) : null); }
        case 'ABS': { const x = v(0); return isNull(x) ? null : Math.abs(this.num(x)); }
        case 'ROUND': { const x = v(0); if (isNull(x)) return null; const f = Math.pow(10, A[1] ? this.num(v(1)) : 0); return Math.round(this.num(x) * f) / f; }
        case 'INT': { const x = v(0); return isNull(x) ? null : Math.trunc(this.num(x)); }
        case 'FLOAT': { const x = v(0); return isNull(x) ? null : this.num(x); }
        case 'STR': { const x = v(0); return isNull(x) ? null : fmt(x); }
        case 'SQRT': return Math.sqrt(this.num(v(0)));
        case 'LEN': { const x = v(0); return isNull(x) ? null : String(x).length; }
        case 'LEFT': { const x = v(0); return isNull(x) ? null : String(x).slice(0, this.num(v(1))); }
        case 'RIGHT': { const x = v(0); if (isNull(x)) return null; const s = String(x); return s.slice(Math.max(0, s.length - this.num(v(1)))); }
        case 'MID': { const x = v(0); if (isNull(x)) return null; const s = this.num(v(1)) - 1; return A[2] ? String(x).substr(s, this.num(v(2))) : String(x).slice(s); }
        case 'UPPER': { const x = v(0); return isNull(x) ? null : String(x).toUpperCase(); }
        case 'LOWER': { const x = v(0); return isNull(x) ? null : String(x).toLowerCase(); }
        case 'TRIM': { const x = v(0); return isNull(x) ? null : String(x).trim(); }
        case 'CONTAINS': { const x = v(0); return isNull(x) ? null : String(x).includes(String(v(1))); }
        case 'STARTSWITH': { const x = v(0); return isNull(x) ? null : String(x).startsWith(String(v(1))); }
        case 'REPLACE': { const x = v(0); return isNull(x) ? null : String(x).split(String(v(1))).join(String(v(2))); }
        case 'SPLIT': { const x = v(0); if (isNull(x)) return null; const ps = String(x).split(String(v(1))); const k = this.num(v(2)); return (k > 0 ? ps[k - 1] : ps[ps.length + k]) || ''; }
        case 'YEAR': return dpart('year', v(0)); case 'MONTH': return dpart('month', v(0)); case 'DAY': return dpart('day', v(0)); case 'QUARTER': return dpart('quarter', v(0));
        case 'DATEPART': return dpart(v(0), v(1));
        case 'DATENAME': { const p = String(v(0)).toLowerCase(), d = v(1); if (isNull(d)) return null; const q = parts(this.num(d)); return p === 'month' ? MON[q.m - 1] : String(dpart(p, d)); }
        case 'DATETRUNC': { const p = String(v(0)).toLowerCase(), d = v(1); if (isNull(d)) return null; const q = parts(this.num(d)); if (p === 'year') return new D(toDay(q.y, 1, 1)); if (p === 'quarter') return new D(toDay(q.y, (Math.ceil(q.m / 3) - 1) * 3 + 1, 1)); if (p === 'month') return new D(toDay(q.y, q.m, 1)); if (p === 'day') return new D(this.num(d)); E(`Unknown date part '${p}'.`); }
        case 'DATEDIFF': { const p = String(v(0)).toLowerCase(), a = v(1), b = v(2); if (isNull(a) || isNull(b)) return null; const x = parts(this.num(a)), y = parts(this.num(b)); if (p === 'day') return this.num(b) - this.num(a); if (p === 'month') return (y.y - x.y) * 12 + y.m - x.m; if (p === 'year') return y.y - x.y; if (p === 'quarter') return (y.y - x.y) * 4 + Math.ceil(y.m / 3) - Math.ceil(x.m / 3); E(`Unknown date part '${p}'.`); }
        case 'DATEADD': { const p = String(v(0)).toLowerCase(), k = this.num(v(1)), d = v(2); if (isNull(d)) return null; if (p === 'day') return new D(this.num(d) + k); const q = parts(this.num(d)); const mm = p === 'year' ? 12 * k : p === 'quarter' ? 3 * k : k; let m0 = q.m - 1 + mm; const yy = q.y + Math.floor(m0 / 12); m0 = ((m0 % 12) + 12) % 12; const last = new Date(Date.UTC(yy, m0 + 1, 0)).getUTCDate(); return new D(toDay(yy, m0 + 1, Math.min(q.d, last))); }
        case 'MAKEDATE': return new D(toDay(this.num(v(0)), this.num(v(1)), this.num(v(2))));
        case 'TODAY': return new D(toDay(2025, 12, 31));
      }
      E(`Tableau doesn't have a function called ${F} (or this course doesn't cover it).`);
    }
    /* aggregate evaluation over a group of rows */
    agg(n, rows, gctx) {
      switch (n.k) {
        case 'lit': return n.v;
        case 'fld': {
          const f = this.ds.field(n.name);
          if (f.param) return this.ds.params.get(n.name.toLowerCase()).value;
          if (f.calc && f.kind === 'agg') return this.agg(f.calc, rows, gctx);
          if (f.calc && f.kind === 'tc') E(`[${f.name}] is a table calculation; use it on its own in the view.`);
          /* a dimension in the view is constant within the group */
          const vals = new Set(rows.map(r => key(this.val(r, f.name))));
          if (vals.size <= 1 && rows.length) return this.val(rows[0], f.name);
          E(`Cannot mix aggregate and non-aggregate arguments: [${f.name}] isn't aggregated. Wrap it in SUM(), AVG(), etc., or add it to the view.`);
        }
        case 'neg': { const v = this.agg(n.e, rows, gctx); return isNull(v) ? null : -this.num(v); }
        case 'not': { const v = this.agg(n.e, rows, gctx); return isNull(v) ? null : !v; }
        case 'bin': return this.bin(n.op, () => this.agg(n.l, rows, gctx), () => this.agg(n.r, rows, gctx));
        case 'in': { const v = this.agg(n.l, rows, gctx); return n.items.some(x => this.eq(v, this.agg(x, rows, gctx))); }
        case 'if': { for (const [c, t] of n.arms) if (this.truthy(this.agg(c, rows, gctx))) return this.agg(t, rows, gctx); return n.els ? this.agg(n.els, rows, gctx) : null; }
        case 'case': { const s = this.agg(n.subj, rows, gctx); for (const [w, t] of n.arms) if (this.eq(s, this.agg(w, rows, gctx))) return this.agg(t, rows, gctx); return n.els ? this.agg(n.els, rows, gctx) : null; }
        case 'lod': { if (n.kind === 'FIXED') return this.aggregate('SUM', rows.map(r => this.lodRow(n, r))); E('Wrap an INCLUDE or EXCLUDE expression in an aggregation, like AVG({INCLUDE [Customer] : SUM([Sales])}).'); }
        case 'fn': {
          if (AGGS.has(n.name)) {
            if (!n.args.length) E(`${n.name} needs an argument, like ${n.name}([Sales]).`);
            let a = n.args[0];
            if (a.k === 'fld') { const f = this.ds.field(a.name); if (f.calc && f.calc.k === 'lod') a = f.calc; }
            if (a.k === 'lod') {
              /* LOD results live at their own level of detail: aggregate one value per LOD combination in this mark */
              const seen = new Map();
              for (const r of rows) { const [k, v] = this.lodKeyVal(a, r); if (!seen.has(k)) seen.set(k, v); }
              return this.aggregate(n.name, [...seen.values()]);
            }
            return this.aggregate(n.name, rows.map(r => this.row(a, r)));
          }
          if (TCS.has(n.name)) E(`${n.name} is a table calculation; it can't be used inside another calculation here.`);
          return this.fn(n, x => this.agg(x, rows, gctx));
        }
      }
    }
    aggregate(F, vals) {
      const ok = vals.filter(v => !isNull(v));
      switch (F) {
        case 'SUM': return ok.length ? ok.reduce((s, v) => s + this.num(v), 0) : null;
        case 'AVG': return ok.length ? ok.reduce((s, v) => s + this.num(v), 0) / ok.length : null;
        case 'MIN': return ok.length ? ok.reduce((m, v) => this.cmp(v, m) < 0 ? v : m) : null;
        case 'MAX': return ok.length ? ok.reduce((m, v) => this.cmp(v, m) > 0 ? v : m) : null;
        case 'COUNT': return ok.length;
        case 'COUNTD': return new Set(ok.map(key)).size;
        case 'MEDIAN': { if (!ok.length) return null; const s = ok.map(x => this.num(x)).sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }
        case 'ATTR': { const k = new Set(ok.map(key)); return k.size === 1 ? ok[0] : (k.size ? '*' : null); }
      }
    }
    /* FIXED LOD: computed over rows after context filters, independent of the view */
    lodRow(n, r) {
      if (n.kind !== 'FIXED') E('INCLUDE and EXCLUDE expressions are measures: wrap them in an aggregation in the view.');
      const cache = this.ctx.lodCache || (this.ctx.lodCache = new Map());
      const ck = JSON.stringify(n);
      let m = cache.get(ck);
      if (!m) {
        m = new Map(); const groups = new Map();
        for (const x of (this.ctx.rowsC || this.ds.rows)) { const k = n.dims.map(d => key(this.val(x, d))).join('|'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
        for (const [k, rs] of groups) m.set(k, this.agg(n.e, rs, {}));
        cache.set(ck, m);
      }
      return m.get(n.dims.map(d => key(this.val(r, d))).join('|'));
    }
    lodKeyVal(n, r) {
      if (n.kind === 'FIXED') return [n.dims.map(d => key(this.val(r, d))).join('|'), this.lodRow(n, r)];
      const view = (this.ctx.viewDims || []);
      const dims = n.kind === 'INCLUDE' ? [...new Set([...view, ...n.dims])] : view.filter(d => !n.dims.some(x => x.toLowerCase() === d.split('@')[0].toLowerCase()));
      return [dims.map(d => key(this.dimVal(r, d))).join('|'), this.lodVal(n, r)];
    }
    /* INCLUDE / EXCLUDE: computed after dimension filters, relative to the view's dimensions */
    lodVal(n, r, gctx) {
      const view = (this.ctx.viewDims || []);
      const dims = n.kind === 'INCLUDE' ? [...new Set([...view, ...n.dims])] : view.filter(d => !n.dims.some(x => x.toLowerCase() === d.split('@')[0].toLowerCase()));
      const cache = this.ctx.ieCache || (this.ctx.ieCache = new Map());
      const ck = JSON.stringify([n, dims]);
      let m = cache.get(ck);
      if (!m) {
        m = new Map(); const groups = new Map();
        for (const x of this.ctx.rowsD) { const k = dims.map(d => key(this.dimVal(x, d))).join('|'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
        for (const [k, rs] of groups) m.set(k, this.agg(n.e, rs, {}));
        cache.set(ck, m);
      }
      return m.get(dims.map(d => key(this.dimVal(r, d))).join('|'));
    }
    dimVal(r, spec) { const [f, dp] = String(spec).split('@'); const v = this.val(r, f); return dp ? datePiece(v, dp) : v; }
  }
  function datePiece(v, dp) {
    if (isNull(v)) return null; const q = parts(+v);
    switch (dp) {
      case 'YEAR': return q.y; case 'QUARTER': return 'Q' + Math.ceil(q.m / 3); case 'MONTH': return MON[q.m - 1];
      case 'TYEAR': return new D(toDay(q.y, 1, 1)); case 'TQUARTER': return new D(toDay(q.y, (Math.ceil(q.m / 3) - 1) * 3 + 1, 1)); case 'TMONTH': return new D(toDay(q.y, q.m, 1));
    }
    return v;
  }
  const DP_LABEL = { YEAR: 'YEAR', QUARTER: 'QUARTER', MONTH: 'MONTH', TYEAR: 'YEAR', TQUARTER: 'QUARTER', TMONTH: 'MONTH' };
  const sortKeyOf = (v, dp) => dp === 'MONTH' ? MON.indexOf(v) : dp === 'QUARTER' ? v : v;

  /* ---------- running a view ---------- */
  /* spec: { cols:[pill], rows:[pill], color, size, label, detail:[pill], filters:[{f, values?, min?, max?, top?, by?, ctx?, measure?}], mark, sort:{by:'value'|'name', dir} }
     pill: { f, agg?, dp?, tc?:{type:'RT'|'PCT'|'RANK'|'DIFF', by?} } */
  function pillIsMeasure(ds, p) { const f = ds.field(p.f); return f.role === 'mea' && !p.dim; }
  function pillLabel(ds, p) {
    const f = ds.field(p.f);
    if (pillIsMeasure(ds, p)) { if (f.calc && f.kind !== 'row') return f.name + (p.tc ? ' △' : ''); return `${p.agg || 'SUM'}(${f.name})` + (p.tc ? ' △' : ''); }
    return p.dp ? `${DP_LABEL[p.dp]}(${f.name})` : f.name;
  }
  const isCont = (ds, p) => pillIsMeasure(ds, p) ? !p.disc : !!(p.dp && p.dp[0] === 'T');
  function run(ds, spec) {
    const ctx = {};
    const ev = new Ev(ds, ctx);
    const filters = spec.filters || [];
    const fval = (r, fl) => fl.dp ? datePiece(ev.val(r, fl.f), fl.dp) : ev.val(r, fl.f);
    const dimPass = fl => r => { const v = fval(r, fl); if (fl.values) return fl.values.some(x => key(x) === key(v)) !== !!fl.exclude; if (fl.min !== undefined || fl.max !== undefined) { if (isNull(v)) return false; return (fl.min === undefined || +v >= fl.min) && (fl.max === undefined || +v <= fl.max); } return true; };
    /* 1. context filters */
    let rows = ds.rows;
    for (const fl of filters.filter(x => x.ctx)) { if (fl.top) rows = topFilter(rows, fl); else rows = rows.filter(dimPass(fl)); }
    ctx.rowsC = rows;
    /* 2. FIXED LODs happen lazily against rowsC. 3. dimension filters (incl. top N) */
    const dimFs = filters.filter(x => !x.ctx && !x.measure && !x.tcf);
    let rowsD = rows;
    for (const fl of dimFs.filter(x => !x.top)) rowsD = rowsD.filter(dimPass(fl));
    for (const fl of dimFs.filter(x => x.top)) { const keep = new Set(topFilter(rows, fl, true)); rowsD = rowsD.filter(r => keep.has(key(fval(r, fl)))); }
    ctx.rowsD = rowsD;
    function topFilter(rs, fl, membersOnly) {
      const g = new Map(); for (const r of rs) { const k = key(fval(r, fl)); if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
      const by = parse(fl.by);
      const ranked = [...g.entries()].map(([k, grp]) => [k, ev.num(ev.agg(by, grp, {})) || 0]).sort((a, b) => fl.bottom ? a[1] - b[1] : b[1] - a[1]);
      const n = typeof fl.top === 'string' ? ds.params.get(fl.top.toLowerCase()).value : Math.abs(fl.top);
      const keep = new Set(ranked.slice(0, n).map(x => x[0]));
      return membersOnly ? [...keep] : rs.filter(r => keep.has(key(fval(r, fl))));
    }
    /* 4. view level of detail */
    const all = [...(spec.cols || []).map(p => ['cols', p]), ...(spec.rows || []).map(p => ['rows', p]), ...['color', 'size', 'label'].filter(s => spec[s]).map(s => [s, spec[s]]), ...(spec.detail || []).map(p => ['detail', p])];
    const dims = all.filter(([, p]) => !pillIsMeasure(ds, p)).map(([s, p]) => ({ s, p, id: p.f + (p.dp ? '@' + p.dp : '') }));
    const meas = all.filter(([, p]) => pillIsMeasure(ds, p)).map(([s, p]) => ({ s, p }));
    const dimIds = [...new Set(dims.map(d => d.id))];
    ctx.viewDims = dimIds;
    const groups = new Map();
    for (const r of rowsD) { const vals = dimIds.map(id => ev.dimVal(r, id)); const k = vals.map(key).join('|'); if (!groups.has(k)) groups.set(k, { vals, rows: [] }); groups.get(k).rows.push(r); }
    const measAst = m => { const f = ds.field(m.p.f); if (f.calc && f.kind !== 'row') return f.calc; return { k: 'fn', name: m.p.agg || 'SUM', args: [{ k: 'fld', name: f.name }] }; };
    let marks = [...groups.values()].map(g => ({ dims: g.vals, n: g.rows.length, vals: meas.map(m => { const a = measAst(m); return ds.field(m.p.f).kind === 'tc' ? null : ev.agg(a, g.rows, {}); }) }));
    /* 5. measure filters */
    for (const fl of filters.filter(x => x.measure)) {
      const a = parse(fl.measure);
      const keepK = new Set([...groups.entries()].filter(([, g]) => { const v = ev.agg(a, g.rows, {}); return !isNull(v) && (fl.min === undefined || v >= fl.min) && (fl.max === undefined || v <= fl.max); }).map(([k]) => k));
      marks = marks.filter(m => keepK.has(m.dims.map(key).join('|')));
    }
    /* order marks: by dimension order (dates chronological, months in calendar order) */
    const order = (a, b) => { for (let j = 0; j < dimIds.length; j++) { const dp = dimIds[j].split('@')[1]; const x = sortKeyOf(a.dims[j], dp), y = sortKeyOf(b.dims[j], dp); if (key(x) !== key(y)) { if (isNull(x)) return 1; if (isNull(y)) return -1; return typeof x === 'string' && typeof y === 'string' ? x.localeCompare(y) : +x - +y; } } return 0; };
    marks.sort(order);
    /* 6. table calculations: quick table calcs on pills and calculated table-calc fields */
    meas.forEach((m, j) => {
      const f = ds.field(m.p.f);
      if (f.kind === 'tc') applyTC(marks, j, null, f.calc, m.p.tcBy, dimIds, ev, groups);
      else if (m.p.tc) applyTC(marks, j, m.p.tc, null, m.p.tc.by, dimIds, ev, groups);
    });
    /* 7. table calc filters hide marks without changing the calculation */
    for (const fl of filters.filter(x => x.tcf)) { const j = meas.findIndex(m => m.p.f === fl.tcf); if (j >= 0) marks = marks.filter(mk => { const v = mk.vals[j]; return !isNull(v) && (fl.min === undefined || v >= fl.min) && (fl.max === undefined || v <= fl.max); }); }
    /* 8. sort */
    if (spec.sort && spec.sort.dir && meas.length) { const j = 0; const sgn = spec.sort.dir === 'asc' ? 1 : -1; const lastDim = dimIds.length - 1; marks.sort((a, b) => { for (let i = 0; i < lastDim; i++) { if (key(a.dims[i]) !== key(b.dims[i])) return order({ dims: a.dims.slice(0, i + 1) }, { dims: b.dims.slice(0, i + 1) }); } return sgn * ((a.vals[j] ?? -Infinity) - (b.vals[j] ?? -Infinity)); }); }
    return { dims, meas, dimIds, marks, rowsUsed: rowsD.length, rowsCtx: rows.length, rowsAll: ds.rows.length };
  }
  function applyTC(marks, j, tc, ast, by, dimIds, ev, groups) {
    /* addressing: along `by` (a dimension id) or the whole table; partition by the remaining dimensions */
    const ai = by ? dimIds.indexOf(by) : -1;
    const part = new Map();
    marks.forEach(m => { const pk = ai < 0 ? '' : m.dims.filter((_, i) => i !== ai).map(key).join('|'); if (!part.has(pk)) part.set(pk, []); part.get(pk).push(m); });
    for (const ms of part.values()) {
      if (tc) {
        const base = ms.map(m => m.vals[j]);
        const tot = base.reduce((s, v) => s + (v || 0), 0);
        let run = 0;
        ms.forEach((m, i) => {
          const v = base[i];
          if (tc.type === 'RT') { run += v || 0; m.vals[j] = run; }
          else if (tc.type === 'PCT') m.vals[j] = tot ? (v || 0) / tot : null;
          else if (tc.type === 'RANK') m.vals[j] = base.filter(x => (x ?? -Infinity) > (v ?? -Infinity)).length + 1;
          else if (tc.type === 'DIFF') m.vals[j] = i === 0 ? null : (v ?? 0) - (base[i - 1] ?? 0);
        });
      } else {
        /* evaluate the table-calc expression: inner aggregates per mark, then the window function */
        const inner = n => { const g = groups.get(n.dims.map(key).join('|')); return g ? g.rows : []; };
        const evalTC = (n, i) => {
          if (n.k === 'fn' && TCS.has(n.name)) {
            const arg = k => n.args[k], at = (k, idx) => ev.agg(arg(k), inner(ms[idx]), {});
            const series = () => ms.map((_, x) => ev.num(at(0, x)));
            switch (n.name) {
              case 'RUNNING_SUM': { let s = 0; for (let x = 0; x <= i; x++) s += series()[x] || 0; return s; }
              case 'RUNNING_AVG': { const s = series().slice(0, i + 1).filter(v => v !== null); return s.reduce((a, b) => a + b, 0) / (s.length || 1); }
              case 'WINDOW_SUM': case 'TOTAL': return series().reduce((a, b) => a + (b || 0), 0);
              case 'WINDOW_AVG': { const s = series().filter(v => v !== null); return s.reduce((a, b) => a + b, 0) / (s.length || 1); }
              case 'WINDOW_MAX': return Math.max(...series().filter(v => v !== null));
              case 'WINDOW_MIN': return Math.min(...series().filter(v => v !== null));
              case 'RANK': case 'RANK_DENSE': { const s = series(); const me = s[i]; const asc = n.args[1] && String(ev.row(n.args[1], {})).toLowerCase() === 'asc'; if (n.name === 'RANK_DENSE') { const u = [...new Set(s)].sort((a, b) => asc ? a - b : b - a); return u.indexOf(me) + 1; } return s.filter(x => asc ? x < me : x > me).length + 1; }
              case 'INDEX': return i + 1; case 'FIRST': return -i; case 'LAST': return ms.length - 1 - i; case 'SIZE': return ms.length;
              case 'LOOKUP': { const off = n.args[1] ? ev.num(ev.row(n.args[1], {})) : 0; const t = i + off; return t < 0 || t >= ms.length ? null : at(0, t); }
            }
          }
          if (n.k === 'bin') return ev.bin(n.op, () => evalTC(n.l, i), () => evalTC(n.r, i));
          if (n.k === 'neg') { const v = evalTC(n.e, i); return v === null ? null : -v; }
          if (n.k === 'lit') return n.v;
          if (n.k === 'fn' && !AGGS.has(n.name)) return ev.fn(n, x => evalTC(x, i));
          if (n.k === 'if') { for (const [c, t] of n.arms) if (evalTC(c, i) === true) return evalTC(t, i); return n.els ? evalTC(n.els, i) : null; }
          return ev.agg(n, inner(ms[i]), {});
        };
        const vals = ms.map((_, i) => evalTC(ast, i));
        ms.forEach((m, i) => { m.vals[j] = vals[i]; });
      }
    }
  }

  const API = { fmtDim, parse, DataSource, Ev, run, fmt, key, D, isD, isNull, toDay, parts, pillLabel, pillIsMeasure, isCont, datePiece, TErr, MON, isoDay };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TAB = API;
})(this);
