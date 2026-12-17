/* Learn n8n: a small workflow engine that follows n8n's data model (an array of items, each { json }), its {{ }} expressions,
   and the behaviour of its core nodes as described in docs.n8n.io. Shared by the page and the tests.
   It is a learning simulator: node names and options match n8n, but it is not n8n itself, and the HTTP API it calls is fake. */
(function (root) {
  const clone = o => JSON.parse(JSON.stringify(o === undefined ? null : o));
  const getPath = (o, p) => String(p).split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  const setPath = (o, p, v) => { const ks = String(p).split('.'); let c = o; ks.slice(0, -1).forEach(k => { if (c[k] == null || typeof c[k] !== 'object') c[k] = {}; c = c[k]; }); c[ks[ks.length - 1]] = v; };

  /* ---------- expressions: {{ JavaScript }} with $json, $('Node'), $input, $itemIndex ---------- */
  function ctxFor(run, item, idx, items) {
    const $ = name => {
      const r = run.nodes[name]; if (!r) throw new Error(`Referenced node "${name}" doesn't exist or hasn't run yet`);
      const outs = (r.out[0] || []);
      return { get item() { const tr = item && item.trace && item.trace[name]; if (tr === undefined) throw new Error(`Can't find the matching item in "${name}"`); return { json: tr }; }, first: () => outs[0] ? { json: outs[0].json } : undefined, last: () => outs.length ? { json: outs[outs.length - 1].json } : undefined, all: () => outs.map(o => ({ json: o.json })) };
    };
    const $input = { all: () => (items || []).map(o => ({ json: o.json })), first: () => items && items[0] ? { json: items[0].json } : undefined, last: () => items && items.length ? { json: items[items.length - 1].json } : undefined, item: item ? { json: item.json } : undefined };
    return { $json: item ? item.json : {}, $, $input, $itemIndex: idx || 0 };
  }
  function evalExpr(code, ctx) {
    const f = new Function('$json', '$', '$input', '$itemIndex', `"use strict"; return (${code});`);
    return f(ctx.$json, ctx.$, ctx.$input, ctx.$itemIndex);
  }
  /* a parameter value: plain text, or text with {{ }} parts. One whole {{ }} keeps the value's type */
  function resolve(v, ctx) {
    if (typeof v !== 'string' || !v.includes('{{')) return v;
    const whole = /^\s*\{\{([\s\S]*?)\}\}\s*$/.exec(v);
    if (whole && !whole[1].includes('}}')) return evalExpr(whole[1], ctx);
    return v.replace(/\{\{([\s\S]*?)\}\}/g, (m, c) => { const r = evalExpr(c, ctx); return r == null ? '' : typeof r === 'object' ? JSON.stringify(r) : String(r); });
  }

  /* ---------- conditions (Filter, If, Switch) ---------- */
  const OPS = { equals: 'is equal to', notEquals: 'is not equal to', contains: 'contains', startsWith: 'starts with', gt: 'is greater than', lt: 'is less than', gte: 'is greater than or equal to', lte: 'is less than or equal to', empty: 'is empty', notEmpty: 'is not empty', isTrue: 'is true' };
  const num = v => (typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' && !isNaN(+v) ? +v : NaN));
  function test(c, ctx) {
    const a = resolve(c.left, ctx), b = resolve(c.right, ctx);
    const na = num(a), nb = num(b), both = !isNaN(na) && !isNaN(nb);
    switch (c.op) {
      case 'equals': return both ? na === nb : String(a) === String(b);
      case 'notEquals': return both ? na !== nb : String(a) !== String(b);
      case 'contains': return Array.isArray(a) ? a.map(String).includes(String(b)) : String(a == null ? '' : a).includes(String(b));
      case 'startsWith': return String(a == null ? '' : a).startsWith(String(b));
      case 'gt': return both && na > nb; case 'lt': return both && na < nb; case 'gte': return both && na >= nb; case 'lte': return both && na <= nb;
      case 'empty': return a == null || a === '' || (Array.isArray(a) && !a.length);
      case 'notEmpty': return !(a == null || a === '' || (Array.isArray(a) && !a.length));
      case 'isTrue': return a === true || a === 'true';
      default: throw new Error('Unknown operation ' + c.op);
    }
  }
  const match = (p, ctx) => { const cs = p.conds || []; if (!cs.length) return true; return p.combine === 'or' ? cs.some(c => test(c, ctx)) : cs.every(c => test(c, ctx)); };

  /* ---------- the fake HTTP API at https://api.example.com ---------- */
  const CUSTOMERS = [
    { id: 1, name: 'Asha Rao', email: 'asha@example.com', country: 'IN', plan: 'pro', spend: 1200 },
    { id: 2, name: 'Ben Ortiz', email: 'ben@example.com', country: 'US', plan: 'free', spend: 0 },
    { id: 3, name: 'Chloé Martin', email: 'chloe@example.com', country: 'FR', plan: 'pro', spend: 860 },
    { id: 4, name: 'Dev Patel', email: 'dev@example.com', country: 'IN', plan: 'team', spend: 3400 },
    { id: 5, name: 'Emma Smith', email: 'emma@example.com', country: 'US', plan: 'pro', spend: 410 }
  ];
  const ORDERS = [
    { orderId: 'A-100', customerId: 1, total: 49.5, status: 'paid' }, { orderId: 'A-101', customerId: 2, total: 15, status: 'refunded' },
    { orderId: 'A-102', customerId: 4, total: 230, status: 'paid' }, { orderId: 'A-103', customerId: 3, total: 89, status: 'pending' },
    { orderId: 'A-104', customerId: 1, total: 12.25, status: 'paid' }, { orderId: 'A-105', customerId: 5, total: 640, status: 'paid' }
  ];
  const WEATHER = { london: { city: 'London', temp_c: 9, condition: 'rain' }, paris: { city: 'Paris', temp_c: 11, condition: 'cloudy' }, chennai: { city: 'Chennai', temp_c: 31, condition: 'sunny' }, tokyo: { city: 'Tokyo', temp_c: 14, condition: 'clear' } };
  function api(method, url, qs, headers, body, attempt) {
    let u; try { u = new URL(url); } catch (e) { return { code: 0, err: `Invalid URL: "${url}"` }; }
    if (u.hostname !== 'api.example.com') return { code: 0, err: `This simulator can only call https://api.example.com (got ${u.hostname})` };
    const q = Object.assign({}, Object.fromEntries(u.searchParams), qs || {}); const p = u.pathname.replace(/\/$/, '');
    if (method === 'GET' && p === '/customers') { let r = CUSTOMERS; if (q.plan) r = r.filter(c => c.plan === q.plan); if (q.country) r = r.filter(c => c.country === q.country); return { code: 200, body: clone(r) }; }
    let m = /^\/customers\/(\d+)$/.exec(p); if (method === 'GET' && m) { const c = CUSTOMERS.find(c => c.id === +m[1]); return c ? { code: 200, body: clone(c) } : { code: 404, err: 'The resource you are requesting could not be found (404)' }; }
    if (method === 'GET' && p === '/orders') { const pg = +(q.page || 1); const data = ORDERS.slice((pg - 1) * 3, pg * 3); return { code: 200, body: { data: clone(data), page: pg, next_page: pg * 3 < ORDERS.length ? pg + 1 : null } }; }
    if (method === 'GET' && p === '/weather') { const w = WEATHER[String(q.city || '').toLowerCase()]; return w ? { code: 200, body: clone(w) } : { code: 400, err: 'Bad request: unknown or missing city (400)' }; }
    if (method === 'GET' && p === '/flaky') return attempt < 2 ? { code: 503, err: 'Service unavailable (503): try again later' } : { code: 200, body: { status: 'ok', attempt } };
    if (p === '/private') return (headers.authorization || headers.Authorization) === 'Bearer demo-token' ? { code: 200, body: { secret: 'Quarterly numbers', access: 'granted' } } : { code: 401, err: 'Authorization failed: please check your credentials (401)' };
    if (method === 'POST' && p === '/tickets') return { code: 201, body: Object.assign({ id: 'T-' + (700 + attempt), created: true }, body || {}) };
    return { code: 404, err: `The resource you are requesting could not be found (404): ${method} ${p}` };
  }
  const CREDS = { 'Demo API key': { authorization: 'Bearer demo-token' } };

  /* ---------- nodes ---------- */
  const out1 = a => [a];
  const mk = (json, from) => ({ json, trace: from ? Object.assign({}, from.trace) : {} });
  const NODES = {
    manualTrigger: { label: 'Manual Trigger', trig: true, run: (n) => out1((n.pin || [{}]).map(j => mk(clone(j)))) },
    scheduleTrigger: { label: 'Schedule Trigger', trig: true, run: () => out1([mk({ timestamp: '2026-03-16T09:00:00.000+00:00', 'Day of week': 'Monday', Hour: '09' })]) },
    webhook: { label: 'Webhook', trig: true, run: (n) => out1([mk({ headers: { 'content-type': 'application/json' }, params: {}, query: {}, body: clone(n.pin && n.pin[0] || {}) })]) },
    set: {
      label: 'Edit Fields (Set)', run(n, ins, run) {
        return out1(ins[0].map((it, i) => { const ctx = ctxFor(run, it, i, ins[0]); const o = n.p.include ? clone(it.json) : {}; for (const f of n.p.fields || []) { if (!f.name) continue; let v = resolve(f.value, ctx); if (f.type === 'number') { const x = num(v); if (isNaN(x)) throw new Error(`'${f.name}' expects a number but we got '${v}'`); v = x; } else if (f.type === 'boolean') v = v === true || v === 'true'; else if (f.type !== 'auto' && typeof v !== 'string' && f.type === 'string') v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); setPath(o, f.name, v); } return mk(o, it); }));
      }
    },
    filter: { label: 'Filter', run: (n, ins, run) => out1(ins[0].filter((it, i) => match(n.p, ctxFor(run, it, i, ins[0])))) },
    if: { label: 'If', outs: ['true', 'false'], run(n, ins, run) { const t = [], f = []; ins[0].forEach((it, i) => (match(n.p, ctxFor(run, it, i, ins[0])) ? t : f).push(it)); return [t, f]; } },
    switch: {
      label: 'Switch', outs: n => (n.p.rules || []).map((r, i) => r.out || String(i)).concat(n.p.fallback === 'extra' ? ['Fallback'] : []),
      run(n, ins, run) { const R = n.p.rules || []; const o = R.map(() => []); if (n.p.fallback === 'extra') o.push([]); ins[0].forEach((it, i) => { const ctx = ctxFor(run, it, i, ins[0]); const k = R.findIndex(r => test(r, ctx)); if (k > -1) o[k].push(it); else if (n.p.fallback === 'extra') o[R.length].push(it); }); return o; }
    },
    merge: {
      label: 'Merge', ins: 2, run(n, ins) {
        const [a, b] = [ins[0] || [], ins[1] || []]; const P = n.p;
        if (P.mode === 'append') return out1([...a, ...b]);
        if (P.by === 'position') { const k = P.unpaired ? Math.max(a.length, b.length) : Math.min(a.length, b.length); return out1(Array.from({ length: k }, (x, i) => mk(Object.assign({}, a[i] ? a[i].json : {}, b[i] ? b[i].json : {}), a[i] || b[i]))); }
        const f1 = P.f1, f2 = P.f2 || P.f1; if (!f1) throw new Error('Set the fields to match');
        const key = (it, f) => String(getPath(it.json, f)); const keep = P.keep || 'matches'; const res = [];
        if (keep === 'nonmatches') { a.filter(x => !b.some(y => key(x, f1) === key(y, f2))).forEach(x => res.push(x)); return out1(res); }
        a.forEach(x => { const ms = b.filter(y => key(x, f1) === key(y, f2)); if (ms.length) ms.forEach(y => res.push(mk(Object.assign({}, x.json, y.json), x))); else if (keep === 'enrich1' || keep === 'everything') res.push(x); });
        if (keep === 'everything') b.filter(y => !a.some(x => key(x, f1) === key(y, f2))).forEach(y => res.push(y));
        return out1(res);
      }
    },
    code: {
      label: 'Code', run(n, ins, run) {
        const items = ins[0]; const norm = (r, from) => { if (r == null) throw new Error('Code doesn\'t return items properly. Return an array of objects, one for each item.'); if (!Array.isArray(r)) r = [r]; return r.map((x, i) => { if (x === null || typeof x !== 'object') throw new Error('Code doesn\'t return items properly. Each item must be an object.'); return mk(clone(x.json && typeof x.json === 'object' ? x.json : x), from || items[i] || items[0]); }); };
        if (n.p.mode === 'each') return out1(items.flatMap((it, i) => { const c = ctxFor(run, it, i, items); const f = new Function('$json', '$input', '$', '$itemIndex', '"use strict";\n' + n.p.code); return norm(f(clone(it.json), { item: { json: clone(it.json) } }, c.$, i), it); }));
        const c = ctxFor(run, null, 0, items); const f = new Function('$input', '$', '"use strict";\n' + n.p.code);
        const r = f({ all: () => clone(items.map(i => ({ json: i.json }))), first: () => clone(items[0] ? { json: items[0].json } : undefined), last: () => clone(items.length ? { json: items[items.length - 1].json } : undefined) }, c.$);
        return out1(norm(r).map((x, i) => (items[i] ? Object.assign(x, { trace: Object.assign({}, items[i].trace, x.trace) }) : x)));
      }
    },
    http: {
      label: 'HTTP Request', run(n, ins, run, rec) {
        const out = [];
        ins[0].forEach((it, i) => {
          const ctx = ctxFor(run, it, i, ins[0]); const url = resolve(n.p.url || '', ctx);
          const qs = {}; (n.p.qs || []).forEach(q => { if (q.name) qs[q.name] = String(resolve(q.value, ctx)); });
          const hd = {}; (n.p.headers || []).forEach(h => { if (h.name) hd[h.name.toLowerCase()] = String(resolve(h.value, ctx)); });
          if (n.p.cred) Object.assign(hd, CREDS[n.p.cred] || {});
          let body = null; if (n.p.method === 'POST') { body = {}; (n.p.body || []).forEach(b => { if (b.name) body[b.name] = resolve(b.value, ctx); }); }
          const tries = n.s && n.s.retry ? Math.max(1, +n.s.maxTries || 3) : 1; let r;
          for (let a = 1; a <= tries; a++) { rec.calls = (rec.calls || 0) + 1; rec.tries = a; r = api(n.p.method || 'GET', url, qs, hd, body, a + (rec.prev || 0)); if (!r.err) break; }
          rec.log = (rec.log || []).concat(`${n.p.method || 'GET'} ${url}${Object.keys(qs).length ? '?' + new URLSearchParams(qs) : ''} → ${r.code || 'error'}${rec.tries > 1 ? ` (attempt ${rec.tries})` : ''}`);
          if (r.err) { const e = new Error(r.err); e.item = it; throw e; }
          (Array.isArray(r.body) ? r.body : [r.body]).forEach(j => out.push(mk(j, it)));
        });
        return out1(out);
      }
    },
    splitOut: { label: 'Split Out', run(n, ins) { const out = []; ins[0].forEach(it => { const v = getPath(it.json, n.p.field); if (!Array.isArray(v)) throw new Error(`The field '${n.p.field}' wasn't found or isn't an array`); v.forEach(x => out.push(mk(x && typeof x === 'object' && !Array.isArray(x) ? clone(x) : { [String(n.p.field).split('.').pop()]: x }, it))); }); return out1(out); } },
    aggregate: { label: 'Aggregate', run(n, ins) { if (n.p.mode === 'all') return out1([mk({ data: ins[0].map(i => clone(i.json)) })]); const f = n.p.field; if (!f) throw new Error('Set the field to aggregate'); return out1([mk({ [n.p.as || String(f).split('.').pop()]: ins[0].map(i => getPath(i.json, f)).filter(v => v !== undefined) })]); } },
    sort: { label: 'Sort', run(n, ins) { const f = n.p.field, d = n.p.order === 'desc' ? -1 : 1; return out1(ins[0].slice().sort((x, y) => { const a = getPath(x.json, f), b = getPath(y.json, f); const c = (typeof a === 'number' && typeof b === 'number') ? a - b : String(a).localeCompare(String(b)); return c * d; })); } },
    limit: { label: 'Limit', run: (n, ins) => out1(n.p.keep === 'last' ? ins[0].slice(-(+n.p.max || 1)) : ins[0].slice(0, +n.p.max || 1)) },
    dedupe: { label: 'Remove Duplicates', run(n, ins) { const seen = new Set(); const fs = String(n.p.fields || '').split(',').map(s => s.trim()).filter(Boolean); return out1(ins[0].filter(it => { const k = n.p.compare === 'fields' ? JSON.stringify(fs.map(f => getPath(it.json, f))) : JSON.stringify(it.json); if (seen.has(k)) return false; seen.add(k); return true; })); } },
    respond: { label: 'Respond to Webhook', run(n, ins, run, rec) { const it = ins[0][0]; const ctx = ctxFor(run, it, 0, ins[0]); let body; if (n.p.with === 'all') body = ins[0].map(i => i.json); else if (n.p.with === 'text') body = String(resolve(n.p.body || '', ctx)); else body = it ? it.json : {}; run.response = { code: +n.p.code || 200, body }; return out1(ins[0]); } },
    stopError: { label: 'Stop and Error', run(n, ins, run) { const ctx = ctxFor(run, ins[0][0], 0, ins[0]); throw new Error(String(resolve(n.p.message || 'Workflow stopped', ctx))); } },
    noOp: { label: 'No Operation, do nothing', run: (n, ins) => out1(ins[0]) }
  };
  const outsOf = n => { const d = NODES[n.type]; const o = d.outs; return typeof o === 'function' ? o(n) : o || ['']; };

  /* ---------- run a workflow ---------- */
  function execute(wf) {
    const run = { nodes: {}, order: [], error: null, response: null };
    const nodes = wf.nodes; const byName = Object.fromEntries(nodes.map(n => [n.name, n]));
    const incoming = name => (wf.conns || []).filter(c => c.to === name);
    const pending = new Set(nodes.map(n => n.name)); let guard = 0;
    while (pending.size && guard++ < 200) {
      const ready = nodes.find(n => pending.has(n.name) && incoming(n.name).every(c => !pending.has(c.from) || !byName[c.from]));
      if (!ready) break;
      pending.delete(ready.name);
      const d = NODES[ready.type]; const rec = { name: ready.name, type: ready.type, status: 'ok', in: [], out: [], err: null };
      run.nodes[ready.name] = rec; run.order.push(ready.name);
      if (run.error) { rec.status = 'skipped'; continue; }
      const ins = Array.from({ length: d.ins || 1 }, () => []);
      incoming(ready.name).forEach(c => { const s = run.nodes[c.from]; if (s && s.out[c.out || 0]) ins[c.in || 0].push(...s.out[c.out || 0]); });
      rec.in = ins;
      if (d.trig) { if (incoming(ready.name).length) { rec.status = 'error'; rec.err = 'A trigger node starts a workflow, so nothing can connect into it.'; run.error = rec; continue; } }
      else if (!incoming(ready.name).length) { rec.status = 'skipped'; rec.err = 'Not connected to anything, so it never runs.'; continue; }
      else if (ins.every(a => !a.length)) { rec.status = 'skipped'; rec.out = []; continue; }
      try {
        const o = d.run(ready, ins, run, rec);
        rec.out = o.map(arr => arr.map(it => { const x = { json: it.json, trace: Object.assign({}, it.trace) }; x.trace[ready.name] = it.json; return x; }));
      } catch (e) {
        if (ready.s && ready.s.onError === 'continue') { rec.status = 'warn'; rec.err = e.message; rec.out = [ins[0].map(it => ({ json: { error: e.message }, trace: Object.assign({}, it.trace, { [ready.name]: { error: e.message } }) }))]; }
        else { rec.status = 'error'; rec.err = e.message; run.error = rec; }
      }
    }
    return run;
  }
  const items = (run, name, o = 0) => { const r = run.nodes[name]; return r && r.out[o] ? r.out[o].map(i => i.json) : []; };

  /* ---------- cron (5 fields: minute hour day-of-month month day-of-week) ---------- */
  function cronField(s, lo, hi) {
    const set = new Set();
    for (const part of String(s).split(',')) {
      const m = /^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/.exec(part.trim()); if (!m) throw new Error(`Can't read "${part}"`);
      let [a, b] = m[1] === '*' ? [lo, hi] : m[1].split('-').map(Number); if (b === undefined) b = m[2] ? hi : a;
      if (a < lo || b > hi || a > b) throw new Error(`"${part}" is outside ${lo}-${hi}`);
      for (let v = a; v <= b; v += +(m[2] || 1)) set.add(v);
    }
    return set;
  }
  function cron(expr, n = 5, from = Date.UTC(2026, 2, 16, 8, 0)) {
    const f = String(expr).trim().split(/\s+/); if (f.length !== 5) throw new Error('Use 5 fields: minute hour day-of-month month day-of-week');
    const [mi, h, dom, mo, dow] = [cronField(f[0], 0, 59), cronField(f[1], 0, 23), cronField(f[2], 1, 31), cronField(f[3], 1, 12), cronField(f[4], 0, 7)];
    if (dow.has(7)) dow.add(0);
    const domAny = f[2] === '*', dowAny = f[4] === '*'; const out = [];
    for (let t = from + 60000; out.length < n && t < from + 400 * 864e5; t += 60000) {
      const d = new Date(t); if (!mi.has(d.getUTCMinutes()) || !h.has(d.getUTCHours()) || !mo.has(d.getUTCMonth() + 1)) { if (!h.has(d.getUTCHours())) t += (59 - d.getUTCMinutes()) * 60000; continue; }
      const dm = dom.has(d.getUTCDate()), dw = dow.has(d.getUTCDay());
      if (domAny && dowAny ? true : domAny ? dw : dowAny ? dm : (dm || dw)) out.push(t);
    }
    return out;
  }
  const API = { NODES, OPS, execute, items, resolve, ctxFor, evalExpr, outsOf, cron, api, CUSTOMERS, ORDERS, WEATHER, CREDS, getPath, clone };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.WF = API;
})(this);
