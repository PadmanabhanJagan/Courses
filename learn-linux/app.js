/* Learn Linux: page logic */
{
const { CHAPTERS: CH, LESSONS } = COURSE;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
const ICON = {
  left: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  right: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  check: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><path d="m5 12 5 5 9-10"/></svg>'
};
const S = { l: 0, s: 0, sys: null, term: [], runs: [], fb: null, sel: null, hist: [], hi: -1, snap0: null, done: new Set(store.get('ll-done', [])) };
const step = () => LESSONS[S.l].steps[S.s];
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('ll-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() { $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0); try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ } }
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => fit()); } }
const clone = o => JSON.parse(JSON.stringify(o));
const home = p => p === '/home/learner' ? '~' : p.startsWith('/home/learner/') ? '~' + p.slice(13) : p;
const prompt = sys => `${sys.user}@web01:${home(sys.cwd)}${sys.user === 'root' ? '#' : '$'}`;

/* a map of path → description, used to mark what changed during a step */
function snap(sys) { const m = new Map(); for (const o of sys.snapshot()) m.set(o.p, JSON.stringify(o)); return m; }

function go(l, s) {
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s; S.fb = null; S.sel = null; S.hi = -1; S.open = new Set();
  const st = step();
  S.sys = LNXC.build(st); S.term = []; S.runs = []; S.snap0 = snap(S.sys);
  for (const d of st.demo || []) exec(d, true);
  S.tool = st.tool ? clone(st.tool) : null;
  if (s === LESSONS[l].steps.length - 1 && st.k !== 'try') markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  render();
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };
function solved() { GAME.solved(S.l, S.s); markDone(); }

/* run one command line */
function exec(cmd, demo) {
  const p = prompt(S.sys);
  if (/^\s*clear\s*$/.test(cmd)) { S.term = []; return; }
  let r;
  try { r = S.sys.run(cmd); } catch (e) { r = { out: 'error: ' + e.message + '\n', code: 1 }; }
  S.term.push({ p, cmd, out: r.out, code: r.code, demo, trace: S.sys.trace ? clone(S.sys.trace) : null });
  if (S.term.length > 80) S.term.shift();
  return r;
}
function runCmd() {
  const inp = $('cmd'); const cmd = inp.value; inp.value = ''; S.hi = -1;
  if (!cmd.trim()) { S.term.push({ p: prompt(S.sys), cmd: '', out: '', code: 0 }); return renderWorld(); }
  if (S.hist[S.hist.length - 1] !== cmd) S.hist.push(cmd);
  const r = exec(cmd);
  if (r) S.runs.push({ cmd, out: r.out, code: r.code });
  if (r && r.code !== 0) GAME.error();
  const st = step();
  if (st.k === 'try' && !st.tool && r) {
    const was = S.fb && S.fb.ok;
    const fb = LNXC.check(st, S.sys, S.runs);
    if (fb.ok) { S.fb = fb; if (!was) solved(); }
    else if (!was) S.fb = { ok: false, m: fb.m, soft: true };
  }
  render();
  setTimeout(() => { const sc = document.querySelector('.scr'); if (sc) sc.scrollTop = sc.scrollHeight; }, 0);
}

/* ---------- the canvas ---------- */
function renderTerm() {
  const sys = S.sys;
  const lines = S.term.map(e => `<div class="${e.demo ? 'demo' : ''}"><span class="pr"><b>${esc(e.p.replace(/[$#]$/, ''))}</b>${esc(e.p.slice(-1))}</span> <span class="cm">${esc(e.cmd)}</span>${e.code ? `<span class="ex">exit ${e.code}</span>` : ''}\n${e.out ? `<span class="${e.code && !e.trace ? 'er' : ''}">${esc(e.out.replace(/\n$/, ''))}</span>\n` : ''}</div>`).join('');
  return `<div class="zone"><h4>TERMINAL</h4><div class="card term"><div class="tbar"><i></i><i></i><i></i><span>${esc(sys.user)}@web01: ${esc(home(sys.cwd))}</span><b class="${sys.user === 'root' ? 'root' : ''}">bash</b></div><div class="scr" id="scr">${lines || '<span class="note">This is a simulated Ubuntu 24.04 server. Type a command in the side panel.</span>\n'}<span class="pr"><b>${esc(prompt(sys).slice(0, -1))}</b>${esc(prompt(sys).slice(-1))}</span> <span class="cur"></span></div></div></div>`;
}
function renderPipe() {
  const last = [...S.term].reverse().find(e => e.trace);
  if (!last || last !== S.term[S.term.length - 1]) return '';
  const st = last.trace;
  return `<div class="zone"><h4>PIPELINE · what flows through each |</h4><div class="pipez">${st.map((x, i) => { const ls = x.out.split('\n'); if (ls[ls.length - 1] === '') ls.pop(); return `${i ? '<div class="arrow">|</div>' : ''}<div class="card stg"><div class="sh2">${esc(x.cmd)}</div><pre>${esc(ls.slice(0, 12).join('\n')) || '<span style="color:var(--mute)">(no output)</span>'}${ls.length > 12 ? '\n…' : ''}</pre><div class="cnt">${ls.length} line${ls.length === 1 ? '' : 's'} out</div></div>`; }).join('')}</div></div>`;
}
function renderSvc() {
  const L = LESSONS[S.l]; if (L.c !== 7 || !/Services|logs/i.test(L.t)) return '';
  return `<div class="zone"><h4>SERVICES · systemd</h4><div class="svcz">${Object.entries(S.sys.services).map(([k, s]) => `<div class="card svc"><i class="${s.active ? 'on' : ''}"></i><div>${esc(k)}.service<small>${s.active ? 'active (running)' : 'inactive (dead)'} · ${s.enabled ? 'enabled' : 'disabled'}</small></div></div>`).join('')}</div></div>`;
}
function fsNodes() {
  const sys = S.sys, now = snap(sys), cwd = sys.cwd;
  const open = new Set(['/', '/home', '/home/learner', ...S.open]);
  let acc = ''; for (const part of cwd.split('/').filter(Boolean)) { acc += '/' + part; open.add(acc); }
  if (S.sel) { let a = ''; for (const part of S.sel.split('/').filter(Boolean).slice(0, -1)) { a += '/' + part; open.add(a); } }
  for (const p of now.keys()) if (!S.snap0.has(p) || S.snap0.get(p) !== now.get(p)) { let a = ''; for (const part of p.split('/').filter(Boolean).slice(0, -1)) { a += '/' + part; open.add(a); } }
  const all = new Set([...now.keys(), ...S.snap0.keys()]);
  const rows = [];
  const walk = (p, depth) => {
    const cur = now.get(p), old = S.snap0.get(p); const o = JSON.parse(cur || old);
    const st = !old ? 'add' : !cur ? 'del' : old !== cur && o.t === 'f' ? 'chg' : old !== cur && o.t !== 'd' ? 'chg' : old !== cur && JSON.parse(old).m !== o.m ? 'chg' : '';
    rows.push({ p, o, depth, st });
    if (o.t === 'd' && open.has(p) && cur) {
      const pre = p === '/' ? '/' : p + '/';
      const kids = [...all].filter(k => k.startsWith(pre) && k !== p && !k.slice(pre.length).includes('/')).sort((a, b) => a.localeCompare(b));
      if (p === '/usr/bin' || p === '/usr/sbin') { rows.push({ p: p + '/…', o: { t: 'more' }, depth: depth + 1, n: kids.length }); return; }
      kids.forEach(k => walk(k, depth + 1));
    }
  };
  walk('/', 0);
  return rows;
}
function renderFS() {
  const sys = S.sys; const rows = fsNodes();
  const mstr = o => { const t = o.t === 'd' ? 'd' : o.t === 'l' ? 'l' : '-'; let s = ''; for (let i = 2; i >= 0; i--) { const b = (o.m >> (i * 3)) & 7; s += (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-'); } if (o.m & 0o1000) s = s.slice(0, 8) + (s[8] === 'x' ? 't' : 'T'); return t + s; };
  const html = rows.map(r => {
    if (r.o.t === 'more') return `<div class="tn" style="padding-left:${8 + r.depth * 14}px"><span class="pm"></span><span class="nm" style="color:var(--mute)">… ${r.n} programs</span></div>`;
    const name = r.p === '/' ? '/' : r.p.split('/').pop();
    const n = sys.lookup(r.p, false); const locked = n && n.type === 'd' && !sys.can(n, 4);
    const cls = ['tn', r.o.t === 'd' ? 'd' : r.o.t === 'l' ? 'l' : (r.o.m & 0o111) ? 'x' : '', r.p === sys.cwd ? 'cwd' : '', r.st, S.sel === r.p ? 'sel' : '', locked ? 'lock' : ''].join(' ');
    return `<button class="${cls}" data-path="${esc(r.p)}" style="padding-left:${8 + r.depth * 14}px"><span class="pm">${mstr(r.o)}</span><span class="nm">${esc(name)}${r.o.t === 'd' && r.p !== '/' ? '/' : ''}${r.o.t === 'l' ? ' → ' + esc(r.o.l) : ''}${locked ? ' 🔒' : ''}</span><span class="ow">${esc(r.o.o)}</span></button>`;
  }).join('');
  return `<div class="zone"><h4>FILESYSTEM · ${esc(sys.cwd)}</h4><div class="card fsz"><div class="tree" id="tree">${html}</div>${renderInspector()}</div></div>`;
}
function renderInspector() {
  if (!S.sel) return '<div class="ins kv">Click a file or folder to inspect its permissions.</div>';
  const sys = S.sys; const n = sys.lookup(S.sel, false);
  if (!n) return `<div class="ins"><h5>${esc(S.sel)}</h5><div class="kv">This path no longer exists.</div></div>`;
  const m = n.mode;
  const row = (lbl, sh) => `<span>${lbl}</span>${['r', 'w', 'x'].map((c, i) => `<i class="${(m >> sh) & (4 >> i) ? 'on' : ''}">${c}</i>`).join('')}<em>${(m >> sh) & 7}</em>`;
  const type = n.type === 'd' ? 'directory' : n.type === 'l' ? 'symbolic link → ' + n.target : 'regular file';
  let body = '';
  if (n.type === 'f') body = n.archive ? '<pre>(tar archive: list it with tar -tzf)</pre>' : sys.can(n, 4) ? `<pre>${esc(n.data.split('\n').slice(0, 10).join('\n')) || '(empty)'}</pre>` : `<div class="kv" style="margin-top:6px">${esc(sys.user)} cannot read this file.</div>`;
  return `<div class="ins"><h5>${esc(S.sel)}</h5><div class="kv">${type} · owner ${esc(n.owner)} · group ${esc(n.group)} · ${n.size()} bytes</div><div class="pg"><span></span><span style="text-align:center">read</span><span style="text-align:center">write</span><span style="text-align:center">exec</span><span style="text-align:center">octal</span>${row('owner', 6)}${row('group', 3)}${row('others', 0)}</div><div class="kv">chmod ${(m & 0o7777).toString(8).padStart(3, '0')}${m & 0o1000 ? ' (sticky bit set)' : ''}</div>${body}</div>`;
}
function renderWorld() {
  const sc = $('scr'); const atBottom = !sc || sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 30;
  const tr = $('tree'); const tScroll = tr ? tr.scrollTop : 0;
  $('lay').innerHTML = `<div class="colL">${renderTerm()}${renderPipe()}${renderSvc()}</div>${renderFS()}`;
  const s2 = $('scr'); if (s2 && atBottom) s2.scrollTop = s2.scrollHeight;
  const t2 = $('tree'); if (t2) { t2.scrollTop = tScroll; const c = t2.querySelector('.cwd'); if (c && !S.sel && (c.offsetTop < t2.scrollTop || c.offsetTop > t2.scrollTop + t2.clientHeight - 30)) t2.scrollTop = c.offsetTop - 60; }
  if (fitted) requestAnimationFrame(fit);
}
function renderTool() {
  const T = S.tool, el = $('toolPanel');
  if (!T) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="tp"><div class="quiz"><h3>${esc(T.q)}</h3>${T.opts.map((o, i) => `<button class="opt${T.pick === i ? (i === T.ans ? ' right' : ' wrong') : ''}" data-opt="${i}">${esc(o)}</button>`).join('')}${T.pick != null ? `<p style="font-size:14px;margin:8px 2px 0">${T.pick === T.ans ? '✓ ' + esc(T.why) : 'Not quite. Have another look and try again.'}</p>` : ''}</div></div>`;
}
function render() {
  const Ls = LESSONS[S.l], st = step(), n = Ls.steps.length;
  $('cNum').textContent = String(Ls.c + 1).padStart(2, '0'); $('cChap').textContent = CH[Ls.c]; $('cLes').textContent = Ls.t;
  renderWorld(); renderTool();
  $('cmdPanel').hidden = !!st.tool;
  $('promptLbl').textContent = prompt(S.sys);
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const fbHtml = S.fb ? `<div class="fb ${S.fb.ok ? 'ok' : 'no'}">${S.fb.ok ? ICON.check + ' ' : ''}<span>${esc(S.fb.m)}</span></div>` : `<div class="fb"><span>${st.tool ? 'Choose an answer below.' : 'Type commands in the panel below. Each one is checked as you run it.'}</span></div>`;
  const goal = st.goal ? `<div class="goal">${esc(st.goal)}</div>${fbHtml}<div class="mini"><button id="hintBtn">Show a hint</button>${st.sol && !st.tool ? '<button id="ansBtn">Show the answer</button>' : ''}</div><div class="fb" id="hintOut" hidden></div>` : (st.demo && st.demo.length ? '<div class="fb"><span>The commands above ran in the terminal. Try your own variations below.</span></div>' : '');
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${st.k === 'try' ? 'Try it' : st.k === 'change' ? 'gotcha' : st.k}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;
  $('srcs').innerHTML = 'Sources: ' + Ls.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ') + '<br>The server, its files, users and logs are simulated for practice.';
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => { const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci); return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` + ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join(''); }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';
}

/* ---------- tab completion ---------- */
function complete() {
  const inp = $('cmd'); const v = inp.value; const m = /(\S*)$/.exec(v); const word = m[1];
  const first = !v.slice(0, v.length - word.length).trim();
  let cands = [];
  if (first && !word.includes('/')) cands = Object.keys(LNX.CMDS).filter(k => k.startsWith(word));
  else {
    const i = word.lastIndexOf('/'); const dir = i >= 0 ? word.slice(0, i + 1) : ''; const base = word.slice(i + 1);
    const n = S.sys.lookup(dir || '.'); if (n && n.type === 'd' && S.sys.can(n, 4)) cands = [...n.kids.values()].filter(k => k.name.startsWith(base) && (base.startsWith('.') || !k.name.startsWith('.'))).map(k => dir + k.name + (k.type === 'd' ? '/' : ''));
  }
  if (!cands.length) return;
  let pre = cands[0]; for (const c of cands) while (!c.startsWith(pre)) pre = pre.slice(0, -1);
  if (cands.length === 1 && !pre.endsWith('/')) pre += ' ';
  if (pre.length >= word.length) inp.value = v.slice(0, v.length - word.length) + pre;
  if (cands.length > 1 && pre === word) { S.term.push({ p: prompt(S.sys), cmd: v, out: cands.join('  ') + '\n', code: 0, note: true }); renderWorld(); }
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target; const b = t.closest('button'); if (!b) return;
  const st = step();
  if (b.id === 'nextBtn') return next();
  if (b.id === 'backBtn') return back();
  if (b.id === 'runBtn') { runCmd(); $('cmd').focus(); return; }
  if (b.id === 'clrBtn') { S.term = []; renderWorld(); return; }
  if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + st.hint; return; }
  if (b.id === 'ansBtn') { GAME.hinted(S.l, S.s); const sol = [].concat(st.sol); const h = $('hintOut'); h.hidden = false; h.innerHTML = 'Answer: ' + sol.map(x => `<code>${esc(x)}</code>`).join(' then '); $('cmd').value = sol[0]; S.ansQ = sol.slice(1); $('cmd').focus(); return; }
  if (b.dataset.opt != null) { const T = S.tool; T.pick = +b.dataset.opt; if (T.pick === T.ans) { S.fb = { ok: true, m: 'Correct.' }; solved(); } else GAME.error(); render(); return; }
  if (b.dataset.path) { if (moved) return; const pth = b.dataset.path, nd = S.sys.lookup(pth, false); if (nd && nd.type === 'd') { if (S.open.has(pth)) S.open.delete(pth); else S.open.add(pth); S.sel = pth; } else S.sel = S.sel === pth ? null : pth; renderWorld(); return; }
  if (b.dataset.i != null && b.closest('#stepList')) return go(S.l, +b.dataset.i);
  if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
$('cmd').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); runCmd(); if (S.ansQ && S.ansQ.length) $('cmd').value = S.ansQ.shift(); return; }
  if (e.key === 'Tab') { e.preventDefault(); complete(); return; }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    if (!S.hist.length) return; e.preventDefault();
    if (e.key === 'ArrowUp') S.hi = S.hi < 0 ? S.hist.length - 1 : Math.max(0, S.hi - 1); else S.hi = S.hi < 0 ? -1 : S.hi + 1;
    if (S.hi >= S.hist.length) S.hi = -1;
    $('cmd').value = S.hi < 0 ? '' : S.hist[S.hi];
  }
  if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); S.term = []; renderWorld(); }
});
$('stepNext').onclick = next;

/* ---------- canvas pan & zoom ---------- */
const stage = $('stage'), world = $('world');
const view = { x: 0, y: 0, s: 1 };
const applyV = () => { world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`; };
let fitted = true;
function fit() {
  const r = stage.getBoundingClientRect(); world.classList.toggle('narrow', r.width < 760);
  const W = world.offsetWidth, H = world.offsetHeight, aw = r.width - 30, ah = r.height - 170;
  const narrow = r.width < 760; const s = narrow ? Math.min(aw / W, 1.1) : Math.max(0.3, Math.min(aw / W, ah / H, 1.1));
  view.s = s; view.x = Math.max(15, (r.width - W * s) / 2); view.y = narrow ? 50 : 56 + Math.max(0, (ah - H * s) / 2); applyV(); fitted = true; $('fitBtn').classList.add('on');
}
function zoomAt(mx, my, k) { const ns = Math.min(2.5, Math.max(0.2, view.s * k)); view.x = mx - (mx - view.x) * (ns / view.s); view.y = my - (my - view.y) * (ns / view.s); view.s = ns; applyV(); fitted = false; $('fitBtn').classList.remove('on'); }
let drag = null, pinch = null, moved = false; const pts = new Map();
const pinchState = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('.ui') || e.button !== 0) return;
  moved = false; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) { drag = null; pinch = pinchState(); } else drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
});
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size === 2) { const n = pinchState(), r = stage.getBoundingClientRect(); zoomAt(n.mx - r.left, n.my - r.top, n.d / pinch.d); view.x += n.mx - pinch.mx; view.y += n.my - pinch.my; applyV(); pinch = n; moved = true; return; }
  if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) { moved = true; stage.classList.add('drag'); }
  if (moved) { view.x = drag.vx + e.clientX - drag.x; view.y = drag.vy + e.clientY - drag.y; applyV(); fitted = false; $('fitBtn').classList.remove('on'); }
});
const endDrag = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; drag = null; stage.classList.remove('drag'); };
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; const sc = e.target.closest('.scr,.tree,.stg pre,.ins pre'); if (sc && !e.ctrlKey && sc.scrollHeight > sc.clientHeight) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui') && !e.target.closest('button,input')) fit(); });
new ResizeObserver(() => { if (fitted) fit(); }).observe(stage);
const zc = k => { const r = stage.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, k); };
$('ziBtn').onclick = () => zc(1.2); $('zoBtn').onclick = () => zc(1 / 1.2); $('fitBtn').onclick = fit;
$('resetBtn').onclick = () => go(S.l, S.s);

/* ---------- drawer, search, routing ---------- */
const drawer = $('drawer');
const toggleDrawer = v => drawer.classList.toggle('open', v);
$('drawerBtn').onclick = () => toggleDrawer(); $('drawerClose').onclick = () => toggleDrawer(false); $('learnBtn').onclick = showMap;
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('search').classList.add('open'); $('q').focus(); showSearch(); }
  else if (e.key === 'Escape') { toggleDrawer(false); $('sr').classList.remove('on'); $('search').classList.remove('open'); }
});
let hits = [], hi = 0;
function showSearch() {
  const v = $('q').value.trim().toLowerCase(); hits = [];
  LESSONS.forEach((L, li) => {
    if (!v || L.t.toLowerCase().includes(v) || CH[L.c].toLowerCase().includes(v)) hits.push({ li, si: 0, t: L.t, sub: CH[L.c] });
    else L.steps.forEach((s, si) => { if (s.t.toLowerCase().includes(v) || (s.b || '').replace(/<[^>]+>/g, '').toLowerCase().includes(v)) hits.push({ li, si, t: s.t, sub: L.t }); });
  });
  hits = hits.slice(0, 8); hi = 0;
  $('sr').innerHTML = hits.length ? hits.map((h, i) => `<button data-h="${i}" class="${i === hi ? 'on' : ''}">${esc(h.t)}<small>${esc(h.sub)}</small></button>`).join('') : '<div style="padding:10px;color:var(--mute);font-size:14px">No lessons match.</div>';
  $('sr').classList.add('on');
}
$('q').addEventListener('input', showSearch); $('q').addEventListener('focus', showSearch);
$('q').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(hits.length, 1); [...$('sr').children].forEach((c, i) => c.classList.toggle('on', i === hi)); }
  else if (e.key === 'Enter' && hits[hi]) pick(hits[hi]);
});
const pick = h => { go(h.li, h.si); $('sr').classList.remove('on'); $('q').value = ''; $('q').blur(); $('search').classList.remove('open'); };
$('sr').addEventListener('mousedown', e => { const b = e.target.closest('[data-h]'); if (b) { e.preventDefault(); pick(hits[+b.dataset.h]); } });
$('q').addEventListener('blur', () => setTimeout(() => { $('sr').classList.remove('on'); $('search').classList.remove('open'); }, 120));
$('search').querySelector('label').addEventListener('click', () => { $('search').classList.add('open'); });
function fromHash() {
  const m = /^#l(\d+)-s(\d+)$/.exec(location.hash);
  if (!m) return showMap();
  const l = Math.min(LESSONS.length, Math.max(1, +m[1])) - 1; const s = Math.min(LESSONS[l].steps.length, Math.max(1, +m[2])) - 1; go(l, s);
}
addEventListener('hashchange', fromHash);
GAME.init({ key: 'll-game', title: 'Learn Linux', tagline: `Your quest through the Linux command line: ${LESSONS.length} levels in ${CH.length} worlds, from your first pwd to pipes, permissions, processes, shell scripts, services, cron and SSH keys, all on a simulated Ubuntu server. Earn XP for every step, and badges as you clear each world.`, chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
fromHash();
}
