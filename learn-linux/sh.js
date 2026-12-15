/* A small simulated Linux system for teaching: a virtual filesystem with owners and permission bits,
   users and sudo, a bash-like shell (quotes, variables, globs, pipes, redirection, && || ;, for/if/while,
   scripts) and the common commands. Behaviour follows the GNU coreutils, bash and man-pages documentation. */
(function (root) {
  'use strict';
  const NOW = Date.UTC(2026, 11, 15, 9, 30);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const USERS = { root: { uid: 0, gid: 0, groups: ['root'], home: '/root', shell: '/bin/bash' }, learner: { uid: 1000, gid: 1000, groups: ['learner', 'sudo'], home: '/home/learner', shell: '/bin/bash' }, 'www-data': { uid: 33, gid: 33, groups: ['www-data'], home: '/var/www', shell: '/usr/sbin/nologin' }, dana: { uid: 1001, gid: 1001, groups: ['dana', 'dev'], home: '/home/dana', shell: '/bin/bash' } };
  const GROUPS = { root: 0, learner: 1000, sudo: 27, 'www-data': 33, dana: 1001, dev: 1002 };

  class Node {
    constructor(type, name, o = {}) { this.type = type; this.name = name; this.mode = o.mode ?? (type === 'd' ? 0o755 : 0o644); this.owner = o.owner || 'learner'; this.group = o.group || o.owner || 'learner'; this.mtime = o.mtime || NOW; if (type === 'd') this.kids = new Map(); if (type === 'f') this.data = o.data || ''; if (type === 'l') this.target = o.target; this.parent = null; }
    size() { return this.type === 'f' ? new TextEncoder().encode(this.data).length : this.type === 'l' ? this.target.length : 4096; }
  }
  const modeStr = n => { const t = n.type === 'd' ? 'd' : n.type === 'l' ? 'l' : '-'; let s = ''; for (let i = 2; i >= 0; i--) { const b = (n.mode >> (i * 3)) & 7; s += (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-'); } if (n.mode & 0o1000) s = s.slice(0, 8) + (s[8] === 'x' ? 't' : 'T'); return t + s; };
  const fdate = ms => { const d = new Date(ms); return `${MON[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
  const human = b => b < 1024 ? String(b) : b < 1048576 ? (b / 1024).toFixed(b < 10240 ? 1 : 0).replace(/\.0$/, '') + 'K' : (b / 1048576).toFixed(1).replace(/\.0$/, '') + 'M';

  class ShErr extends Error { constructor(m, code = 1, raw = false) { super(m); this.code = code; this.raw = raw || /^(Failed |E: |Unit |no crontab|Permission denied\.|usage:|Usage:|Refusing|This does not|You must|\(simulated\))/.test(m); } }

  class System {
    constructor(seed) {
      this.root = new Node('d', '', { owner: 'root' });
      this.user = 'learner'; this.cwd = '/home/learner'; this.prev = this.cwd;
      this.env = { HOME: '/home/learner', USER: 'learner', SHELL: '/bin/bash', PATH: '/usr/local/bin:/usr/bin:/bin', PWD: '/home/learner', LANG: 'en_US.UTF-8', EDITOR: 'nano' };
      this.vars = {}; this.history = []; this.lastCode = 0;
      this.procs = [
        { pid: 1, user: 'root', cmd: '/sbin/init', cpu: 0.0, mem: 0.3 }, { pid: 412, user: 'root', cmd: '/usr/sbin/sshd -D', cpu: 0.0, mem: 0.2 },
        { pid: 530, user: 'root', cmd: '/usr/sbin/cron -f', cpu: 0.0, mem: 0.1 }, { pid: 611, user: 'www-data', cmd: 'nginx: worker process', cpu: 0.1, mem: 0.4 },
        { pid: 1820, user: 'learner', cmd: '-bash', cpu: 0.0, mem: 0.1 }, { pid: 2301, user: 'learner', cmd: 'python3 report.py', cpu: 97.5, mem: 12.4 }
      ];
      this.nextPid = 2400;
      this.services = { nginx: { active: false, enabled: false, desc: 'A high performance web server and a reverse proxy server' }, ssh: { active: true, enabled: true, desc: 'OpenBSD Secure Shell server' }, cron: { active: true, enabled: true, desc: 'Regular background program processing daemon' } };
      this.packages = new Set(['curl', 'bash', 'coreutils', 'grep', 'sed', 'gawk', 'tar', 'openssh-client', 'openssh-server', 'cron', 'nginx']);
      this.crontab = { learner: '' };
      this.journal = [];
      (seed || DEFAULT_FS)(this);
    }
    /* ---------- paths ---------- */
    abs(p) { if (p === '~' || p.startsWith('~/')) p = this.env.HOME + p.slice(1); return p.startsWith('/') ? p : (this.cwd === '/' ? '' : this.cwd) + '/' + p; }
    norm(p) { const out = []; for (const s of this.abs(p).split('/')) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); } return '/' + out.join('/'); }
    lookup(p, follow = true, depth = 0) {
      const parts = this.norm(p).split('/').filter(Boolean); let n = this.root;
      for (let i = 0; i < parts.length; i++) {
        if (n.type === 'l') n = this.lookup(n.target.startsWith('/') ? n.target : this.pathOf(n.parent) + '/' + n.target, true, depth + 1);
        if (!n || n.type !== 'd') return null;
        if (!this.can(n, 1) && i >= 0) { this.denied = this.pathOf(n); }
        n = n.kids.get(parts[i]); if (!n) return null;
      }
      if (follow && n && n.type === 'l') { if (depth > 8) return null; return this.lookup(n.target.startsWith('/') ? n.target : this.pathOf(n.parent) + '/' + n.target, true, depth + 1); }
      return n;
    }
    pathOf(n) { const ps = []; while (n && n !== this.root) { ps.unshift(n.name); n = n.parent; } return '/' + ps.join('/'); }
    can(n, bit, user = this.user) { if (user === 'root') return bit !== 1 || n.type === 'd' || (n.mode & 0o111); const u = USERS[user] || USERS.learner; const sh = n.owner === user ? 6 : u.groups.includes(n.group) ? 3 : 0; return !!((n.mode >> sh) & bit); }
    get(p, what = 'file') { this.denied = null; const n = this.lookup(p); if (this.denied && !n) throw new ShErr(`${p}: Permission denied`); if (!n) throw new ShErr(`${p}: No such file or directory`); if (this.denied) throw new ShErr(`${p}: Permission denied`); return n; }
    parentOf(p) { const a = this.norm(p); const i = a.lastIndexOf('/'); const dir = this.lookup(a.slice(0, i) || '/'); if (!dir) throw new ShErr(`${p}: No such file or directory`); if (dir.type !== 'd') throw new ShErr(`${p}: Not a directory`); return [dir, a.slice(i + 1)]; }
    mk(p, type, o = {}) {
      const [dir, name] = this.parentOf(p);
      if (!name) throw new ShErr(`${p}: File exists`);
      if (!this.can(dir, 2) || !this.can(dir, 1)) throw new ShErr(`${p}: Permission denied`);
      const n = new Node(type, name, { owner: this.user, group: (USERS[this.user] || USERS.learner).groups[0], ...o }); n.parent = dir; dir.kids.set(name, n); dir.mtime = NOW; return n;
    }
    readFile(p) { const n = this.get(p); if (n.type === 'd') throw new ShErr(`${p}: Is a directory`); if (!this.can(n, 4)) throw new ShErr(`${p}: Permission denied`); return n.data; }
    writeFile(p, data, append) {
      let n = this.lookup(p);
      if (n && n.type === 'd') throw new ShErr(`${p}: Is a directory`);
      if (!n) n = this.mk(p, 'f');
      else if (!this.can(n, 2)) throw new ShErr(`${p}: Permission denied`);
      n.data = append ? n.data + data : data; n.mtime = NOW; return n;
    }
    remove(p) { const a = this.norm(p); const n = this.lookup(a, false); if (!n) throw new ShErr(`${p}: No such file or directory`); const dir = n.parent; if (!this.can(dir, 2)) throw new ShErr(`${p}: Permission denied`); if (dir.mode & 0o1000 && n.owner !== this.user && dir.owner !== this.user && this.user !== 'root') throw new ShErr(`${p}: Operation not permitted`); dir.kids.delete(n.name); }
    /* globbing */
    glob(word) {
      if (!/[*?]|\[[^\]]+\]/.test(word)) return [word];
      const absw = word.startsWith('/') || word.startsWith('~'); const base = absw ? '' : this.cwd;
      const parts = this.abs(word).split('/').filter(Boolean);
      const rx = s => { try { return new RegExp('^' + s.replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$'); } catch (e) { return new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'); } };
      let cur = ['/'];
      for (const part of parts) {
        const next = [];
        for (const c of cur) {
          if (!/[*?]|\[[^\]]+\]/.test(part)) { next.push((c === '/' ? '' : c) + '/' + part); continue; }
          const n = this.lookup(c); if (!n || n.type !== 'd' || !this.can(n, 4)) continue;
          const r = rx(part);
          [...n.kids.keys()].filter(k => (part.startsWith('.') || !k.startsWith('.')) && r.test(k)).sort().forEach(k => next.push((c === '/' ? '' : c) + '/' + k));
        }
        cur = next;
      }
      cur = cur.filter(p => this.lookup(p, false));
      if (!cur.length) return [word];
      const pre = base === '/' ? '/' : base + '/';
      return cur.map(p => absw ? (word.startsWith('~') ? '~' + p.slice(this.env.HOME.length) : p) : p.startsWith(pre) ? p.slice(pre.length) : p);
    }
    log(unit, msg) { const d = new Date(NOW); this.journal.push(`${MON[d.getUTCMonth()]} ${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:00 web01 ${unit}: ${msg}`); }

    /* ---------- the shell ---------- */
    run(line, opts = {}) {
      if (!opts.noHistory && line.trim()) this.history.push(line);
      if (!opts.sub) this.trace = null;
      let out = '';
      try { const toks = this.lex(line); const prog = this.parseList(toks, 0, []); const r = this.execList(prog.node, '', opts); out = r.out; this.lastCode = r.code; }
      catch (e) { if (e instanceof ShErr) { out = e.message.startsWith('bash:') ? e.message + '\n' : e.message + '\n'; this.lastCode = e.code; } else throw e; }
      return { out, code: this.lastCode };
    }
    lex(s) {
      const out = []; let i = 0;
      const push = (t, v, q) => out.push({ t, v, q });
      while (i < s.length) {
        const c = s[i];
        if (c === ' ' || c === '\t') { i++; continue; }
        if (c === '\n') { push('op', ';'); i++; continue; }
        if (c === '#' ) { while (i < s.length && s[i] !== '\n') i++; continue; }
        const three = s.slice(i, i + 4);
        if (three === '2>&1') { push('op', '2>&1'); i += 4; continue; }
        const two = s.slice(i, i + 2);
        if (['&&', '||', '>>', '2>'].includes(two)) { push('op', two); i += 2; continue; }
        if (';|<>&'.includes(c)) { push('op', c); i++; continue; }
        /* a word, possibly with quotes */
        let parts = [], quoted = false;
        while (i < s.length && !' \t\n;|<>&'.includes(s[i])) {
          if (s[i] === "'") { const j = s.indexOf("'", i + 1); if (j < 0) throw new ShErr("bash: unexpected EOF while looking for matching `''", 2); parts.push({ s: s.slice(i + 1, j), lit: true }); quoted = true; i = j + 1; }
          else if (s[i] === '"') { let j = i + 1, buf = ''; while (j < s.length && s[j] !== '"') { if (s[j] === '\\' && '"$\\`'.includes(s[j + 1])) { buf += s[j] === '\\' && s[j + 1] === '$' ? '\u0001' : s[j + 1]; j += 2; } else buf += s[j++]; } if (j >= s.length) throw new ShErr('bash: unexpected EOF while looking for matching `"\'', 2); parts.push({ s: buf, dq: true }); quoted = true; i = j + 1; }
          else if (s[i] === '\\') { parts.push({ s: s[i + 1] || '', lit: true }); quoted = true; i += 2; }
          else if (s[i] === '$' && s[i + 1] === '(' && s[i + 2] === '(') { const j = s.indexOf('))', i + 3); if (j < 0) throw new ShErr('bash: unexpected EOF while looking for matching `))\'', 2); parts.push({ s: s.slice(i, j + 2) }); i = j + 2; }
          else if (s[i] === '$' && s[i + 1] === '(') { let d = 0, j = i + 1; for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && --d === 0) break; } parts.push({ s: s.slice(i, j + 1), sub: true }); i = j + 1; }
          else { let j = i; while (j < s.length && !' \t\n;|<>&\'"\\'.includes(s[j]) && !(s[j] === '$' && s[j + 1] === '(')) j++; parts.push({ s: s.slice(i, j) }); i = j; }
        }
        push('w', parts, quoted);
      }
      return out;
    }
    parseList(T, p, stops) {
      /* list := and_or ((';'|'&') and_or)* */
      const items = [];
      const atStop = () => T[p] && T[p].t === 'w' && stops.includes(wordText(T[p])) && !T[p].q;
      while (p < T.length && !atStop()) {
        if (T[p].t === 'op' && T[p].v === ';') { p++; continue; }
        const r = this.parseAndOr(T, p, stops); items.push(r.node); p = r.p;
        if (T[p] && T[p].t === 'op' && T[p].v === '&') { r.node.bg = true; p++; }
      }
      return { node: { k: 'list', items }, p };
    }
    parseAndOr(T, p, stops) {
      let r = this.parsePipe(T, p, stops); let node = r.node; p = r.p;
      while (T[p] && T[p].t === 'op' && (T[p].v === '&&' || T[p].v === '||')) { const op = T[p].v; const r2 = this.parsePipe(T, p + 1, stops); node = { k: op === '&&' ? 'and' : 'or', l: node, r: r2.node }; p = r2.p; }
      return { node, p };
    }
    parsePipe(T, p, stops) {
      const cmds = []; let r = this.parseCmd(T, p, stops); cmds.push(r.node); p = r.p;
      while (T[p] && T[p].t === 'op' && T[p].v === '|') { r = this.parseCmd(T, p + 1, stops); cmds.push(r.node); p = r.p; }
      return { node: cmds.length === 1 ? cmds[0] : { k: 'pipe', cmds }, p };
    }
    parseCmd(T, p, stops) {
      const w = T[p] && T[p].t === 'w' && !T[p].q ? wordText(T[p]) : null;
      const expect = (kw) => { if (!(T[p] && T[p].t === 'w' && wordText(T[p]) === kw)) throw new ShErr(`bash: syntax error: expected '${kw}'`, 2); p++; };
      if (w === 'for') {
        p++; const v = wordText(T[p++]); let items = [];
        if (T[p] && T[p].t === 'w' && wordText(T[p]) === 'in') { p++; while (T[p] && T[p].t === 'w') items.push(T[p++]); }
        while (T[p] && T[p].t === 'op' && T[p].v === ';') p++;
        expect('do'); const body = this.parseList(T, p, ['done']); p = body.p; expect('done');
        return this.parseRedirs(T, p, { k: 'for', v, items, body: body.node });
      }
      if (w === 'while' || w === 'until') {
        p++; const cond = this.parseList(T, p, ['do']); p = cond.p; expect('do'); const body = this.parseList(T, p, ['done']); p = body.p; expect('done');
        return this.parseRedirs(T, p, { k: 'while', until: w === 'until', cond: cond.node, body: body.node });
      }
      if (w === 'if') {
        p++; const arms = []; let els = null;
        let c = this.parseList(T, p, ['then']); p = c.p; expect('then'); let b = this.parseList(T, p, ['elif', 'else', 'fi']); p = b.p; arms.push([c.node, b.node]);
        while (T[p] && wordText(T[p]) === 'elif') { p++; c = this.parseList(T, p, ['then']); p = c.p; expect('then'); b = this.parseList(T, p, ['elif', 'else', 'fi']); p = b.p; arms.push([c.node, b.node]); }
        if (T[p] && wordText(T[p]) === 'else') { p++; const e = this.parseList(T, p, ['fi']); p = e.p; els = e.node; }
        expect('fi');
        return this.parseRedirs(T, p, { k: 'if', arms, els });
      }
      const words = [], redirs = [];
      while (p < T.length) {
        const t = T[p];
        if (t.t === 'w') { if (!words.length && stops.includes(wordText(t)) && !t.q) break; words.push(t); p++; continue; }
        if (['>', '>>', '<', '2>'].includes(t.v)) { if (!T[p + 1] || T[p + 1].t !== 'w') throw new ShErr("bash: syntax error near unexpected token `newline'", 2); redirs.push({ op: t.v, w: T[p + 1] }); p += 2; continue; }
        if (t.v === '2>&1') { redirs.push({ op: '2>&1' }); p++; continue; }
        break;
      }
      if (!words.length && !redirs.length) { const t = T[p]; throw new ShErr(`bash: syntax error near unexpected token \`${t ? (t.v || wordText(t)) : 'newline'}'`, 2); }
      return { node: { k: 'cmd', words, redirs }, p };
    }
    parseRedirs(T, p, node) { const redirs = []; while (T[p] && T[p].t === 'op' && ['>', '>>', '<', '2>', '2>&1'].includes(T[p].v)) { if (T[p].v === '2>&1') { redirs.push({ op: '2>&1' }); p++; } else { redirs.push({ op: T[p].v, w: T[p + 1] }); p += 2; } } node.redirs = redirs; return { node, p }; }
    /* expansion of one word into zero or more fields */
    expand(tok, opts = {}) {
      let fields = [''], globbable = false, any = false;
      for (const part of tok.v) {
        if (part.lit) { fields[fields.length - 1] += part.s; any = true; continue; }
        let s = part.s;
        if (part.sub) { const r = this.run(s.slice(2, -1), { noHistory: true, sub: true }); s = r.out.replace(/\n+$/, ''); if (!part.dq) { const ws = s.split(/\s+/).filter(Boolean); if (ws.length) { fields[fields.length - 1] += ws[0]; ws.slice(1).forEach(x => fields.push(x)); } any = true; continue; } fields[fields.length - 1] += s; any = true; continue; }
        s = s.replace(/\$\(\(([^)]*)\)\)/g, (m, e) => String(this.arith(e)));
        if (part.dq) s = s.replace(/\$\(((?:[^()]|\([^()]*\))*)\)/g, (m, c) => this.run(c, { noHistory: true, sub: true }).out.replace(/\n+$/, ''));
        s = s.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*|[0-9#?@*$])/g, (m, a, b) => this.varVal(a || b));
        s = s.replace(/\u0001/g, '$');
        if (!part.dq) { if (/[*?]|\[[^\]]+\]/.test(s)) globbable = true; if (part === tok.v[0] && (s === '~' || s.startsWith('~/'))) s = this.env.HOME + s.slice(1); const ws = s.split(/[ \t]+/); if (s.trim() === '' && s !== '') { any = any || false; continue; } fields[fields.length - 1] += ws[0]; ws.slice(1).forEach(x => fields.push(x)); any = any || s !== ''; }
        else { fields[fields.length - 1] += s; any = true; }
      }
      fields = fields.filter((f, i) => f !== '' || (tok.q && i === 0));
      if (!any && !tok.q) return [];
      if (globbable && !opts.noGlob) return fields.flatMap(f => this.glob(f));
      return fields;
    }
    varVal(n) {
      if (n === '?') return String(this.lastCode);
      if (n === '$') return '1820';
      if (/^[0-9]$/.test(n)) return (this.args || [])[+n] ?? '';
      if (n === '#') return String(Math.max(0, (this.args || []).length - 1));
      if (n === '@' || n === '*') return (this.args || []).slice(1).join(' ');
      return this.vars[n] ?? this.env[n] ?? '';
    }
    arith(e) { const x = e.replace(/[A-Za-z_][A-Za-z0-9_]*/g, v => String(+this.varVal(v) || 0)).replace(/\$/g, ''); if (!/^[\d\s+\-*/%()]*$/.test(x)) throw new ShErr(`bash: ${e}: syntax error in expression`); try { return Math.trunc(Function(`"use strict";return (${x || 0})`)()); } catch (err) { throw new ShErr(`bash: ${e}: syntax error`); } }
    execList(list, stdin, opts) { let r = { out: '', code: 0 }; let out = ''; for (const it of list.items) { r = this.exec(it, stdin, opts); out += r.out; this.lastCode = r.code; if (r.exit) return { out, code: r.code, exit: true }; } return { out, code: r.code }; }
    exec(n, stdin, opts) {
      switch (n.k) {
        case 'list': return this.execList(n, stdin, opts);
        case 'and': { const a = this.exec(n.l, stdin, opts); this.lastCode = a.code; if (a.code !== 0 || a.exit) return a; const b = this.exec(n.r, stdin, opts); return { out: a.out + b.out, code: b.code, exit: b.exit }; }
        case 'or': { const a = this.exec(n.l, stdin, opts); this.lastCode = a.code; if (a.code === 0 || a.exit) return a; const b = this.exec(n.r, stdin, opts); return { out: a.out + b.out, code: b.code, exit: b.exit }; }
        case 'pipe': { let data = stdin, err = '', code = 0; const stages = []; n.cmds.forEach((c, i) => { const r = this.exec(c, data, { ...opts, piped: i < n.cmds.length - 1 }); data = r.stdout !== undefined ? r.stdout : r.out; err += r.stderr || ''; code = r.code; stages.push({ cmd: cmdText(c), out: data }); }); if (!opts.sub && !this.args) this.trace = stages; return { out: err + data, code }; }
        case 'for': { let out = ''; const items = n.items.flatMap(t => this.expand(t)); let code = 0; let ex = false; for (const it of items) { this.vars[n.v] = it; const r = this.exec(n.body, stdin, opts); out += r.out; code = r.code; if (r.exit) { ex = true; break; } } return this.redirect(n.redirs, { stdout: out, stderr: '', code, exit: ex }); }
        case 'while': { let out = '', guard = 0, code = 0; for (;;) { if (++guard > 1000) throw new ShErr('bash: loop stopped after 1000 iterations'); const c = this.exec(n.cond, stdin, opts); out += c.out; const go = n.until ? c.code !== 0 : c.code === 0; if (!go) break; const r = this.exec(n.body, stdin, opts); out += r.out; code = r.code; if (r.exit) return this.redirect(n.redirs, { stdout: out, stderr: '', code, exit: true }); } return this.redirect(n.redirs, { stdout: out, stderr: '', code }); }
        case 'if': { let out = ''; for (const [c, b] of n.arms) { const r = this.exec(c, stdin, opts); out += r.out; if (r.code === 0) { const x = this.exec(b, stdin, opts); return this.redirect(n.redirs, { stdout: out + x.out, stderr: '', code: x.code, exit: x.exit }); } } if (n.els) { const x = this.exec(n.els, stdin, opts); return this.redirect(n.redirs, { stdout: out + x.out, stderr: '', code: x.code, exit: x.exit }); } return { out, code: 0 }; }
        case 'cmd': {
          let words = n.words.flatMap(t => this.expand(t));
          /* variable assignments */
          if (words.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]) && n.words[0].v[0] && !n.words[0].v[0].lit) {
            while (words.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0])) { const [k, ...v] = words.shift().split('='); this.vars[k] = v.join('='); if (k in this.env) this.env[k] = this.vars[k]; }
            if (!words.length) return { out: '', code: 0 };
          }
          let input = stdin;
          for (const r of n.redirs) if (r.op === '<') { const f = this.expand(r.w)[0]; input = this.readFile(f); }
          let res;
          const tty = !(opts.piped || opts.sub || opts.notty || n.redirs.some(r => r.op === '>' || r.op === '>>'));
          try { res = this.command(words, input, { ...opts, tty }); }
          catch (e) { if (!(e instanceof ShErr)) throw e; const name = words[0] || ''; res = { stdout: '', stderr: (e.raw || e.message.startsWith('bash:') || e.message.startsWith(name + ':') ? e.message : `${name}: ${e.message}`) + '\n', code: e.code }; }
          return this.redirect(n.redirs, res);
        }
      }
    }
    redirect(redirs = [], res) {
      let stdout = res.stdout ?? '', stderr = res.stderr ?? '';
      for (const r of redirs) {
        if (r.op === '2>&1') { stdout += stderr; stderr = ''; continue; }
        if (r.op === '<') continue;
        const f = this.expand(r.w)[0];
        try {
          if (r.op === '>' || r.op === '>>') { if (f !== '/dev/null') this.writeFile(f, stdout, r.op === '>>'); stdout = ''; }
          else if (r.op === '2>') { if (f !== '/dev/null') this.writeFile(f, stderr); stderr = ''; }
        } catch (e) { return { out: `bash: ${e.message}\n`, stdout: '', stderr: `bash: ${e.message}\n`, code: 1 }; }
      }
      return { out: stderr + stdout, stdout, stderr, code: res.code, exit: res.exit };
    }
    /* ---------- commands ---------- */
    command(argv, stdin, opts) {
      if (!argv.length) return { stdout: '', code: 0 };
      const [name, ...args] = argv;
      if (name === 'sudo') {
        if (!args.length) throw new ShErr('usage: sudo command');
        if (!USERS[this.user].groups.includes('sudo') && this.user !== 'root') throw new ShErr(`${this.user} is not in the sudoers file.`);
        const was = this.user; this.user = 'root';
        try { const r = this.command(args, stdin, opts); return r; } finally { this.user = was; }
      }
      if (name.includes('/')) return this.runScript(name, args, stdin);
      const fn = CMDS[name];
      if (!fn) { if (this.lookup('/usr/bin/' + name) && !this.packages.has(name)) throw new ShErr(`bash: ${name}: command not found`, 127); throw new ShErr(`bash: ${name}: command not found`, 127); }
      if (fn.pkg && !this.packages.has(fn.pkg)) throw new ShErr(`bash: ${name}: command not found`, 127);
      const r = fn.call(this, args, stdin, opts);
      return typeof r === 'string' ? { stdout: r, code: 0 } : r;
    }
    runScript(path, args, stdin) {
      const n = this.get(path);
      if (n.type === 'd') throw new ShErr(`bash: ${path}: Is a directory`, 126);
      if (!this.can(n, 4) || !this.can(n, 1)) throw new ShErr(`bash: ${path}: Permission denied`, 126);
      return this.source(n.data, [path, ...args], stdin);
    }
    source(text, argv, stdin) {
      const saved = this.args; this.args = argv;
      try { const toks = this.lex(text.replace(/^#!.*\n/, '')); const prog = this.parseList(toks, 0, []); const r = this.execList(prog.node, stdin, {}); return { stdout: r.out, code: r.code }; }
      finally { this.args = saved; }
    }
    snapshot() {
      /* a plain description of the filesystem, used to check exercises */
      const walk = (n, p) => { const o = { p, t: n.type, m: n.mode, o: n.owner, g: n.group }; if (n.type === 'f') o.d = n.data; if (n.type === 'l') o.l = n.target; const out = [o]; if (n.type === 'd') for (const [k, c] of [...n.kids.entries()].sort()) out.push(...walk(c, (p === '/' ? '' : p) + '/' + k)); return out; };
      return walk(this.root, '/');
    }
  }
  const COLL = new Intl.Collator('en');
  const wordText = t => t.v.map(p => p.s).join('');
  const tokText = t => t.v.map(p => p.lit ? (/[\s$*]/.test(p.s) ? "'" + p.s + "'" : p.s) : p.dq ? '"' + p.s.replace(/\u0001/g, '\\$') + '"' : p.s).join('');
  const cmdText = c => c.k === 'cmd' ? [...c.words.map(tokText), ...c.redirs.map(r => r.op + (r.w ? ' ' + tokText(r.w) : ''))].join(' ') : c.k;
  const flags = (args, known) => { const f = {}, rest = []; let stop = false; for (const a of args) { if (!stop && a === '--') { stop = true; continue; } if (!stop && /^-[A-Za-z]+$/.test(a) && a !== '-') { for (const c of a.slice(1)) { if (known && !known.includes(c)) throw new ShErr(`invalid option -- '${c}'`); f[c] = true; } } else if (!stop && /^--[a-z-]+/.test(a)) f[a.slice(2)] = true; else rest.push(a); } return [f, rest]; };
  const lines = s => { const ls = s.split('\n'); if (ls[ls.length - 1] === '') ls.pop(); return ls; };
  const join = ls => ls.length ? ls.join('\n') + '\n' : '';
  const files = (sys, names, stdin) => names.length ? names.map(f => sys.readFile(f)) : [stdin];
  const numOpt = (args, flag, def) => { const i = args.indexOf(flag); if (i >= 0) { const v = +args[i + 1]; args.splice(i, 2); return v; } const j = args.findIndex(a => new RegExp('^' + flag + '\\d+$').test(a)); if (j >= 0) { const v = +args[j].slice(flag.length); args.splice(j, 1); return v; } const k = args.findIndex(a => /^-\d+$/.test(a)); if (k >= 0 && flag === '-n') { const v = +args[k].slice(1); args.splice(k, 1); return v; } return def; };
  const each = (sys, names, fn) => { let out = '', err = '', code = 0; for (const f of names) { try { out += fn(f) || ''; } catch (e) { if (!(e instanceof ShErr)) throw e; err += e.message + '\n'; code = 1; } } return { out, err, code }; };
  const errOut = (name, r) => ({ stdout: r.out, stderr: r.err.split('\n').filter(Boolean).map(l => `${name}: ${l}`).join('\n') + (r.err ? '\n' : ''), code: r.code });

  const CMDS = {
    pwd() { return this.cwd + '\n'; },
    cd(args) {
      let t = args[0] || this.env.HOME; if (t === '-') t = this.prev;
      let n; try { n = this.get(t); } catch (e) { throw new ShErr(`bash: cd: ${e.message}`); } if (n.type !== 'd') throw new ShErr(`bash: cd: ${t}: Not a directory`);
      if (!this.can(n, 1)) throw new ShErr(`bash: cd: ${t}: Permission denied`);
      this.prev = this.cwd; this.cwd = this.norm(t); this.env.PWD = this.cwd; return '';
    },
    echo(args) { let nl = true, esc = false; while (args[0] && /^-[ne]+$/.test(args[0])) { if (args[0].includes('n')) nl = false; if (args[0].includes('e')) esc = true; args = args.slice(1); } let s = args.join(' '); if (esc) s = s.replace(/\\n/g, '\n').replace(/\\t/g, '\t'); return s + (nl ? '\n' : ''); },
    printf(args) { const fmt = args[0] || ''; let i = 1; return fmt.replace(/%[sd]/g, () => args[i++] ?? '').replace(/\\n/g, '\n').replace(/\\t/g, '\t'); },
    ls(args, stdin, opts = {}) {
      const [f, rest] = flags(args, 'lahRrt1dF');
      const targets = rest.length ? rest : ['.'];
      const show = (n) => !n.name.startsWith('.') || f.a;
      const line = (n, label) => f.l ? `${modeStr(n)} ${n.type === 'd' ? 2 + [...n.kids.values()].filter(k => k.type === 'd').length : 1} ${n.owner.padEnd(8)} ${n.group.padEnd(8)} ${(f.h ? human(n.size()) : String(n.size())).padStart(f.h ? 5 : 6)} ${fdate(n.mtime)} ${label}${n.type === 'l' ? ' -> ' + n.target : ''}` : label + (f.F && n.type === 'd' ? '/' : '');
      const sortK = (a, b) => f.t ? b.mtime - a.mtime : a.name.localeCompare(b.name);
      const plain = !f.l && !f.d ? targets.filter(t => { const n = this.lookup(t); return n && n.type !== 'd'; }) : [];
      const dirsT = targets.filter(t => !plain.includes(t));
      const head = plain.length ? plain.join(opts.tty && !f['1'] ? '  ' : '\n') + '\n' + (dirsT.length ? '\n' : '') : '';
      const r = each(this, dirsT, t => {
        this.denied = null; const n = this.lookup(t, !(f.l || f.d)) || this.lookup(t); if (!n) throw new ShErr(`cannot access '${t}': No such file or directory`);
        if (n.type !== 'd' || f.d) return line(n, t) + '\n';
        if (!this.can(n, 4)) throw new ShErr(`cannot open directory '${t}': Permission denied`);
        const listDir = (d, label) => {
          let kids = [...d.kids.values()].filter(show).sort(sortK); if (f.r) kids.reverse();
          let s = '';
          if (f.a) { const dot = Object.assign(Object.create(Node.prototype), d, { name: '.' }); const dd = Object.assign(Object.create(Node.prototype), d.parent || d, { name: '..' }); kids = [dot, dd, ...kids]; }
          if (f.l) s += `total ${kids.reduce((a, k) => a + (k.type === 'l' ? 0 : Math.ceil(k.size() / 4096) * 4), 0)}\n` + kids.map(k => line(k, k.name)).join('\n') + (kids.length ? '\n' : '');
          else s += kids.map(k => line(k, k.name)).join(f['1'] || f.l || !opts.tty ? '\n' : '  ') + (kids.length ? '\n' : '');
          if (f.R) for (const k of [...d.kids.values()].filter(show).filter(k => k.type === 'd').sort(sortK)) s += `\n${label}/${k.name}:\n` + listDir(k, `${label}/${k.name}`);
          return s;
        };
        return (targets.length > 1 || f.R ? `${t}:\n` : '') + listDir(n, t) + (targets.length > 1 ? '\n' : '');
      });
      r.out = head + r.out; if (/cannot access/.test(r.err)) r.code = 2;
      return errOut('ls', r);
    },
    mkdir(args) { const [f, rest] = flags(args, 'pv'); if (!rest.length) throw new ShErr('missing operand'); return errOut('mkdir', each(this, rest, d => { if (f.p) { const parts = this.norm(d).split('/').filter(Boolean); let cur = ''; for (const p of parts) { cur += '/' + p; const n = this.lookup(cur); if (!n) this.mk(cur, 'd'); else if (n.type !== 'd') throw new ShErr(`cannot create directory '${d}': Not a directory`); } return ''; } if (this.lookup(d, false)) throw new ShErr(`cannot create directory '${d}': File exists`); try { this.mk(d, 'd'); } catch (e) { throw new ShErr(`cannot create directory '${d}': ${e.message.split(': ').pop()}`); } return f.v ? `mkdir: created directory '${d}'\n` : ''; })); },
    rmdir(args) { return errOut('rmdir', each(this, args, d => { const n = this.get(d); if (n.type !== 'd') throw new ShErr(`failed to remove '${d}': Not a directory`); if (n.kids.size) throw new ShErr(`failed to remove '${d}': Directory not empty`); this.remove(d); })); },
    touch(args) { if (!args.length) throw new ShErr('missing file operand'); return errOut('touch', each(this, args, p => { const n = this.lookup(p); if (n) { if (!this.can(n, 2)) throw new ShErr(`cannot touch '${p}': Permission denied`); n.mtime = NOW; } else { try { this.mk(p, 'f'); } catch (e) { throw new ShErr(`cannot touch '${p}': ${e.message.split(': ').pop()}`); } } })); },
    cat(args, stdin) { const [f, rest] = flags(args, 'nA'); const r = each(this, rest.length ? rest : ['-'], p => p === '-' ? stdin : this.readFile(p)); if (f.n) { let k = 0; r.out = join(lines(r.out).map(l => `${String(++k).padStart(6)}\t${l}`)); } return errOut('cat', r); },
    less(args, stdin) { return CMDS.cat.call(this, args, stdin); },
    more(args, stdin) { return CMDS.cat.call(this, args, stdin); },
    head(args, stdin) { args = args.slice(); const n = numOpt(args, '-n', 10); return errOut('head', each(this, args.length ? args : ['-'], p => join(lines(p === '-' ? stdin : this.readFile(p)).slice(0, n)))); },
    tail(args, stdin) { args = args.slice(); const fi = args.indexOf('-f'); if (fi >= 0) args.splice(fi, 1); let from = null; const pi = args.indexOf('-n'); if (pi >= 0 && /^\+\d+$/.test(args[pi + 1] || '')) { from = +args[pi + 1].slice(1); args.splice(pi, 2); } const n = numOpt(args, '-n', 10); if (from !== null) return errOut('tail', each(this, args.length ? args : ['-'], p => join(lines(p === '-' ? stdin : this.readFile(p)).slice(from - 1)))); return errOut('tail', each(this, args.length ? args : ['-'], p => { const ls = lines(p === '-' ? stdin : this.readFile(p)); return join(n === 0 ? [] : ls.slice(-n)); })); },
    wc(args, stdin) {
      const [f, rest] = flags(args, 'lwc'); const all = !f.l && !f.w && !f.c;
      const fmt = (s, name) => { const parts = []; if (f.l || all) parts.push(lines(s).length + (s && !s.endsWith('\n') ? 0 : 0)); if (f.w || all) parts.push(s.split(/\s+/).filter(Boolean).length); if (f.c || all) parts.push(new TextEncoder().encode(s).length); return (parts.length === 1 && !name ? String(parts[0]) : parts.map(x => String(x).padStart(all ? 2 : 1)).join(' ')) + (name ? ' ' + name : '') + '\n'; };
      if (!rest.length) return fmt(stdin);
      const r = errOut('wc', each(this, rest, p => fmt(this.readFile(p), p)));
      if (rest.length > 1) { const all2 = rest.map(p => { try { return this.readFile(p); } catch (e) { return ''; } }).join(''); r.stdout += fmt(all2, 'total'); }
      return r;
    },
    sort(args, stdin) {
      args = args.slice(); let key = null, sep = null;
      const ki = args.findIndex(a => /^-k/.test(a)); if (ki >= 0) { if (args[ki] === '-k') { key = args[ki + 1]; args.splice(ki, 2); } else { key = args[ki].slice(2); args.splice(ki, 1); } }
      const ti = args.findIndex(a => a.startsWith('-t')); if (ti >= 0) { sep = args[ti].length > 2 ? args[ti].slice(2) : args[ti + 1]; args.splice(ti, args[ti].length > 2 ? 1 : 2); }
      const [f, rest] = flags(args, 'rnuhf');
      let ls = lines(files(this, rest, stdin).join(''));
      const field = l => { if (!key) return l; const k = parseInt(key, 10); const parts = sep ? l.split(sep) : l.trim().split(/\s+/); return (key.includes(',') ? parts.slice(k - 1, parseInt(key.split(',')[1], 10)).join(sep || ' ') : parts.slice(k - 1).join(sep || ' ')) || ''; };
      const cmp = (a, b) => { const x = field(a), y = field(b); if (f.n || /n/.test(key || '')) { const d = (parseFloat(x) || 0) - (parseFloat(y) || 0); if (d) return d; return COLL.compare(a, b); } return COLL.compare(x, y) || (x < y ? -1 : x > y ? 1 : 0); };
      ls.sort(cmp); if (f.r || /r/.test(key || '')) ls.reverse(); if (f.u) ls = ls.filter((l, i) => i === 0 || cmp(l, ls[i - 1]) !== 0);
      return join(ls);
    },
    uniq(args, stdin) { const [f, rest] = flags(args, 'cdu'); const ls = lines(files(this, rest, stdin).join('')); const groups = []; for (const l of ls) { if (groups.length && groups[groups.length - 1][0] === l) groups[groups.length - 1][1]++; else groups.push([l, 1]); } return join(groups.filter(([, n]) => f.d ? n > 1 : f.u ? n === 1 : true).map(([l, n]) => f.c ? `${String(n).padStart(7)} ${l}` : l)); },
    cut(args, stdin) {
      args = args.slice(); let d = '\t', fl = null;
      for (let i = 0; i < args.length; i++) { if (args[i].startsWith('-d')) { d = args[i].length > 2 ? args[i].slice(2) : args[++i]; args.splice(i - (args[i - 1] === '-d' ? 1 : 0), args[i - 1] === '-d' ? 2 : 1); i = -1; continue; } if (args[i].startsWith('-f')) { fl = args[i].length > 2 ? args[i].slice(2) : args[++i]; args.splice(i - (args[i - 1] === '-f' ? 1 : 0), args[i - 1] === '-f' ? 2 : 1); i = -1; continue; } }
      if (!fl) throw new ShErr('you must specify a list of bytes, characters, or fields');
      const want = new Set(); fl.split(',').forEach(r => { const [a, b] = r.split('-'); const lo = +a || 1, hi = r.includes('-') ? (b ? +b : 99) : lo; for (let k = lo; k <= hi; k++) want.add(k); });
      return join(lines(files(this, args, stdin).join('')).map(l => l.includes(d) ? l.split(d).filter((_, i) => want.has(i + 1)).join(d) : l));
    },
    tr(args, stdin) { const [f, rest] = flags(args, 'd'); const exp = s => s.replace(/(\w)-(\w)/g, (m, a, b) => { let o = ''; for (let c = a.charCodeAt(0); c <= b.charCodeAt(0); c++) o += String.fromCharCode(c); return o; }).replace(/\[:upper:\]/g, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ').replace(/\[:lower:\]/g, 'abcdefghijklmnopqrstuvwxyz'); const a = exp(rest[0] || ''); if (f.d) return [...stdin].filter(c => !a.includes(c)).join(''); const b = exp(rest[1] || ''); return [...stdin].map(c => { const i = a.indexOf(c); return i < 0 ? c : b[Math.min(i, b.length - 1)]; }).join(''); },
    tee(args, stdin) { const [f, rest] = flags(args, 'a'); rest.forEach(p => this.writeFile(p, stdin, f.a)); return stdin; },
    grep(args, stdin) {
      args = args.slice(); const ei = args.indexOf('-e'); let pat = null; if (ei >= 0) { pat = args[ei + 1]; args.splice(ei, 2); }
      const [f, rest] = flags(args, 'ivncrlEwoRhH'); if (pat === null) pat = rest.shift();
      if (pat === undefined) throw new ShErr('Usage: grep [OPTION]... PATTERNS [FILE]...', 2);
      let src = f.E ? pat : pat.replace(/\\([|+?(){}])/g, '\u0000$1').replace(/([|+?(){}])/g, '\\$1').replace(/\u0000\\?([|+?(){}])/g, '$1');
      if (f.w) src = '\\b(?:' + src + ')\\b';
      let re; try { re = new RegExp(src, f.i ? 'gi' : 'g'); } catch (e) { throw new ShErr('Invalid regular expression', 2); }
      const test = l => { re.lastIndex = 0; return re.test(l) !== !!f.v; };
      let targets = rest;
      if (f.r || f.R) { const out = []; const walk = p => { const n = this.lookup(p); if (!n) return; if (n.type === 'd') { if (!this.can(n, 4)) return; [...n.kids.keys()].sort().forEach(k => walk((p === '/' ? '' : p) + '/' + k)); } else out.push(p); }; (targets.length ? targets : ['.']).forEach(t => walk(t === '.' ? '.' : t)); targets = out.map(p => p.replace(/^\.\//, '')); }
      const multi = targets.length > 1 || f.r || f.R;
      let out = '', err = '', found = false;
      const one = (text, name) => {
        const ls = lines(text); let c = 0; let s = '';
        ls.forEach((l, i) => { if (!test(l)) return; c++; found = true; if (f.l || f.c) return; const pre = (multi && !f.h ? name + ':' : '') + (f.n ? (i + 1) + ':' : ''); if (f.o && !f.v) { re.lastIndex = 0; let m; while ((m = re.exec(l))) { s += pre + m[0] + '\n'; if (!m[0]) re.lastIndex++; } } else s += pre + l + '\n'; });
        if (f.l) return c ? name + '\n' : ''; if (f.c) return (multi ? name + ':' : '') + c + '\n'; return s;
      };
      if (!targets.length) out = one(stdin, '(standard input)');
      else for (const t of targets) { try { const n = this.get(t); if (n.type === 'd') { err += `grep: ${t}: Is a directory\n`; continue; } out += one(this.readFile(t), t); } catch (e) { if (!(e instanceof ShErr)) throw e; err += `grep: ${e.message}\n`; } }
      return { stdout: out, stderr: err, code: err && !found ? 2 : found ? 0 : 1 };
    },
    find(args) {
      const paths = []; let i = 0; while (i < args.length && !args[i].startsWith('-')) paths.push(args[i++]);
      const tests = []; let maxd = Infinity, exec = null;
      while (i < args.length) {
        const a = args[i++];
        if (a === '-name' || a === '-iname') { const g = args[i++]; const r = new RegExp('^' + g.replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', a === '-iname' ? 'i' : ''); tests.push(n => r.test(n.name)); }
        else if (a === '-type') { const t = args[i++]; tests.push(n => n.type === t); }
        else if (a === '-maxdepth') maxd = +args[i++];
        else if (a === '-size') { const s = args[i++]; const m = /^([+-]?)(\d+)([ckM]?)$/.exec(s); const mul = { c: 1, k: 1024, M: 1048576, '': 512 }[m[3]]; const lim = +m[2] * mul; tests.push(n => n.type === 'f' && (m[1] === '+' ? n.size() > lim : m[1] === '-' ? n.size() < lim : Math.ceil(n.size() / mul) === +m[2])); }
        else if (a === '-user') { const u = args[i++]; tests.push(n => n.owner === u); }
        else if (a === '-perm') { const p = parseInt(args[i++], 8); tests.push(n => (n.mode & 0o777) === p); }
        else if (a === '-empty') tests.push(n => n.type === 'f' ? !n.data : n.type === 'd' ? !n.kids.size : false);
        else if (a === '-exec') { const cmd = []; while (i < args.length && args[i] !== ';' && args[i] !== '\\;' && args[i] !== '+') cmd.push(args[i++]); i++; exec = cmd; }
        else if (a === '-delete') exec = ['rm', '-r', '{}'];
        else if (a === '-print') { /* default */ }
        else throw new ShErr(`unknown predicate '${a}'`);
      }
      let out = '', err = '';
      const walk = (p, d) => {
        const n = this.lookup(p, false); if (!n) { err += `find: '${p}': No such file or directory\n`; return; }
        if (tests.every(t => t(n))) { if (exec) { const r = this.command(exec.map(x => x === '{}' ? p : x), '', {}); out += r.stdout || ''; err += r.stderr || ''; } else out += p + '\n'; }
        if (n.type === 'd' && d < maxd) { if (!this.can(n, 4) || !this.can(n, 1)) { err += `find: '${p}': Permission denied\n`; return; } [...n.kids.keys()].sort().forEach(k => walk((p === '/' ? '' : p) + '/' + k, d + 1)); }
      };
      (paths.length ? paths : ['.']).forEach(p => walk(p, 0));
      return { stdout: out, stderr: err, code: err ? 1 : 0 };
    },
    cp(args) {
      const [f, rest] = flags(args, 'rRivpa'); if (rest.length < 2) throw new ShErr('missing destination file operand');
      const dest = rest.pop(); const dn = this.lookup(dest); if (rest.length > 1 && (!dn || dn.type !== 'd')) throw new ShErr(`target '${dest}' is not a directory`);
      const copy = (src, dst) => { const n = this.get(src); if (!this.can(n, 4)) throw new ShErr(`cannot open '${src}' for reading: Permission denied`); if (n.type === 'd') { if (!f.r && !f.R && !f.a) throw new ShErr(`-r not specified; omitting directory '${src}'`); if (!this.lookup(dst)) this.mk(dst, 'd', { mode: n.mode }); for (const k of n.kids.keys()) copy(this.norm(src) + '/' + k, this.norm(dst) + '/' + k); } else { const out = this.writeFile(dst, n.data); if (f.p || f.a) { out.mode = n.mode; out.mtime = n.mtime; } } };
      return errOut('cp', each(this, rest, s => { const target = dn && dn.type === 'd' ? this.norm(dest) + '/' + this.norm(s).split('/').pop() : dest; copy(s, target); return f.v ? `'${s}' -> '${target}'\n` : ''; }));
    },
    mv(args) {
      const [f, rest] = flags(args, 'ivfn'); if (rest.length < 2) throw new ShErr('missing destination file operand');
      const dest = rest.pop(); const dn = this.lookup(dest); if (rest.length > 1 && (!dn || dn.type !== 'd')) throw new ShErr(`target '${dest}' is not a directory`);
      return errOut('mv', each(this, rest, s => {
        const n = this.lookup(s, false); if (!n) throw new ShErr(`cannot stat '${s}': No such file or directory`);
        const target = dn && dn.type === 'd' ? this.norm(dest) + '/' + n.name : this.norm(dest);
        if (target === this.norm(s) || target.startsWith(this.norm(s) + '/')) throw new ShErr(`cannot move '${s}' to a subdirectory of itself`);
        if (!this.can(n.parent, 2)) throw new ShErr(`cannot move '${s}': Permission denied`);
        const [dir, name] = this.parentOf(target); if (!this.can(dir, 2)) throw new ShErr(`cannot move '${s}' to '${target}': Permission denied`);
        const ex = dir.kids.get(name); if (ex && ex.type === 'd' && n.type !== 'd') throw new ShErr(`cannot overwrite directory '${target}' with non-directory`);
        n.parent.kids.delete(n.name); n.name = name; n.parent = dir; dir.kids.set(name, n); return f.v ? `renamed '${s}' -> '${target}'\n` : '';
      }));
    },
    rm(args) {
      const [f, rest] = flags(args, 'rRfiv'); if (!rest.length) { if (f.f) return ''; throw new ShErr('missing operand'); }
      return errOut('rm', each(this, rest, p => { const n = this.lookup(p, false); if (!n) { if (f.f) return ''; throw new ShErr(`cannot remove '${p}': No such file or directory`); } if (this.norm(p) === '/') throw new ShErr("it is dangerous to operate recursively on '/'"); if (n.type === 'd' && !f.r && !f.R) throw new ShErr(`cannot remove '${p}': Is a directory`); try { this.remove(p); } catch (e) { throw new ShErr(`cannot remove '${p}': ${e.message.split(': ').pop()}`); } return f.v ? `removed '${p}'\n` : ''; }));
    },
    ln(args) { const [f, rest] = flags(args, 'sfv'); if (!f.s) throw new ShErr('this course only covers symbolic links: use ln -s TARGET LINK_NAME'); if (rest.length < 2) throw new ShErr('missing destination file operand'); const [target, linkp] = rest; const dn = this.lookup(linkp); const where = dn && dn.type === 'd' ? this.norm(linkp) + '/' + target.split('/').pop() : linkp; if (this.lookup(where, false)) { if (f.f) this.remove(where); else throw new ShErr(`failed to create symbolic link '${where}': File exists`); } this.mk(where, 'l', { target, mode: 0o777 }); return ''; },
    chmod(args) {
      const [f, rest] = flags(args.filter(a => !/^[ugoa]*[-+=]/.test(a) || a.startsWith('--')), 'Rv'); const modeArg = args.find(a => /^[0-7]{3,4}$/.test(a) || /^[ugoa]*[-+=][rwxXst]*(,[ugoa]*[-+=][rwxXst]*)*$/.test(a));
      if (!modeArg) throw new ShErr('missing operand');
      const paths = rest.filter(a => a !== modeArg);
      const apply = (n) => {
        if (n.owner !== this.user && this.user !== 'root') throw new ShErr(`changing permissions of '${this.pathOf(n)}': Operation not permitted`);
        if (/^[0-7]+$/.test(modeArg)) { n.mode = parseInt(modeArg, 8); return; }
        for (const cl of modeArg.split(',')) {
          const m = /^([ugoa]*)([-+=])([rwxXst]*)$/.exec(cl); const who = m[1] || 'a'; let bits = 0;
          for (const c of m[3]) bits |= c === 'r' ? 4 : c === 'w' ? 2 : c === 'x' || (c === 'X' && (n.type === 'd' || n.mode & 0o111)) ? 1 : 0;
          const shifts = []; if (/[ua]/.test(who)) shifts.push(6); if (/[ga]/.test(who)) shifts.push(3); if (/[oa]/.test(who)) shifts.push(0);
          for (const sh of shifts) { if (m[2] === '+') n.mode |= bits << sh; else if (m[2] === '-') n.mode &= ~(bits << sh); else n.mode = (n.mode & ~(7 << sh)) | (bits << sh); }
          if (m[3].includes('t')) { if (m[2] === '-') n.mode &= ~0o1000; else n.mode |= 0o1000; }
        }
      };
      const rec = n => { apply(n); if (f.R && n.type === 'd') n.kids.forEach(rec); };
      return errOut('chmod', each(this, paths, p => { rec(this.get(p)); }));
    },
    chown(args) {
      const [f, rest] = flags(args, 'R'); const spec = rest.shift(); if (!spec) throw new ShErr('missing operand');
      const [u, g] = spec.split(':'); if (u && !USERS[u]) throw new ShErr(`invalid user: '${spec}'`); if (g && !(g in GROUPS)) throw new ShErr(`invalid group: '${spec}'`);
      if (this.user !== 'root') return errOut('chown', each(this, rest, p => { this.get(p); throw new ShErr(`changing ownership of '${p}': Operation not permitted`); }));
      const rec = n => { if (u) n.owner = u; if (g) n.group = g; if (f.R && n.type === 'd') n.kids.forEach(rec); };
      return errOut('chown', each(this, rest, p => rec(this.get(p))));
    },
    whoami() { return this.user + '\n'; },
    id(args) { const u = USERS[args[0] || this.user]; const name = args[0] || this.user; if (!u) throw new ShErr(`'${args[0]}': no such user`); return `uid=${u.uid}(${name}) gid=${u.gid}(${u.groups[0]}) groups=${u.groups.map(g => `${GROUPS[g]}(${g})`).join(',')}\n`; },
    groups(args) { const u = USERS[args[0] || this.user]; return (args[0] ? args[0] + ' : ' : '') + u.groups.join(' ') + '\n'; },
    hostname() { return 'web01\n'; },
    uname(args) { const [f] = flags(args, 'arsnm'); if (f.a) return 'Linux web01 6.8.0-49-generic #49-Ubuntu SMP x86_64 GNU/Linux\n'; if (f.r) return '6.8.0-49-generic\n'; if (f.n) return 'web01\n'; if (f.m) return 'x86_64\n'; return 'Linux\n'; },
    date() { return 'Tue Dec 15 09:30:00 UTC 2026\n'; },
    uptime() { return ' 09:30:00 up 12 days,  3:41,  1 user,  load average: 0.98, 0.71, 0.55\n'; },
    clear() { return { stdout: '', code: 0, clear: true }; },
    history() { return this.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`).join('\n') + '\n'; },
    true() { return { stdout: '', code: 0 }; },
    false() { return { stdout: '', code: 1 }; },
    sleep() { return ''; },
    seq(args) { const n = args.map(Number); const [a, b] = n.length === 1 ? [1, n[0]] : [n[0], n[n.length - 1]]; const st = n.length === 3 ? n[1] : 1; const o = []; for (let x = a; st > 0 ? x <= b : x >= b; x += st) o.push(x); return join(o.map(String)); },
    basename(args) { return args[0].replace(/\/+$/, '').split('/').pop().replace(args[1] ? new RegExp(args[1].replace(/\./g, '\\.') + '$') : /$^/, '') + '\n'; },
    dirname(args) { const p = args[0].replace(/\/+$/, ''); const i = p.lastIndexOf('/'); return (i <= 0 ? (i === 0 ? '/' : '.') : p.slice(0, i)) + '\n'; },
    stat(args) { return errOut('stat', each(this, args, p => { const n = this.get(p); return `  File: ${p}\n  Size: ${n.size()}\t\tType: ${n.type === 'd' ? 'directory' : n.type === 'l' ? 'symbolic link' : 'regular file'}\nAccess: (${(n.mode & 0o7777).toString(8).padStart(4, '0')}/${modeStr(n)})  Uid: (${USERS[n.owner].uid}/${n.owner.padStart(8)})   Gid: (${GROUPS[n.group]}/${n.group.padStart(8)})\n`; })); },
    env() { return Object.entries({ ...this.env }).map(([k, v]) => `${k}=${v}`).join('\n') + '\n'; },
    printenv(args) { if (args[0]) return (this.env[args[0]] ?? '') + (args[0] in this.env ? '\n' : ''); return CMDS.env.call(this); },
    export(args) { for (const a of args) { const [k, ...v] = a.split('='); if (v.length) { this.env[k] = v.join('='); this.vars[k] = this.env[k]; } else if (k in this.vars) this.env[k] = this.vars[k]; } return ''; },
    unset(args) { args.forEach(k => { delete this.vars[k]; delete this.env[k]; }); return ''; },
    which(args) { let out = '', code = 0; for (const a of args) { if (CMDS[a] && (!CMDS[a].pkg || this.packages.has(CMDS[a].pkg)) && !CMDS[a].builtin) out += (CMDS[a].sbin ? '/usr/sbin/' : '/usr/bin/') + a + '\n'; else code = 1; } return { stdout: out, code }; },
    type(args) { return join(args.map(a => CMDS[a] && CMDS[a].builtin ? `${a} is a shell builtin` : CMDS[a] ? `${a} is /usr/bin/${a}` : `bash: type: ${a}: not found`)); },
    man(args) { const p = MAN[args[0]]; if (!p) throw new ShErr(`No manual entry for ${args[0]}`, 16); return `${args[0].toUpperCase()}(1)                 User Commands                 ${args[0].toUpperCase()}(1)\n\nNAME\n       ${args[0]} - ${p}\n\n(In a real terminal, man opens the full manual in a pager: press q to quit.)\n`; },
    test(args) { return { stdout: '', code: this.testExpr(args) ? 0 : 1 }; },
    '['(args) { if (args[args.length - 1] !== ']') throw new ShErr("missing `]'", 2); return { stdout: '', code: this.testExpr(args.slice(0, -1)) ? 0 : 1 }; },
    read(args, stdin) { const ls = lines(stdin); (args.length ? args : ['REPLY']).forEach((v, i) => { this.vars[v] = (ls[0] || '').split(/\s+/)[i] || ''; }); return ''; },
    exit(args) { return { stdout: '', code: +args[0] || 0, exit: true }; },
    bash(args, stdin) { if (!args[0]) throw new ShErr('this course runs scripts: use bash script.sh'); const n = this.get(args[0]); if (!this.can(n, 4)) throw new ShErr(`${args[0]}: Permission denied`); return this.source(n.data, args, stdin); },
    sh(args, stdin) { return CMDS.bash.call(this, args, stdin); },
    source(args, stdin) { const n = this.get(args[0]); const r = this.source(n.data, args, stdin); return r; },
    '.'(args, stdin) { return CMDS.source.call(this, args, stdin); },
    /* text processing */
    sed(args, stdin) {
      args = args.slice(); const inPlace = args.includes('-i'); if (inPlace) args.splice(args.indexOf('-i'), 1);
      const quiet = args.includes('-n'); if (quiet) args.splice(args.indexOf('-n'), 1);
      const ei = args.indexOf('-e'); if (ei >= 0) args.splice(ei, 1);
      const [script, ...fs] = args; if (!script) throw new ShErr('usage: sed [-n] [-i] SCRIPT [FILE]');
      const cmds = script.split(/;(?![^/]*\/[^/]*\/)/).map(s => s.trim()).filter(Boolean).map(s => {
        let m = /^(\d+|\$|\/[^/]*\/)?(?:,(\d+|\$|\/[^/]*\/))?\s*([sdp])(.*)$/.exec(s); if (!m) throw new ShErr(`-e expression #1, char ${s.length}: unknown command: \`${s[0]}'`);
        const addr = x => x === undefined ? null : x === '$' ? { last: true } : /^\d+$/.test(x) ? { n: +x } : { re: new RegExp(x.slice(1, -1)) };
        const c = { a1: addr(m[1]), a2: addr(m[2]), op: m[3] };
        if (c.op === 's') { const d = m[4][0]; const parts = []; let cur = ''; const body = m[4].slice(1); for (let k = 0; k < body.length; k++) { if (body[k] === '\\' && body[k + 1] === d) { cur += d === '/' ? '\\/' : d; k++; continue; } if (body[k] === d) { parts.push(cur); cur = ''; continue; } cur += body[k]; } parts.push(cur); parts[1] = (parts[1] || '').replace(/\\\//g, '/'); if (parts.length < 3) throw new ShErr("-e expression #1: unterminated `s' command"); c.re = new RegExp(parts[0].replace(/\\([(){}+?|])/g, '$1'), parts[2].includes('g') ? (parts[2].includes('I') ? 'gi' : 'g') : (parts[2].includes('I') ? 'i' : '')); c.rep = parts[1].replace(/\\(\d)/g, '$$$1').replace(/&/g, '$$&'); c.print = parts[2].includes('p'); }
        return c;
      });
      const proc = text => { const ls = lines(text); let out = ''; const inR = new Map(); ls.forEach((l, i) => { let del = false, printed = ''; for (const [ci, c] of cmds.entries()) { const match = a => !a ? true : a.last ? i === ls.length - 1 : a.n ? i + 1 === a.n : a.re.test(l); let hit; if (!c.a2) hit = match(c.a1); else { if (inR.get(ci)) { hit = true; if (match(c.a2)) inR.set(ci, false); } else if (match(c.a1)) { hit = true; inR.set(ci, !match(c.a2) || (c.a2.n && c.a2.n > i + 1)); } else hit = false; } if (!hit) continue; if (c.op === 'd') { del = true; break; } if (c.op === 'p') printed += l + '\n'; if (c.op === 's') { const nl = l.replace(c.re, c.rep); if (nl !== l && c.print) printed += nl + '\n'; l = nl; } } out += printed; if (!del && !quiet) out += l + '\n'; }); return out; };
      if (!fs.length) return proc(stdin);
      if (inPlace) { fs.forEach(f => { const t = this.readFile(f); this.writeFile(f, proc(t)); }); return ''; }
      return errOut('sed', each(this, fs, f => proc(this.readFile(f))));
    },
    awk(args, stdin) {
      args = args.slice(); let FS = null; const vs = {};
      for (let i = 0; i < args.length; i++) { if (args[i].startsWith('-F')) { FS = args[i].length > 2 ? args[i].slice(2) : args[i + 1]; args.splice(i, args[i].length > 2 ? 1 : 2); i--; } else if (args[i] === '-v') { const [k, v] = args[i + 1].split('='); vs[k] = v; args.splice(i, 2); i--; } }
      const [prog, ...fs] = args; if (!prog) throw new ShErr('usage: awk [-F sep] \'program\' [file]');
      return awkRun(prog, files(this, fs, stdin).join(''), FS, vs);
    },
    /* processes */
    ps(args) { const all = args.some(a => /a|e/.test(a)); const ps = all ? this.procs : this.procs.filter(p => p.user === this.user); if (args.some(a => a.includes('u'))) return 'USER         PID %CPU %MEM COMMAND\n' + ps.map(p => `${p.user.padEnd(10)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${p.cmd}`).join('\n') + '\n'; return '    PID TTY          TIME CMD\n' + ps.map(p => `${String(p.pid).padStart(7)} pts/0    00:00:${p.cpu > 50 ? '41' : '00'} ${p.cmd.split(' ')[0].split('/').pop()}`).join('\n') + '\n'; },
    top() { return 'top - 09:30:00 up 12 days,  load average: 0.98, 0.71, 0.55\nTasks: ' + this.procs.length + ' total\n\n    PID USER      %CPU %MEM COMMAND\n' + [...this.procs].sort((a, b) => b.cpu - a.cpu).map(p => `${String(p.pid).padStart(7)} ${p.user.padEnd(9)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${p.cmd}`).join('\n') + '\n(top keeps refreshing in a real terminal; press q to quit.)\n'; },
    pgrep(args) { const [f, rest] = flags(args, 'lfa'); const re = new RegExp(rest[0] || '.'); const ps = this.procs.filter(p => re.test(f.f ? p.cmd : p.cmd.split(' ')[0].split('/').pop() + ' ' + p.cmd)); return { stdout: join(ps.map(p => f.l || f.a ? `${p.pid} ${f.a ? p.cmd : p.cmd.split(' ')[0]}` : String(p.pid))), code: ps.length ? 0 : 1 }; },
    kill(args) {
      let sig = 'TERM'; const rest = []; for (const a of args) { if (/^-(\d+|[A-Z]+)$/.test(a)) sig = a.slice(1); else if (a === '-l') return 'HUP INT QUIT KILL TERM STOP CONT\n'; else rest.push(a); }
      if (!rest.length) throw new ShErr('usage: kill [-s sigspec | -signum] pid', 2);
      return errOut('bash: kill', each(this, rest, a => { const pid = +a; const p = this.procs.find(x => x.pid === pid); if (!p) throw new ShErr(`(${a}) - No such process`); if (p.user !== this.user && this.user !== 'root') throw new ShErr(`(${a}) - Operation not permitted`); if (pid === 1) return ''; this.procs = this.procs.filter(x => x !== p); this.lastKill = { pid, sig }; return ''; }));
    },
    pkill(args) { const pat = args.filter(a => !a.startsWith('-'))[0]; const ps = this.procs.filter(p => p.cmd.includes(pat) && (p.user === this.user || this.user === 'root')); this.procs = this.procs.filter(p => !ps.includes(p)); return { stdout: '', code: ps.length ? 0 : 1 }; },
    /* disks and memory */
    df(args) { const h = args.some(a => a.includes('h')); return h ? 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        40G   31G  7.2G  82% /\ntmpfs           2.0G     0  2.0G   0% /dev/shm\n/dev/sdb1       100G   12G   88G  12% /data\n' : 'Filesystem     1K-blocks     Used Available Use% Mounted on\n/dev/sda1       41943040 32505856   7549747  82% /\n/dev/sdb1      104857600 12582912  92274688  12% /data\n'; },
    du(args) { const [f, rest] = flags(args, 'shac'); const size = n => n.type === 'f' ? Math.max(4096, Math.ceil(n.size() / 4096) * 4096) : n.type === 'd' ? 4096 + [...n.kids.values()].reduce((a, k) => a + size(k), 0) : 0; const fmt = b => f.h ? human(b) : String(Math.ceil(b / 1024)); return errOut('du', each(this, rest.length ? rest : ['.'], p => { const n = this.get(p); if (f.s || n.type !== 'd') return `${fmt(size(n))}\t${p}\n`; let s = ''; const walk = (x, q) => { if (x.type === 'd') { [...x.kids.values()].sort((a, b) => a.name.localeCompare(b.name)).forEach(k => walk(k, q + '/' + k.name)); s += `${fmt(size(x))}\t${q}\n`; } }; walk(n, p.replace(/\/$/, '')); return s; })); },
    free(args) { const h = args.some(a => a.includes('h')); return h ? '               total        used        free      shared  buff/cache   available\nMem:           3.8Gi       2.9Gi       212Mi        18Mi       701Mi       640Mi\nSwap:          2.0Gi       1.1Gi       911Mi\n' : '               total        used        free\nMem:         3984588     3040112      217088\n'; },
    /* archives */
    tar(args) {
      const opt = (args[0] || '').replace(/^-/, ''); const rest = args.slice(1);
      const fi = opt.indexOf('f'); if (fi < 0) throw new ShErr('Refusing to read archive contents from terminal (missing -f option?)', 2);
      const name = rest.shift();
      if (opt.includes('c')) { const entries = []; const walk = p => { const n = this.get(p); entries.push({ p: this.norm(p) === this.norm(p) ? p.replace(/\/$/, '') : p, t: n.type, d: n.data, m: n.mode }); if (n.type === 'd') [...n.kids.keys()].sort().forEach(k => walk(p.replace(/\/$/, '') + '/' + k)); }; rest.forEach(walk); const f = this.writeFile(name, 'TAR\u0000' + JSON.stringify(entries)); f.archive = true; return opt.includes('v') ? join(entries.map(e => e.p + (e.t === 'd' ? '/' : ''))) : ''; }
      const data = this.readFile(name); if (!data.startsWith('TAR\u0000')) throw new ShErr('This does not look like a tar archive', 2);
      const entries = JSON.parse(data.slice(4));
      if (opt.includes('t')) return join(entries.map(e => e.p + (e.t === 'd' ? '/' : '')));
      if (opt.includes('x')) { const ci = rest.indexOf('-C'); const base = ci >= 0 ? rest[ci + 1] : '.'; entries.forEach(e => { const p = this.norm(base) + '/' + e.p.replace(/^\/+/, ''); if (e.t === 'd') { if (!this.lookup(p)) this.mk(p, 'd', { mode: e.m }); } else { const n = this.writeFile(p, e.d); n.mode = e.m; } }); return opt.includes('v') ? join(entries.map(e => e.p)) : ''; }
      throw new ShErr('You must specify one of the -c, -x or -t options', 2);
    },
    /* system administration */
    apt(args) {
      const sub = args[0]; const pk = args.filter(a => !a.startsWith('-')).slice(1);
      const REPO = { tree: 'display a directory tree', htop: 'interactive process viewer', curl: 'command line tool for transferring data with URL syntax', git: 'fast, scalable, distributed revision control system', nginx: 'small, powerful, scalable web/proxy server' };
      if (sub === 'search') return join(Object.entries(REPO).filter(([k]) => k.includes(pk[0] || '')).map(([k, d]) => `${k}/noble - ${d}`));
      if (sub === 'list' && args.includes('--installed')) return join([...this.packages].sort().map(p => `${p}/noble,now [installed]`));
      if (['install', 'remove', 'update', 'upgrade', 'purge'].includes(sub) && this.user !== 'root') throw new ShErr('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root?', 100);
      if (sub === 'update') return 'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nReading package lists... Done\n';
      if (sub === 'upgrade') return 'Reading package lists... Done\nCalculating upgrade... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n';
      if (sub === 'install') { let s = 'Reading package lists... Done\nBuilding dependency tree... Done\n'; for (const p of pk) { if (!REPO[p] && !this.packages.has(p)) throw new ShErr(`E: Unable to locate package ${p}`, 100); if (this.packages.has(p)) { s += `${p} is already the newest version.\n`; continue; } this.packages.add(p); s += `Setting up ${p} ...\n`; } return s; }
      if (sub === 'remove' || sub === 'purge') { pk.forEach(p => this.packages.delete(p)); return `Removing ${pk.join(' ')} ...\n`; }
      throw new ShErr(`E: Invalid operation ${sub || ''}`, 100);
    },
    systemctl(args) {
      const [sub, unit0] = args.filter(a => !a.startsWith('--')); const now = args.includes('--now'); const unit = (unit0 || '').replace(/\.service$/, '');
      if (sub === 'list-units' || !sub) return 'UNIT              LOAD   ACTIVE SUB     DESCRIPTION\n' + Object.entries(this.services).map(([k, s]) => `${(k + '.service').padEnd(17)} loaded ${(s.active ? 'active' : 'inactive').padEnd(6)} ${(s.active ? 'running' : 'dead').padEnd(7)} ${s.desc}`).join('\n') + '\n';
      const s = this.services[unit]; if (!s) throw new ShErr(`Unit ${unit}.service could not be found.`, 4);
      if (sub === 'status') return { stdout: `● ${unit}.service - ${s.desc}\n     Loaded: loaded (/usr/lib/systemd/system/${unit}.service; ${s.enabled ? 'enabled' : 'disabled'}; preset: enabled)\n     Active: ${s.active ? 'active (running) since Tue 2026-12-15 09:30:00 UTC' : 'inactive (dead)'}\n`, code: s.active ? 0 : 3 };
      if (sub === 'is-active') return { stdout: (s.active ? 'active' : 'inactive') + '\n', code: s.active ? 0 : 3 };
      if (sub === 'is-enabled') return { stdout: (s.enabled ? 'enabled' : 'disabled') + '\n', code: s.enabled ? 0 : 1 };
      if (this.user !== 'root') throw new ShErr(`Failed to ${sub} ${unit}.service: Access denied\nSee system logs and 'systemctl status ${unit}.service' for details.`, 1);
      if (sub === 'start') { s.active = true; this.log('systemd[1]', `Started ${unit}.service - ${s.desc}.`); if (unit === 'nginx' && !this.procs.some(p => p.cmd.startsWith('nginx: master'))) this.procs.push({ pid: this.nextPid++, user: 'root', cmd: 'nginx: master process /usr/sbin/nginx', cpu: 0, mem: 0.2 }); return ''; }
      if (sub === 'stop') { s.active = false; this.log('systemd[1]', `Stopped ${unit}.service - ${s.desc}.`); return ''; }
      if (sub === 'restart' || sub === 'reload') { s.active = true; this.log('systemd[1]', `${sub === 'restart' ? 'Restarted' : 'Reloaded'} ${unit}.service.`); return ''; }
      if (sub === 'enable') { s.enabled = true; if (now) { s.active = true; this.log('systemd[1]', `Started ${unit}.service - ${s.desc}.`); } return `Created symlink /etc/systemd/system/multi-user.target.wants/${unit}.service → /usr/lib/systemd/system/${unit}.service.\n`; }
      if (sub === 'disable') { s.enabled = false; if (now) s.active = false; return `Removed "/etc/systemd/system/multi-user.target.wants/${unit}.service".\n`; }
      throw new ShErr(`Unknown command verb '${sub}'.`, 1);
    },
    journalctl(args) {
      const ui = args.indexOf('-u'); const unit = ui >= 0 ? args[ui + 1].replace(/\.service$/, '') : null; const ni = args.indexOf('-n'); const n = ni >= 0 ? +args[ni + 1] : null;
      const pri = args.includes('-p') ? args[args.indexOf('-p') + 1] : null;
      let ls = [...LOG_JOURNAL, ...this.journal];
      const alias = { ssh: 'sshd', cron: 'CRON' }; if (unit) ls = ls.filter(l => l.includes(` ${unit}[`) || (alias[unit] && l.includes(` ${alias[unit]}[`)) || l.includes(`${unit}.service`) || l.includes(` ${unit}:`));
      if (pri === 'err') ls = ls.filter(l => /error|fail/i.test(l));
      if (n) ls = ls.slice(-n);
      return ls.length ? join(ls) : '-- No entries --\n';
    },
    crontab(args, stdin) {
      if (args[0] === '-l') { const t = this.crontab[this.user] || ''; if (!t) return { stdout: '', stderr: `no crontab for ${this.user}\n`, code: 1 }; return t; }
      if (args[0] === '-r') { this.crontab[this.user] = ''; return ''; }
      if (args[0] === '-') { for (const l of lines(stdin)) { if (!l.trim() || l.startsWith('#') || /^[A-Z_]+=/.test(l)) continue; const f = l.trim().split(/\s+/); if (!/^@(reboot|yearly|annually|monthly|weekly|daily|midnight|hourly)$/.test(f[0]) && f.length < 6) throw new ShErr(`"-":${1}: bad minute\nerrors in crontab file, can't install.`); } this.crontab[this.user] = stdin.endsWith('\n') ? stdin : stdin + '\n'; return ''; }
      if (args[0] === '-e') return 'In a real terminal this opens your crontab in an editor. Here, install a crontab with:  echo "<schedule> <command>" | crontab -\n';
      throw new ShErr('usage: crontab [-l | -r | -e | -]');
    },
    'ssh-keygen'(args) {
      const ti = args.indexOf('-t'); const t = ti >= 0 ? args[ti + 1] : 'ed25519'; const fi = args.indexOf('-f'); const f = fi >= 0 ? args[fi + 1] : `~/.ssh/id_${t}`;
      if (!this.lookup('~/.ssh')) { this.mk('~/.ssh', 'd', { mode: 0o700 }); }
      const priv = this.writeFile(f, `-----BEGIN OPENSSH PRIVATE KEY-----\n(${t} private key: never share this)\n-----END OPENSSH PRIVATE KEY-----\n`); priv.mode = 0o600;
      const pub = this.writeFile(f + '.pub', `ssh-${t} AAAAC3NzaC1lZDI1NTE5AAAAIExampleKeyForLearning learner@web01\n`); pub.mode = 0o644;
      return `Generating public/private ${t} key pair.\nYour identification has been saved in ${f}\nYour public key has been saved in ${f}.pub\n`;
    },
    ssh(args) { const host = args.filter(a => !a.startsWith('-'))[0]; if (!host) throw new ShErr('usage: ssh [user@]hostname', 255); return `(simulated) Connected to ${host}. In a real terminal you would now be in a shell on ${host}; type exit to come back.\n`; },
    ip(args) { if (args[0] === 'addr' || args[0] === 'a') return '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    link/ether 52:54:00:12:34:56 brd ff:ff:ff:ff:ff:ff\n    inet 10.0.0.15/24 brd 10.0.0.255 scope global eth0\n'; if (args[0] === 'route' || args[0] === 'r') return 'default via 10.0.0.1 dev eth0\n10.0.0.0/24 dev eth0 proto kernel scope link src 10.0.0.15\n'; throw new ShErr('Object "' + (args[0] || '') + '" is unknown, try "ip help".'); },
    ping(args) { const ci = args.indexOf('-c'); const n = ci >= 0 ? +args[ci + 1] : 4; const host = args.filter((a, i) => !a.startsWith('-') && i !== ci + 1)[0] || ''; if (/^(unknown|nowhere)/.test(host)) throw new ShErr(`ping: ${host}: Name or service not known`, 2); let s = `PING ${host} 56(84) bytes of data.\n`; for (let i = 1; i <= n; i++) s += `64 bytes from ${host}: icmp_seq=${i} ttl=57 time=${(11 + (i * 7) % 5).toFixed(1)} ms\n`; return s + `\n--- ${host} ping statistics ---\n${n} packets transmitted, ${n} received, 0% packet loss\n`; },
    tree(args) { const t = args[0] || '.'; const n = this.get(t); let s = t + '\n', dirs = 0, fs = 0; const walk = (x, pre) => { const ks = [...x.kids.values()].filter(k => !k.name.startsWith('.')).sort((a, b) => a.name.localeCompare(b.name)); ks.forEach((k, i) => { const last = i === ks.length - 1; s += pre + (last ? '└── ' : '├── ') + k.name + '\n'; if (k.type === 'd') { dirs++; walk(k, pre + (last ? '    ' : '│   ')); } else fs++; }); }; walk(n, ''); return s + `\n${dirs} directories, ${fs} files\n`; },
    useradd(args) { if (this.user !== 'root') throw new ShErr('Permission denied.\nuseradd: cannot lock /etc/passwd; try again later.', 1); const name = args.filter(a => !a.startsWith('-'))[0]; if (USERS[name]) throw new ShErr(`user '${name}' already exists`, 9); USERS[name] = { uid: 1002 + Object.keys(USERS).length, gid: 1100, groups: [name], home: '/home/' + name }; GROUPS[name] = 1100; if (args.includes('-m')) { const n = this.mk('/home/' + name, 'd', { mode: 0o750 }); n.owner = name; n.group = name; } this.writeFile('/etc/passwd', `${name}:x:${USERS[name].uid}:1100::/home/${name}:/bin/bash\n`, true); return ''; },
    passwd() { return 'New password: \nRetype new password: \npasswd: password updated successfully\n(simulated)\n'; },
    nano(args) { return `nano is a terminal text editor. In this course, write files with echo and redirection, e.g. echo "text" > ${args[0] || 'file.txt'}\n`; },
    vim(args) { return CMDS.nano.call(this, args); },
    curl(args) { if (!this.packages.has('curl')) throw new ShErr('bash: curl: command not found', 127); const url = args.find(a => !a.startsWith('-')) || ''; if (/localhost|127\.0\.0\.1/.test(url)) return this.services.nginx.active ? '<h1>Welcome to nginx!</h1>\n' : { stdout: '', stderr: 'curl: (7) Failed to connect to localhost port 80: Connection refused\n', code: 7 }; return `(simulated) fetched ${url}\n`; }
  };
  ['cd', 'pwd', 'echo', 'export', 'unset', 'history', 'test', '[', 'read', 'exit', 'source', '.', 'true', 'false', 'type', 'printf'].forEach(k => CMDS[k].builtin = true);
  CMDS.tree.pkg = 'tree'; CMDS.curl.pkg = 'curl'; ['useradd', 'systemctl'].forEach(k => CMDS[k].sbin = true);
  System.prototype.testExpr = function (a) {
    if (a[0] === '!') return !this.testExpr(a.slice(1));
    const ai = a.indexOf('-a'), oi = a.indexOf('-o'); if (oi > 0) return this.testExpr(a.slice(0, oi)) || this.testExpr(a.slice(oi + 1)); if (ai > 0) return this.testExpr(a.slice(0, ai)) && this.testExpr(a.slice(ai + 1));
    if (a.length === 1) return a[0] !== '';
    if (a.length === 2) { const n = this.lookup(a[1]); switch (a[0]) { case '-f': return !!n && n.type === 'f'; case '-d': return !!n && n.type === 'd'; case '-e': return !!n; case '-s': return !!n && n.size() > 0; case '-r': return !!n && this.can(n, 4); case '-w': return !!n && this.can(n, 2); case '-x': return !!n && this.can(n, 1); case '-z': return a[1] === ''; case '-n': return a[1] !== ''; case '-L': return !!this.lookup(a[1], false) && this.lookup(a[1], false).type === 'l'; } }
    if (a.length === 3) { const [x, op, y] = a; switch (op) { case '=': case '==': return x === y; case '!=': return x !== y; case '-eq': return +x === +y; case '-ne': return +x !== +y; case '-lt': return +x < +y; case '-le': return +x <= +y; case '-gt': return +x > +y; case '-ge': return +x >= +y; } }
    throw new ShErr(`test: ${a.join(' ')}: unknown condition`, 2);
  };
  /* a small awk: BEGIN/END blocks, /regex/ and expression patterns, print, printf, +=, ++, NR, NF, $n, -F */
  function awkRun(prog, text, FS, vars) {
    const blocks = []; let i = 0;
    const skip = () => { while (/\s/.test(prog[i] || '')) i++; };
    while (i < prog.length) {
      skip(); if (i >= prog.length) break;
      let pat = '';
      while (i < prog.length && prog[i] !== '{') pat += prog[i++];
      if (prog[i] !== '{') { blocks.push({ pat: pat.trim(), act: 'print $0' }); break; }
      let d = 0, j = i; for (; j < prog.length; j++) { if (prog[j] === '{') d++; else if (prog[j] === '}' && --d === 0) break; }
      blocks.push({ pat: pat.trim(), act: prog.slice(i + 1, j) }); i = j + 1;
    }
    const V = Object.assign({ NR: 0, NF: 0, OFS: ' ' }, vars); let F = [], out = '';
    const val = e => { e = e.trim(); return evalE(e); };
    function evalE(e) {
      e = e.trim();
      const tokens = e.match(/"(?:[^"\\]|\\.)*"|\$\(?[A-Za-z0-9_]+\)?|[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|==|!=|>=|<=|&&|\|\||[-+*/%<>()!~]/g) || [];
      let p = 0;
      const peek = () => tokens[p];
      const prim = () => { const t = tokens[p++]; if (t === undefined) return ''; if (t === '(') { const v = or(); p++; return v; } if (t === '-') return -num(prim()); if (t === '!') return prim() ? 0 : 1; if (t[0] === '"') return JSON.parse(t); if (t[0] === '$') { const k = t.replace(/[$()]/g, ''); const n = /^\d+$/.test(k) ? +k : +num(V[k]); return n === 0 ? F.join(V.OFS === ' ' ? ' ' : V.OFS) : F[n - 1] ?? ''; } if (/^\d/.test(t)) return +t; if (t === 'length') { if (peek() === '(') { p++; const v = or(); p++; return String(v).length; } return F.join(' ').length; } if (t === 'toupper' || t === 'tolower') { p++; const v = or(); p++; return t === 'toupper' ? String(v).toUpperCase() : String(v).toLowerCase(); } return V[t] ?? ''; };
      const num = v => typeof v === 'number' ? v : (parseFloat(v) || 0);
      const mul = () => { let l = prim(); while (['*', '/', '%'].includes(peek())) { const o = tokens[p++]; const r = prim(); l = o === '*' ? num(l) * num(r) : o === '/' ? num(l) / num(r) : num(l) % num(r); } return l; };
      const add = () => { let l = mul(); while (['+', '-'].includes(peek())) { const o = tokens[p++]; const r = mul(); l = o === '+' ? num(l) + num(r) : num(l) - num(r); } return l; };
      const cat = () => { let l = add(); while (peek() !== undefined && !['==', '!=', '>', '<', '>=', '<=', '&&', '||', ')', '~'].includes(peek())) { l = String(l) + String(add()); } return l; };
      const cmp = () => { const l = cat(); const o = peek(); if (['==', '!=', '>', '<', '>=', '<='].includes(o)) { p++; const r = cat(); const nn = typeof l === 'number' || (l !== '' && !isNaN(l)) && (typeof r === 'number' || (r !== '' && !isNaN(r))); const a = nn ? num(l) : String(l), b = nn ? num(r) : String(r); return (o === '==' ? a === b : o === '!=' ? a !== b : o === '>' ? a > b : o === '<' ? a < b : o === '>=' ? a >= b : a <= b) ? 1 : 0; } return l; };
      const and = () => { let l = cmp(); while (peek() === '&&') { p++; const r = cmp(); l = l && r ? 1 : 0; } return l; };
      const or = () => { let l = and(); while (peek() === '||') { p++; const r = and(); l = l || r ? 1 : 0; } return l; };
      return or();
    }
    const fmtN = v => typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(6))) : String(v);
    const runAct = act => {
      for (let st of act.split(/;|\n/)) {
        st = st.trim(); if (!st) continue;
        let m;
        if (/^print\b/.test(st)) { const rest = st.slice(5).trim(); out += (rest ? splitArgs(rest).map(x => fmtN(val(x))).join(V.OFS) : F.join(' ')) + '\n'; }
        else if (/^printf\b/.test(st)) { const a = splitArgs(st.slice(6).trim()); let k = 1; out += String(val(a[0])).replace(/%(-?\d*)(?:\.(\d+))?([sdf])/g, (mm, w, pr, t) => { let v = val(a[k++] || '""'); let s = t === 'd' ? String(Math.trunc(+v || 0)) : t === 'f' ? (+v || 0).toFixed(pr ? +pr : 6) : String(v); if (w) s = +w < 0 ? s.padEnd(-w) : s.padStart(+w); return s; }).replace(/\\n/g, '\n').replace(/\\t/g, '\t'); }
        else if ((m = /^([A-Za-z_][A-Za-z0-9_]*)\s*(\+|-)=\s*(.+)$/.exec(st))) V[m[1]] = (parseFloat(V[m[1]]) || 0) + (m[2] === '+' ? 1 : -1) * (parseFloat(val(m[3])) || 0);
        else if ((m = /^([A-Za-z_][A-Za-z0-9_]*)(\+\+|--)$/.exec(st))) V[m[1]] = (parseFloat(V[m[1]]) || 0) + (m[2] === '++' ? 1 : -1);
        else if ((m = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/.exec(st))) V[m[1]] = val(m[2]);
        else if ((m = /^([A-Za-z_][A-Za-z0-9_]*)\[(.+)\]\s*(\+=|=)\s*(.+)$/.exec(st))) { const arr = V[m[1]] || (V[m[1]] = {}); const k = String(val(m[2])); arr[k] = m[3] === '+=' ? (parseFloat(arr[k]) || 0) + (parseFloat(val(m[4])) || 0) : val(m[4]); }
        else if ((m = /^([A-Za-z_][A-Za-z0-9_]*)\[(.+)\]\+\+$/.exec(st))) { const arr = V[m[1]] || (V[m[1]] = {}); const k = String(val(m[2])); arr[k] = (parseFloat(arr[k]) || 0) + 1; }
        else if ((m = /^for\s*\(\s*([A-Za-z_]\w*)\s+in\s+([A-Za-z_]\w*)\s*\)\s*(.+)$/.exec(st))) { const arr = V[m[2]] || {}; for (const k of Object.keys(arr)) { V[m[1]] = k; runAct(m[3].replace(new RegExp(`${m[2]}\\[${m[1]}\\]`, 'g'), '"' + arr[k] + '"')); } }
        else throw new ShErr(`awk: syntax error near: ${st}`, 2);
      }
    };
    function splitArgs(s) { const out = []; let d = 0, q = false, cur = ''; for (const c of s) { if (c === '"') q = !q; if (!q && c === '(') d++; if (!q && c === ')') d--; if (!q && d === 0 && c === ',') { out.push(cur); cur = ''; continue; } cur += c; } if (cur.trim()) out.push(cur); return out; }
    const match = pat => { if (!pat) return true; const m = /^\/(.*)\/$/.exec(pat); if (m) return new RegExp(m[1]).test(F.join(FS || ' ')); const mm = /^\$(\d+)\s*~\s*\/(.*)\/$/.exec(pat); if (mm) return new RegExp(mm[2]).test(F[+mm[1] - 1] || ''); return !!val(pat); };
    for (const b of blocks.filter(b => b.pat === 'BEGIN')) runAct(b.act);
    for (const line of lines(text)) { V.NR++; F = FS ? line.split(FS) : line.trim().split(/\s+/).filter(Boolean); V.NF = F.length; for (const b of blocks.filter(b => b.pat !== 'BEGIN' && b.pat !== 'END')) if (match(b.pat)) runAct(b.act); }
    for (const b of blocks.filter(b => b.pat === 'END')) runAct(b.act);
    return out;
  }
  const MAN = { ls: 'list directory contents', cd: 'change the working directory (a shell builtin)', pwd: 'print name of current/working directory', cp: 'copy files and directories', mv: 'move (rename) files', rm: 'remove files or directories', mkdir: 'make directories', cat: 'concatenate files and print on the standard output', grep: 'print lines that match patterns', find: 'search for files in a directory hierarchy', chmod: 'change file mode bits', chown: 'change file owner and group', ps: 'report a snapshot of the current processes', kill: 'send a signal to a process', tar: 'an archiving utility', sed: 'stream editor for filtering and transforming text', awk: 'pattern scanning and processing language', sort: 'sort lines of text files', uniq: 'report or omit repeated lines', wc: 'print newline, word, and byte counts for each file', head: 'output the first part of files', tail: 'output the last part of files', systemctl: 'control the systemd system and service manager', journalctl: 'print log entries from the systemd journal', crontab: 'maintain crontab files for individual users', ssh: 'OpenSSH remote login client', man: 'an interface to the system reference manuals', sudo: 'execute a command as another user', apt: 'command-line interface for the package management system' };
  const LOG_JOURNAL = [
    'Dec 15 08:58:02 web01 sshd[412]: Accepted publickey for learner from 10.0.0.4 port 52114 ssh2',
    'Dec 15 09:02:17 web01 sshd[412]: Failed password for invalid user admin from 203.0.113.9 port 40211 ssh2',
    'Dec 15 09:02:19 web01 sshd[412]: Failed password for invalid user admin from 203.0.113.9 port 40213 ssh2',
    'Dec 15 09:05:00 web01 CRON[2210]: (learner) CMD (/home/learner/scripts/backup.sh)',
    'Dec 15 09:11:42 web01 nginx[611]: [error] connect() failed (111: Connection refused) while connecting to upstream',
    'Dec 15 09:20:09 web01 sshd[412]: Failed password for root from 198.51.100.23 port 51002 ssh2'
  ];

  /* ---------- the starting filesystem ---------- */
  function DEFAULT_FS(sys) {
    const R = sys.root;
    const add = (p, type, o = {}) => { const parts = p.split('/').filter(Boolean); let n = R; parts.forEach((s, i) => { let k = n.kids.get(s); if (!k) { const last = i === parts.length - 1; k = new Node(last ? type : 'd', s, last ? o : { owner: o.dirOwner || 'root' }); k.parent = n; n.kids.set(s, k); } n = k; }); return n; };
    const R0 = { owner: 'root' }, L = { owner: 'learner' };
    ['bin', 'boot', 'dev', 'etc', 'home', 'lib', 'mnt', 'opt', 'proc', 'root', 'srv', 'sys', 'tmp', 'usr', 'var'].forEach(d => add('/' + d, 'd', { ...R0, mode: d === 'root' ? 0o700 : d === 'tmp' ? 0o1777 : 0o755 }));
    ['usr/bin', 'usr/sbin', 'usr/lib', 'usr/share', 'usr/local/bin', 'var/log', 'var/www/html', 'var/lib', 'var/tmp', 'etc/nginx', 'etc/systemd/system', 'etc/ssh'].forEach(d => add('/' + d, 'd', R0));
    Object.keys(CMDS).filter(k => !CMDS[k].builtin && !CMDS[k].pkg).forEach(k => add((CMDS[k].sbin ? '/usr/sbin/' : '/usr/bin/') + k, 'f', { ...R0, mode: 0o755, data: '\u007fELF (binary program)' }));
    add('/etc/hostname', 'f', { ...R0, data: 'web01\n' });
    add('/etc/os-release', 'f', { ...R0, data: 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nID=ubuntu\n' });
    add('/etc/passwd', 'f', { ...R0, data: 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nlearner:x:1000:1000:Learner:/home/learner:/bin/bash\ndana:x:1001:1001:Dana Silva:/home/dana:/bin/bash\n' });
    add('/etc/group', 'f', { ...R0, data: 'root:x:0:\nsudo:x:27:learner\nwww-data:x:33:\nlearner:x:1000:\ndana:x:1001:\ndev:x:1002:dana\n' });
    add('/etc/shadow', 'f', { owner: 'root', group: 'root', mode: 0o640, data: 'root:*:20000:0:99999:7:::\nlearner:$y$j9T$(hashed password):20000:0:99999:7:::\n' });
    add('/etc/hosts', 'f', { ...R0, data: '127.0.0.1 localhost\n10.0.0.15 web01\n10.0.0.20 db01\n' });
    add('/etc/nginx/nginx.conf', 'f', { ...R0, data: 'user www-data;\nworker_processes auto;\nhttp {\n    server {\n        listen 80;\n        root /var/www/html;\n    }\n}\n' });
    add('/etc/ssh/sshd_config', 'f', { ...R0, data: 'Port 22\nPermitRootLogin no\nPasswordAuthentication yes\n' });
    add('/var/www/html/index.html', 'f', { ...R0, data: '<h1>Welcome to web01</h1>\n' });
    add('/var/log/syslog', 'f', { owner: 'root', group: 'root', mode: 0o640, data: LOG_JOURNAL.join('\n') + '\n' });
    add('/var/log/auth.log', 'f', { owner: 'root', group: 'root', mode: 0o640, data: LOG_JOURNAL.filter(l => l.includes('sshd')).join('\n') + '\n' });
    const ips = ['203.0.113.9', '198.51.100.23', '192.0.2.44', '203.0.113.9', '10.0.0.4', '203.0.113.9', '192.0.2.44', '198.51.100.23', '203.0.113.9', '10.0.0.4', '192.0.2.44', '203.0.113.9'];
    const paths = ['/', '/about', '/login', '/', '/api/orders', '/wp-admin', '/', '/login', '/wp-admin', '/api/orders', '/', '/admin'];
    const codes = [200, 200, 401, 200, 500, 404, 200, 401, 404, 200, 200, 404];
    add('/var/log/nginx/access.log', 'f', { owner: 'www-data', group: 'www-data', mode: 0o644, data: ips.map((ip, i) => `${ip} - - [15/Dec/2026:09:${String(i * 4).padStart(2, '0')}:11 +0000] "GET ${paths[i]} HTTP/1.1" ${codes[i]} ${[512, 840, 230, 512, 1024, 162, 512, 230, 162, 2048, 512, 162][i]}`).join('\n') + '\n' });
    add('/home', 'd', R0);
    const home = add('/home/learner', 'd', { ...L, mode: 0o750 });
    add('/home/dana', 'd', { owner: 'dana', group: 'dana', mode: 0o750 });
    add('/home/learner/.bashrc', 'f', { ...L, data: '# ~/.bashrc\nalias ll="ls -l"\nexport EDITOR=nano\n' });
    add('/home/learner/notes.txt', 'f', { ...L, data: 'Linux notes\n- the shell reads commands\n- everything is a file\n- use man to read manuals\n' });
    add('/home/learner/todo.txt', 'f', { ...L, data: 'renew certificate\nrotate logs\nupdate packages\nback up database\n' });
    add('/home/learner/projects/website/index.html', 'f', { ...L, data: '<h1>My site</h1>\n<p>Hello!</p>\n' });
    add('/home/learner/projects/website/style.css', 'f', { ...L, data: 'body { font-family: sans-serif; }\n' });
    add('/home/learner/projects/website/draft.tmp', 'f', { ...L, data: 'old draft\n' });
    add('/home/learner/projects/website/notes.tmp', 'f', { ...L, data: 'scratch\n' });
    add('/home/learner/projects/api/app.py', 'f', { ...L, data: 'print("api running")\n' });
    const appLog = ['2026-12-15 08:00:01 INFO server started on port 8080', '2026-12-15 08:05:12 INFO user asha logged in', '2026-12-15 08:07:44 WARN slow query took 2.4s', '2026-12-15 08:09:03 ERROR database connection lost', '2026-12-15 08:09:05 INFO reconnected to database', '2026-12-15 08:15:30 ERROR payment service timeout', '2026-12-15 08:16:10 INFO user ben logged in', '2026-12-15 08:20:55 WARN disk usage at 82%', '2026-12-15 08:31:02 ERROR payment service timeout', '2026-12-15 08:40:17 INFO user asha logged out'];
    add('/home/learner/logs/app.log', 'f', { ...L, data: appLog.join('\n') + '\n' });
    add('/home/learner/logs/old.log', 'f', { ...L, data: '2025-01-01 INFO archived\n' });
    add('/home/learner/data/sales.csv', 'f', { ...L, data: 'region,product,units,price\nNorth,Laptop,3,900\nSouth,Phone,5,450\nEast,Tablet,4,300\nNorth,Phone,2,450\nWest,Laptop,1,900\nSouth,Tablet,6,300\nEast,Phone,3,450\nNorth,Tablet,2,300\n' });
    add('/home/learner/scripts/hello.sh', 'f', { ...L, mode: 0o644, data: '#!/bin/bash\necho "Hello from a script!"\n' });
    add('/home/learner/scripts/backup.sh', 'f', { ...L, mode: 0o755, data: '#!/bin/bash\n# copy notes to a backup folder\nmkdir -p ~/backup\ncp ~/notes.txt ~/backup/\necho "backup done"\n' });
    add('/tmp/session.lock', 'f', { owner: 'dana', group: 'dana', data: '' });
    const own = (n, u) => { n.owner = u; n.group = u; if (n.type === 'd') n.kids.forEach(k => own(k, u)); };
    own(home, 'learner'); own(sys.lookup('/home/dana'), 'dana'); home.mode = 0o750;
  }

  const API = { System, Node, ShErr, modeStr, USERS, GROUPS, CMDS, lines, NOW };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.LNX = API;
})(this);
