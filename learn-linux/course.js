/* Learn Linux: building a step's machine and checking answers. Shared by the page and the tests. */
(function (root) {
  const X = typeof module !== 'undefined' && module.exports ? require('./sh.js') : root.LNX;
  function build(step) {
    const sys = new X.System();
    for (const [p, data, mode] of step.files || []) { const n = sys.writeFile(p, data); if (mode != null) n.mode = mode; }
    for (const c of step.setup || []) sys.run(c, { noHistory: true });
    sys.history = []; sys.lastCode = 0; sys.trace = null;
    return sys;
  }
  /* the state of one path, as plain text, for comparing two machines */
  function desc(sys, p, deep) {
    const n = sys.lookup(p, false);
    if (!n) return 'missing';
    const o = { t: n.type, m: (n.mode & 0o7777).toString(8), o: n.owner + ':' + n.group };
    if (n.type === 'f') o.d = n.data.replace(/\s+$/, '');
    if (n.type === 'l') o.l = n.target;
    if (n.type === 'd' && deep) o.k = [...n.kids.keys()].sort().join(',');
    return JSON.stringify(o);
  }
  const norm = s => String(s || '').replace(/[ \t]+$/gm, '').replace(/\s+$/, '');
  function solve(step) { const sys = build(step); let out = ''; for (const c of [].concat(step.sol)) out = sys.run(c).out; return { sys, out }; }
  const pretty = d => { if (d === 'missing') return 'does not exist'; const o = JSON.parse(d); return `${o.t === 'd' ? 'directory' : o.t === 'l' ? 'link → ' + o.l : 'file'}, mode ${o.m}, owner ${o.o}`; };
  function check(step, sys, runs) {
    const c = step.chk || {}; const want = solve(step); const last = runs[runs.length - 1];
    if (!last) return { ok: false, m: 'Type a command in the terminal and press Enter.' };
    if (c.use && !runs.some(r => c.use.test(r.cmd))) return { ok: false, m: c.useMsg || 'Try again using the command the goal asks for.' };
    if (c.out) {
      const target = norm(want.out);
      const hit = runs.slice().reverse().find(r => norm(r.out) === target && (!c.use || c.use.test(r.cmd)));
      if (!hit) return { ok: false, m: last.code !== 0 && last.out ? 'That command reported an error. Read the message in the terminal, then try again.' : 'The output is not quite what the goal asks for yet. Compare it with the goal and try again.' };
    }
    if (c.has) { const re = c.has instanceof RegExp ? c.has : null; const hit = runs.some(r => re ? re.test(r.out) : r.out.includes(c.has)); if (!hit) return { ok: false, m: c.hasMsg || 'The output does not show what the goal asks for yet.' }; }
    if (c.cwd && sys.cwd !== want.sys.cwd) return { ok: false, m: `You are in ${sys.cwd}. The goal wants you in ${want.sys.cwd}.` };
    for (const p of c.fs || []) { const a = desc(sys, p, c.deep), b = desc(want.sys, p, c.deep); if (a !== b) { const ja = a === 'missing' ? null : JSON.parse(a), jb = b === 'missing' ? null : JSON.parse(b); let why = `${p} ${pretty(a)}; it should be ${pretty(b)}`; if (ja && jb && ja.t === jb.t && ja.m === jb.m && ja.o === jb.o) why = ja.d !== jb.d ? `${p} exists, but its contents are not what the goal asks for` : `${p} exists, but what is inside it is not right yet`; return { ok: false, m: why + '.' }; } }
    if (c.svc) { const a = sys.services[c.svc], b = want.sys.services[c.svc]; if (a.active !== b.active || a.enabled !== b.enabled) return { ok: false, m: `${c.svc} is ${a.active ? 'active' : 'inactive'} and ${a.enabled ? 'enabled' : 'disabled'}. The goal wants it ${b.active ? 'active' : 'inactive'} and ${b.enabled ? 'enabled' : 'disabled'}.` }; }
    if (c.pkg && !sys.packages.has(c.pkg)) return { ok: false, m: `The package ${c.pkg} is not installed yet.` };
    if (c.gone && sys.procs.some(p => p.pid === c.gone)) return { ok: false, m: `Process ${c.gone} is still running.` };
    if (c.cron && !c.cron.test(sys.crontab.learner || '')) return { ok: false, m: (sys.crontab.learner ? 'Your crontab is installed, but the schedule or command is not what the goal asks for. Run crontab -l to look at it.' : 'You have no crontab yet.') };
    if (c.fn) { const m = c.fn(sys, runs, X); if (m) return { ok: false, m }; }
    return { ok: true, m: step.okMsg || 'Correct!' };
  }
  const API = { build, check, solve, desc };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.LNXC = API;
})(this);
