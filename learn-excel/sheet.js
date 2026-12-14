/* Learn Excel: a spreadsheet engine for teaching. Formulas follow Microsoft Excel's
   documented behaviour for the functions the course covers: references (relative,
   absolute, mixed), ranges, operators, dynamic arrays with spilling, and errors. */
(function (root) {
  /* ---------- values ---------- */
  class XErr { constructor(code, why) { this.code = code; this.why = why || ''; } toString() { return this.code; } }
  const ERR = (c, why) => new XErr(c, why);
  const isErr = v => v instanceof XErr;
  class Arr { constructor(rows) { this.rows = rows; } get h() { return this.rows.length; } get w() { return this.rows[0] ? this.rows[0].length : 0; } }
  const isArr = v => v instanceof Arr;
  class Lam { constructor(params, body, env) { this.params = params; this.body = body; this.env = env; } }

  /* ---------- addresses ---------- */
  const colNum = s => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
  const colName = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const parseAddr = a => { const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(a); return m ? { c: colNum(m[1]), r: +m[2] } : null; };
  const addr = (c, r) => colName(c) + r;

  /* ---------- dates (1900 date system) ---------- */
  const EPOCH = Date.UTC(1899, 11, 30);
  const serial = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 864e5);
  const fromSerial = n => { const d = new Date(EPOCH + Math.floor(n) * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() }; };
  const todaySerial = () => { const t = new Date(); return serial(t.getFullYear(), t.getMonth() + 1, t.getDate()); };

  /* ---------- number formats (subset of Excel format codes) ---------- */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function formatNum(v, fmt) {
    if (typeof v !== 'number') return v == null ? '' : String(v);
    if (!fmt || fmt === 'General') {
      if (Number.isInteger(v)) return String(v);
      const s = String(+v.toPrecision(10)); return s;
    }
    const sections = fmt.split(';');
    let f = sections[0];
    if (v < 0 && sections[1] != null) { f = sections[1]; v = -v; }
    // literal text in quotes or after backslash
    const lit = []; f = f.replace(/"([^"]*)"|\\(.)/g, (m, a, b) => { lit.push(a != null ? a : b); return `\u0001${lit.length - 1}\u0001`; });
    const unlit = s => s.replace(/\u0001(\d+)\u0001/g, (m, i) => lit[+i]);
    if (/[dy]|m{3,}/i.test(f.replace(/\u0001\d+\u0001/g, '')) || /^m{1,2}([^a-z]|$)/i.test(f)) {
      const D = fromSerial(v);
      const out = f.replace(/yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d/gi, t => {
        switch (t.toLowerCase()) {
          case 'yyyy': return String(D.y); case 'yy': return String(D.y).slice(-2);
          case 'mmmm': return MONTHS[D.m - 1]; case 'mmm': return MONTHS[D.m - 1].slice(0, 3);
          case 'mm': return String(D.m).padStart(2, '0'); case 'm': return String(D.m);
          case 'dddd': return DAYS[D.dow]; case 'ddd': return DAYS[D.dow].slice(0, 3);
          case 'dd': return String(D.d).padStart(2, '0'); default: return String(D.d);
        }
      });
      return unlit(out);
    }
    const pct = f.includes('%');
    if (pct) v *= 100;
    const m = /([#0,]*0?)(?:\.([0#]+))?/.exec(f.replace(/[^#0,.]/g, c => c === '%' ? '' : ' ').trim()) || [];
    const core = (f.match(/[#0,.]+/) || [''])[0];
    const dec = (core.split('.')[1] || '').length;
    const comma = core.split('.')[0].includes(',');
    const minInt = (core.split('.')[0].match(/0/g) || []).length;
    let s = Math.abs(v).toFixed(dec);
    let [ip, fp] = s.split('.');
    if (ip === '0' && minInt === 0) ip = '';
    ip = ip.padStart(minInt, '0');
    if (comma) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const num = (v < 0 && sections[1] == null ? '-' : '') + ip + (dec ? '.' + fp : '');
    void m;
    return unlit(f.replace(/[#0,.]+/, num));
  }

  /* ---------- lexer ---------- */
  const ERRS = ['#DIV/0!', '#N/A', '#VALUE!', '#REF!', '#NAME?', '#NUM!', '#NULL!', '#SPILL!', '#CALC!'];
  function lex(src) {
    const T = []; let i = 0;
    const re = /\s+|("(?:[^"]|"")*")|(#DIV\/0!|#N\/A|#VALUE!|#REF!|#NAME\?|#NUM!|#NULL!|#SPILL!|#CALC!)|(\$?[A-Za-z]{1,3}\$?\d+(?![\w.(]))|(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z_\\][\w.]*)|(<=|>=|<>|[-+*/^&=<>(),:;{}%#])/y;
    while (i < src.length) {
      re.lastIndex = i; const m = re.exec(src);
      if (!m) throw ERR('#NAME?', `Excel can't read "${src.slice(i, i + 10)}".`);
      const at = i; i = re.lastIndex;
      if (m[1]) T.push({ t: 'str', v: m[1].slice(1, -1).replace(/""/g, '"'), at, end: i });
      else if (m[2]) T.push({ t: 'err', v: m[2], at, end: i });
      else if (m[3]) T.push({ t: 'ref', v: m[3], at, end: i });
      else if (m[4]) T.push({ t: 'num', v: +m[4], at, end: i });
      else if (m[5]) T.push({ t: 'name', v: m[5], at, end: i });
      else if (m[6]) T.push({ t: 'op', v: m[6], at, end: i });
    }
    return T;
  }

  /* ---------- parser (Excel operator precedence) ---------- */
  function parse(src) {
    if (/"[^"]*$/.test(src.replace(/"(?:[^"]|"")*"/g, ''))) throw ERR('#NAME?', 'A text value is missing its closing quote (").');
    const T = lex(src); let p = 0;
    const peek = () => T[p], is = (t, v) => T[p] && T[p].t === t && (v == null || T[p].v === v);
    const op = v => is('op', v);
    const need = (v, msg) => { if (!op(v)) throw ERR('#NAME?', msg || `Expected "${v}"${T[p] ? ` near "${T[p].v}"` : ' at the end'}.`); return T[p++]; };
    const node = (o, a) => Object.assign(o, { at: a });
    const cmp = () => { let l = concat(); while (T[p] && T[p].t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(T[p].v)) { const o = T[p++].v; l = node({ k: 'bin', o, l, r: concat() }, l.at); l.end = l.r.end; } return l; };
    const concat = () => { let l = add(); while (op('&')) { p++; l = node({ k: 'bin', o: '&', l, r: add() }, l.at); l.end = l.r.end; } return l; };
    const add = () => { let l = mul(); while (op('+') || op('-')) { const o = T[p++].v; l = node({ k: 'bin', o, l, r: mul() }, l.at); l.end = l.r.end; } return l; };
    const mul = () => { let l = pow(); while (op('*') || op('/')) { const o = T[p++].v; l = node({ k: 'bin', o, l, r: pow() }, l.at); l.end = l.r.end; } return l; };
    const pow = () => { let l = pct(); while (op('^')) { p++; l = node({ k: 'bin', o: '^', l, r: pct() }, l.at); l.end = l.r.end; } return l; };
    const pct = () => { let e = neg(); while (op('%')) { const t = T[p++]; e = node({ k: 'pct', e }, e.at); e.end = t.end; } return e; };
    const neg = () => { if (op('-') || op('+')) { const t = T[p++]; const e = neg(); return t.v === '-' ? Object.assign(node({ k: 'neg', e }, t.at), { end: e.end }) : e; } return range(); };
    const range = () => { let l = prim(); while (op(':')) { p++; const r = prim(); if (l.k !== 'ref' || r.k !== 'ref') throw ERR('#NAME?', 'A range is written like A1:B5.'); l = node({ k: 'range', a: l.v, b: r.v }, l.at); l.end = r.end; } return l; };
    const args = () => { const a = []; need('('); if (op(')')) { p++; return a; } for (;;) { if (op(',') ) { a.push({ k: 'missing' }); p++; continue; } a.push(cmp()); if (op(',')) { p++; if (op(')')) { a.push({ k: 'missing' }); } continue; } need(')', 'A function is missing its closing bracket ")", or a comma between arguments.'); return a; } };
    const prim = () => {
      const t = T[p];
      if (!t) throw ERR('#NAME?', 'The formula ends too early.');
      if (t.t === 'num') { p++; return { k: 'lit', v: t.v, at: t.at, end: t.end }; }
      if (t.t === 'str') { p++; return { k: 'lit', v: t.v, at: t.at, end: t.end }; }
      if (t.t === 'err') { p++; return { k: 'lit', v: ERR(t.v), at: t.at, end: t.end }; }
      if (t.t === 'ref') { p++; const n = { k: 'ref', v: t.v.toUpperCase(), at: t.at, end: t.end }; if (op('#')) { p++; n.spill = true; n.end = T[p - 1].end; } return n; }
      if (t.t === 'name') {
        p++; const nm = t.v.toUpperCase();
        if (nm === 'TRUE' || nm === 'FALSE') if (!op('(')) return { k: 'lit', v: nm === 'TRUE', at: t.at, end: t.end };
        if (op('(')) { const a = args(); const n = { k: 'call', f: nm, args: a, at: t.at, end: T[p - 1].end }; while (op('(')) { const a2 = args(); return { k: 'invoke', fn: n, args: a2, at: t.at, end: T[p - 1].end }; } return n; }
        return { k: 'name', v: t.v, at: t.at, end: t.end };
      }
      if (op('(')) {
        p++; const e = cmp(); const c = need(')', 'A bracket is missing its closing ")".');
        const n = { k: 'paren', e, at: t.at, end: c.end };
        if (op('(') && e.k === 'call' && e.f === 'LAMBDA') { const a2 = args(); return { k: 'invoke', fn: e, args: a2, at: t.at, end: T[p - 1].end }; }
        return n;
      }
      if (op('{')) {
        p++; const rows = [[]];
        for (;;) {
          const neg = op('-') ? (p++, -1) : 1; const x = T[p++];
          if (!x || !['num', 'str'].includes(x.t) && !(x.t === 'name' && /^(TRUE|FALSE)$/i.test(x.v))) throw ERR('#NAME?', 'Array constants hold only numbers, text and TRUE/FALSE, like {1,2,3}.');
          rows[rows.length - 1].push(x.t === 'num' ? neg * x.v : x.t === 'str' ? x.v : x.v.toUpperCase() === 'TRUE');
          if (op(',')) { p++; continue; } if (op(';')) { p++; rows.push([]); continue; }
          const c = need('}', 'An array constant is missing its closing "}".'); return { k: 'lit', v: new Arr(rows), at: t.at, end: c.end };
        }
      }
      throw ERR('#NAME?', `Unexpected "${t.v}" in the formula.`);
    };
    const e = cmp();
    if (p < T.length) throw ERR('#NAME?', `Unexpected "${T[p].v}". Check for a missing operator or an extra bracket.`);
    return e;
  }

  /* ---------- helpers on values ---------- */
  const toArr = v => isArr(v) ? v : new Arr([[v]]);
  const flat = v => isArr(v) ? v.rows.flat() : [v];
  const at2 = (a, r, c) => { if (a.h === 1 && a.w === 1) return a.rows[0][0]; const rr = a.h === 1 ? 0 : r, cc = a.w === 1 ? 0 : c; return a.rows[rr] && a.rows[rr][cc] !== undefined ? a.rows[rr][cc] : ERR('#N/A'); };
  function lift2(a, b, f) {
    if (!isArr(a) && !isArr(b)) return f(a, b);
    const A = toArr(a), B = toArr(b), h = Math.max(A.h, B.h), w = Math.max(A.w, B.w);
    const rows = [];
    for (let r = 0; r < h; r++) { const row = []; for (let c = 0; c < w; c++) row.push(f(at2(A, r, c), at2(B, r, c))); rows.push(row); }
    return new Arr(rows);
  }
  const lift1 = (a, f) => isArr(a) ? new Arr(a.rows.map(r => r.map(f))) : f(a);
  function num(v) {
    if (isErr(v)) return v;
    if (v == null) return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    const s = String(v).trim();
    if (s === '') return ERR('#VALUE!', 'Empty text "" isn\'t a number.');
    if (/^-?[\d,]*\.?\d+(e[+-]?\d+)?%?$/i.test(s)) { const n = parseFloat(s.replace(/,/g, '')); return s.endsWith('%') ? n / 100 : n; }
    return ERR('#VALUE!', `"${s}" is text, so it can't be used in arithmetic.`);
  }
  const text = v => v == null ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof v === 'number' ? formatNum(v) : String(v);
  const bool = v => { if (isErr(v)) return v; if (typeof v === 'boolean') return v; if (v == null) return false; if (typeof v === 'number') return v !== 0; const s = String(v).toUpperCase(); if (s === 'TRUE') return true; if (s === 'FALSE') return false; return ERR('#VALUE!', `"${v}" isn't TRUE or FALSE.`); };
  const rank = v => v == null ? 0 : typeof v === 'number' ? 1 : typeof v === 'string' ? 2 : typeof v === 'boolean' ? 3 : 4;
  function compare(a, b) {
    if (a == null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
    if (b == null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
    const ra = rank(a), rb = rank(b);
    if (ra !== rb) return ra < rb ? -1 : 1;
    if (typeof a === 'string') { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const wildRe = pat => new RegExp('^' + String(pat).replace(/~([*?~])|([.+^${}()|[\]\\])|(\*)|(\?)/g, (m, esc, sp, star, q) => esc ? '\\' + esc : sp ? '\\' + sp : star ? '.*' : '.') + '$', 'is');
  function criterion(c) {
    if (typeof c === 'number' || typeof c === 'boolean') return v => v != null && compare(v, c) === 0 && typeof v === typeof c;
    const s = c == null ? '' : String(c);
    const m = /^(<=|>=|<>|=|<|>)?(.*)$/s.exec(s);
    const o = m[1] || '=', rest = m[2];
    const n = rest !== '' && !isNaN(+rest) ? +rest : null;
    if (o === '=' && rest === '') return v => v == null || v === '';
    if (o === '<>' && rest === '') return v => !(v == null || v === '');
    if (n != null && o !== '=' && o !== '<>') return v => typeof v === 'number' && ({ '<': v < n, '>': v > n, '<=': v <= n, '>=': v >= n })[o];
    if (n != null) return v => (typeof v === 'number' ? v === n : wildRe(rest).test(text(v))) === (o === '=');
    if (o === '=' || o === '<>') { const re = wildRe(rest); return v => (v != null && typeof v !== 'number' && re.test(text(v))) === (o === '='); }
    return v => typeof v === 'string' && ({ '<': compare(v, rest) < 0, '>': compare(v, rest) > 0, '<=': compare(v, rest) <= 0, '>=': compare(v, rest) >= 0 })[o];
  }
  const firstErr = arr => arr.find(isErr);

  /* ---------- the workbook ---------- */
  class Book {
    constructor() { this.circular = null; this.cells = new Map(); this.fmt = new Map(); this.names = new Map(); this.spill = new Map(); this.memo = new Map(); this.stack = []; this.trace = null; }
    set(a, raw) {
      a = a.toUpperCase(); raw = raw == null ? '' : String(raw);
      if (raw === '') this.cells.delete(a); else this.cells.set(a, { raw, ast: null, perr: null });
      const c = this.cells.get(a);
      if (c && raw.startsWith('=') && raw.length > 1) { try { c.ast = parse(raw.slice(1)); } catch (e) { c.perr = isErr(e) ? e : ERR('#NAME?', String(e.message || e)); } }
      this.recalc();
    }
    load(obj) { for (const [a, v] of Object.entries(obj)) { const A = a.toUpperCase(); if (v === '' || v == null) continue; this.cells.set(A, { raw: String(v), ast: null, perr: null }); const c = this.cells.get(A); if (c.raw.startsWith('=') && c.raw.length > 1) { try { c.ast = parse(c.raw.slice(1)); } catch (e) { c.perr = e; } } } this.recalc(); }
    setFmt(rangeOrAddr, f) { for (const a of this.addrs(rangeOrAddr)) this.fmt.set(a, f); }
    addrs(r) { const [a, b] = r.toUpperCase().split(':'); const A = parseAddr(a), B = parseAddr(b || a); const out = []; for (let rr = Math.min(A.r, B.r); rr <= Math.max(A.r, B.r); rr++) for (let cc = Math.min(A.c, B.c); cc <= Math.max(A.c, B.c); cc++) out.push(addr(cc, rr)); return out; }
    recalc() {
      this.circular = null;
      let prev = '';
      for (let pass = 0; pass < 4; pass++) {
        this.memo = new Map(); const spill = new Map();
        this.pending = spill;
        for (const [a, c] of this.cells) if (c.ast || c.perr) this.valueOf(a);
        // place spills
        const key = JSON.stringify([...spill.entries()].map(([k, v]) => [k, v.anchor]));
        this.spill = spill;
        if (key === prev) break; prev = key;
      }
    }
    raw(a) { const c = this.cells.get(a.toUpperCase()); return c ? c.raw : ''; }
    /* value shown in a cell (spills included) */
    get(a) {
      a = a.toUpperCase();
      if (this.cells.has(a)) { const v = this.valueOf(a); return isArr(v) ? v.rows[0][0] : v; }
      const s = this.spill.get(a); return s ? s.v : null;
    }
    valueOf(a) {
      if (this.memo.has(a)) return this.memo.get(a);
      const c = this.cells.get(a);
      if (!c) { const s = (this.pending && this.pending.get(a)) || this.spill.get(a); return s ? s.v : null; }
      if (this.stack.includes(a)) { this.circular = [...this.stack.slice(this.stack.indexOf(a)), a]; return 0; }
      let v;
      if (c.perr) v = c.perr;
      else if (c.ast) {
        this.stack.push(a);
        try { v = this.ev(c.ast, { cell: a, vars: new Map() }); } catch (e) { v = isErr(e) ? e : ERR('#VALUE!', String(e.message || e)); }
        this.stack.pop();
        if (isArr(v)) v = this.place(a, v);
        else if (v == null) v = 0;
      } else v = literal(c.raw);
      this.memo.set(a, v);
      return v;
    }
    place(a, v) {
      if (v.h === 1 && v.w === 1) return v.rows[0][0] == null ? 0 : v.rows[0][0];
      const A = parseAddr(a), targets = [];
      for (let r = 0; r < v.h; r++) for (let c = 0; c < v.w; c++) if (r || c) targets.push([addr(A.c + c, A.r + r), v.rows[r][c]]);
      const block = targets.find(([t]) => this.cells.has(t) || (this.pending.has(t) && this.pending.get(t).anchor !== a));
      if (block) return ERR('#SPILL!', `The result needs ${v.h} × ${v.w} cells, but ${block[0]} is in the way. Clear it to let the formula spill.`);
      targets.forEach(([t, x]) => this.pending.set(t, { anchor: a, v: x == null ? 0 : x }));
      this.pending.set('#' + a, { anchor: a, v, h: v.h, w: v.w });
      return v;
    }
    spillOf(a) { const s = this.spill.get('#' + a) || (this.pending && this.pending.get('#' + a)); return s || null; }
    rangeVal(a, b) {
      const A = parseAddr(a), B = parseAddr(b);
      if (!A || !B) return ERR('#REF!');
      const rows = [];
      for (let r = Math.min(A.r, B.r); r <= Math.max(A.r, B.r); r++) { const row = []; for (let c = Math.min(A.c, B.c); c <= Math.max(A.c, B.c); c++) { const v = this.cellVal(addr(c, r)); row.push(v); } rows.push(row); }
      const out = new Arr(rows); out.ref = { a: addr(Math.min(A.c, B.c), Math.min(A.r, B.r)), b: addr(Math.max(A.c, B.c), Math.max(A.r, B.r)) }; return out;
    }
    cellVal(a) { const v = this.valueOf(a); return isArr(v) ? v.rows[0][0] : v; }

    /* ---------- evaluation ---------- */
    ev(n, ctx) {
      const v = this.ev0(n, ctx);
      if (this.trace && n.at != null && n.k !== 'lit' && n.k !== 'paren') { let c = ctx; while (c && !c.cell) c = c.parent; if (c && c.cell === this.traceCell) this.trace.push({ at: n.at, end: n.end, v }); }
      return v;
    }
    ev0(n, ctx) {
      switch (n.k) {
        case 'lit': return n.v;
        case 'missing': return null;
        case 'paren': return this.ev(n.e, ctx);
        case 'ref': {
          const a = n.v.replace(/\$/g, '');
          if (n.spill) { const s = this.spillOf(a); this.valueOf(a); const s2 = this.spillOf(a); return (s2 || s) ? (s2 || s).v : ERR('#REF!', `${a} doesn't hold a spilled array, so ${a}# has nothing to refer to.`); }
          const v = this.valueOf(a); return isArr(v) ? v.rows[0][0] : v;
        }
        case 'range': return this.rangeVal(n.a.replace(/\$/g, ''), n.b.replace(/\$/g, ''));
        case 'name': {
          const k = n.v.toUpperCase();
          for (let c = ctx; c; c = c.parent) if (c.vars.has(k)) return c.vars.get(k);
          if (this.names.has(k)) { const d = this.names.get(k); return typeof d === 'string' ? this.evalText(d, ctx) : d; }
          return ERR('#NAME?', `Excel doesn't know the name "${n.v}". Check the spelling, or put text in "quotes".`);
        }
        case 'neg': return lift1(this.ev(n.e, ctx), v => { const x = num(v); return isErr(x) ? x : -x; });
        case 'pct': return lift1(this.ev(n.e, ctx), v => { const x = num(v); return isErr(x) ? x : x / 100; });
        case 'bin': {
          const a = this.ev(n.l, ctx), b = this.ev(n.r, ctx);
          return lift2(a, b, (x, y) => {
            if (isErr(x)) return x; if (isErr(y)) return y;
            switch (n.o) {
              case '&': return text(x) + text(y);
              case '=': return compare(x, y) === 0; case '<>': return compare(x, y) !== 0;
              case '<': return compare(x, y) < 0; case '>': return compare(x, y) > 0;
              case '<=': return compare(x, y) <= 0; case '>=': return compare(x, y) >= 0;
            }
            const p = num(x), q = num(y); if (isErr(p)) return p; if (isErr(q)) return q;
            switch (n.o) {
              case '+': return p + q; case '-': return p - q; case '*': return p * q;
              case '/': return q === 0 ? ERR('#DIV/0!', 'The formula divides by zero (or by an empty cell).') : p / q;
              case '^': { const r = Math.pow(p, q); return isFinite(r) && !isNaN(r) ? r : ERR('#NUM!'); }
            }
          });
        }
        case 'call': return this.call(n, ctx);
        case 'invoke': { const f = this.ev(n.fn, ctx); return this.apply(f, n.args.map(a => this.ev(a, ctx)), ctx); }
      }
    }
    evalText(src, ctx) { return this.ev(parse(src.replace(/^=/, '')), ctx || { vars: new Map() }); }
    apply(f, vals) {
      if (!(f instanceof Lam)) return ERR('#VALUE!', 'Only a LAMBDA can be called like this.');
      if (vals.length !== f.params.length) return ERR('#VALUE!', `This LAMBDA needs ${f.params.length} value${f.params.length === 1 ? '' : 's'}, but got ${vals.length}.`);
      const vars = new Map(); f.params.forEach((p, i) => vars.set(p, vals[i]));
      return this.ev(f.body, { vars, parent: f.env });
    }
    call(n, ctx) {
      const F = n.f;
      const user = this.names.get(F);
      if (user != null) { const fv = typeof user === 'string' ? this.evalText(user) : user; return this.apply(fv, n.args.map(a => this.ev(a, ctx)), ctx); }
      const lazy = LAZY[F];
      if (lazy) return lazy.call(this, n.args, ctx);
      const fn = FN[F];
      if (!fn) return ERR('#NAME?', `There's no function called ${F}. Check the spelling.`);
      const args = n.args.map(a => this.ev(a, ctx));
      return fn.apply(this, args);
    }
    /* trace the evaluation of one cell's formula, for the "formula x-ray" */
    explain(a) {
      const c = this.cells.get(a.toUpperCase());
      if (!c || !c.ast) return null;
      this.trace = []; this.traceCell = a.toUpperCase(); this.memo = new Map(); this.pending = new Map(this.spill);
      let v; try { v = this.ev(c.ast, { cell: a.toUpperCase(), vars: new Map() }); } catch (e) { v = e; }
      const t = this.trace; this.trace = null; this.recalc();
      return { src: c.raw.slice(1), steps: t, v };
    }
    refsOf(a) {
      const c = this.cells.get(a.toUpperCase()); if (!c || !c.ast) return [];
      const out = []; const walk = n => { if (!n || typeof n !== 'object') return; if (n.k === 'ref') out.push({ a: n.v.replace(/\$/g, ''), b: null, at: n.at, end: n.end, spill: n.spill }); else if (n.k === 'range') out.push({ a: n.a.replace(/\$/g, ''), b: n.b.replace(/\$/g, ''), at: n.at, end: n.end }); for (const k of ['l', 'r', 'e', 'fn']) if (n[k]) walk(n[k]); (n.args || []).forEach(walk); };
      walk(c.ast); return out;
    }
    /* copy a formula like the fill handle: relative references shift */
    static shift(raw, dr, dc) {
      if (!raw.startsWith('=')) return raw;
      let out = '', inStr = false;
      const s = raw;
      for (let i = 0; i < s.length;) {
        if (s[i] === '"') { inStr = !inStr; out += s[i++]; continue; }
        if (!inStr) {
          const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\w(])/.exec(s.slice(i));
          const prev = s[i - 1] || '';
          if (m && !/[\w.]/.test(prev)) {
            const c = m[1] ? colNum(m[2]) : colNum(m[2]) + dc, r = m[3] ? +m[4] : +m[4] + dr;
            out += (c < 1 || r < 1) ? '#REF!' : `${m[1]}${colName(c)}${m[3]}${r}`; i += m[0].length; continue;
          }
          const w = /^[A-Za-z_][\w.]*/.exec(s.slice(i)); if (w) { out += w[0]; i += w[0].length; continue; }
        }
        out += s[i++];
      }
      return out;
    }
    fill(from, range) {
      const A = parseAddr(from), raw = this.raw(from);
      for (const t of this.addrs(range)) { if (t === from.toUpperCase()) continue; const T2 = parseAddr(t); this.cells.set(t, { raw: Book.shift(raw, T2.r - A.r, T2.c - A.c), ast: null, perr: null }); const c = this.cells.get(t); if (c.raw.startsWith('=')) { try { c.ast = parse(c.raw.slice(1)); } catch (e) { c.perr = e; } } }
      this.recalc();
    }
    display(a) {
      const v = this.get(a);
      if (isErr(v)) return v.code;
      if (v == null) return '';
      if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
      if (typeof v === 'number') return formatNum(v, this.fmt.get(a.toUpperCase()) || 'General');
      return String(v);
    }
  }
  function literal(raw) {
    if (raw.startsWith("'")) return raw.slice(1);
    if (/^-?\d+(\.\d+)?$/.test(raw)) return +raw;
    if (/^-?\d+(\.\d+)?%$/.test(raw)) return parseFloat(raw) / 100;
    if (/^(TRUE|FALSE)$/i.test(raw)) return raw.toUpperCase() === 'TRUE';
    const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw); if (d) return serial(+d[1], +d[2], +d[3]);
    if (ERRS.includes(raw.toUpperCase())) return ERR(raw.toUpperCase());
    return raw;
  }

  /* ---------- functions ---------- */
  const nums = args => { const out = []; for (const a of args) { if (isArr(a)) { for (const v of flat(a)) { if (isErr(v)) return v; if (typeof v === 'number') out.push(v); } } else { if (isErr(a)) return a; if (a == null) continue; const n = num(a); if (isErr(n)) return n; out.push(n); } } return out; };
  const agg = f => function (...a) { const x = nums(a); return isErr(x) ? x : f(x); };
  const roundTo = (x, d) => { const m = Math.pow(10, d); return Math.sign(x) * Math.round(Math.abs(x) * m + 1e-9) / m; };
  const N1 = f => function (x, ...r) { return lift1(x, v => { const n = num(v); return isErr(n) ? n : f(n, ...r.map(y => isArr(y) ? num(y.rows[0][0]) : num(y))); }); };
  const T1 = f => function (x, ...r) { return lift1(x, v => isErr(v) ? v : f(text(v), ...r)); };
  const need = (cond, why) => { if (!cond) throw ERR('#VALUE!', why); };
  function pairsMatch(ranges) {
    const base = ranges[0][0]; const n = flat(base).length;
    let ok = new Array(n).fill(true);
    for (const [rg, cr] of ranges) {
      if (!isArr(rg) || flat(rg).length !== n || (isArr(rg) && (rg.h !== toArr(base).h || rg.w !== toArr(base).w))) throw ERR('#VALUE!', 'Every criteria range must be the same size as the first range.');
      const t = criterion(isArr(cr) ? cr.rows[0][0] : cr); const vs = flat(rg);
      ok = ok.map((o, i) => o && t(vs[i]));
    }
    return ok;
  }
  function lookupPos(val, list, mode, rev, wildcard) {
    const idx = rev ? [...list.keys()].reverse() : [...list.keys()];
    if (mode === 0 || mode === 2 || wildcard) {
      const re = (mode === 2 || wildcard) && typeof val === 'string' ? wildRe(val) : null;
      for (const i of idx) { const x = list[i]; if (re ? (x != null && re.test(text(x))) : (x != null && compare(x, val) === 0 && rank(x) === rank(val))) return i; }
      return -1;
    }
    let best = -1;
    for (const i of idx) { const x = list[i]; if (x == null || rank(x) !== rank(val)) continue; const c = compare(x, val); if (c === 0) return i; if (mode === -1 && c < 0 && (best < 0 || compare(x, list[best]) > 0)) best = i; if (mode === 1 && c > 0 && (best < 0 || compare(x, list[best]) < 0)) best = i; }
    return best;
  }
  function sortedApprox(val, list, desc) {
    let pos = -1;
    for (let i = 0; i < list.length; i++) { const x = list[i]; if (x == null || rank(x) !== rank(val)) continue; const c = compare(x, val); if (desc ? c >= 0 : c <= 0) pos = i; else break; }
    return pos;
  }
  const FN = {
    SUM: agg(x => x.reduce((s, v) => s + v, 0)),
    AVERAGE: agg(x => x.length ? x.reduce((s, v) => s + v, 0) / x.length : ERR('#DIV/0!', 'AVERAGE found no numbers to average.')),
    MIN: agg(x => x.length ? Math.min(...x) : 0), MAX: agg(x => x.length ? Math.max(...x) : 0),
    MEDIAN: agg(x => { if (!x.length) return ERR('#NUM!'); const s = [...x].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }),
    PRODUCT: agg(x => x.reduce((s, v) => s * v, 1)),
    COUNT: function (...a) { let n = 0; for (const v of a.flatMap(flat)) if (typeof v === 'number') n++; return n; },
    COUNTA: function (...a) { let n = 0; for (const v of a.flatMap(flat)) if (v != null && !(v === '' && false)) n++; return n; },
    COUNTBLANK: function (r) { return flat(r).filter(v => v == null || v === '').length; },
    ROUND: N1((x, d) => roundTo(x, d || 0)), ROUNDUP: N1((x, d) => { const m = Math.pow(10, d || 0); return Math.sign(x) * Math.ceil(Math.abs(x) * m - 1e-9) / m; }),
    ROUNDDOWN: N1((x, d) => { const m = Math.pow(10, d || 0); return Math.sign(x) * Math.floor(Math.abs(x) * m + 1e-9) / m; }),
    INT: N1(x => Math.floor(x)), ABS: N1(x => Math.abs(x)), SQRT: N1(x => x < 0 ? ERR('#NUM!', 'SQRT of a negative number has no answer.') : Math.sqrt(x)),
    MOD: N1((x, d) => d === 0 ? ERR('#DIV/0!') : x - d * Math.floor(x / d)), POWER: N1((x, y) => Math.pow(x, y)),
    SUMPRODUCT: function (...arrs) { const A = arrs.map(toArr); const n = flat(A[0]).length; if (A.some(a => flat(a).length !== n)) return ERR('#VALUE!', 'SUMPRODUCT needs arrays of the same size.'); let s = 0; for (let i = 0; i < n; i++) { let p = 1; for (const a of A) { const v = flat(a)[i]; if (isErr(v)) return v; p *= typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 1 : 0) : 0; } s += p; } return s; },
    LARGE: function (r, k) { const x = nums([r]); if (isErr(x)) return x; const s = [...x].sort((a, b) => b - a); return k >= 1 && k <= s.length ? s[k - 1] : ERR('#NUM!'); },
    SMALL: function (r, k) { const x = nums([r]); if (isErr(x)) return x; const s = [...x].sort((a, b) => a - b); return k >= 1 && k <= s.length ? s[k - 1] : ERR('#NUM!'); },
    'RANK.EQ': function (v, r, order) { const x = nums([r]); if (isErr(x)) return x; if (!x.includes(v)) return ERR('#N/A'); return 1 + x.filter(y => order ? y < v : y > v).length; },
    AND: function (...a) { const v = a.flatMap(flat).filter(x => x != null); const e = firstErr(v); if (e) return e; if (!v.length) return ERR('#VALUE!'); return v.every(x => bool(x) === true); },
    OR: function (...a) { const v = a.flatMap(flat).filter(x => x != null); const e = firstErr(v); if (e) return e; if (!v.length) return ERR('#VALUE!'); return v.some(x => bool(x) === true); },
    NOT: function (x) { return lift1(x, v => { const b = bool(v); return isErr(b) ? b : !b; }); },
    ISBLANK: function (x) { return lift1(x, v => v == null); }, ISNUMBER: function (x) { return lift1(x, v => typeof v === 'number'); },
    ISTEXT: function (x) { return lift1(x, v => typeof v === 'string'); }, ISERROR: function (x) { return lift1(x, v => isErr(v)); }, ISNA: function (x) { return lift1(x, v => isErr(v) && v.code === '#N/A'); },
    LEN: T1(s => s.length), UPPER: T1(s => s.toUpperCase()), LOWER: T1(s => s.toLowerCase()),
    PROPER: T1(s => s.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, a, b) => a + b.toUpperCase())),
    TRIM: T1(s => s.replace(/ +/g, ' ').trim()),
    LEFT: function (x, n = 1) { return lift1(x, v => isErr(v) ? v : text(v).slice(0, num(n))); },
    RIGHT: function (x, n = 1) { return lift1(x, v => isErr(v) ? v : (num(n) === 0 ? '' : text(v).slice(-num(n)))); },
    MID: function (x, s, n) { return lift1(x, v => isErr(v) ? v : (num(s) < 1 ? ERR('#VALUE!') : text(v).substr(num(s) - 1, num(n)))); },
    REPT: function (x, n) { return text(x).repeat(Math.max(0, Math.floor(num(n)))); },
    FIND: function (f, w, s = 1) { return lift1(w, v => { const i = text(v).indexOf(text(f), num(s) - 1); return i < 0 ? ERR('#VALUE!', `"${text(f)}" wasn't found (FIND is case-sensitive).`) : i + 1; }); },
    SEARCH: function (f, w, s = 1) { return lift1(w, v => { const m = new RegExp(wildRe(text(f)).source.slice(1, -1), 'i'); const t = text(v).slice(num(s) - 1); const r = m.exec(t); return r ? r.index + num(s) : ERR('#VALUE!', `"${text(f)}" wasn't found.`); }); },
    SUBSTITUTE: function (x, o, nw, inst) { return lift1(x, v => { const s = text(v), a = text(o), b = text(nw); if (inst == null) return a === '' ? s : s.split(a).join(b); let k = 0; return s.replace(new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), m => (++k === num(inst) ? b : m)); }); },
    CONCAT: function (...a) { return a.flatMap(flat).map(text).join(''); },
    CONCATENATE: function (...a) { return a.map(text).join(''); },
    TEXTJOIN: function (d, ign, ...a) { return a.flatMap(flat).filter(v => !(bool(ign) === true && (v == null || v === ''))).map(text).join(text(d)); },
    TEXT: function (v, f) { return lift1(v, x => { if (isErr(x)) return x; const n = typeof x === 'number' ? x : num(x); return isErr(n) ? text(x) : formatNum(n, text(f)); }); },
    VALUE: function (x) { return lift1(x, v => num(v)); },
    EXACT: function (a, b) { return text(a) === text(b); },
    TODAY: function () { return todaySerial(); },
    DATE: function (y, m, d) { const Y = num(y), M = num(m), D = num(d); if (isErr(Y)) return Y; if (isErr(M)) return M; if (isErr(D)) return D; return Math.round((Date.UTC(Y, M - 1, D) - EPOCH) / 864e5); },
    YEAR: N1(x => fromSerial(x).y), MONTH: N1(x => fromSerial(x).m), DAY: N1(x => fromSerial(x).d),
    WEEKDAY: N1((x, t) => { const d = fromSerial(x).dow; t = t || 1; return t === 2 ? (d + 6) % 7 + 1 : t === 3 ? (d + 6) % 7 : d + 1; }),
    EOMONTH: N1((x, k) => { const D = fromSerial(x); return Math.round((Date.UTC(D.y, D.m + k, 0) - EPOCH) / 864e5); }),
    EDATE: N1((x, k) => { const D = fromSerial(x); const last = new Date(Date.UTC(D.y, D.m - 1 + k + 1, 0)).getUTCDate(); return Math.round((Date.UTC(D.y, D.m - 1 + k, Math.min(D.d, last)) - EPOCH) / 864e5); }),
    DAYS: function (e, s) { const a = num(e), b = num(s); return isErr(a) ? a : isErr(b) ? b : Math.floor(a) - Math.floor(b); },
    DATEDIF: function (s, e, u) {
      const a = num(s), b = num(e); if (isErr(a)) return a; if (isErr(b)) return b;
      if (a > b) return ERR('#NUM!', 'DATEDIF needs the start date to be on or before the end date.');
      const A = fromSerial(a), B = fromSerial(b);
      let months = (B.y - A.y) * 12 + (B.m - A.m); if (B.d < A.d) months--;
      switch (text(u).toUpperCase()) {
        case 'Y': return Math.floor(months / 12); case 'M': return months; case 'D': return Math.floor(b) - Math.floor(a);
        case 'YM': return months % 12;
        case 'YD': { let x = serial(B.y, A.m, A.d); if (x > b) x = serial(B.y - 1, A.m, A.d); return Math.floor(b) - x; }
        case 'MD': { let x = serial(B.y, B.m, A.d); if (x > b) x = serial(B.y, B.m - 1, A.d); return Math.floor(b) - x; }
        default: return ERR('#NUM!', 'The unit must be "Y", "M", "D", "YM", "YD" or "MD".');
      }
    },
    NETWORKDAYS: function (s, e, hol) { const a = Math.floor(num(s)), b = Math.floor(num(e)); const H = hol ? new Set(flat(hol).map(x => Math.floor(num(x)))) : new Set(); let n = 0; const [lo, hi] = a <= b ? [a, b] : [b, a]; for (let d = lo; d <= hi; d++) { const w = fromSerial(d).dow; if (w !== 0 && w !== 6 && !H.has(d)) n++; } return a <= b ? n : -n; },
    COUNTIF: function (r, c) { return pairsMatch([[r, c]]).filter(Boolean).length; },
    COUNTIFS: function (...a) { if (a.length % 2) return ERR('#VALUE!', 'COUNTIFS needs range/criteria pairs.'); const pr = []; for (let i = 0; i < a.length; i += 2) pr.push([a[i], a[i + 1]]); return pairsMatch(pr).filter(Boolean).length; },
    SUMIF: function (r, c, s) { const ok = pairsMatch([[r, c]]); const vs = flat(s || r); return ok.reduce((t, o, i) => t + (o && typeof vs[i] === 'number' ? vs[i] : 0), 0); },
    SUMIFS: function (s, ...a) { if (a.length % 2) return ERR('#VALUE!', 'SUMIFS needs range/criteria pairs after the sum range.'); const pr = []; for (let i = 0; i < a.length; i += 2) pr.push([a[i], a[i + 1]]); if (flat(s).length !== flat(a[0]).length) return ERR('#VALUE!', 'The sum range must be the same size as the criteria ranges.'); const ok = pairsMatch(pr); const vs = flat(s); return ok.reduce((t, o, i) => t + (o && typeof vs[i] === 'number' ? vs[i] : 0), 0); },
    AVERAGEIF: function (r, c, s) { const ok = pairsMatch([[r, c]]); const vs = flat(s || r).filter((v, i) => ok[i] && typeof v === 'number'); return vs.length ? vs.reduce((t, v) => t + v, 0) / vs.length : ERR('#DIV/0!', 'No cells matched the criteria.'); },
    AVERAGEIFS: function (s, ...a) { const pr = []; for (let i = 0; i < a.length; i += 2) pr.push([a[i], a[i + 1]]); const ok = pairsMatch(pr); const vs = flat(s).filter((v, i) => ok[i] && typeof v === 'number'); return vs.length ? vs.reduce((t, v) => t + v, 0) / vs.length : ERR('#DIV/0!', 'No cells matched the criteria.'); },
    MAXIFS: function (s, ...a) { const pr = []; for (let i = 0; i < a.length; i += 2) pr.push([a[i], a[i + 1]]); const ok = pairsMatch(pr); const vs = flat(s).filter((v, i) => ok[i] && typeof v === 'number'); return vs.length ? Math.max(...vs) : 0; },
    MINIFS: function (s, ...a) { const pr = []; for (let i = 0; i < a.length; i += 2) pr.push([a[i], a[i + 1]]); const ok = pairsMatch(pr); const vs = flat(s).filter((v, i) => ok[i] && typeof v === 'number'); return vs.length ? Math.min(...vs) : 0; },
    VLOOKUP: function (v, t, ci, rl) {
      if (isErr(v)) return v; t = toArr(t); ci = num(ci); if (isErr(ci)) return ci;
      if (ci < 1) return ERR('#VALUE!', 'col_index_num must be 1 or more.'); if (ci > t.w) return ERR('#REF!', `col_index_num is ${ci}, but the table only has ${t.w} columns.`);
      const first = t.rows.map(r => r[0]); const exact = rl != null && bool(rl) === false;
      const i = exact ? lookupPos(v, first, 0, false, typeof v === 'string') : sortedApprox(v, first, false);
      return i < 0 ? ERR('#N/A', exact ? `${text(v)} isn't in the first column of the table.` : `${text(v)} is smaller than every value in the first column.`) : (t.rows[i][ci - 1] == null ? 0 : t.rows[i][ci - 1]);
    },
    HLOOKUP: function (v, t, ri, rl) {
      t = toArr(t); ri = num(ri); if (ri > t.h) return ERR('#REF!'); const first = t.rows[0]; const exact = rl != null && bool(rl) === false;
      const i = exact ? lookupPos(v, first, 0, false, typeof v === 'string') : sortedApprox(v, first, false);
      return i < 0 ? ERR('#N/A') : t.rows[ri - 1][i];
    },
    MATCH: function (v, list, mt) {
      const L = flat(list); mt = mt == null ? 1 : num(mt);
      const i = mt === 0 ? lookupPos(v, L, 0, false, typeof v === 'string') : sortedApprox(v, L, mt === -1);
      return i < 0 ? ERR('#N/A', `${text(v)} wasn't found.`) : i + 1;
    },
    XMATCH: function (v, list, mm, sm) { const L = flat(list); const i = lookupPos(v, L, mm == null ? 0 : num(mm), num(sm || 1) === -1, false); return i < 0 ? ERR('#N/A') : i + 1; },
    INDEX: function (a, r, c) {
      a = toArr(a); r = r == null ? 0 : num(r); c = c == null ? 0 : num(c);
      if (a.h === 1 && c === 0 && r > 0 && a.w > 1) { c = r; r = 1; }
      if (r > a.h || c > a.w || r < 0 || c < 0) return ERR('#REF!', `INDEX asked for row ${r}, column ${c}, outside the ${a.h} × ${a.w} range.`);
      if (r === 0 && c === 0) return a; if (r === 0) return new Arr(a.rows.map(x => [x[c - 1]]));
      if (c === 0) return a.w === 1 ? a.rows[r - 1][0] : new Arr([a.rows[r - 1]]);
      const v = a.rows[r - 1][c - 1]; return v == null ? 0 : v;
    },
    XLOOKUP: function (v, la, ra, nf, mm, sm) {
      const L = flat(la); const R = toArr(ra); mm = mm == null ? 0 : num(mm); sm = sm == null ? 1 : num(sm);
      const vert = toArr(la).w === 1;
      if (vert ? R.h !== L.length : R.w !== L.length) return ERR('#VALUE!', 'lookup_array and return_array must be the same length.');
      const i = lookupPos(v, L, mm, sm === -1, false);
      if (i < 0) return nf !== undefined && nf !== null ? nf : ERR('#N/A', `${text(v)} wasn't found.`);
      if (vert) return R.w === 1 ? (R.rows[i][0] == null ? 0 : R.rows[i][0]) : new Arr([R.rows[i]]);
      return R.h === 1 ? R.rows[0][i] : new Arr(R.rows.map(x => [x[i]]));
    },
    CHOOSE: function (i, ...opts) { i = num(i); return i >= 1 && i <= opts.length ? opts[i - 1] : ERR('#VALUE!', `CHOOSE got index ${i}, but there are only ${opts.length} choices.`); },
    ROWS: function (a) { return toArr(a).h; }, COLUMNS: function (a) { return toArr(a).w; },
    TRANSPOSE: function (a) { a = toArr(a); return new Arr(a.rows[0].map((_, c) => a.rows.map(r => r[c]))); },
    FILTER: function (a, inc, empty) {
      a = toArr(a); inc = toArr(inc);
      const byRow = inc.w === 1 && inc.h === a.h, byCol = inc.h === 1 && inc.w === a.w && !byRow;
      if (!byRow && !byCol) return ERR('#VALUE!', 'include must be one column the same height as array (or one row the same width).');
      const keep = flat(inc).map(v => { if (isErr(v)) throw v; const b = typeof v === 'number' ? v !== 0 : bool(v); if (isErr(b)) throw b; return b; });
      const rows = byRow ? a.rows.filter((_, i) => keep[i]) : a.rows.map(r => r.filter((_, i) => keep[i]));
      if (!rows.length || !rows[0].length) return empty !== undefined ? empty : ERR('#CALC!', 'FILTER found no matching rows. Add the if_empty argument to show something instead.');
      return new Arr(rows);
    },
    SORT: function (a, idx, ord, byCol) {
      a = toArr(a); idx = idx == null ? 1 : num(idx); ord = ord == null ? 1 : num(ord);
      if (ord !== 1 && ord !== -1) return ERR('#VALUE!', 'sort_order must be 1 (ascending) or -1 (descending).');
      if (byCol && bool(byCol) === true) { const t = FN.TRANSPOSE(a); return FN.TRANSPOSE(FN.SORT(t, idx, ord)); }
      if (idx < 1 || idx > a.w) return ERR('#VALUE!', `sort_index ${idx} is outside the array's ${a.w} columns.`);
      return new Arr([...a.rows].map((r, i) => [r, i]).sort((x, y) => ord * compare(x[0][idx - 1], y[0][idx - 1]) || x[1] - y[1]).map(x => x[0]));
    },
    SORTBY: function (a, ...pairs) {
      a = toArr(a); const keys = [];
      for (let i = 0; i < pairs.length; i += 2) { const by = flat(pairs[i]); const o = pairs[i + 1] == null ? 1 : num(pairs[i + 1]); if (o !== 1 && o !== -1) return ERR('#VALUE!'); if (by.length !== a.h) return ERR('#VALUE!', 'by_array must be the same height as array.'); keys.push([by, o]); }
      return new Arr(a.rows.map((r, i) => i).sort((x, y) => { for (const [by, o] of keys) { const c = compare(by[x], by[y]); if (c) return o * c; } return x - y; }).map(i => a.rows[i]));
    },
    UNIQUE: function (a, byCol, once) {
      a = toArr(a); const key = r => JSON.stringify(r.map(v => typeof v === 'string' ? v.toLowerCase() : v));
      const counts = new Map(); a.rows.forEach(r => counts.set(key(r), (counts.get(key(r)) || 0) + 1));
      const seen = new Set(); const rows = [];
      for (const r of a.rows) { const k = key(r); if (seen.has(k)) continue; seen.add(k); if (once && bool(once) === true && counts.get(k) > 1) continue; rows.push(r); }
      return rows.length ? new Arr(rows) : ERR('#CALC!');
    },
    SEQUENCE: function (r, c, s, st) { r = num(r); c = c == null ? 1 : num(c); s = s == null ? 1 : num(s); st = st == null ? 1 : num(st); const rows = []; let v = s; for (let i = 0; i < r; i++) { const row = []; for (let j = 0; j < c; j++) { row.push(v); v += st; } rows.push(row); } return new Arr(rows); },
    PMT: function (rate, n, pv, fv = 0, type = 0) { rate = num(rate); n = num(n); pv = num(pv); fv = num(fv || 0); type = num(type || 0); if (rate === 0) return -(pv + fv) / n; const f = Math.pow(1 + rate, n); return -(rate * (pv * f + fv)) / ((1 + rate * type) * (f - 1)); },
    IFNA: function (v, alt) { return lift1(v, x => isErr(x) && x.code === '#N/A' ? alt : x); }
  };
  /* criteria given as an array (e.g. H2#) return one result per criterion, which spills */
  const critPos = { COUNTIF: a => [1], SUMIF: a => [1], AVERAGEIF: a => [1], COUNTIFS: a => a.map((_, i) => i).filter(i => i % 2 === 1), SUMIFS: a => a.map((_, i) => i).filter(i => i >= 2 && i % 2 === 0), AVERAGEIFS: a => a.map((_, i) => i).filter(i => i >= 2 && i % 2 === 0), MAXIFS: a => a.map((_, i) => i).filter(i => i >= 2 && i % 2 === 0), MINIFS: a => a.map((_, i) => i).filter(i => i >= 2 && i % 2 === 0) };
  for (const [name, pos] of Object.entries(critPos)) {
    const base = FN[name];
    FN[name] = function (...args) {
      const ps = pos(args).filter(i => isArr(args[i]));
      if (!ps.length) return base.apply(this, args);
      const shape = args[ps[0]];
      return new Arr(shape.rows.map((row, r) => row.map((_, c) => { const a2 = args.slice(); ps.forEach(i => { a2[i] = at2(args[i], r, c); }); const v = base.apply(this, a2); return isArr(v) ? v.rows[0][0] : v; })));
    };
  }
  /* functions that must not evaluate every argument */
  const LAZY = {
    IF(a, ctx) {
      if (a.length < 2) return ERR('#VALUE!', 'IF needs at least a test and a value_if_true.');
      const t = this.ev(a[0], ctx);
      const pick = b => { if (isErr(b)) return b; const x = typeof b === 'number' ? b !== 0 : bool(b); if (isErr(x)) return x; return x ? (a[1].k === 'missing' ? 0 : this.ev(a[1], ctx)) : (a.length > 2 ? (a[2].k === 'missing' ? 0 : this.ev(a[2], ctx)) : false); };
      return isArr(t) ? new Arr(t.rows.map(r => r.map(v => { const x = pick(v); return isArr(x) ? x.rows[0][0] : x; }))) : pick(t);
    },
    IFS(a, ctx) {
      if (a.length % 2) return ERR('#N/A', 'IFS needs condition/value pairs.');
      for (let i = 0; i < a.length; i += 2) { const t = this.ev(a[i], ctx); if (isErr(t)) return t; if (bool(t) === true) return this.ev(a[i + 1], ctx); }
      return ERR('#N/A', 'None of the IFS conditions was TRUE. Add TRUE as the last condition for a default.');
    },
    SWITCH(a, ctx) {
      const x = this.ev(a[0], ctx);
      for (let i = 1; i + 1 < a.length; i += 2) { const v = this.ev(a[i], ctx); if (compare(x, v) === 0) return this.ev(a[i + 1], ctx); }
      return (a.length - 1) % 2 ? this.ev(a[a.length - 1], ctx) : ERR('#N/A', 'No value matched, and SWITCH has no default.');
    },
    IFERROR(a, ctx) { const v = this.ev(a[0], ctx); return lift1(v, x => isErr(x) ? this.ev(a[1], ctx) : x); },
    LET(a, ctx) {
      if (a.length < 3 || a.length % 2 === 0) return ERR('#VALUE!', 'LET needs name, value pairs and a final calculation.');
      const c = { vars: new Map(), parent: ctx, cell: ctx.cell };
      for (let i = 0; i + 1 < a.length; i += 2) { if (a[i].k !== 'name') return ERR('#NAME?', 'Each name in LET must be a plain name, like total.'); c.vars.set(a[i].v.toUpperCase(), this.ev(a[i + 1], c)); }
      return this.ev(a[a.length - 1], c);
    },
    LAMBDA(a, ctx) {
      const ps = a.slice(0, -1); if (ps.some(p => p.k !== 'name')) return ERR('#VALUE!', 'LAMBDA parameters must be plain names.');
      return new Lam(ps.map(p => p.v.toUpperCase()), a[a.length - 1], ctx);
    }
  };

  const API = { Book, parse, formatNum, serial, fromSerial, colName, colNum, parseAddr, addr, isErr, isArr, XErr, Arr, FNAMES: [...Object.keys(FN), ...Object.keys(LAZY)] };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.XL = API;
})(this);
