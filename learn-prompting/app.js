/* Learn Prompting: page logic */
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
const BOX = { system: ['System prompt', 'Instructions for the whole conversation: role, rules, format…'], user: ['User message', 'Write your prompt here…'], tool: ['Tool definition (JSON)', '{ "name": …, "description": …, "input_schema": … }'], p1: ['Prompt 1', 'The first step of the chain…'], p2: ['Prompt 2 · {{p1}} = prompt 1\'s output', 'The second step. Use {{p1}} to include prompt 1\'s output…'] };
const S = { l: 0, s: 0, boxes: {}, res: null, fb: null, samp: { t: 1, k: 0, p: 1 }, draws: null, done: new Set(store.get('lq-done', [])) };
const step = () => LESSONS[S.l].steps[S.s];
const boxesOf = st => st.box || (st.scn ? ['user'] : []);
const isLab = st => !!st.scn && !st.tool;
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('lq-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() { $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0); try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ } }
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => fit()); } }

function go(l, s) {
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s; S.fb = null; S.res = null; S.draws = null; S.toolKey = null;
  const st = step();
  S.boxes = Object.assign({}, st.demo || st.start || {});
  S.samp = { t: 1, k: 0, p: 1 };
  if (st.demo && st.scn) S.res = PL.run(st, S.boxes);
  if (s === LESSONS[l].steps.length - 1 && st.k !== 'try') markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  render();
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };
function solved() { GAME.solved(S.l, S.s); markDone(); }
function judge() {
  const st = step(); if (st.k !== 'try' || !st.chk) return;
  const was = S.fb && S.fb.ok; const fb = PL.check(st, S.res, st.mode === 'samp' ? S.samp : S.boxes);
  if (fb.ok) { S.fb = fb; if (!was) solved(); } else if (!was) S.fb = { ok: false, m: fb.m };
}
function runPrompt() {
  const st = step(); if (!st.scn) return;
  S.res = PL.run(st, S.boxes);
  judge(); if (S.fb && !S.fb.ok) GAME.error();
  render();
}

/* ---------- canvas ---------- */
function hilite(text) {
  const sp = PL.spans(text); const cls = new Array(text.length).fill('');
  for (const [a, b, c] of sp) for (let i = a; i < b; i++) if (!cls[i]) cls[i] = c;
  let h = '', cur = null, buf = '';
  const flush = () => { if (buf) h += cur ? `<span class="h-${cur}">${esc(buf)}</span>` : esc(buf); buf = ''; };
  for (let i = 0; i < text.length; i++) { if (cls[i] !== cur) { flush(); cur = cls[i]; } buf += text[i]; }
  flush(); return h;
}
function ingredients(f) {
  const I = [['Task', f.task && `"${f.task}"`], ['Context / data', f.text.length > 160 ? 'included' : ''], ['Why', f.why && 'given'], ['Role', f.role && 'set'], ['Audience', (f.audience || f.who) && (f.who || 'named')], ['Length', f.length && `${f.length.n} ${f.length.unit}`], ['Format', f.format], ['Examples', f.examples && String(f.examples)], ['Tags / delimiters', f.tags.length ? f.tags.map(t => `<${t}>`).join(' ') : f.delim ? 'yes' : ''], ['Reasoning', f.steps && 'step by step'], ['Only / no extras', f.only && 'yes']];
  return `<div class="ing">${I.map(([k, v]) => `<div class="${v ? 'y' : ''}"><i>${v ? ICON.check : ''}</i><span>${esc(k)}</span><b>${esc(v || '–')}</b></div>`).join('')}</div>${f.vague.length ? `<div class="vg">Vague words: ${f.vague.map(esc).join(', ')}</div>` : ''}`;
}
function renderAnatomy() {
  const st = step(); const ids = boxesOf(st);
  const VAR = { review: PL.REVIEW, article: PL.ARTICLE, email: PL.EMAIL, page: PL.PAGE, feedback: PL.FEEDBACK };
  const blocks = ids.map(id => { let t = S.boxes[id] || ''; if (st.scn !== 'eval' && st.scn !== 'chain') t = PL.fill(t, VAR); return `<div class="blk"><h6>${esc(BOX[id][0])}</h6><pre>${t.trim() ? hilite(t) : '<span class="note">empty</span>'}</pre></div>`; }).join('');
  const all = ids.map(id => S.boxes[id] || '').join('\n');
  const f = st.scn === 'tool' ? null : PL.analyze(all);
  return `<div class="zone"><h4>PROMPT ANATOMY · ≈${PL.tokens(all)} tokens</h4><div class="card anat">${blocks}${f ? ingredients(f) : ''}</div></div>`;
}
const noteHtml = notes => notes && notes.length ? `<div class="nts">${notes.map(n => { const m = /^([^:]{2,24}):\s(.*)$/.exec(n); return `<div class="nt">${m ? `<b>${esc(m[1])}</b>${esc(m[2])}` : esc(n)}</div>`; }).join('')}</div>` : '';
function renderOutput() {
  const st = step(), r = S.res;
  if (!r) return `<div class="zone"><h4>SIMULATED MODEL</h4><div class="card outc"><pre class="out"><span class="note">Press Run to send your prompt to the simulated model.</span></pre></div></div>`;
  let h = '';
  if (st.scn === 'eval') {
    h = `<table class="tbl ev"><tr><th>test review</th><th>expected</th><th>reply</th><th></th></tr>${r.rows.map(x => `<tr class="${x.pass ? 'ok' : 'no'}"><td>${esc(x.r)}</td><td>${esc(x.want)}</td><td>${esc(x.out.length > 60 ? x.out.slice(0, 60) + '…' : x.out)}</td><td>${x.pass ? '✓' : '✗'}</td></tr>`).join('')}</table><div class="score"><b>${r.score} / ${r.rows.length}</b> passing</div>${noteHtml([...new Set([...r.notes, ...r.rows.filter(x => !x.pass).flatMap(x => x.notes)])])}`;
  } else if (st.scn === 'chain') {
    h = r.chain.map(c => `<div class="blk"><h6>${c.id === 'p1' ? 'Prompt 1 output' : 'Prompt 2 output'}</h6><pre class="out">${esc(c.out)}</pre></div>`).join('') + noteHtml(r.notes);
  } else if (st.scn === 'tool') {
    h = r.toolErr ? `<pre class="out er">${esc(r.toolErr)}</pre>` : r.call ? `<div class="blk"><h6>User</h6><pre class="out">${esc(PL.TOOL_Q)}</pre></div><div class="blk"><h6>1 · Model replies with a tool call</h6><pre class="out js">${esc(JSON.stringify(r.call, null, 2))}</pre></div><div class="blk"><h6>2 · Your code runs it and sends back</h6><pre class="out js">${esc(JSON.stringify(r.result, null, 2))}</pre></div><div class="blk"><h6>3 · Model writes the answer</h6><pre class="out">${esc(r.final)}</pre></div>` : `<div class="blk"><h6>User</h6><pre class="out">${esc(PL.TOOL_Q)}</pre></div><pre class="out">${esc(r.out)}</pre>`;
    h += noteHtml(r.notes);
  } else {
    h = `<pre class="out${r.hijacked || r.halluc ? ' er' : ''}">${esc(r.out)}</pre>`;
    if (st.scn === 'extract' || (r.f && r.f.json)) { let ok = true, m = ''; try { JSON.parse(r.out); } catch (e) { ok = false; m = e.message; } h += `<div class="jp ${ok ? 'ok' : 'no'}"><code>JSON.parse(reply)</code> ${ok ? '✓ parses' : '✗ ' + esc(m)}</div>`; }
    h += noteHtml(r.notes);
  }
  return `<div class="zone"><h4>SIMULATED MODEL · rule-based, not a real AI</h4><div class="card outc">${h}</div></div>`;
}
function renderSampler() {
  const c = S.samp, d = PL.dist(c), mx = Math.max(...d.map(x => x.p), 0.01);
  const bars = d.map(x => `<div class="br${x.kept ? '' : ' cut'}"><span class="tk">${esc(x.tok)}</span><div class="bw"><i style="width:${(x.p / mx * 100).toFixed(1)}%"></i><em style="left:${(x.raw / mx * 100).toFixed(1)}%"></em></div><b>${(x.p * 100).toFixed(1)}%</b></div>`).join('');
  const cnt = S.draws ? Object.entries(S.draws.reduce((a, t) => (a[t] = (a[t] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1]) : null;
  return `<div class="zone"><h4>NEXT-TOKEN SAMPLER · toy example, real maths</h4><div class="card smp"><p class="ctx">${esc(PL.NEXT.ctx)} <span>___</span></p>${bars}<div class="lg"><span><i></i>probability used for sampling</span><span><em></em>at temperature 1, before cut-offs</span></div>
  <label>temperature <b>${c.t.toFixed(2)}</b><input type="range" id="sT" min="0" max="2" step="0.05" value="${c.t}"></label>
  <label>top-k <b>${c.k ? c.k : 'off'}</b><input type="range" id="sK" min="0" max="7" step="1" value="${c.k}"></label>
  <label>top-p <b>${c.p.toFixed(2)}</b><input type="range" id="sP" min="0.05" max="1" step="0.01" value="${c.p}"></label>
  <div class="sb"><button class="run" id="drawBtn">Sample 20 times</button>${cnt ? `<div class="draws">${cnt.map(([t, n]) => `<span>${esc(t)} ×${n}</span>`).join('')}</div>` : ''}</div></div></div>`;
}
function renderLegend() {
  return `<div class="zone"><h4>HOW TO READ THE ANATOMY VIEW</h4><div class="card leg">${[['task', 'Task verb'], ['role', 'Role'], ['aud', 'Audience'], ['len', 'Length'], ['fmt', 'Format'], ['why', 'Reason (why)'], ['tone', 'Tone'], ['think', 'Reasoning'], ['only', 'Only / no extras'], ['ground', 'Grounding & citations'], ['safe', 'Injection defence'], ['tag', '<tags>'], ['var', '{{variable}}'], ['vague', 'Vague word']].map(([c, t]) => `<span class="h-${c}">${esc(t)}</span>`).join('')}</div></div>`;
}
function renderWorld() {
  const st = step(); let h;
  if (st.mode === 'samp') h = `<div class="colL">${renderSampler()}</div>`;
  else if (st.scn) h = `<div class="colL">${renderAnatomy()}</div><div class="colL">${renderOutput()}</div>`;
  else h = `<div class="colL">${renderLegend()}</div>`;
  $('lay').innerHTML = h;
  if (fitted) requestAnimationFrame(fit);
}
function renderEditor() {
  const st = step(), ids = boxesOf(st), el = $('edPanel');
  if (!isLab(st)) { el.hidden = true; return; }
  el.hidden = false;
  const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.box : null;
  if (el.dataset.key !== `${S.l}.${S.s}`) {
    el.dataset.key = `${S.l}.${S.s}`;
    el.innerHTML = ids.map(id => `<label class="bl" for="bx_${id}">${esc(BOX[id][0])}</label><textarea id="bx_${id}" data-box="${id}" spellcheck="false" rows="${id === 'user' && ids.length === 1 ? 9 : 6}" placeholder="${esc(BOX[id][1])}">${esc(S.boxes[id] || '')}</textarea>`).join('') + `<div class="eb"><button class="run" id="runBtn">Run prompt <kbd>Ctrl ↵</kbd></button><button class="lnk" id="resetBox">Start over</button></div>`;
  }
  if (focus && $('bx_' + focus)) $('bx_' + focus).focus();
}
function renderTool() {
  const T = S.tool, el = $('toolPanel');
  if (!T) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="tp"><div class="quiz"><h3>${esc(T.q)}</h3>${T.opts.map((o, i) => `<button class="opt${T.pick === i ? (i === T.ans ? ' right' : ' wrong') : ''}" data-opt="${i}">${esc(o)}</button>`).join('')}${T.pick != null ? `<p style="font-size:14px;margin:8px 2px 0">${T.pick === T.ans ? '✓ ' + esc(T.why) : 'Not quite. Have another look and try again.'}</p>` : ''}</div></div>`;
}
function render() {
  const Ls = LESSONS[S.l], st = step(), n = Ls.steps.length;
  if (!S.tool || S.toolKey !== `${S.l}.${S.s}`) { S.tool = st.tool ? Object.assign({}, st.tool) : null; S.toolKey = `${S.l}.${S.s}`; }
  $('cNum').textContent = String(Ls.c + 1).padStart(2, '0'); $('cChap').textContent = CH[Ls.c]; $('cLes').textContent = Ls.t;
  renderWorld(); renderTool(); renderEditor();
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const fbHtml = S.fb ? `<div class="fb ${S.fb.ok ? 'ok' : 'no'}">${S.fb.ok ? ICON.check + ' ' : ''}<span>${esc(S.fb.m)}</span></div>` : `<div class="fb"><span>${st.tool ? 'Choose an answer below.' : st.mode === 'samp' ? 'Move the sliders on the canvas. Each change is checked.' : 'Edit the prompt below and press Run. Each run is checked.'}</span></div>`;
  const goal = st.goal ? `<div class="goal">${esc(st.goal)}</div>${fbHtml}<div class="mini"><button id="hintBtn">Show a hint</button>${st.sol ? '<button id="ansBtn">Show the answer</button>' : ''}</div><div class="fb" id="hintOut" hidden></div>` : (st.demo ? '<div class="fb"><span>The prompt shown on the canvas was sent to the simulated model.</span></div>' : '');
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${st.k === 'try' ? 'Try it' : st.k === 'change' ? 'gotcha' : st.k}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;
  $('srcs').innerHTML = 'Sources: ' + Ls.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ') + '<br>The "model" in this course is a rule-based simulation for practice. Try your prompts with a real assistant too.';
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => { const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci); return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` + ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join(''); }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const st = step();
  if (b.id === 'nextBtn') return next();
  if (b.id === 'backBtn') return back();
  if (b.id === 'runBtn') return runPrompt();
  if (b.id === 'resetBox') { S.boxes = Object.assign({}, st.start || st.demo || {}); S.res = null; $('edPanel').dataset.key = ''; render(); return; }
  if (b.id === 'drawBtn') { S.draws = PL.sample(S.samp, 20, Math.floor(Math.random() * 1e6) + 1); renderWorld(); return; }
  if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + st.hint; return; }
  if (b.id === 'ansBtn') {
    GAME.hinted(S.l, S.s);
    if (st.mode === 'samp') { S.samp = Object.assign({ t: 1, k: 0, p: 1 }, st.sol); judge(); render(); }
    else { S.boxes = Object.assign({}, st.sol); $('edPanel').dataset.key = ''; render(); }
    const h = $('hintOut'); h.hidden = false; h.textContent = st.mode === 'samp' ? 'Answer: the sliders are now set to a working answer.' : 'Answer: a working prompt is now in the editor. Press Run to try it.';
    return;
  }
  if (b.dataset.opt != null) { const T = S.tool; T.pick = +b.dataset.opt; if (T.pick === T.ans) { S.fb = { ok: true, m: 'Correct.' }; solved(); } else GAME.error(); render(); return; }
  if (b.dataset.i != null && b.closest('#stepList')) return go(S.l, +b.dataset.i);
  if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.box) { S.boxes[t.dataset.box] = t.value; return; }
  if (['sT', 'sK', 'sP'].includes(t.id)) { const k = { sT: 't', sK: 'k', sP: 'p' }[t.id]; S.samp[k] = +t.value; S.draws = null; judge(); render(); const r = $(t.id); if (r) r.focus(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.dataset && e.target.dataset.box) { e.preventDefault(); runPrompt(); } });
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
  if (e.target.closest('.ui') || e.button !== 0 || e.target.closest('input,select,textarea,button')) return;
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
stage.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; const sc = e.target.closest('pre,.ev'); if (sc && !e.ctrlKey && sc.scrollHeight > sc.clientHeight) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui') && !e.target.closest('button,input,textarea,pre')) fit(); });
new ResizeObserver(() => { if (fitted) fit(); }).observe(stage);
const zc = k => { const r = stage.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, k); };
$('ziBtn').onclick = () => zc(1.2); $('zoBtn').onclick = () => zc(1 / 1.2); $('fitBtn').onclick = fit;
$('resetBtn').onclick = () => { $('edPanel').dataset.key = ''; go(S.l, S.s); };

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
GAME.init({ key: 'lq-game', title: 'Learn Prompting', tagline: `Your quest through prompt engineering: ${LESSONS.length} levels in ${CH.length} worlds, from tokens and clear instructions to XML tags, examples, JSON output, chain of thought, sampling settings, documents, tools, prompt injection and evals. Practise on a simulated model that shows why it answered the way it did. Earn XP for every step, and badges as you clear each world.`, chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
fromHash();
}
