/* Learn SQL: a small SQL engine for teaching, following PostgreSQL's rules.
   Queries: SELECT, DISTINCT, expressions, CASE, CAST, text/number/date functions,
   WHERE, LIKE/IN/BETWEEN/IS NULL/ANY/ALL, INNER/LEFT/CROSS JOIN, GROUP BY, HAVING,
   ORDER BY, LIMIT/OFFSET, subqueries, WITH, UNION/INTERSECT/EXCEPT, window functions.
   Statements: INSERT, UPDATE, DELETE, CREATE/ALTER/DROP TABLE, CREATE/DROP VIEW,
   CREATE/DROP INDEX, BEGIN/COMMIT/ROLLBACK. */
(function (root) {
  const E = m => { const e = new Error(m); e.sql = 1; return e; };
  const KW = new Set(`SELECT DISTINCT FROM WHERE GROUP BY HAVING ORDER ASC DESC LIMIT OFFSET AND OR NOT AS LIKE IN IS NULL
    BETWEEN TRUE FALSE JOIN INNER LEFT RIGHT FULL OUTER CROSS ON WITH EXISTS OVER PARTITION CASE WHEN THEN ELSE END
    UNION ALL INTERSECT EXCEPT ANY SOME INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER ADD COLUMN DROP VIEW
    INDEX PRIMARY KEY FOREIGN REFERENCES UNIQUE CHECK DEFAULT BEGIN COMMIT ROLLBACK IF RENAME TO TRANSACTION START`.split(/\s+/));
  const AGG = ['count', 'sum', 'avg', 'min', 'max'];
  const WIN = ['row_number', 'rank', 'dense_rank', 'lag', 'lead'];
  const nn = v => v != null;

  /* ---------- dates ---------- */
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
  const toDays = s => Date.parse(s + 'T00:00:00Z') / 864e5;
  const fromDays = n => new Date(Math.round(n) * 864e5).toISOString().slice(0, 10);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function datePart(f, d) {
    if (d == null || f == null) return null;
    if (!isDate(d)) throw E(`${JSON.stringify(d)} isn't a date. Dates look like '2026-11-05'.`);
    const x = new Date(d + 'T00:00:00Z'), F = String(f).toLowerCase();
    switch (F) {
      case 'year': return x.getUTCFullYear();
      case 'month': return x.getUTCMonth() + 1;
      case 'day': return x.getUTCDate();
      case 'dow': return x.getUTCDay();
      case 'quarter': return Math.floor(x.getUTCMonth() / 3) + 1;
      case 'doy': return Math.round(toDays(d) - toDays(d.slice(0, 4) + '-01-01')) + 1;
      default: throw E(`EXTRACT supports year, month, day, quarter, dow (day of week) and doy, not "${f}".`);
    }
  }

  const FN = {
    upper: s => s == null ? null : String(s).toUpperCase(),
    lower: s => s == null ? null : String(s).toLowerCase(),
    initcap: s => s == null ? null : String(s).toLowerCase().replace(/(^|[^a-z0-9])([a-z])/g, (m, a, b) => a + b.toUpperCase()),
    length: s => s == null ? null : String(s).length,
    trim: s => s == null ? null : String(s).trim(),
    ltrim: s => s == null ? null : String(s).replace(/^\s+/, ''),
    rtrim: s => s == null ? null : String(s).replace(/\s+$/, ''),
    replace: (s, a, b) => s == null || a == null || b == null ? null : String(s).split(String(a)).join(String(b)),
    substring: (s, st, len) => {
      if (s == null || st == null) return null;
      const str = String(s), to = len == null ? Infinity : st + len;
      if (len != null && len < 0) throw E('SUBSTRING length can\'t be negative.');
      return str.slice(Math.max(st, 1) - 1, Math.max(to - 1, 0));
    },
    strpos: (s, x) => s == null || x == null ? null : String(s).indexOf(String(x)) + 1,
    concat: (...a) => a.filter(nn).map(String).join(''),
    abs: n => n == null ? null : Math.abs(n),
    round: (n, d = 0) => n == null ? null : Math.round(n * 10 ** d) / 10 ** d,
    ceil: n => n == null ? null : Math.ceil(n),
    floor: n => n == null ? null : Math.floor(n),
    mod: (a, b) => a == null || b == null ? null : a % b,
    coalesce: (...a) => { for (const v of a) if (v != null) return v; return null; },
    nullif: (a, b) => a === b ? null : a,
    greatest: (...a) => { const v = a.filter(nn); return v.length ? v.reduce((m, x) => x > m ? x : m) : null; },
    least: (...a) => { const v = a.filter(nn); return v.length ? v.reduce((m, x) => x < m ? x : m) : null; },
    date_part: (f, d) => datePart(f, d)
  };
  FN.substr = FN.substring;
  FN.ceiling = FN.ceil;

  /* ---------- types ---------- */
  const TYPES = { int: 'integer', integer: 'integer', bigint: 'integer', smallint: 'integer', serial: 'serial', bigserial: 'serial', text: 'text', varchar: 'text', char: 'text', character: 'text', numeric: 'numeric', decimal: 'numeric', real: 'numeric', float: 'numeric', double: 'numeric', date: 'date', boolean: 'boolean', bool: 'boolean' };
  const typeLabel = c => c.base === 'text' && c.len ? `varchar(${c.len})` : c.base;
  function castTo(v, ty, col) {
    if (v == null) return null;
    const who = col ? `Column "${col}"` : 'That value';
    switch (ty.base) {
      case 'integer': case 'serial':
        if (typeof v === 'number') return Math.round(v);
        if (typeof v === 'string' && /^\s*-?\d+\s*$/.test(v)) return parseInt(v, 10);
        if (typeof v === 'boolean') return v ? 1 : 0;
        throw E(`${who} holds whole numbers, so ${JSON.stringify(v)} doesn't fit.`);
      case 'numeric':
        if (typeof v === 'number') return v;
        if (typeof v === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(v)) return parseFloat(v);
        throw E(`${who} holds numbers, so ${JSON.stringify(v)} doesn't fit.`);
      case 'text': {
        const s = typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(v) : String(v);
        if (ty.len && s.length > ty.len) throw E(`'${s}' is too long${col ? ` for "${col}"` : ''}: at most ${ty.len} characters are allowed.`);
        return s;
      }
      case 'date':
        if (isDate(v)) return v;
        throw E(`${JSON.stringify(v)} isn't a valid date. Write dates as 'YYYY-MM-DD'.`);
      case 'boolean':
        if (typeof v === 'boolean') return v;
        if (/^(t|true|yes|1)$/i.test(String(v))) return true;
        if (/^(f|false|no|0)$/i.test(String(v))) return false;
        throw E(`${JSON.stringify(v)} isn't true or false.`);
    }
    return v;
  }

  /* ---------- lexer ---------- */
  function lex(s) {
    const re = /\s*(?:(--[^\n]*)|('(?:[^']|'')*')|(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(<=|>=|<>|!=|\|\||::|[=<>*(),;+\-\/.%]))/y;
    const out = [];
    while (re.lastIndex < s.length) {
      const at = re.lastIndex, m = re.exec(s);
      if (!m) {
        if (/^\s*$/.test(s.slice(at))) break;
        const bad = s.slice(at).trim();
        throw E(bad[0] === "'" ? 'A text value is missing its closing quote.' : bad[0] === '"' ? 'Use single quotes for text, like \'Lamp\'.' : `I don't understand "${bad.slice(0, 12)}".`);
      }
      if (m[1]) continue;
      if (m[2]) out.push({ t: 'str', v: m[2].slice(1, -1).replace(/''/g, "'") });
      else if (m[3]) out.push({ t: 'num', v: +m[3], dec: m[3].includes('.') });
      else if (m[4]) { const u = m[4].toUpperCase(); out.push(KW.has(u) ? { t: 'kw', v: u } : { t: 'id', v: m[4].toLowerCase() }); }
      else if (m[5]) out.push({ t: 'op', v: m[5] });
    }
    return out;
  }

  /* ---------- parser ---------- */
  function parseScript(src) {
    const T = lex(src); let p = 0;
    const is = (t, v) => T[p] && T[p].t === t && (v == null || T[p].v === v);
    const kw = v => is('kw', v), op = v => is('op', v);
    const near = () => T[p] ? `near "${T[p].v}"` : 'at the end';
    const eat = (t, v, m1, m2) => { const msg = m2 || m1; if (!is(t, v)) throw E(msg || `Expected ${v || t} ${near()}.`); return T[p++]; };
    const startsQuery = () => kw('SELECT') || kw('WITH');
    const text = (a, b) => T.slice(a, b).map(t => t.t === 'str' ? `'${t.v.replace(/'/g, "''")}'` : t.v).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/ ,/g, ',');
    const label = e => e.k === 'col' ? e.c : (e.k === 'agg' || e.k === 'fn' || e.k === 'win') ? e.f : e.k === 'case' ? 'case' : e.k === 'cast' ? (e.e.k === 'col' ? e.e.c : e.type.base) : e.k === 'today' ? 'current_date' : '?column?';
    const orderList = () => { const o = []; do { if (o.length) p++; const e = expr(); let desc = false; if (kw('ASC')) p++; else if (kw('DESC')) { p++; desc = true; } o.push({ e, desc }); } while (op(',')); return o; };
    const idList = what => { eat('op', '(', null, `Put the ${what || 'column names'} in parentheses.`); const l = [eat('id', null, 'Expected a column name.').v]; while (op(',')) { p++; l.push(eat('id', null, 'Expected a column name.').v); } eat('op', ')', null, 'A list is missing its closing ")".'); return l; };
    const typeName = col => {
      const t = eat('id', null, `${col ? `Column "${col}"` : 'This'} needs a type, like INTEGER, TEXT, NUMERIC, DATE or BOOLEAN.`).v;
      if (!TYPES[t]) throw E(`"${t}" isn't a type this course knows. Try INTEGER, SERIAL, TEXT, VARCHAR(n), NUMERIC, DATE or BOOLEAN.`);
      if (t === 'double' && is('id', 'precision')) p++;
      if (t === 'character' && is('id', 'varying')) p++;
      const ty = { base: TYPES[t] };
      if (op('(')) { p++; const n = eat('num', null, 'Expected a number inside the type\'s brackets.').v; if (op(',')) { p++; eat('num'); } eat('op', ')'); if (ty.base === 'text') ty.len = n; }
      return ty;
    };

    const query = () => {
      const ctes = [];
      if (kw('WITH')) {
        p++;
        do {
          if (ctes.length) p++;
          const name = eat('id', null, 'Expected a name after WITH.').v;
          eat('kw', 'AS', null, `Expected AS after "${name}".`);
          eat('op', '(', null, 'Put the CTE query in parentheses.');
          const sub = query();
          eat('op', ')', null, 'The CTE is missing its closing ")".');
          ctes.push({ name, q: sub });
        } while (op(','));
      }
      const parts = [core()], ops = [];
      while (kw('UNION') || kw('INTERSECT') || kw('EXCEPT')) {
        const o = T[p++].v; let all = false;
        if (kw('ALL')) { p++; all = true; }
        ops.push({ o, all });
        if (!kw('SELECT')) throw E(`Expected SELECT after ${o}.`);
        parts.push(core());
      }
      let order = null, limit = null, offset = null;
      if (kw('ORDER')) { p++; eat('kw', 'BY'); order = orderList(); }
      if (kw('LIMIT')) { p++; limit = eat('num', null, 'LIMIT needs a number.').v; }
      if (kw('OFFSET')) { p++; offset = eat('num', null, 'OFFSET needs a number.').v; }
      if (parts.length === 1) return Object.assign(parts[0], { ctes, order, limit, offset });
      return { kind: 'set', ctes, parts, ops, order, limit, offset, joins: [], cols: parts[0].cols };
    };
    const core = () => {
      const q = { kind: 'core', ctes: [], joins: [] };
      eat('kw', 'SELECT', null, 'Queries start with SELECT.');
      if (kw('DISTINCT')) { p++; q.distinct = true; }
      q.cols = [];
      do {
        if (q.cols.length) p++;
        if (op('*')) { p++; q.cols.push({ star: true }); }
        else if (is('id') && T[p + 1] && T[p + 1].v === '.' && T[p + 2] && T[p + 2].v === '*') { q.cols.push({ star: true, t: T[p].v }); p += 3; }
        else {
          if (kw('FROM')) throw E('SELECT needs at least one column (or *) before FROM.');
          const e = expr(); let name;
          if (kw('AS')) { p++; name = eat('id', null, 'Expected a name after AS.').v; }
          else if (is('id')) name = T[p++].v;
          q.cols.push({ e, name: name || label(e) });
        }
      } while (op(','));
      if (kw('FROM')) {
        p++;
        q.from = source();
        for (;;) {
          let type = null;
          if (op(',')) { p++; q.joins.push({ type: 'cross', src: source() }); continue; }
          if (kw('JOIN')) { p++; type = 'inner'; }
          else if (kw('INNER')) { p++; eat('kw', 'JOIN'); type = 'inner'; }
          else if (kw('LEFT')) { p++; if (kw('OUTER')) p++; eat('kw', 'JOIN'); type = 'left'; }
          else if (kw('CROSS')) { p++; eat('kw', 'JOIN'); q.joins.push({ type: 'cross', src: source() }); continue; }
          else if (kw('RIGHT') || kw('FULL')) throw E(`This course covers INNER, LEFT and CROSS JOIN. Swap the two tables and use LEFT JOIN instead of ${T[p].v} JOIN.`);
          if (!type) break;
          const src = source();
          eat('kw', 'ON', null, 'A JOIN needs ON, saying which rows belong together.');
          q.joins.push({ type, src, on: expr() });
        }
      } else {
        q.from = null;
        if (is('id')) throw E(T[p + 1] && T[p + 1].v === 'FROM' ? `Missing a comma near "${T[p].v}"?` : `Missing FROM before "${T[p].v}"?`);
      }
      if (kw('WHERE')) { if (!q.from) throw E('WHERE needs a FROM: which table should be filtered?'); p++; q.where = expr(); }
      if (kw('GROUP')) { p++; eat('kw', 'BY'); q.group = [expr()]; while (op(',')) { p++; q.group.push(expr()); } }
      if (kw('HAVING')) { p++; q.having = expr(); }
      return q;
    };
    const source = () => {
      let s;
      if (op('(')) {
        p++;
        if (!startsQuery()) throw E('Expected a subquery after "(".');
        s = { kind: 'sub', q: query() };
        eat('op', ')', null, 'The subquery is missing its closing ")".');
      } else s = { kind: 'table', name: eat('id', null, `Expected a table name ${near()}.`).v };
      if (kw('AS')) { p++; s.alias = eat('id', null, 'Expected an alias after AS.').v; }
      else if (is('id')) s.alias = T[p++].v;
      if (!s.alias) s.alias = s.kind === 'table' ? s.name : 'subquery';
      return s;
    };
    const expr = () => orE();
    const orE = () => { let l = andE(); while (kw('OR')) { p++; l = { k: 'or', l, r: andE() }; } return l; };
    const andE = () => { let l = notE(); while (kw('AND')) { p++; l = { k: 'and', l, r: notE() }; } return l; };
    const notE = () => { if (kw('NOT')) { p++; return { k: 'not', e: notE() }; } return cmp(); };
    const cmp = () => {
      let l = add();
      for (;;) {
        if (is('op') && ['=', '<>', '!=', '<', '>', '<=', '>='].includes(T[p].v)) {
          const o = T[p++].v;
          if (kw('ANY') || kw('SOME') || kw('ALL')) {
            const all = T[p].v === 'ALL'; p++;
            eat('op', '(', null, `${all ? 'ALL' : 'ANY'} needs a subquery in parentheses.`);
            if (!startsQuery()) throw E(`${all ? 'ALL' : 'ANY'} needs a subquery, like (SELECT price FROM products).`);
            const sq = query(); eat('op', ')');
            l = { k: 'quant', o, l, q: sq, all }; continue;
          }
          l = { k: 'cmp', o, l, r: add() }; continue;
        }
        let neg = false;
        if (kw('NOT') && T[p + 1] && T[p + 1].t === 'kw' && ['LIKE', 'IN', 'BETWEEN'].includes(T[p + 1].v)) { neg = true; p++; }
        if (kw('LIKE')) { p++; l = { k: 'like', l, r: add(), neg }; continue; }
        if (kw('IN')) {
          p++; eat('op', '(', null, 'IN needs a list in parentheses.');
          if (startsQuery()) { const sq = query(); eat('op', ')', null, 'The subquery is missing its closing ")".'); l = { k: 'insub', l, q: sq, neg }; continue; }
          const list = [expr()]; while (op(',')) { p++; list.push(expr()); }
          eat('op', ')'); l = { k: 'in', l, list, neg }; continue;
        }
        if (kw('BETWEEN')) { p++; const a = add(); eat('kw', 'AND'); const b = add(); l = { k: 'btw', l, a, b, neg }; continue; }
        if (kw('IS')) { p++; let n = false; if (kw('NOT')) { p++; n = true; } eat('kw', 'NULL', null, 'Expected NULL after IS.'); l = { k: 'isnull', e: l, neg: n }; continue; }
        return l;
      }
    };
    const add = () => { let l = mul(); while (op('+') || op('-') || op('||')) { const o = T[p++].v; l = { k: 'bin', o, l, r: mul() }; } return l; };
    const mul = () => { let l = post(); while (op('*') || op('/') || op('%')) { const o = T[p++].v; l = { k: 'bin', o, l, r: post() }; } return l; };
    const post = () => { let e = prim(); while (op('::')) { p++; e = { k: 'cast', e, type: typeName() }; } return e; };
    const prim = () => {
      const t = T[p]; if (!t) throw E('The statement ends too early.');
      if (t.t === 'num') { p++; return { k: 'lit', v: t.v, dec: t.dec }; }
      if (t.t === 'str') { p++; return { k: 'lit', v: t.v }; }
      if (kw('NULL')) { p++; return { k: 'lit', v: null }; }
      if (kw('TRUE') || kw('FALSE')) { p++; return { k: 'lit', v: t.v === 'TRUE' }; }
      if (op('-')) { p++; return { k: 'neg', e: post() }; }
      if (kw('EXISTS')) { p++; eat('op', '(', null, 'EXISTS needs a subquery in parentheses.'); const sq = query(); eat('op', ')'); return { k: 'exists', q: sq }; }
      if (kw('CASE')) {
        p++; let base = null; if (!kw('WHEN')) base = expr();
        const whens = [];
        while (kw('WHEN')) { p++; const w = expr(); eat('kw', 'THEN', null, 'Each WHEN needs a THEN.'); whens.push([w, expr()]); }
        if (!whens.length) throw E('CASE needs at least one WHEN.');
        let els = null; if (kw('ELSE')) { p++; els = expr(); }
        eat('kw', 'END', null, 'CASE must finish with END.');
        return { k: 'case', base, whens, els };
      }
      if (op('(')) {
        p++;
        if (startsQuery()) { const sq = query(); eat('op', ')', null, 'The subquery is missing its closing ")".'); return { k: 'sub', q: sq }; }
        const e = expr(); eat('op', ')', null, 'A bracket is missing its closing ")".'); return e;
      }
      if (t.t === 'id') {
        p++;
        if (t.v === 'date' && is('str')) { const v = T[p++].v; if (!isDate(v)) throw E(`'${v}' isn't a valid date. Write dates as 'YYYY-MM-DD'.`); return { k: 'lit', v }; }
        if (t.v === 'current_date') return { k: 'today' };
        if (t.v === 'extract' && op('(')) {
          p++;
          if (!T[p] || T[p].t === 'op') throw E('Write EXTRACT(MONTH FROM some_date).');
          const field = String(T[p++].v).toLowerCase();
          eat('kw', 'FROM', null, 'Write EXTRACT(MONTH FROM some_date).');
          const e = expr(); eat('op', ')');
          return { k: 'fn', f: 'date_part', args: [{ k: 'lit', v: field }, e], label: field };
        }
        if (t.v === 'cast' && op('(')) {
          p++; const e = expr(); eat('kw', 'AS', null, 'Write CAST(value AS type).'); const type = typeName(); eat('op', ')');
          return { k: 'cast', e, type };
        }
        if (op('(')) {
          p++; const f = t.v;
          if (!FN[f] && !AGG.includes(f) && !WIN.includes(f)) throw E(`There's no function called ${f.toUpperCase()}().`);
          const args = []; let star = false, dist = false;
          if (op('*')) { p++; star = true; }
          else if (!op(')')) { if (kw('DISTINCT')) { p++; dist = true; } args.push(expr()); while (op(',')) { p++; args.push(expr()); } }
          eat('op', ')', null, `${f.toUpperCase()}( is missing its closing ")".`);
          if (kw('OVER')) {
            p++; eat('op', '(', null, 'OVER needs parentheses, even if empty: OVER ().');
            const part = []; let ord = [];
            if (kw('PARTITION')) { p++; eat('kw', 'BY'); part.push(expr()); while (op(',')) { p++; part.push(expr()); } }
            if (kw('ORDER')) { p++; eat('kw', 'BY'); ord = orderList(); }
            eat('op', ')', null, 'OVER ( is missing its closing ")".');
            if ((f === 'lag' || f === 'lead') && !args.length) throw E(`${f.toUpperCase()}() needs a column, like ${f.toUpperCase()}(price).`);
            if (FN[f]) throw E(`${f.toUpperCase()}() isn't a window function.`);
            return { k: 'win', f, args, star, part, ord };
          }
          if (WIN.includes(f)) throw E(`${f.toUpperCase()}() needs OVER (...) after it.`);
          if (AGG.includes(f) && !star && args.length !== 1) throw E(`${f.toUpperCase()}() takes one column.`);
          return { k: AGG.includes(f) ? 'agg' : 'fn', f, args, star, dist };
        }
        if (op('.')) { p++; return { k: 'col', t: t.v, c: eat('id', null, 'Expected a column name after ".".').v }; }
        return { k: 'col', t: null, c: t.v };
      }
      if (t.t === 'kw') throw E(`"${t.v}" is in an unexpected place${T[p - 1] ? ' after "' + T[p - 1].v + '"' : ''}. Is a clause in the wrong order, or a comma missing?`);
      throw E(`Unexpected "${t.v}".`);
    };

    /* statements */
    const colDef = () => {
      const name = eat('id', null, 'Expected a column name.').v;
      const c = { name, ...typeName(name) };
      for (;;) {
        if (kw('PRIMARY')) { p++; eat('kw', 'KEY'); c.pk = true; continue; }
        if (kw('NOT')) { p++; eat('kw', 'NULL', null, 'Expected NULL after NOT.'); c.notnull = true; continue; }
        if (kw('NULL')) { p++; continue; }
        if (kw('UNIQUE')) { p++; c.unique = true; continue; }
        if (kw('DEFAULT')) { p++; c.def = post(); continue; }
        if (kw('CHECK')) { p++; eat('op', '(', null, 'CHECK needs a condition in parentheses.'); const a = p; c.check = expr(); c.checkText = text(a, p); eat('op', ')'); continue; }
        if (kw('REFERENCES')) { p++; const t = eat('id', null, 'Expected a table name after REFERENCES.').v; c.ref = { t, c: op('(') ? idList()[0] : null }; continue; }
        break;
      }
      return c;
    };
    const statement = () => {
      if (startsQuery()) return { kind: 'select', q: query() };
      if (kw('INSERT')) {
        p++; eat('kw', 'INTO', null, 'Write INSERT INTO table_name.');
        const t = eat('id', null, 'Expected a table name after INSERT INTO.').v;
        const cols = op('(') ? idList() : null;
        if (kw('VALUES')) {
          p++; const rows = [];
          do {
            if (rows.length) p++;
            eat('op', '(', null, 'Each row of VALUES goes in parentheses.');
            const val = () => { if (kw('DEFAULT')) { p++; return { k: 'default' }; } return expr(); };
            const r = [val()]; while (op(',')) { p++; r.push(val()); }
            eat('op', ')', null, 'A VALUES row is missing its closing ")".');
            rows.push(r);
          } while (op(','));
          return { kind: 'insert', t, cols, rows };
        }
        if (startsQuery()) return { kind: 'insert', t, cols, q: query() };
        throw E('INSERT needs VALUES (...) or a SELECT.');
      }
      if (kw('UPDATE')) {
        p++; const t = eat('id', null, 'Expected a table name after UPDATE.').v;
        eat('kw', 'SET', null, 'UPDATE needs SET column = value.');
        const sets = [];
        do { if (sets.length) p++; const c = eat('id', null, 'Expected a column name after SET.').v; eat('op', '=', null, `Write SET ${c} = new_value.`); sets.push({ c, e: expr() }); } while (op(','));
        const s = { kind: 'update', t, sets };
        if (kw('WHERE')) { p++; s.where = expr(); }
        return s;
      }
      if (kw('DELETE')) {
        p++; eat('kw', 'FROM', null, 'Write DELETE FROM table_name.');
        const s = { kind: 'delete', t: eat('id', null, 'Expected a table name after DELETE FROM.').v };
        if (kw('WHERE')) { p++; s.where = expr(); }
        return s;
      }
      if (kw('CREATE')) {
        p++;
        let orRep = false;
        if (kw('OR')) { p++; if (!is('id', 'replace')) throw E('Expected OR REPLACE.'); p++; orRep = true; }
        if (kw('TABLE')) {
          p++; let ine = false;
          if (kw('IF')) { p++; eat('kw', 'NOT'); eat('kw', 'EXISTS'); ine = true; }
          const t = eat('id', null, 'Expected a table name after CREATE TABLE.').v;
          eat('op', '(', null, 'The column definitions go in parentheses.');
          const cols = [], cons = [];
          do {
            if (cols.length || cons.length) p++;
            if (kw('PRIMARY')) { p++; eat('kw', 'KEY'); cons.push({ pk: idList() }); }
            else if (kw('UNIQUE')) { p++; cons.push({ unique: idList() }); }
            else if (kw('CHECK')) { p++; eat('op', '('); const a = p; const e = expr(); cons.push({ check: e, text: text(a, p) }); eat('op', ')'); }
            else if (kw('FOREIGN')) { p++; eat('kw', 'KEY'); const c = idList(); eat('kw', 'REFERENCES'); const rt = eat('id').v; cons.push({ fk: { cols: c, t: rt, rc: op('(') ? idList() : null } }); }
            else cols.push(colDef());
          } while (op(','));
          eat('op', ')', null, 'The column list is missing its closing ")". Check for a missing comma too.');
          return { kind: 'create', t, cols, cons, ine };
        }
        if (kw('VIEW')) { p++; const v = eat('id', null, 'Expected a view name.').v; eat('kw', 'AS', null, 'Write CREATE VIEW name AS SELECT …'); return { kind: 'cview', v, q: query(), orRep }; }
        let uniq = false;
        if (kw('UNIQUE')) { p++; uniq = true; }
        if (kw('INDEX')) {
          p++; let name = null;
          if (is('id')) name = T[p++].v;
          eat('kw', 'ON', null, 'Write CREATE INDEX name ON table (column).');
          const t = eat('id', null, 'Expected a table name after ON.').v;
          return { kind: 'cindex', name, t, cols: idList(), uniq };
        }
        throw E('After CREATE, write TABLE, VIEW or INDEX.');
      }
      if (kw('ALTER')) {
        p++; eat('kw', 'TABLE', null, 'Write ALTER TABLE table_name …');
        const t = eat('id', null, 'Expected a table name.').v;
        if (kw('ADD')) { p++; if (kw('COLUMN')) p++; return { kind: 'addcol', t, col: colDef() }; }
        if (kw('DROP')) { p++; if (kw('COLUMN')) p++; return { kind: 'dropcol', t, c: eat('id', null, 'Expected the column to drop.').v }; }
        if (kw('RENAME')) {
          p++;
          if (kw('TO')) { p++; return { kind: 'rentable', t, to: eat('id').v }; }
          if (kw('COLUMN')) p++;
          const a = eat('id').v; eat('kw', 'TO', null, `Write RENAME ${a} TO new_name.`);
          return { kind: 'rencol', t, a, b: eat('id').v };
        }
        throw E('Here ALTER TABLE supports ADD COLUMN, DROP COLUMN, RENAME COLUMN and RENAME TO.');
      }
      if (kw('DROP')) {
        p++;
        const what = kw('TABLE') ? 'table' : kw('VIEW') ? 'view' : kw('INDEX') ? 'index' : null;
        if (!what) throw E('After DROP, write TABLE, VIEW or INDEX.');
        p++; let ie = false;
        if (kw('IF')) { p++; eat('kw', 'EXISTS'); ie = true; }
        const names = [eat('id', null, `Expected a ${what} name.`).v]; while (op(',')) { p++; names.push(eat('id').v); }
        return { kind: 'drop', what, names, ie };
      }
      if (kw('BEGIN') || kw('START')) { p++; if (kw('TRANSACTION')) p++; return { kind: 'begin' }; }
      if (kw('COMMIT')) { p++; if (kw('TRANSACTION')) p++; return { kind: 'commit' }; }
      if (kw('ROLLBACK')) { p++; if (kw('TRANSACTION')) p++; return { kind: 'rollback' }; }
      throw E(`Statements start with SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER or DROP${T[p] ? `, not "${T[p].v}"` : ''}.`);
    };

    const stmts = [];
    while (p < T.length) {
      if (op(';')) { p++; continue; }
      stmts.push(statement());
      if (p < T.length) {
        if (op(';')) p++;
        else throw E(`Unexpected "${T[p].v}". Clauses go in this order: SELECT, FROM, JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT. Separate statements with ";".`);
      }
    }
    if (!stmts.length) throw E('Write a query first.');
    return stmts;
  }

  /* ---------- tree helpers ---------- */
  const kids = e => {
    const k = [];
    for (const n of ['l', 'r', 'e', 'a', 'b', 'base', 'els']) if (e[n]) k.push(e[n]);
    (e.list || []).forEach(x => k.push(x));
    (e.args || []).forEach(x => k.push(x));
    (e.whens || []).forEach(w => k.push(w[0], w[1]));
    (e.part || []).forEach(x => k.push(x));
    (e.ord || []).forEach(o => k.push(o.e));
    return k;
  };
  const walk = (e, f, skip) => { if (!e) return; f(e); if (skip && skip(e)) return; kids(e).forEach(x => walk(x, f, skip)); };
  const has = (e, k, skip) => { let h = false; walk(e, x => { if (x.k === k) h = true; }, skip); return h; };
  const noWin = x => x.k === 'win';
  const exprsOf = q => q.kind === 'set' ? [] : [...q.cols.filter(c => c.e).map(c => c.e), q.where, q.having, ...(q.group || []), ...(q.order || []).map(o => o.e), ...q.joins.map(j => j.on)].filter(Boolean);
  function tablesOf(q, db, acc = new Set(), cte = new Set()) {
    const names = new Set(cte);
    q.ctes.forEach(c => { tablesOf(c.q, db, acc, names); names.add(c.name); });
    if (q.kind === 'set') { q.parts.forEach(x => tablesOf(x, db, acc, names)); return acc; }
    [q.from, ...q.joins.map(j => j.src)].filter(Boolean).forEach(s => {
      if (s.kind === 'sub') tablesOf(s.q, db, acc, names);
      else if (!names.has(s.name)) { if (db && db.views[s.name]) tablesOf(db.views[s.name].q, db, acc); else acc.add(s.name); }
    });
    exprsOf(q).forEach(e => walk(e, n => { if (n.q) tablesOf(n.q, db, acc, names); }));
    return acc;
  }
  function tablesOfStmt(s, db) {
    const acc = new Set();
    const ex = e => walk(e, n => { if (n.q) tablesOf(n.q, db, acc); });
    switch (s.kind) {
      case 'select': case 'cview': tablesOf(s.q, db, acc); break;
      case 'insert': acc.add(s.t); if (s.q) tablesOf(s.q, db, acc); (s.rows || []).flat().forEach(ex); break;
      case 'update': acc.add(s.t); s.sets.forEach(x => ex(x.e)); ex(s.where); break;
      case 'delete': acc.add(s.t); ex(s.where); break;
      case 'create': case 'addcol': case 'dropcol': case 'rencol': case 'cindex': acc.add(s.t); break;
      case 'rentable': acc.add(s.to); break;
    }
    return [...acc];
  }

  /* ---------- evaluation ---------- */
  const tname = v => typeof v === 'number' ? 'a number' : typeof v === 'boolean' ? 'true/false' : 'text';
  const cmpV = (a, b) => a === b ? 0 : a == null ? 1 : b == null ? -1 : a < b ? -1 : 1;
  const isDec = n => (n.k === 'lit' && n.dec) || (n.k === 'cast' && n.type.base === 'numeric') || ((n.k === 'agg' || n.k === 'win') && n.f === 'avg') || (n.k === 'bin' && (isDec(n.l) || isDec(n.r)));
  function match(e, srcs) {
    if (e.t) {
      const s = srcs.find(s => s.alias === e.t);
      if (!s) return null;
      if (!s.cols.includes(e.c)) throw E(`Column "${e.t}.${e.c}" does not exist. ${s.alias} has: ${s.cols.join(', ')}.`);
      return s;
    }
    const m = srcs.filter(s => s.cols.includes(e.c));
    if (m.length > 1) throw E(`"${e.c}" is ambiguous: ${m.map(s => s.alias).join(' and ')} both have it. Write ${m[0].alias}.${e.c} to pick one.`);
    return m[0] || null;
  }
  function unknownCol(e, c) {
    if (e.t) { let k = c; while (k) { if (k.srcs.some(s => s.alias === e.t)) break; k = k.outer; } if (!k) return E(`There's no table or alias called "${e.t}" in this query.`); }
    const all = c.srcs.flatMap(s => s.cols.map(x => c.srcs.length > 1 ? s.alias + '.' + x : x));
    if (!all.length) return E(`Column "${e.c}" does not exist: this query has no FROM, so there are no columns to read.`);
    return E(`Column "${e.t ? e.t + '.' : ''}${e.c}" does not exist. Available: ${all.join(', ')}.${/^[A-Z]/.test(e.c) ? '' : ''}`);
  }
  function lookup(e, c) {
    if (c.out && !e.t && Object.prototype.hasOwnProperty.call(c.out, e.c)) return c.out[e.c];
    for (let k = c; k; k = k.outer) {
      const s = match(e, k.srcs);
      if (s) { const r = k.env[s.alias]; return r ? (r[e.c] ?? null) : null; }
    }
    throw unknownCol(e, c);
  }
  function aggCalc(f, vs, dist) {
    vs = vs.filter(nn);
    if (dist) vs = [...new Set(vs)];
    if (f === 'count') return vs.length;
    if (!vs.length) return null;
    if ((f === 'sum' || f === 'avg') && vs.some(v => typeof v !== 'number')) throw E(`${f.toUpperCase()}() needs a number column.`);
    if (f === 'sum') return vs.reduce((s, v) => s + v, 0);
    if (f === 'avg') return vs.reduce((s, v) => s + v, 0) / vs.length;
    return vs.reduce((m, v) => (f === 'min' ? v < m : v > m) ? v : m);
  }
  const subRun = (q, c) => runQ(q, c.rt, c);
  const oneCol = r => { if (r.cols.length !== 1) throw E('A subquery used as a value must return exactly one column.'); };
  function compare(o, a, b) {
    if (a == null || b == null) return null;
    if (typeof a !== typeof b) throw E(`Can't compare ${tname(a)} with ${tname(b)}. Check your quotes: text needs 'single quotes', numbers don't.`);
    switch (o) { case '=': return a === b; case '<>': case '!=': return a !== b; case '<': return a < b; case '>': return a > b; case '<=': return a <= b; default: return a >= b; }
  }

  function ev(e, c) {
    switch (e.k) {
      case 'lit': return e.v;
      case 'today': return today();
      case 'col': return lookup(e, c);
      case 'neg': { const v = ev(e.e, c); if (v != null && typeof v !== 'number') throw E('Only numbers can be negative.'); return v == null ? null : -v; }
      case 'bin': {
        const a = ev(e.l, c), b = ev(e.r, c);
        if (a == null || b == null) return null;
        if (e.o === '||') return (typeof a === 'number' ? String(a) : String(a)) + String(b);
        if (isDate(a) && typeof b === 'number' && (e.o === '+' || e.o === '-')) return fromDays(toDays(a) + (e.o === '+' ? b : -b));
        if (typeof a === 'number' && isDate(b) && e.o === '+') return fromDays(toDays(b) + a);
        if (isDate(a) && isDate(b) && e.o === '-') return Math.round(toDays(a) - toDays(b));
        if (typeof a !== 'number' || typeof b !== 'number') throw E(`Can't do maths with ${typeof a === 'number' ? tname(b) : tname(a)} (${JSON.stringify(typeof a === 'number' ? b : a)}). To join text together, use ||.`);
        if ((e.o === '/' || e.o === '%') && b === 0) throw E('Division by zero.');
        if (e.o === '/' && Number.isInteger(a) && Number.isInteger(b) && !isDec(e.l) && !isDec(e.r)) return Math.trunc(a / b);
        return e.o === '+' ? a + b : e.o === '-' ? a - b : e.o === '*' ? a * b : e.o === '%' ? a % b : a / b;
      }
      case 'cmp': return compare(e.o, ev(e.l, c), ev(e.r, c));
      case 'quant': {
        const a = ev(e.l, c), res = subRun(e.q, c); oneCol(res);
        const rs = res.rows.map(x => compare(e.o, a, x[0]));
        if (e.all) { if (rs.includes(false)) return false; return rs.includes(null) ? null : true; }
        if (rs.includes(true)) return true; return rs.includes(null) ? null : false;
      }
      case 'and': { const a = ev(e.l, c), b = ev(e.r, c); if (a === false || b === false) return false; return a == null || b == null ? null : true; }
      case 'or': { const a = ev(e.l, c), b = ev(e.r, c); if (a === true || b === true) return true; return a == null || b == null ? null : false; }
      case 'not': { const a = ev(e.e, c); return a == null ? null : !a; }
      case 'like': {
        const a = ev(e.l, c), b = ev(e.r, c);
        if (a == null || b == null) return null;
        const re = new RegExp('^' + String(b).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 's');
        const r = re.test(String(a)); return e.neg ? !r : r;
      }
      case 'in': { const a = ev(e.l, c); if (a == null) return null; const vs = e.list.map(x => ev(x, c)); const r = vs.includes(a); if (!r && vs.includes(null)) return null; return e.neg ? !r : r; }
      case 'insub': { const a = ev(e.l, c); if (a == null) return null; const res = subRun(e.q, c); oneCol(res); const vs = res.rows.map(x => x[0]); const r = vs.includes(a); if (!r && vs.includes(null)) return null; return e.neg ? !r : r; }
      case 'exists': return subRun(e.q, c).rows.length > 0;
      case 'sub': {
        const res = subRun(e.q, c); oneCol(res);
        if (res.rows.length > 1) throw E('This subquery returned more than one row, but only one value fits here. Use IN or ANY, or narrow it down.');
        return res.rows.length ? res.rows[0][0] : null;
      }
      case 'btw': { const a = ev(e.l, c), lo = ev(e.a, c), hi = ev(e.b, c); if (a == null || lo == null || hi == null) return null; const r = a >= lo && a <= hi; return e.neg ? !r : r; }
      case 'isnull': { const v = ev(e.e, c); return e.neg ? v != null : v == null; }
      case 'case': {
        const bv = e.base ? ev(e.base, c) : undefined;
        for (const [w, t] of e.whens) { if (e.base ? (bv != null && bv === ev(w, c)) : ev(w, c) === true) return ev(t, c); }
        return e.els ? ev(e.els, c) : null;
      }
      case 'cast': return castTo(ev(e.e, c), e.type);
      case 'fn': return FN[e.f](...e.args.map(x => ev(x, c)));
      case 'agg': {
        if (!c.group) throw E(`${e.f.toUpperCase()}() can't be used here. Aggregates go in SELECT or HAVING; filter groups with HAVING.`);
        if (e.star) return c.group.length;
        return aggCalc(e.f, c.group.map(g => ev(e.args[0], { ...c, env: g, group: null })), e.dist);
      }
      case 'win':
        if (!c.win || !c.win.has(e)) throw E('Window functions can only go in SELECT or ORDER BY. To filter on one, compute it in a CTE first.');
        return c.win.get(e);
      case 'default': throw E('DEFAULT can only be used as a value in INSERT.');
    }
  }

  /* ---------- queries ---------- */
  const runQ = (q, rt, outer) => q.kind === 'set' ? runSet(q, rt, outer) : runSelect(q, rt, outer);
  function withCtes(q, rt, outer) { const ctes = { ...(rt.ctes || {}) }; for (const ct of q.ctes) ctes[ct.name] = runQ(ct.q, { ...rt, ctes }, outer); return { ...rt, ctes }; }
  function orderKeys(order, o, ev2) {
    return order.map(it => {
      if (it.e.k === 'lit' && typeof it.e.v === 'number') {
        if (it.e.v < 1 || it.e.v > o.v.length) throw E(`ORDER BY ${it.e.v} is out of range: the result has ${o.v.length} column${o.v.length === 1 ? '' : 's'}.`);
        return o.v[it.e.v - 1];
      }
      return ev2(it.e);
    });
  }
  function sortOut(out, order) {
    out.sort((a, b) => { for (let i = 0; i < order.length; i++) { const c = cmpV(a.keys[i], b.keys[i]); if (c) return order[i].desc ? -c : c; } return 0; });
  }
  function page(out, q) { if (q.offset) out = out.slice(q.offset); if (q.limit != null) out = out.slice(0, q.limit); return out; }

  function runSet(q, rt, outer) {
    const R = withCtes(q, rt, outer);
    const first = runQ(q.parts[0], R, outer), cols = first.cols;
    const key = x => JSON.stringify(x.v);
    const dedupe = rows => { const m = new Map(); rows.forEach(x => { const k = key(x); if (m.has(k)) m.get(k).pv.push(...x.pv); else m.set(k, { v: x.v, pv: [...x.pv] }); }); return [...m.values()]; };
    let rows = first.rows.map((v, i) => ({ v, pv: first.provs[i] }));
    q.ops.forEach((o, i) => {
      const r = runQ(q.parts[i + 1], R, outer);
      if (r.cols.length !== cols.length) throw E(`Both sides of ${o.o} must return the same number of columns (${cols.length} vs ${r.cols.length}).`);
      const right = r.rows.map((v, j) => ({ v, pv: r.provs[j] }));
      if (o.o === 'UNION') { rows = rows.concat(right); if (!o.all) rows = dedupe(rows); }
      else {
        const m = new Map(); right.forEach(x => { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
        rows = o.o === 'INTERSECT'
          ? dedupe(rows.filter(x => m.has(key(x))).map(x => ({ v: x.v, pv: [...x.pv, ...m.get(key(x)).flatMap(y => y.pv)] })))
          : dedupe(rows.filter(x => !m.has(key(x))));
      }
    });
    let out = rows.map(x => ({ ...x }));
    if (q.order) {
      out.forEach(o => {
        const named = Object.fromEntries(cols.map((c, i) => [c, o.v[i]]));
        o.keys = orderKeys(q.order, o, e => { if (e.k === 'col' && !e.t && e.c in named) return named[e.c]; throw E(`After ${q.ops[0].o}, ORDER BY can only use the result's column names or numbers, like ORDER BY 1.`); });
      });
      sortOut(out, q.order);
    }
    out = page(out, q);
    return { cols, rows: out.map(o => o.v), provs: out.map(o => o.pv), srcs: [] };
  }

  function runSelect(q, rt, outer = null) {
    const R = withCtes(q, rt, outer), ctes = R.ctes, db = rt.db;
    const mk = (alias, cols, rows, provs, table) => ({ alias, cols, table, rows: rows.map((v, i) => ({ o: Object.fromEntries(cols.map((c, j) => [c, v[j]])), pv: provs[i] })) });
    const load = s => {
      if (s.kind === 'sub') { const r = runQ(s.q, R, outer); return mk(s.alias, r.cols, r.rows, r.provs, null); }
      if (ctes[s.name]) { const r = ctes[s.name]; return mk(s.alias, r.cols, r.rows, r.provs, null); }
      if (db.views[s.name]) { const r = runQ(db.views[s.name].q, { db, ctes: {} }, null); return mk(s.alias, r.cols, r.rows, r.provs, null); }
      const t = db.tables[s.name];
      if (!t) throw E(`There's no table called "${s.name}". The tables are: ${Object.keys(db.tables).join(', ') || 'none yet'}.`);
      const cols = t.cols.map(c => c.name);
      return mk(s.alias, cols, t.rows.map(r => cols.map(c => r[c])), t.rows.map((_, i) => [s.name + ':' + i]), s.name);
    };
    const srcs = [];
    const base = { srcs, outer, rt: R };
    const check = (e, extra = []) => walk(e, n => {
      if (n.k !== 'col' || (!n.t && extra.includes(n.c))) return;
      for (let k = base; k; k = k.outer) if (match(n, k.srcs)) return;
      throw unknownCol(n, base);
    });

    let envs;
    if (q.from) {
      const first = load(q.from);
      srcs.push({ alias: first.alias, cols: first.cols, table: first.table });
      envs = first.rows.map(r => ({ env: { [first.alias]: r.o }, pv: r.pv }));
      for (const j of q.joins) {
        const s = load(j.src);
        if (srcs.some(x => x.alias === s.alias)) throw E(`The name "${s.alias}" is used twice. Give one of them an alias, like ${s.alias} AS ${s.alias[0]}2.`);
        srcs.push({ alias: s.alias, cols: s.cols, table: s.table });
        if (j.on) { check(j.on); if (has(j.on, 'agg')) throw E('Aggregates can\'t go in ON.'); }
        const next = [];
        for (const L of envs) {
          let hit = false;
          for (const Rw of s.rows) {
            const env = { ...L.env, [s.alias]: Rw.o };
            if (j.type === 'cross' || ev(j.on, { ...base, env }) === true) { hit = true; next.push({ env, pv: [...L.pv, ...Rw.pv] }); }
          }
          if (!hit && j.type === 'left') next.push({ env: { ...L.env, [s.alias]: null }, pv: L.pv });
        }
        envs = next;
      }
    } else envs = [{ env: {}, pv: [] }];

    if (q.where) {
      check(q.where);
      if (has(q.where, 'agg', noWin)) throw E('Aggregates like COUNT() can\'t go in WHERE. Use HAVING after GROUP BY.');
      if (has(q.where, 'win')) throw E('Window functions can\'t go in WHERE. Compute them in a CTE or subquery, then filter that.');
      envs = envs.filter(x => ev(q.where, { ...base, env: x.env }) === true);
    }
    for (const c of q.cols) {
      if (c.star && !q.from) throw E('SELECT * needs a FROM: which table\'s columns?');
      if (c.star && c.t && !srcs.some(s => s.alias === c.t)) throw E(`There's no table or alias called "${c.t}" in this query.`);
      if (c.e) check(c.e);
    }
    (q.group || []).forEach(g => { check(g); if (has(g, 'agg')) throw E('You can\'t GROUP BY an aggregate.'); });
    if (q.having) check(q.having);
    const aliases = q.cols.filter(c => c.e).map(c => c.name);
    (q.order || []).forEach(o => check(o.e, aliases));

    const grouped = !!q.group || !!q.having || q.cols.some(c => c.e && has(c.e, 'agg', noWin));
    const keyOf = n => { const s = match(n, srcs); return s ? s.alias + '.' + n.c : null; };
    if (grouped) {
      const ok = (q.group || []).filter(g => g.k === 'col').map(keyOf);
      for (const c of q.cols) {
        if (c.star) throw E('SELECT * can\'t be mixed with GROUP BY or aggregates. List the columns instead.');
        walk(c.e, n => {
          if (n.k !== 'col') return;
          const k = keyOf(n);
          if (k && !ok.includes(k)) throw E(`Column "${n.t ? n.t + '.' : ''}${n.c}" must appear in GROUP BY or be used inside an aggregate like COUNT() or MAX().`);
        }, x => x.k === 'agg' || x.k === 'win' || !!x.q);
      }
    }

    let items;
    if (grouped) {
      const G = new Map();
      if (q.group) for (const x of envs) { const k = JSON.stringify(q.group.map(g => ev(g, { ...base, env: x.env }))); if (!G.has(k)) G.set(k, []); G.get(k).push(x); }
      else G.set('all', envs);
      items = [];
      for (const g of G.values()) {
        const ctx = { ...base, env: g[0] ? g[0].env : {}, group: g.map(x => x.env) };
        if (q.having && ev(q.having, ctx) !== true) continue;
        items.push({ ctx, pv: g.flatMap(x => x.pv) });
      }
    } else items = envs.map(x => ({ ctx: { ...base, env: x.env }, pv: x.pv }));

    /* window functions */
    const W = [];
    [...q.cols.filter(c => c.e).map(c => c.e), ...(q.order || []).map(o => o.e)].forEach(e => walk(e, n => { if (n.k === 'win') W.push(n); }));
    items.forEach(it => { it.ctx.win = new Map(); });
    for (const w of W) {
      const parts = new Map();
      items.forEach(it => { const k = JSON.stringify(w.part.map(e => ev(e, it.ctx))); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(it); });
      for (const P of parts.values()) {
        const K = P.map((it, i) => ({ it, i, k: w.ord.map(o => ev(o.e, it.ctx)) }));
        if (w.ord.length) K.sort((a, b) => { for (let j = 0; j < w.ord.length; j++) { const c = cmpV(a.k[j], b.k[j]); if (c) return w.ord[j].desc ? -c : c; } return a.i - b.i; });
        const peer = (a, b) => JSON.stringify(a.k) === JSON.stringify(b.k);
        let rank = 0, dense = 0;
        K.forEach((x, i) => {
          if (i === 0 || !peer(x, K[i - 1])) { rank = i + 1; dense++; }
          let v;
          if (w.f === 'row_number') v = i + 1;
          else if (w.f === 'rank') v = rank;
          else if (w.f === 'dense_rank') v = dense;
          else if (w.f === 'lag' || w.f === 'lead') {
            const n = w.args[1] ? ev(w.args[1], x.it.ctx) : 1;
            const y = K[w.f === 'lag' ? i - n : i + n];
            v = y ? ev(w.args[0], y.it.ctx) : (w.args[2] ? ev(w.args[2], x.it.ctx) : null);
          } else {
            let frame = K;
            if (w.ord.length) { let e = i; while (e + 1 < K.length && peer(K[e + 1], x)) e++; frame = K.slice(0, e + 1); }
            v = w.star ? frame.length : aggCalc(w.f, frame.map(y => ev(w.args[0], y.it.ctx)), false);
          }
          x.it.ctx.win.set(w, v);
        });
      }
    }

    const head = [];
    q.cols.forEach(c => { if (c.star) srcs.filter(s => !c.t || s.alias === c.t).forEach(s => head.push(...s.cols)); else head.push(c.name); });
    const proj = ctx => {
      const v = [], named = {};
      q.cols.forEach(c => {
        if (c.star) srcs.filter(s => !c.t || s.alias === c.t).forEach(s => s.cols.forEach(k => v.push(ctx.env[s.alias] ? (ctx.env[s.alias][k] ?? null) : null)));
        else { const x = ev(c.e, ctx); v.push(x); named[c.name] = x; }
      });
      return { v, named };
    };
    let out = items.map(it => ({ ...proj(it.ctx), ctx: it.ctx, pv: it.pv }));
    if (q.distinct) { const m = new Map(); for (const o of out) { const k = JSON.stringify(o.v); if (m.has(k)) m.get(k).pv.push(...o.pv); else m.set(k, o); } out = [...m.values()]; }
    if (q.order) {
      out.forEach(o => { o.keys = orderKeys(q.order, o, e => ev(e, { ...o.ctx, out: o.named })); });
      sortOut(out, q.order);
    }
    out = page(out, q);
    return { cols: head, rows: out.map(o => o.v), provs: out.map(o => o.pv), srcs };
  }

  /* ---------- schema & integrity ---------- */
  const tbl = (db, t, verb) => {
    const T = db.tables[t];
    if (!T) {
      if (db.views[t]) throw E(`"${t}" is a view. ${verb ? `You can't ${verb} a view here: change its tables instead.` : ''}`);
      throw E(`There's no table called "${t}". The tables are: ${Object.keys(db.tables).join(', ') || 'none yet'}.`);
    }
    return T;
  };
  const colOf = (T, c) => { const x = T.cols.find(k => k.name === c); if (!x) throw E(`Table ${T.name} has no column "${c}". Its columns are: ${T.cols.map(k => k.name).join(', ')}.`); return x; };
  const showV = v => v === null ? 'NULL' : typeof v === 'string' ? `'${v}'` : String(v);
  const constCtx = db => ({ srcs: [], env: {}, outer: null, rt: { db, ctes: {} } });
  const rowCtx = (db, T, r) => ({ srcs: [{ alias: T.name, cols: T.cols.map(c => c.name), table: T.name }], env: { [T.name]: r }, outer: null, rt: { db, ctes: {} } });
  const uniqueSets = (db, T) => [
    ...(T.cons.pk.length ? [{ cols: T.cons.pk, pk: true }] : []),
    ...T.cons.uniques.map(cols => ({ cols })),
    ...Object.values(db.indexes).filter(ix => ix.t === T.name && ix.uniq).map(ix => ({ cols: ix.cols }))
  ];
  function validate(db, T) {
    for (const r of T.rows) {
      for (const c of T.cols) if (c.notnull && r[c.name] == null) throw E(`${T.name}.${c.name} can't be empty: the column is NOT NULL${T.cons.pk.includes(c.name) ? ' (it\'s part of the primary key)' : ''}.`);
      for (const ch of T.cons.checks) if (ev(ch.e, rowCtx(db, T, r)) === false) throw E(`That breaks a CHECK rule on ${T.name}: ${ch.text} isn't true for the row where ${T.cols.slice(0, 2).map(c => `${c.name} = ${showV(r[c.name])}`).join(', ')}.`);
    }
    for (const u of uniqueSets(db, T)) {
      const seen = new Set();
      for (const r of T.rows) {
        const vals = u.cols.map(c => r[c]);
        if (!u.pk && vals.some(v => v == null)) continue;
        const k = JSON.stringify(vals);
        if (seen.has(k)) throw E(`There's already a row in ${T.name} with ${u.cols.map((c, i) => `${c} = ${showV(vals[i])}`).join(', ')}. ${u.pk ? 'A primary key' : 'This column'} must be unique.`);
        seen.add(k);
      }
    }
    for (const f of T.cons.fks) {
      const P = db.tables[f.t];
      if (!P) continue;
      const rc = f.rc || P.cons.pk;
      for (const r of T.rows) {
        const vals = f.cols.map(c => r[c]);
        if (vals.some(v => v == null)) continue;
        if (!P.rows.some(pr => rc.every((c, i) => pr[c] === vals[i]))) throw E(`${T.name}.${f.cols.join(', ')} = ${vals.map(showV).join(', ')} points to a row that doesn't exist in ${f.t}. A foreign key must match an existing ${f.t}.${rc.join(', ')}.`);
      }
    }
  }
  function checkDb(db, touched) {
    const set = new Set(touched);
    for (const [k, T] of Object.entries(db.tables)) if (T.cons.fks.some(f => touched.includes(f.t))) set.add(k);
    for (const k of set) if (db.tables[k]) validate(db, db.tables[k]);
  }
  function snap(db) {
    return {
      tables: Object.fromEntries(Object.entries(db.tables).map(([k, t]) => [k, { t, rows: t.rows.slice(), vals: t.rows.map(r => ({ ...r })), cols: t.cols.slice(), cons: { pk: t.cons.pk.slice(), uniques: t.cons.uniques.slice(), checks: t.cons.checks.slice(), fks: t.cons.fks.slice() } }])),
      views: { ...db.views }, indexes: { ...db.indexes }
    };
  }
  function restore(db, s) {
    db.tables = {};
    for (const [k, x] of Object.entries(s.tables)) {
      x.rows.forEach((r, i) => { for (const key of Object.keys(r)) delete r[key]; Object.assign(r, x.vals[i]); });
      Object.assign(x.t, { name: k, rows: x.rows.slice(), cols: x.cols.slice(), cons: { ...x.cons } });
      db.tables[k] = x.t;
    }
    db.views = { ...s.views }; db.indexes = { ...s.indexes };
  }
  function diff(s, db) {
    const out = {};
    for (const [k, t] of Object.entries(db.tables)) {
      const o = s.tables[k], d = { added: new Set(), changed: new Set(), deleted: [], created: !o };
      if (!o) t.rows.forEach((_, i) => d.added.add(i));
      else {
        const idx = new Map(o.rows.map((r, i) => [r, i]));
        t.rows.forEach((r, i) => {
          if (!idx.has(r)) d.added.add(i);
          else { const v = o.vals[idx.get(r)]; t.cols.forEach(c => { if (!(c.name in v) || !Object.is(v[c.name], r[c.name])) d.changed.add(i + ':' + c.name); }); }
        });
        const now = new Set(t.rows);
        o.rows.forEach((r, i) => { if (!now.has(r)) d.deleted.push({ at: i, row: o.vals[i] }); });
      }
      out[k] = d;
    }
    return out;
  }
  function makeTable(db, st) {
    const T = { name: st.t, cols: [], rows: [], cons: { pk: [], uniques: [], checks: [], fks: [] } };
    for (const c of st.cols) {
      if (T.cols.some(x => x.name === c.name)) throw E(`Column "${c.name}" is listed twice.`);
      addColDef(T, c);
    }
    for (const c of st.cons) {
      if (c.pk) { if (T.cons.pk.length) throw E('A table can only have one primary key.'); c.pk.forEach(n => { colOf(T, n).notnull = true; }); T.cons.pk = c.pk; }
      if (c.unique) { c.unique.forEach(n => colOf(T, n)); T.cons.uniques.push(c.unique); }
      if (c.check) T.cons.checks.push({ e: c.check, text: c.text });
      if (c.fk) { c.fk.cols.forEach(n => colOf(T, n)); T.cons.fks.push(c.fk); }
    }
    T.cons.fks.forEach(f => checkFkTarget(db, T, f));
    return T;
  }
  function addColDef(T, c) {
    const col = { name: c.name, base: c.base, len: c.len, notnull: !!c.notnull || !!c.pk, def: c.def || null };
    if (c.pk) { if (T.cons.pk.length) throw E('A table can only have one primary key.'); T.cons.pk = [c.name]; }
    if (c.base === 'serial') col.notnull = true;
    T.cols.push(col);
    if (c.unique) T.cons.uniques.push([c.name]);
    if (c.check) T.cons.checks.push({ e: c.check, text: c.checkText });
    if (c.ref) T.cons.fks.push({ cols: [c.name], t: c.ref.t, rc: c.ref.c ? [c.ref.c] : null });
    return col;
  }
  function checkFkTarget(db, T, f) {
    const P = f.t === T.name ? T : db.tables[f.t];
    if (!P) throw E(`REFERENCES ${f.t}: there's no table called "${f.t}". Create it first.`);
    const rc = f.rc || P.cons.pk;
    if (!rc.length) throw E(`${f.t} has no primary key, so name the column to reference: REFERENCES ${f.t}(column).`);
    rc.forEach(n => colOf(P, n));
    const uniq = JSON.stringify(P.cons.pk) === JSON.stringify(rc) || P.cons.uniques.some(u => JSON.stringify(u) === JSON.stringify(rc));
    if (!uniq) throw E(`A foreign key must point at a primary key or UNIQUE column. ${f.t}.${rc.join(', ')} isn't one.`);
  }
  function defaultFor(db, T, c) {
    if (c.def) return ev(c.def, constCtx(db));
    if (c.base === 'serial') return T.rows.reduce((m, r) => Math.max(m, typeof r[c.name] === 'number' ? r[c.name] : 0), 0) + 1;
    return null;
  }
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function dependents(db, name) {
    return Object.entries(db.views).filter(([, v]) => tablesOf(v.q, db).has(name)).map(([k]) => k);
  }

  /* ---------- statements ---------- */
  function execOne(st, db) {
    switch (st.kind) {
      case 'select': return runTop(st.q, db);
      case 'insert': {
        const T = tbl(db, st.t, 'insert into');
        const names = st.cols || T.cols.map(c => c.name);
        names.forEach(n => colOf(T, n));
        if (new Set(names).size !== names.length) throw E('A column is listed twice.');
        let rows;
        if (st.rows) rows = st.rows.map(r => {
          if (r.length !== names.length) throw E(`This row has ${plural(r.length, 'value')} but ${plural(names.length, 'column')} ${st.cols ? 'were named' : `in ${st.t}`}.${st.cols ? '' : ' Name the columns you\'re filling, like INSERT INTO ' + st.t + ' (name, …).'}`);
          return r.map(e => e.k === 'default' ? undefined : ev(e, constCtx(db)));
        });
        else {
          const r = runQ(st.q, { db, ctes: {} }, null);
          if (r.cols.length !== names.length) throw E(`The SELECT returns ${plural(r.cols.length, 'column')} but ${plural(names.length, 'column')} need filling.`);
          rows = r.rows;
        }
        for (const vals of rows) {
          const row = {};
          T.rows.push(row);
          for (const c of T.cols) {
            const j = names.indexOf(c.name);
            const v = j < 0 || vals[j] === undefined ? defaultFor(db, T, c) : vals[j];
            row[c.name] = castTo(v, c, c.name);
          }
        }
        checkDb(db, [st.t]);
        return { type: 'msg', msg: `Inserted ${plural(rows.length, 'row')} into ${st.t}.`, tables: [st.t] };
      }
      case 'update': {
        const T = tbl(db, st.t, 'update');
        st.sets.forEach(s => colOf(T, s.c));
        const matched = T.rows.filter(r => !st.where || ev(st.where, rowCtx(db, T, r)) === true);
        const vals = matched.map(r => st.sets.map(s => castTo(ev(s.e, rowCtx(db, T, r)), colOf(T, s.c), s.c)));
        matched.forEach((r, i) => st.sets.forEach((s, j) => { r[s.c] = vals[i][j]; }));
        checkDb(db, [st.t]);
        const picked = { [st.t]: new Set(matched.map(r => T.rows.indexOf(r))) };
        return { type: 'msg', msg: `Updated ${plural(matched.length, 'row')} in ${st.t}.${st.where ? '' : ' There was no WHERE, so that\'s every row.'}`, tables: [st.t], picked };
      }
      case 'delete': {
        const T = tbl(db, st.t, 'delete from');
        const matched = new Set(T.rows.filter(r => !st.where || ev(st.where, rowCtx(db, T, r)) === true));
        for (const [k, C] of Object.entries(db.tables)) for (const f of C.cons.fks) {
          if (f.t !== st.t) continue;
          const rc = f.rc || T.cons.pk;
          for (const cr of C.rows) {
            if (k === st.t && matched.has(cr)) continue;
            const vals = f.cols.map(c => cr[c]);
            if (vals.some(v => v == null)) continue;
            const hit = [...matched].find(r => rc.every((c, i) => r[c] === vals[i]));
            if (hit) throw E(`Can't delete the ${st.t} row with ${rc.map(c => `${c} = ${showV(hit[c])}`).join(', ')}: ${k}.${f.cols.join(', ')} still points to it. Delete or change those ${k} rows first.`);
          }
        }
        T.rows = T.rows.filter(r => !matched.has(r));
        checkDb(db, [st.t]);
        return { type: 'msg', msg: `Deleted ${plural(matched.size, 'row')} from ${st.t}.${st.where ? '' : ' There was no WHERE, so the table is now empty.'}`, tables: [st.t] };
      }
      case 'create': {
        if (db.tables[st.t] || db.views[st.t]) {
          if (st.ine) return { type: 'msg', msg: `${st.t} already exists, so nothing changed.`, tables: [st.t] };
          throw E(`A table or view called "${st.t}" already exists. Pick another name, or DROP it first.`);
        }
        if (!st.cols.length) throw E('A table needs at least one column.');
        db.tables[st.t] = makeTable(db, st);
        return { type: 'msg', msg: `Created table ${st.t} with ${plural(st.cols.length, 'column')}.`, tables: [st.t] };
      }
      case 'addcol': {
        const T = tbl(db, st.t, 'alter');
        if (T.cols.some(c => c.name === st.col.name)) throw E(`${st.t} already has a column called "${st.col.name}".`);
        const col = addColDef(T, st.col);
        T.rows.forEach(r => { r[col.name] = castTo(defaultFor(db, T, col), col, col.name); });
        if (col.notnull && T.rows.some(r => r[col.name] == null)) throw E(`Can't add a NOT NULL column without a DEFAULT: the ${plural(T.rows.length, 'existing row')} would have nothing in it.`);
        T.cons.fks.forEach(f => checkFkTarget(db, T, f));
        checkDb(db, [st.t]);
        return { type: 'msg', msg: `Added column ${col.name} to ${st.t}.`, tables: [st.t] };
      }
      case 'dropcol': {
        const T = tbl(db, st.t, 'alter'); colOf(T, st.c);
        if (T.cons.pk.includes(st.c)) throw E(`"${st.c}" is the primary key of ${st.t}, so it can't be dropped here.`);
        for (const [k, C] of Object.entries(db.tables)) for (const f of C.cons.fks) if (f.t === st.t && (f.rc || T.cons.pk).includes(st.c)) throw E(`${k} has a foreign key pointing at ${st.t}.${st.c}, so it can't be dropped.`);
        if (T.cols.length === 1) throw E('A table needs at least one column.');
        T.cols = T.cols.filter(c => c.name !== st.c);
        T.rows.forEach(r => { delete r[st.c]; });
        T.cons.uniques = T.cons.uniques.filter(u => !u.includes(st.c));
        T.cons.checks = T.cons.checks.filter(ch => !has(ch.e, 'col') || !(() => { let f = false; walk(ch.e, n => { if (n.k === 'col' && n.c === st.c) f = true; }); return f; })());
        T.cons.fks = T.cons.fks.filter(f => !f.cols.includes(st.c));
        for (const [k, ix] of Object.entries(db.indexes)) if (ix.t === st.t && ix.cols.includes(st.c)) delete db.indexes[k];
        return { type: 'msg', msg: `Dropped column ${st.c} from ${st.t}.`, tables: [st.t] };
      }
      case 'rencol': {
        const T = tbl(db, st.t, 'alter'); const col = colOf(T, st.a);
        if (T.cols.some(c => c.name === st.b)) throw E(`${st.t} already has a column called "${st.b}".`);
        col.name = st.b;
        T.rows.forEach(r => { r[st.b] = r[st.a]; delete r[st.a]; });
        const ren = l => l.map(x => x === st.a ? st.b : x);
        T.cons.pk = ren(T.cons.pk); T.cons.uniques = T.cons.uniques.map(ren);
        T.cons.checks.forEach(ch => walk(ch.e, n => { if (n.k === 'col' && n.c === st.a) n.c = st.b; }));
        T.cons.fks = T.cons.fks.map(f => ({ ...f, cols: ren(f.cols) }));
        for (const C of Object.values(db.tables)) C.cons.fks = C.cons.fks.map(f => f.t === st.t && f.rc ? { ...f, rc: ren(f.rc) } : f);
        for (const ix of Object.values(db.indexes)) if (ix.t === st.t) ix.cols = ren(ix.cols);
        return { type: 'msg', msg: `Renamed ${st.t}.${st.a} to ${st.b}.`, tables: [st.t] };
      }
      case 'rentable': {
        const T = tbl(db, st.t, 'alter');
        if (db.tables[st.to] || db.views[st.to]) throw E(`"${st.to}" is already taken.`);
        delete db.tables[st.t]; T.name = st.to; db.tables[st.to] = T;
        for (const C of Object.values(db.tables)) C.cons.fks = C.cons.fks.map(f => f.t === st.t ? { ...f, t: st.to } : f);
        for (const ix of Object.values(db.indexes)) if (ix.t === st.t) ix.t = st.to;
        return { type: 'msg', msg: `Renamed table ${st.t} to ${st.to}.`, tables: [st.to] };
      }
      case 'cview': {
        if (db.tables[st.v]) throw E(`There's already a table called "${st.v}".`);
        if (db.views[st.v] && !st.orRep) throw E(`A view called "${st.v}" already exists. Use CREATE OR REPLACE VIEW to change it.`);
        runQ(st.q, { db, ctes: {} }, null);
        db.views[st.v] = { q: st.q };
        return { type: 'msg', msg: `Created view ${st.v}. Query it like a table: SELECT * FROM ${st.v}.`, tables: [...tablesOf(st.q, db)] };
      }
      case 'cindex': {
        const T = tbl(db, st.t, 'index'); st.cols.forEach(c => colOf(T, c));
        const name = st.name || `${st.t}_${st.cols.join('_')}_idx`;
        if (db.indexes[name]) throw E(`An index called "${name}" already exists.`);
        db.indexes[name] = { t: st.t, cols: st.cols, uniq: st.uniq };
        if (st.uniq) validate(db, T);
        return { type: 'msg', msg: `Created ${st.uniq ? 'unique ' : ''}index ${name} on ${st.t} (${st.cols.join(', ')}).`, tables: [st.t] };
      }
      case 'drop': {
        const done = [];
        for (const n of st.names) {
          if (st.what === 'table') {
            if (!db.tables[n]) { if (st.ie) continue; throw E(`There's no table called "${n}".`); }
            for (const [k, C] of Object.entries(db.tables)) if (k !== n && !st.names.includes(k) && C.cons.fks.some(f => f.t === n)) throw E(`Can't drop ${n}: ${k} has a foreign key pointing at it. Drop ${k} first, or drop both together: DROP TABLE ${k}, ${n}.`);
            const deps = dependents(db, n); if (deps.length) throw E(`Can't drop ${n}: the view ${deps.join(', ')} reads from it. Drop the view first.`);
            delete db.tables[n];
            for (const [k, ix] of Object.entries(db.indexes)) if (ix.t === n) delete db.indexes[k];
          } else if (st.what === 'view') {
            if (!db.views[n]) { if (st.ie) continue; throw E(`There's no view called "${n}".`); }
            delete db.views[n];
          } else {
            if (!db.indexes[n]) { if (st.ie) continue; throw E(`There's no index called "${n}".${n.endsWith('_pkey') ? ' Primary key indexes come and go with the table.' : ''}`); }
            delete db.indexes[n];
          }
          done.push(n);
        }
        return { type: 'msg', msg: done.length ? `Dropped ${st.what} ${done.join(', ')}.` : `Nothing to drop.`, tables: [] };
      }
      case 'begin':
        if (db.tx) return { type: 'msg', msg: 'A transaction is already open.', tables: [] };
        db.tx = snap(db);
        return { type: 'msg', msg: 'BEGIN: changes from here are provisional until COMMIT.', tables: [] };
      case 'commit':
        if (!db.tx) return { type: 'msg', msg: 'There was no open transaction to commit.', tables: [] };
        db.tx = null;
        return { type: 'msg', msg: 'COMMIT: the changes are now permanent.', tables: [] };
      case 'rollback':
        if (!db.tx) return { type: 'msg', msg: 'There was no open transaction to roll back.', tables: [] };
        restore(db, db.tx); db.tx = null;
        return { type: 'msg', msg: 'ROLLBACK: every change since BEGIN has been undone.', tables: [] };
    }
  }

  function readsFor(q, db) {
    if (q.kind === 'set' || !q.from || q.from.kind !== 'table' || q.joins.length || !db.tables[q.from.name]) return null;
    const T = db.tables[q.from.name], total = T.rows.length;
    const conj = []; const flat = e => { if (!e) return; if (e.k === 'and') { flat(e.l); flat(e.r); } else conj.push(e); }; flat(q.where);
    const usable = c => {
      if (T.cons.pk.length === 1 && T.cons.pk[0] === c) return T.name + '_pkey';
      const u = T.cons.uniques.find(x => x[0] === c); if (u) return `${T.name}_${c}_key`;
      const ix = Object.entries(db.indexes).find(([, x]) => x.t === T.name && x.cols[0] === c); return ix ? ix[0] : null;
    };
    for (const e of conj) {
      if (e.k !== 'cmp' || e.o !== '=') continue;
      const [col, lit] = e.l.k === 'col' && e.r.k === 'lit' ? [e.l, e.r] : e.r.k === 'col' && e.l.k === 'lit' ? [e.r, e.l] : [];
      if (!col || (col.t && col.t !== q.from.alias)) continue;
      const via = usable(col.c);
      if (via) return { table: T.name, n: T.rows.filter(r => r[col.c] === lit.v).length, total, via };
    }
    return { table: T.name, n: total, total, via: null };
  }
  function runTop(q, db) {
    const r = runQ(q, { db, ctes: {} }, null);
    const picked = {};
    r.provs.flat().forEach(k => { const [t, i] = k.split(':'); (picked[t] || (picked[t] = new Set())).add(+i); });
    const sel = new Set();
    if (q.kind !== 'set') q.cols.forEach(c => {
      if (c.star) r.srcs.filter(s => s.table && (!c.t || s.alias === c.t)).forEach(s => s.cols.forEach(k => sel.add(s.table + '.' + k)));
      else walk(c.e, n => { if (n.k !== 'col') return; try { const s = match(n, r.srcs); if (s && s.table) sel.add(s.table + '.' + n.c); } catch (e) { /* ignore */ } });
    });
    return { type: 'rows', q, cols: r.cols, rows: r.rows, picked, sel, tables: [...tablesOf(q, db)].filter(t => db.tables[t]), reads: readsFor(q, db) };
  }

  /* ---------- public API ---------- */
  function newDb() { return { tables: {}, views: {}, indexes: {}, tx: null }; }
  function exec(sql, db) {
    const stmts = parseScript(sql), results = [];
    for (let i = 0; i < stmts.length; i++) {
      const st = stmts[i], s = st.kind === 'select' ? null : snap(db);
      try { const r = execOne(st, db); r.stmt = st; results.push(r); }
      catch (e) { if (s) restore(db, s); if (e.sql) { e.results = results; e.at = i; e.count = stmts.length; } throw e; }
    }
    return results;
  }
  function clauses(st) {
    if (!st) return null;
    switch (st.kind) {
      case 'select': {
        const q = st.q;
        if (q.kind === 'set') return [...(q.ctes.length ? ['WITH'] : []), 'SELECT', ...q.ops.map(o => o.o + (o.all ? ' ALL' : '')), 'SELECT', ...(q.order ? ['ORDER BY'] : []), ...(q.limit != null ? ['LIMIT'] : []), ...(q.offset ? ['OFFSET'] : [])];
        const win = q.cols.some(c => c.e && has(c.e, 'win'));
        return [['WITH', q.ctes.length], ['FROM', q.from], ['JOIN', q.joins.length], ['WHERE', q.where], ['GROUP BY', q.group], ['HAVING', q.having], ['SELECT', 1], ['WINDOW', win], ['DISTINCT', q.distinct], ['ORDER BY', q.order], ['OFFSET', q.offset], ['LIMIT', q.limit != null]].filter(x => x[1]).map(x => x[0]);
      }
      case 'insert': return [st.q ? 'SELECT' : 'VALUES', 'CHECK RULES', 'INSERT'];
      case 'update': return ['FROM', ...(st.where ? ['WHERE'] : []), 'SET', 'CHECK RULES'];
      case 'delete': return ['FROM', ...(st.where ? ['WHERE'] : []), 'CHECK RULES', 'DELETE'];
      default: return [{ create: 'CREATE TABLE', addcol: 'ALTER TABLE', dropcol: 'ALTER TABLE', rencol: 'ALTER TABLE', rentable: 'ALTER TABLE', cview: 'CREATE VIEW', cindex: 'CREATE INDEX', drop: 'DROP', begin: 'BEGIN', commit: 'COMMIT', rollback: 'ROLLBACK' }[st.kind]];
    }
  }
  function sameResult(a, b, ordered) {
    if (a.cols.length !== b.cols.length || a.rows.length !== b.rows.length) return false;
    const n = r => JSON.stringify(r.map(v => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));
    const x = a.rows.map(n), y = b.rows.map(n);
    if (!ordered) { x.sort(); y.sort(); }
    return x.every((v, i) => v === y[i]);
  }
  const API = { parseScript, exec, newDb, snap, restoreSnap: restore, diff, clauses, sameResult, typeLabel, tablesOfStmt };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SQL = API;
})(this);
