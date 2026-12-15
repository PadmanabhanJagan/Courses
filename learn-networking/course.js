/* Learn Networking: building a step's network, practice questions, and checking answers. Shared by the page and the tests. */
(function (root) {
  const X = typeof module !== 'undefined' && module.exports ? require('./net.js') : root.NET;
  const { IP, V6, Net } = X;
  const rng = seed => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const rip = (r, kind) => { const k = kind || pick(r, ['10', '172', '192']); return k === '10' ? `10.${int(r, 0, 255)}.${int(r, 0, 255)}.${int(r, 1, 254)}` : k === '172' ? `172.${int(r, 16, 31)}.${int(r, 0, 255)}.${int(r, 1, 254)}` : `192.168.${int(r, 0, 255)}.${int(r, 1, 254)}`; };
  /* each generator returns { text, fields: [{ label, ans, opts? }], viz? } */
  const GEN = {
    toBin(r) { const o = int(r, 1, 254); return { text: `Write the decimal number <b>${o}</b> as 8 binary bits.`, fields: [{ label: 'binary (8 bits)', ans: IP.octBin(o), norm: 'bits' }] }; },
    toDec(r) { const o = int(r, 1, 254); return { text: `Convert the binary octet <b>${IP.octBin(o)}</b> to decimal.`, fields: [{ label: 'decimal', ans: String(o) }] }; },
    mask(r) { const p = int(r, 8, 30); return { text: `What dotted-decimal subnet mask is <b>/${p}</b>?`, fields: [{ label: 'subnet mask', ans: IP.maskS(p) }], viz: { ip: IP.maskS(p), p } }; },
    pfx(r) { const p = int(r, 8, 30); return { text: `Which prefix length is the mask <b>${IP.maskS(p)}</b>?`, fields: [{ label: 'prefix length (number only)', ans: String(p), norm: 'slash' }] }; },
    netb(r) { const p = int(r, 18, 29), ip = rip(r); return { text: `A host has the address <b>${ip}/${p}</b>.`, fields: [{ label: 'network address', ans: IP.netS(ip, p) }, { label: 'broadcast address', ans: IP.bcastS(ip, p) }, { label: 'usable host addresses', ans: String(IP.hosts(p)) }], viz: { ip, p } }; },
    range(r) { const p = int(r, 22, 29), ip = rip(r); return { text: `For the network that contains <b>${ip}/${p}</b>:`, fields: [{ label: 'first usable host', ans: IP.first(ip, p) }, { label: 'last usable host', ans: IP.last(ip, p) }], viz: { ip, p } }; },
    same(r) { const p = pick(r, [24, 25, 26, 27, 28]), a = `192.168.${int(r, 1, 50)}.${int(r, 1, 254)}`; const near = r() < 0.5; const bo = IP.n(a) + (near ? int(r, -6, 6) || 1 : int(r, 40, 120) * (r() < 0.5 ? 1 : -1)); const b = IP.s(Math.max(IP.n(a) - IP.n(a) % 256 + 1, Math.min(bo, IP.n(a) - IP.n(a) % 256 + 254))); return { text: `With the prefix <b>/${p}</b>, are <b>${a}</b> and <b>${b}</b> on the same subnet?`, fields: [{ label: 'same subnet?', ans: IP.inNet(a, b, p) ? 'yes' : 'no', opts: ['yes', 'no'] }], viz: { ip: a, p, ip2: b } }; },
    kind(r) { const c = pick(r, [() => rip(r), () => `127.0.${int(r, 0, 9)}.${int(r, 1, 9)}`, () => `169.254.${int(r, 1, 254)}.${int(r, 1, 254)}`, () => `${pick(r, [8, 34, 52, 91, 142, 185])}.${int(r, 0, 255)}.${int(r, 0, 255)}.${int(r, 1, 254)}`, () => `203.0.113.${int(r, 1, 254)}`, () => `172.${pick(r, [15, 32])}.${int(r, 0, 255)}.${int(r, 1, 254)}`])(); const k = IP.kind(c).kind; return { text: `What kind of address is <b>${c}</b>?`, fields: [{ label: 'kind', ans: k, opts: ['private', 'public', 'loopback', 'link-local', 'documentation'] }] }; },
    split(r) { const base = `10.${int(r, 1, 200)}.${int(r, 0, 255)}.0`, p0 = 24, k = pick(r, [2, 4, 8, 16]); const p = p0 + Math.log2(k); const size = 2 ** (32 - p); const third = IP.s(IP.n(base) + 2 * size); return { text: `Split <b>${base}/${p0}</b> into <b>${k}</b> equal subnets.`, fields: [{ label: 'new prefix length', ans: String(p), norm: 'slash' }, { label: 'addresses in each subnet', ans: String(size) }, { label: 'network address of the 3rd subnet', ans: third }] }; },
    fit(r) { const h = pick(r, [5, 12, 25, 30, 50, 60, 100, 120, 200, 250, 500, 1000]); let p = 30; while (IP.hosts(p) < h) p--; return { text: `A network must hold <b>${h}</b> hosts. What is the longest prefix (smallest subnet) that fits them?`, fields: [{ label: 'prefix length', ans: String(p), norm: 'slash' }] }; },
    lpm(r) { const x = int(r, 1, 250), y = int(r, 0, 255); const dst = `10.${x}.${y}.${int(r, 1, 254)}`; const table = [['0.0.0.0/0', '192.0.2.1'], [`10.0.0.0/8`, '192.0.2.2'], [`10.${x}.0.0/16`, '192.0.2.3'], [r() < 0.5 ? `10.${x}.${y}.0/24` : `10.${x}.${(y + 1) % 256}.0/24`, '192.0.2.4']]; const best = table.filter(([c]) => IP.inNet(dst, c.split('/')[0], +c.split('/')[1])).sort((a, b) => +b[0].split('/')[1] - +a[0].split('/')[1])[0]; return { text: `A router has these routes:<pre class="rt">${table.map(([c, v]) => `${c.padEnd(16)} via ${v}`).join('\n')}</pre>Which next hop does it use for <b>${dst}</b>?`, fields: [{ label: 'next hop', ans: best[1], opts: table.map(t => t[1]) }] }; },
    v6c(r) { const g = ['2001', '0db8', pick(r, ['0000', '00a1', '0001']), '0000', '0000', pick(r, ['0000', '00ff']), pick(r, ['0042', '0000']), pick(r, ['8329', '0001', '00ab'])]; const full = g.join(':'); return { text: `Write <b>${full}</b> in its shortest standard form (RFC 5952: drop leading zeros, replace the longest run of zero groups with ::, lower case).`, fields: [{ label: 'compressed', ans: V6.compress(full), norm: 'lower' }] }; },
    v6e(r) { const a = pick(r, ['2001:db8::1', 'fe80::1', '2001:db8:a::42', '::1', '2001:db8:0:1::ff']); return { text: `Expand <b>${a}</b> to all 8 groups of 4 hex digits.`, fields: [{ label: 'expanded', ans: V6.expand(a), norm: 'lower' }] }; }
  };
  function makeCalc(st, seed) { const r = rng(seed || st.seed || 7); return (st.calc || []).map(g => ({ g, ...GEN[g](r) })); }
  const normAns = (v, how) => { let s = String(v || '').trim().toLowerCase().replace(/\s+/g, ''); if (how === 'slash') s = s.replace(/^\//, ''); if (how === 'bits') s = s.replace(/[^01]/g, ''); return s; };
  function checkCalc(qs, answers) {
    let k = 0, wrong = [];
    qs.forEach((q, i) => q.fields.forEach((f, j) => { const a = answers[`${i}.${j}`]; if (normAns(a, f.norm) !== normAns(f.ans, f.norm)) wrong.push(f.label); k++; }));
    return wrong.length ? { ok: false, m: `Not yet: check the ${wrong.join(', ')}.`, wrong } : { ok: true, m: 'Correct!' };
  }
  function build(step) { return new Net(step.mods || []); }
  const cloneNet = net => { const c = Object.create(Net.prototype); c.N = JSON.parse(JSON.stringify(net.N)); c.events = []; c.trail = []; return c; };
  /* does traffic get through, on a copy of the learner's network? */
  function reach(net, [from, target, proto = 'icmp', port]) { const c = cloneNet(net); const n = c.N[from]; const rs = c.resolve(n, target); if (rs.err) return { ok: false, dns: true }; const x = c.exchange(n, rs.ip, proto, port); return { ok: x.ok, x }; }
  function check(step, net, runs) {
    const c = step.chk || {}; const last = runs[runs.length - 1];
    if (!last) return { ok: false, m: 'Run a command in the terminal.' };
    if (c.ran && !runs.some(r => c.ran.test(r.cmd))) return { ok: false, m: c.ranMsg || 'Run the command the goal asks for.' };
    if (c.has && !runs.some(r => c.has.test(r.out) && (!c.ran || c.ran.test(r.cmd)))) return { ok: false, m: c.hasMsg || 'The output does not show it yet.' };
    for (const rc of c.reach || []) { const r = reach(net, rc); if (!r.ok) return { ok: false, m: c.reachMsg || `${rc[0]} still cannot reach ${rc[1]}${rc[2] && rc[2] !== 'icmp' ? ` on ${rc[2].toUpperCase()} ${rc[3]}` : ''}.` }; }
    for (const rc of c.block || []) { const r = reach(net, rc); if (r.ok) return { ok: false, m: c.blockMsg || `${rc[0]} can still reach ${rc[1]} on ${rc[2]} ${rc[3]}.` }; }
    if (c.fn) { const m = c.fn(net, runs); if (m) return { ok: false, m }; }
    return { ok: true, m: step.okMsg || 'Correct!' };
  }
  const API = { build, check, makeCalc, checkCalc, reach, cloneNet, GEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NETC = API;
})(this);
