/* Learn Networking: page logic */
{
const { CHAPTERS: CH, LESSONS } = COURSE;
const { IP } = NET;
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
const HOSTS = ['pc1', 'pc2', 'pc3', 'printer', 'r1', 'web', 'dns', 'r2', 'lab1', 'isp', 'news'];
const S = { l: 0, s: 0, net: null, host: 'pc1', term: [], runs: [], fb: null, hist: [], hi: -1, last: null, xp: { ip: '192.168.1.10', p: 24 }, done: new Set(store.get('ln-done', [])) };
const step = () => LESSONS[S.l].steps[S.s];
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('ln-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() { $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0); try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ } }
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => fit()); } }
const clone = o => JSON.parse(JSON.stringify(o));
const isLab = st => !st.calc && !st.tool && !st.viz && (LESSONS[S.l].c > 2 || st.mods || (st.demo && st.demo.length) || st.k === 'try');
const showXp = st => !!(st.calc || st.viz || ([1, 2].includes(LESSONS[S.l].c) && !isLab(st) && !st.tool));

function go(l, s) {
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s; S.fb = null; S.hi = -1; S.last = null;
  const st = step();
  S.net = NETC.build(st); S.term = []; S.runs = []; S.host = st.host || 'pc1';
  for (const [h, c] of st.demo || []) exec(h, c, true);
  S.tool = st.tool ? clone(st.tool) : null;
  S.seed = st.seed || 7; S.calc = st.calc ? NETC.makeCalc(st, S.seed) : null; S.ans = {}; S.marks = null;
  if (s === LESSONS[l].steps.length - 1 && st.k !== 'try') markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  render();
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };
function solved() { GAME.solved(S.l, S.s); markDone(); }

function exec(h, cmd, demo) {
  if (/^\s*clear\s*$/.test(cmd)) { S.term = []; return null; }
  let r; try { r = S.net.cmd(h, cmd); } catch (e) { r = { out: 'error: ' + e.message + '\n', code: 1 }; }
  S.term.push({ h, cmd, out: r.out, code: r.code, demo });
  if (S.term.length > 60) S.term.shift();
  if (S.net.events.length || S.net.trail.length) S.last = { events: S.net.events.slice(), trail: S.net.trail.slice(), x: r.x || null, ok: r.code === 0, h };
  return r;
}
function runCmd() {
  const inp = $('cmd'); const cmd = inp.value; inp.value = ''; S.hi = -1;
  if (!cmd.trim()) return;
  if (S.hist[S.hist.length - 1] !== cmd) S.hist.push(cmd);
  const r = exec(S.host, cmd);
  if (r) S.runs.push({ cmd, out: r.out, code: r.code, host: S.host });
  if (r && r.code !== 0) GAME.error();
  const st = step();
  if (st.k === 'try' && st.chk && r) {
    const was = S.fb && S.fb.ok; const fb = NETC.check(st, S.net, S.runs);
    if (fb.ok) { S.fb = fb; if (!was) solved(); } else if (!was) S.fb = { ok: false, m: fb.m };
  }
  render();
}

/* ---------- canvas ---------- */
const SEGS = { lan1: 'LAN 192.168.1.0/24', lan2: 'servers 192.168.2.0/24', wan: '203.0.113.0/30', transit: '10.0.0.0/30', lab: 'lab 10.20.0.0/24', inet: 'Internet 198.51.100.0/24' };
function links(N) {
  const out = [];
  for (const seg of Object.keys(SEGS)) {
    const sw = Object.values(N).find(n => n.kind === 'switch' && n.seg === seg);
    const ms = Object.values(N).filter(n => (n.ifs || []).some(f => f.seg === seg));
    if (sw) ms.forEach(m => out.push([m.name, sw.name, seg])); else for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) out.push([ms[i].name, ms[j].name, seg]);
  }
  return out;
}
function renderTopo() {
  const N = S.net.N; const L = links(N); const tr = S.last ? S.last.trail : [];
  const used = new Set(); for (let i = 0; i + 1 < tr.length; i++) { used.add(tr[i] + '|' + tr[i + 1]); used.add(tr[i + 1] + '|' + tr[i]); }
  const ok = S.last && S.last.ok; const failAt = S.last && !ok && tr.length ? tr[tr.length - 1] : null;
  const icon = n => n.kind === 'switch' ? '<path class="ic" d="M-11 -4h22M-11 4h22M7 -8l4 4-4 4M-7 0l-4 4 4 4"/>' : n.kind === 'router' ? '<g class="ic"><circle r="9"/><path d="M-5 0h10M0 -5v10"/></g>' : n.name === 'printer' ? '<path class="ic" d="M-8 -2h16v8h-16zM-5 -2v-5h10v5M-5 6v3h10v-3"/>' : ['web', 'dns', 'news'].includes(n.name) ? '<path class="ic" d="M-7 -9h14v18h-14zM-4 -4h8M-4 1h8"/>' : '<path class="ic" d="M-9 -7h18v11h-18zM-12 7h24"/>';
  const segLabel = Object.entries(SEGS).map(([seg, t]) => { const ms = Object.values(N).filter(n => (n.ifs || []).some(f => f.seg === seg)); const sw = Object.values(N).find(n => n.kind === 'switch' && n.seg === seg); const pts = sw ? [sw] : ms; const x = pts.reduce((a, n) => a + n.x, 0) / pts.length, y = pts.reduce((a, n) => a + n.y, 0) / pts.length; const off = { lan1: [-20, -62], lan2: [10, -56], wan: [0, -14], transit: [-58, 0], lab: [52, 0], inet: [0, -14] }[seg]; return `<text class="seg" x="${x + off[0]}" y="${y + off[1]}" text-anchor="middle">${esc(t)}</text>`; }).join('');
  const lk = L.map(([a, b]) => `<line class="lk${used.has(a + '|' + b) ? (ok ? ' on' : ' bad') : ''}" x1="${N[a].x}" y1="${N[a].y}" x2="${N[b].x}" y2="${N[b].y}"/>`).join('');
  const nodes = Object.values(N).map(n => { const ip = n.ifs ? (n.ifs.find(f => f.ip) || {}).ip : ''; const w = 104; const cls = ['nd', n.kind === 'switch' ? 'sw' : n.kind === 'router' ? 'rt' : '', S.host === n.name ? 'sel' : '', tr.includes(n.name) ? 'hot' : '', failAt === n.name ? 'fail' : ''].join(' '); return `<g class="${cls}" data-node="${n.name}" transform="translate(${n.x},${n.y})"><rect x="${-w / 2}" y="-26" width="${w}" height="${n.kind === 'switch' ? 40 : 52}" rx="10"/><g transform="translate(-34,-6)">${icon(n)}</g><text x="-18" y="-4">${esc(n.name)}</text>${n.kind === 'switch' ? '' : `<text class="ip" x="-18" y="11">${esc(ip || 'no address')}</text>`}${n.kind === 'router' && n.ifs.length > 2 ? `<text class="ip" x="-18" y="22">${n.ifs.length} interfaces</text>` : ''}</g>`; }).join('');
  const X = failAt ? `<g transform="translate(${N[failAt].x + 48},${N[failAt].y - 26})"><path class="x" d="M-7 -7 7 7M7 -7-7 7"/></g>` : '';
  return `<div class="zone"><h4>NETWORK · click a device to use its terminal</h4><svg class="topo" width="800" height="520" viewBox="0 0 800 520">${segLabel}${lk}${nodes}${X}</svg></div>`;
}
function renderTerm() {
  const lines = S.term.map(e => `<div class="${e.demo ? 'demo' : ''}"><span class="pr"><b>root@${esc(e.h)}</b>:~#</span> <span class="cm">${esc(e.cmd)}</span>${e.code ? `<span class="ex">exit ${e.code}</span>` : ''}\n${e.out ? `<span class="${e.code ? 'er' : ''}">${esc(e.out.replace(/\n$/, ''))}</span>\n` : ''}</div>`).join('');
  return `<div class="zone"><h4>TERMINAL</h4><div class="card term"><div class="tbar"><i></i><i></i><i></i><span>root@${esc(S.host)}</span></div><div class="scr" id="scr">${lines || '<span class="note">Each device runs a shell. Type help to list the commands.</span>\n'}<span class="pr"><b>root@${esc(S.host)}</b>:~#</span> <span class="cur"></span></div></div></div>`;
}
function renderPkt() {
  const x = S.last && S.last.x; const f = x && x.first; if (!f) return '';
  const pr = f.proto.toUpperCase();
  const l4 = f.proto === 'icmp' ? `<div>ICMP echo request (type 8)</div>` : `<div><span>src port</span> ${f.sport} → <span>dst port</span> ${f.dport}${f.proto === 'tcp' ? ' · flags SYN' : ''}</div>`;
  const app = f.proto === 'tcp' && (f.dport === 80 || f.dport === 443) ? (f.dport === 443 ? 'TLS (HTTPS)' : 'HTTP GET /') : f.proto === 'udp' && f.dport === 53 ? 'DNS query' : f.proto === 'icmp' ? 'ping payload (56 bytes)' : f.proto === 'udp' && f.dport > 33000 ? 'traceroute probe' : '–';
  const nat = (S.last.events || []).some(e => e.layer === 'NAT');
  return `<div class="zone"><h4>PACKET · first frame on the wire</h4><div class="card pkt"><div class="ly l2"><b>ETHERNET</b><div><span>src</span> ${esc(f.srcMac)}<br><span>dst</span> ${esc(f.dstMac)} <span>(${esc(f.via)})</span></div></div><div class="ly l3"><b>IPv4</b><div><span>src</span> ${esc(f.src)} → <span>dst</span> ${esc(f.dst)}<br><span>TTL</span> ${f.ttl} · <span>protocol</span> ${pr}</div></div><div class="ly l4"><b>${pr === 'ICMP' ? 'ICMP' : pr}</b>${l4}</div><div class="ly l7"><b>DATA</b><div>${esc(app)}</div></div><div class="pnote">${nat ? 'r1 rewrote the source address on the way out (NAT): see the event log.' : 'The frame\'s MAC addresses change at every router; the IP addresses stay the same.'}</div></div></div>`;
}
function renderEvents() {
  const ev = S.last ? S.last.events : []; if (!ev.length) return '';
  const shown = ev.slice(0, 80);
  return `<div class="zone"><h4>EVENTS · ${ev.length} steps, in order</h4><div class="card evs">${shown.map(e => `<div class="ev"><i class="${e.layer}">${e.layer}</i><span>${esc(e.text)}</span></div>`).join('')}${ev.length > 80 ? `<div class="ev"><span style="color:var(--mute)">… ${ev.length - 80} more</span></div>` : ''}</div></div>`;
}
function renderTables() {
  const c = LESSONS[S.l].c; const N = S.net.N; let h = '';
  if (c === 3) h += ['sw1', 'sw2'].map(s => { const e = Object.entries(N[s].macs); return `<div class="card mt"><h5>${s} MAC table</h5><table class="tbl"><tr><th>MAC</th><th>port to</th></tr>${e.length ? e.map(([m, n]) => `<tr><td>${esc(m)}</td><td>${esc(n)}</td></tr>`).join('') : '<tr><td colspan="2" style="color:var(--mute)">empty: nothing learned yet</td></tr>'}</table></div>`; }).join('');
  const host = N[S.host];
  if ([3, 4].includes(c) && host.arp) { const e = Object.entries(host.arp); h += `<div class="card mt"><h5>${esc(S.host)} ARP cache</h5><table class="tbl"><tr><th>IP</th><th>MAC</th></tr>${e.length ? e.map(([i, m]) => `<tr><td>${esc(i)}</td><td>${esc(m)}</td></tr>`).join('') : '<tr><td colspan="2" style="color:var(--mute)">empty</td></tr>'}</table></div>`; }
  if (c === 4 && host.routes) h += `<div class="card mt"><h5>${esc(S.host)} routing table</h5><table class="tbl"><tr><th>destination</th><th>via</th></tr>${host.routes.map(r => `<tr><td>${r.pfx ? r.dst + '/' + r.pfx : 'default'}</td><td>${esc(r.via)}</td></tr>`).join('')}${host.ifs.filter(f => f.ip).map(f => `<tr><td>${IP.netS(f.ip, f.pfx)}/${f.pfx}</td><td style="color:var(--mute)">connected (${f.name})</td></tr>`).join('')}</table></div>`;
  if (c === 7) { const r1 = N.r1; h += `<div class="card mt"><h5>r1 firewall · FORWARD policy ${r1.fw.policy}</h5><table class="tbl"><tr><th>#</th><th>rule</th></tr>${r1.fw.rules.map((r, i) => `<tr><td>${i + 1}</td><td>${r.target} ${r.state ? 'replies (ESTABLISHED)' : `${r.proto}${r.in ? ' in ' + r.in : ''}${r.dport ? ' port ' + r.dport : ''}`}</td></tr>`).join('')}</table><h5>r1 NAT</h5><table class="tbl">${r1.nat.length ? r1.nat.map(n => `<tr><td>MASQUERADE out ${n.out}</td></tr>`).join('') : '<tr><td style="color:#ff9a9a">no NAT rule</td></tr>'}</table></div>`; }
  return h ? `<div class="zone"><h4>TABLES</h4><div class="side2">${h}</div></div>` : '';
}
function renderXp() {
  const { ip, p } = S.xp; const okIp = IP.ok(ip);
  const n = okIp ? IP.n(ip) : 0, m = IP.mask(p);
  const octs = v => [24, 16, 8, 0].map((sh, oi) => `<div class="oct">${[...((v >>> sh) & 255).toString(2).padStart(8, '0')].map((b, i) => `<i class="${oi * 8 + i < p ? 'n' : ''}">${b}</i>`).join('')}</div>`).join('');
  const dec = v => [24, 16, 8, 0].map(sh => `<span>${(v >>> sh) & 255}</span>`).join('');
  const k = okIp ? IP.kind(ip) : null;
  return `<div class="zone"><h4>ADDRESS EXPLORER</h4><div class="card xp"><div class="row"><input type="text" id="xpIp" value="${esc(ip)}" spellcheck="false" aria-label="IPv4 address"><span class="pf">/${p}</span><input type="range" id="xpP" min="0" max="32" value="${p}" aria-label="Prefix length"></div>${okIp ? `<div class="octd"><span>address</span>${dec(n)}</div><div class="bits"><span>bits</span>${octs(n)}</div><div class="bits"><span>mask</span>${octs(m)}</div><div class="octd"><span>mask</span>${dec(m)}</div><div class="legendx"><span><i></i>network bits (${p})</span><span><i class="h"></i>host bits (${32 - p})</span></div><div class="facts"><div>network<b>${IP.netS(ip, p)}/${p}</b></div><div>broadcast<b>${p >= 31 ? '–' : IP.bcastS(ip, p)}</b></div><div>usable hosts<b>${IP.hosts(p).toLocaleString('en')}</b></div><div>first host<b>${IP.first(ip, p)}</b></div><div>last host<b>${IP.last(ip, p)}</b></div><div>kind<b>${esc(k.kind)}${k.rfc ? ` <span style="font-size:11px;color:var(--mute)">${k.rfc}</span>` : ''}</b></div></div>` : '<p style="color:#ff9a9a;font-size:14px">Type an IPv4 address such as 10.1.2.3</p>'}</div></div>`;
}
function renderWorld() {
  const st = step(); let h = '';
  if (showXp(st)) h = `<div class="colL">${renderXp()}</div>`;
  else h = `<div class="colL">${renderTopo()}${renderEvents()}</div><div class="colL">${renderTerm()}${renderPkt()}${renderTables()}</div>`;
  const sc = $('scr'); const atBottom = !sc || sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 30;
  const foc = document.activeElement && document.activeElement.id === 'xpIp' ? $('xpIp').selectionStart : null;
  $('lay').innerHTML = h;
  const s2 = $('scr'); if (s2 && atBottom) s2.scrollTop = s2.scrollHeight;
  if (foc !== null && $('xpIp')) { $('xpIp').focus(); $('xpIp').setSelectionRange(foc, foc); }
  if (fitted) requestAnimationFrame(fit);
}
function renderCalc() {
  const el = $('calcPanel'); if (!S.calc) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = S.calc.map((q, i) => `<div class="cq"><p>${q.text}</p>${q.fields.map((f, j) => { const k = `${i}.${j}`; const mk = S.marks ? (S.marks.has(f.label + k) ? 'bad' : 'good') : ''; return `<label for="c${i}_${j}">${esc(f.label)}</label>${f.opts ? `<select id="c${i}_${j}" data-ans="${k}" class="${mk}"><option value="">choose…</option>${f.opts.map(o => `<option${S.ans[k] === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input id="c${i}_${j}" data-ans="${k}" class="${mk}" value="${esc(S.ans[k] || '')}" spellcheck="false" autocomplete="off" autocapitalize="off">`}`; }).join('')}</div>`).join('') + '<div class="cbtns"><button class="go" id="calcCheck">Check</button><button class="alt" id="calcNew">New numbers</button></div>';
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
  renderWorld(); renderTool(); renderCalc();
  $('cmdPanel').hidden = !isLab(st);
  $('hostChips').innerHTML = HOSTS.map(h => `<button data-host="${h}" class="${S.host === h ? 'on' : ''}">${h}</button>`).join('');
  $('promptLbl').textContent = `root@${S.host}:~#`;
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const fbHtml = S.fb ? `<div class="fb ${S.fb.ok ? 'ok' : 'no'}">${S.fb.ok ? ICON.check + ' ' : ''}<span>${esc(S.fb.m)}</span></div>` : `<div class="fb"><span>${st.tool ? 'Choose an answer below.' : st.calc ? 'Answer below, then press Check.' : 'Type commands in the panel below. Each one is checked as you run it.'}</span></div>`;
  const goal = st.goal ? `<div class="goal">${esc(st.goal)}</div>${fbHtml}<div class="mini"><button id="hintBtn">Show a hint</button>${st.sol || st.calc ? '<button id="ansBtn">Show the answer</button>' : ''}</div><div class="fb" id="hintOut" hidden></div>` : ((st.demo && st.demo.length) ? '<div class="fb"><span>The commands above ran in the terminal. Try your own below.</span></div>' : '');
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${st.k === 'try' ? 'Try it' : st.k === 'change' ? 'gotcha' : st.k}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;
  $('srcs').innerHTML = 'Sources: ' + Ls.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ') + '<br>The office network, its devices and addresses are simulated for practice.';
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => { const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci); return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` + ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join(''); }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const nd = t.closest('[data-node]');
  if (nd && !moved) { const h = nd.dataset.node; if (HOSTS.includes(h)) { S.host = h; render(); $('cmd').focus({ preventScroll: true }); } return; }
  const b = t.closest('button'); if (!b) return;
  const st = step();
  if (b.id === 'nextBtn') return next();
  if (b.id === 'backBtn') return back();
  if (b.id === 'runBtn') { runCmd(); $('cmd').focus(); return; }
  if (b.id === 'clrBtn') { S.term = []; renderWorld(); return; }
  if (b.dataset.host) { S.host = b.dataset.host; render(); $('cmd').focus({ preventScroll: true }); return; }
  if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + st.hint; return; }
  if (b.id === 'ansBtn') {
    GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false;
    if (S.calc) { h.innerHTML = 'Answer: ' + S.calc.map(q => q.fields.map(f => `${esc(f.label)} <code>${esc(f.ans)}</code>`).join(', ')).join(' · '); return; }
    const sol = st.sol.map(x => { const m = /^(\w+)> (.*)$/.exec(x); return m ? { h: m[1], c: m[2] } : { h: st.host || 'pc1', c: x }; });
    h.innerHTML = 'Answer: ' + sol.map(x => `on <b>${esc(x.h)}</b>: <code>${esc(x.c)}</code>`).join(', then ');
    S.ansQ = sol; const f = S.ansQ.shift(); S.host = f.h; render(); $('hintOut').hidden = false; $('hintOut').innerHTML = h.innerHTML; $('cmd').value = f.c; $('cmd').focus(); return;
  }
  if (b.id === 'calcCheck') { const fb = NETC.checkCalc(S.calc, S.ans); S.marks = new Set(); S.calc.forEach((q, i) => q.fields.forEach((f, j) => { if ((fb.wrong || []).includes(f.label) && NETC.checkCalc([{ fields: [f] }], { '0.0': S.ans[`${i}.${j}`] }).wrong) S.marks.add(f.label + `${i}.${j}`); })); S.fb = fb; if (fb.ok) solved(); else GAME.error(); render(); return; }
  if (b.id === 'calcNew') { S.seed = Math.floor(Math.random() * 1e6) + 1; S.calc = NETC.makeCalc(st, S.seed); S.ans = {}; S.marks = null; S.fb = S.fb && S.fb.ok ? S.fb : null; render(); return; }
  if (b.dataset.opt != null) { const T = S.tool; T.pick = +b.dataset.opt; if (T.pick === T.ans) { S.fb = { ok: true, m: 'Correct.' }; solved(); } else GAME.error(); render(); return; }
  if (b.dataset.i != null && b.closest('#stepList')) return go(S.l, +b.dataset.i);
  if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.ans) { S.ans[t.dataset.ans] = t.value; return; }
  if (t.id === 'xpIp') { S.xp.ip = t.value.trim(); renderWorld(); return; }
  if (t.id === 'xpP') { S.xp.p = +t.value; renderWorld(); const r = $('xpP'); if (r) r.focus(); }
});
document.addEventListener('change', e => { if (e.target.dataset.ans) S.ans[e.target.dataset.ans] = e.target.value; });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.ans) { e.preventDefault(); $('calcCheck').click(); } });
$('cmd').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); runCmd(); if (S.ansQ && S.ansQ.length) { const f = S.ansQ.shift(); if (f.h !== S.host) { S.host = f.h; render(); } $('cmd').value = f.c; $('cmd').focus(); } return; }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    if (!S.hist.length) return; e.preventDefault();
    if (e.key === 'ArrowUp') S.hi = S.hi < 0 ? S.hist.length - 1 : Math.max(0, S.hi - 1); else S.hi = S.hi < 0 ? -1 : S.hi + 1;
    if (S.hi >= S.hist.length) S.hi = -1;
    $('cmd').value = S.hi < 0 ? '' : S.hist[S.hi];
  }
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
  if (e.target.closest('.ui') || e.button !== 0 || e.target.closest('input,select')) return;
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
stage.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; const sc = e.target.closest('.scr,.evs'); if (sc && !e.ctrlKey && sc.scrollHeight > sc.clientHeight) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui') && !e.target.closest('button,input,[data-node]')) fit(); });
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
GAME.init({ key: 'ln-game', title: 'Learn Networking', tagline: `Your quest through computer networking: ${LESSONS.length} levels in ${CH.length} worlds, from bits and subnet masks to ARP, routing, TCP, DNS, DHCP, NAT, firewalls and IPv6, on a simulated office network you can break and fix. Earn XP for every step, and badges as you clear each world.`, chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
fromHash();
}
