/* Learn Python: page logic */
{
const { CHAPTERS: CH, LESSONS } = COURSE;

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
const ICON = {
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4.5v15l12-7.5z"/></svg>',
  pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M8 5v14M16 5v14"/></svg>',
  moon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  sun: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  left: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  right: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  check: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><path d="m5 12 5 5 9-10"/></svg>'
};

/* friendly explanations of Python errors */
function hint(err) {
  const m = err.msg || '';
  switch (err.type) {
    case 'NameError': { const n = (m.match(/'(.+?)'/) || [])[1]; return `Python doesn't know the name <code>${esc(n || '?')}</code>. Check the spelling (capitals matter), and that it's given a value on an earlier line. Text needs quotes around it.`; }
    case 'SyntaxError': return 'Python couldn\'t read this line, so nothing ran. Look for a missing bracket, quote or colon (<code>:</code>), here or on the line just before.';
    case 'IndentationError': return 'The spacing at the start of a line is off. Lines inside an <code>if</code>, loop, <code>def</code> or <code>class</code> need 4 more spaces than the line with the colon, and the block can\'t be empty.';
    case 'TypeError':
      if (/concatenate str/.test(m) || /unsupported operand.*'str'/.test(m)) return 'Text and numbers can\'t be combined with <code>+</code>. Turn the number into text with <code>str()</code>, turn text into a number with <code>int()</code>, or use an f-string.';
      if (/not callable/.test(m)) return 'Something that isn\'t a function was called with <code>( )</code>. Did a variable take the name of a function?';
      if (/positional argument|required/.test(m)) return 'The function was called with the wrong number of values. Compare the call with the <code>def</code> line.';
      if (/does not support item assignment/.test(m)) return 'This kind of value can\'t be changed in place. Tuples and strings are immutable: make a new one instead.';
      return 'A value of the wrong type was used here. Check what type each value is.';
    case 'ZeroDivisionError': return 'Dividing by zero has no answer. Check the divisor first, or catch the error with try/except.';
    case 'IndexError': return 'That position doesn\'t exist. A list of n items has positions 0 to n − 1; -1 is the last.';
    case 'KeyError': return 'That key isn\'t in the dictionary. Check it with <code>in</code> first, or use <code>.get(key, default)</code>.';
    case 'AttributeError': return 'This value doesn\'t have that attribute or method. Check the spelling, and whether it was ever set with <code>self.name = …</code>.';
    case 'ValueError': return /int\(\)|float\(\)/.test(m) ? 'This text can\'t be turned into a number. Check what was typed in the Input box.' : 'The type is right, but the value isn\'t acceptable here.';
    case 'RecursionError': return 'The function called itself too many times. Make sure there\'s a base case that stops the recursion.';
    case 'TooManySteps': return 'The program ran for a very long time, so it was stopped. A loop whose condition never becomes False is the usual cause.';
    case 'EOFError': return 'The program asked for input, but the Input box has no more lines. Add one line per <code>input()</code> call.';
    case 'AssertionError': return '';
    case 'FileNotFoundError': return 'There\'s no file with that name yet. Files are cleared on each run, so write it first.';
    default: return '';
  }
}

/* ---------- state ---------- */
const S = { l: 0, s: 0, code: '', res: null, k: 0, status: 'idle', fb: null, done: new Set(store.get('lp-done', [])), loadErr: null };
const ed = $('ed'), inp = $('inp');
const usesInput = code => /\binput\s*\(/.test(code);
const inputsOf = () => inp.value.replace(/\n$/, '').split('\n').filter((x, i, a) => !(i === a.length - 1 && x === '' && a.length === 1));
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('lp-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() {
  stopPlay(); $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0);
  try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ }
}
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => { fit(); }); } }

function execCode() {
  S.code = ed.value;
  if (!PY.ready()) { S.status = 'loading'; return; }
  try { S.res = PY.trace(S.code, usesInput(S.code) ? inputsOf() : []); S.status = 'ran'; }
  catch (e) { console.error(e); S.res = { steps: [], out: '', err: { type: 'InternalError', msg: 'The runner hit a problem. Reload the page and try again.' } }; S.status = 'ran'; }
  S.k = Math.max(0, S.res.steps.length - 1);
}
function go(l, s) {
  stopPlay();
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s; S.fb = null;
  const st = LESSONS[l].steps[s];
  ed.value = st.goal ? (st.start || '') : (st.code || '');
  inp.value = (st.inputs || (st.cases && st.cases[0]) || []).join('\n');
  S.res = null;
  if (st.goal) { S.status = 'idle'; S.code = ed.value; } else execCode();
  if (s === LESSONS[l].steps.length - 1 && !st.goal) markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  render();
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const norm = s => s.split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
function checkGoal(st) {
  const cases = st.cases || [st.inputs || []];
  for (const c of cases) {
    const a = PY.check(ed.value, c, st.tests), b = PY.check(st.sol, c, st.tests);
    const forInput = cases.length > 1 || c.length ? ` (with input ${c.map(x => `"${x}"`).join(', ')})` : '';
    if (a.err) {
      if (a.err.type === 'AssertionError' && a.err.test) return `Not quite yet: ${a.err.msg || 'a test failed'}.`;
      return `Not quite yet: the program stopped with ${a.err.type}${forInput}.`;
    }
    if (!st.tests && norm(a.out) !== norm(b.out)) {
      const want = norm(b.out).split('\n'), got = norm(a.out).split('\n');
      const i = want.findIndex((w, j) => w !== got[j]);
      const line = i < 0 ? got.length : i;
      return `Not quite yet${forInput}. Line ${line + 1} of the output should be "${want[line] ?? '(nothing)'}" but is "${got[line] ?? '(nothing)'}".`;
    }
  }
  return null;
}
function runEditor() {
  stopPlay();
  const st = LESSONS[S.l].steps[S.s];
  execCode();
  if (st.goal && PY.ready()) {
    const m = checkGoal(st);
    S.fb = m ? { ok: false, m } : { ok: true, m: 'Correct. Nice work!' };
    if (!m) { GAME.solved(S.l, S.s); markDone(); }
  }
  if (S.res && S.res.err) GAME.error();
  render();
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };

/* ---------- render: memory ---------- */
const valHtml = v => {
  if (v[0] === 'ref') return `<span class="ref" data-r="${v[1]}" title="points to an object"></span>`;
  const cls = v[2] === 'str' ? 'str' : (v[2] === 'int' || v[2] === 'float' || v[2] === 'complex') ? 'num' : (v[2] === 'bool' || v[2] === 'NoneType') ? 'kw' : '';
  return `<span class="val ${cls}">${esc(v[1])}</span>`;
};
function objHtml(id, o) {
  if (!o) return '';
  const [kind] = o;
  let body;
  if (kind === 'list' || kind === 'tuple' || kind === 'set' || kind === 'frozenset') {
    const items = o[1];
    body = items.length ? `<div class="cells">${items.map((v, i) => `<div class="cell">${kind === 'set' || kind === 'frozenset' ? '' : `<i>${i}</i>`}${valHtml(v)}</div>`).join('')}${o[2] > items.length ? `<div class="cell">…</div>` : ''}</div>` : '<div class="pl">empty</div>';
  } else if (kind === 'dict') {
    body = o[1].length ? `<div class="kv">${o[1].map(([k, v]) => `<div>${valHtml(k)}</div><div>${valHtml(v)}</div>`).join('')}</div>` : '<div class="pl">empty</div>';
  } else if (kind === 'object') {
    return `<div class="ob" data-o="${id}"><div class="ot">${esc(o[1])} object</div>${o[2].length ? `<div class="kv">${o[2].map(([k, v]) => `<div>${esc(k)}</div><div>${valHtml(v)}</div>`).join('')}</div>` : '<div class="pl">no attributes yet</div>'}</div>`;
  } else if (kind === 'class') {
    return `<div class="ob" data-o="${id}"><div class="ot">class ${esc(o[1])}${o[3] && o[3].length ? `(${esc(o[3].join(', '))})` : ''}</div>${o[2].length ? `<div class="kv">${o[2].map(([k, v]) => `<div>${esc(k)}</div><div>${valHtml(v)}</div>`).join('')}</div>` : '<div class="pl">no methods</div>'}</div>`;
  } else if (kind === 'function') {
    return `<div class="ob" data-o="${id}"><div class="ot">function${o[3] ? ' · ' + esc(o[3]) : ''}</div><div class="pl">${esc(o[1])}(${esc(o[2].join(', '))})</div></div>`;
  } else if (kind === 'module') {
    return `<div class="ob" data-o="${id}"><div class="ot">module</div><div class="pl">${esc(o[1])}</div></div>`;
  } else if (kind === 'generator') {
    return `<div class="ob" data-o="${id}"><div class="ot">generator · ${esc(o[2])}</div><div class="pl">${esc(o[1])}()</div></div>`;
  } else {
    return `<div class="ob" data-o="${id}"><div class="ot">${esc(o[1])}</div><div class="pl">${esc(o[2])}</div></div>`;
  }
  return `<div class="ob" data-o="${id}"><div class="ot">${esc(kind)}${o[2] != null ? ` · ${o[2]} item${o[2] === 1 ? '' : 's'}` : ''}</div>${body}</div>`;
}
function heapOrder(step) {
  const order = [], seen = new Set();
  const visit = v => {
    if (!v || v[0] !== 'ref' || seen.has(String(v[1]))) return;
    const id = String(v[1]); seen.add(id); order.push(id);
    const o = step.heap[id]; if (!o) return;
    if (['list', 'tuple', 'set', 'frozenset'].includes(o[0])) o[1].forEach(visit);
    else if (o[0] === 'dict') o[1].forEach(([k, x]) => { visit(k); visit(x); });
    else if (o[0] === 'object' || o[0] === 'class') o[2].forEach(([, x]) => visit(x));
  };
  step.frames.forEach(f => f[1].forEach(([, v]) => visit(v)));
  if (step.ret) visit(step.ret);
  return order;
}
function renderMemory() {
  const steps = S.res ? S.res.steps : [];
  if (!steps.length) {
    $('frames').innerHTML = `<div class="fr"><h5>Global</h5><div class="vr" style="color:var(--mute)">${S.status === 'loading' ? 'starting Python…' : S.res && S.res.err ? 'nothing ran' : 'run the program to see variables'}</div></div>`;
    $('objs').innerHTML = ''; return;
  }
  const st = steps[S.k], prev = S.k > 0 ? steps[S.k - 1] : null;
  const prevVals = new Map();
  if (prev) prev.frames.forEach((f, fi) => f[1].forEach(([n, v]) => prevVals.set(fi + ':' + f[0] + ':' + n, JSON.stringify(v[0] === 'ref' ? prev.heap[v[1]] : v))));
  $('frames').innerHTML = st.frames.map((f, fi) => {
    const top = fi === st.frames.length - 1;
    const rows = f[1].map(([n, v]) => {
      const key = fi + ':' + f[0] + ':' + n, cur = JSON.stringify(v[0] === 'ref' ? st.heap[v[1]] : v);
      const cls = !prev ? '' : !prevVals.has(key) ? 'add' : prevVals.get(key) !== cur ? 'chg' : '';
      return `<div class="vr ${cls}"><span>${esc(n)}</span>${valHtml(v)}</div>`;
    }).join('');
    const ret = top && st.ret && st.ev !== 'call' ? `<div class="vr ret"><span>${st.ev === 'yield' ? 'yields' : 'returns'}</span>${valHtml(st.ret)}</div>` : '';
    return `<div class="fr${top && st.frames.length > 1 ? ' top' : ''}"><h5>${esc(f[0] === 'Global' ? 'Global frame' : f[0] + '()')}<small>line ${f[2]}</small></h5>${rows || (ret ? '' : '<div class="vr" style="color:var(--mute)">no variables yet</div>')}${ret}</div>`;
  }).join('');
  $('objs').innerHTML = heapOrder(st).map(id => objHtml(id, st.heap[id])).join('');
}
function drawArrows() {
  const svg = $('arrows'), world = $('world');
  svg.setAttribute('width', world.offsetWidth); svg.setAttribute('height', world.offsetHeight);
  const box = el => { let x = 0, y = 0, e = el; while (e && e !== world) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
  const paths = [];
  document.querySelectorAll('#memZone .ref[data-r]').forEach(r => {
    const t = document.querySelector(`#objs .ob[data-o="${r.dataset.r}"]`); if (!t) return;
    const a = box(r), b = box(t);
    const x1 = a.x + a.w / 2, y1 = a.y + a.h / 2;
    const x2 = b.x, y2 = b.y + Math.min(14, b.h / 2);
    const back = x2 < x1 + 20;
    const d = back ? `M${x1} ${y1} C ${x1 + 60} ${y1}, ${x2 - 40} ${y2}, ${x2} ${y2}` : `M${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`;
    paths.push(`<path d="${d}"/><circle cx="${x2}" cy="${y2}" r="3.5"/>`);
  });
  svg.innerHTML = paths.join('');
}

/* ---------- render: program, output, panels ---------- */
function renderProgram() {
  const steps = S.res ? S.res.steps : [], st = steps[S.k], prev = S.k > 0 ? steps[S.k - 1] : null;
  const atEnd = S.res && S.k === steps.length - 1;
  const err = S.res && S.res.err && (atEnd || !steps.length) ? S.res.err : null;
  const finished = st && st.ev === 'return' && st.frames.length === 1;
  const nx = st && !finished && !err ? st.line : null;
  const pv = finished ? st.line : prev ? prev.line : null;
  const lines = (S.res ? S.code : ed.value).split('\n');
  $('progCard').innerHTML = `<div class="ch"><span class="ic"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m8 8-4 4 4 4M16 8l4 4-4 4"/></svg></span><strong>main.py</strong><span class="badge ${err ? 'err' : 'acc'}">${!S.res ? (S.status === 'loading' ? 'loading Python' : 'not run yet') : err ? err.type : finished ? 'finished' : `line ${st ? st.line : '–'}`}</span></div><div class="code">${lines.map((t, i) => {
    const n = i + 1, cls = err && err.line === n ? 'er' : n === nx ? 'nx' : n === pv ? 'pv' : '';
    return `<div class="ln ${cls}"><b>${n}</b><span>${esc(t) || ' '}</span></div>`;
  }).join('')}</div>`;
}
function outputText() {
  if (!S.res) return '';
  const steps = S.res.steps;
  return S.k >= steps.length - 1 ? S.res.out : S.res.out.slice(0, steps[S.k + 1] ? steps[S.k + 1].out : steps[S.k].out);
}
function errHtml(err) {
  const h = hint(err);
  const where = err.line ? ` on line ${err.line}` : '';
  const msg = err.type === 'TooManySteps' ? 'Stopped: the program took too many steps' : `${err.type}${where}: ${err.msg}`;
  return `<div class="errbox"><b>${esc(msg)}</b>${err.text ? `<div style="font-family:var(--mono);font-size:13px;margin-top:4px">${esc(err.text)}</div>` : ''}${h ? `<p>${h}</p>` : ''}</div>`;
}
function renderOutput() {
  const out = outputText();
  const atEnd = S.res && S.k >= S.res.steps.length - 1;
  const err = S.res && S.res.err && atEnd ? S.res.err : null;
  $('outCard').innerHTML = !S.res ? `<span class="dim">${S.status === 'loading' ? 'Starting Python…' : 'Output appears here when the program runs.'}</span>` : (out ? esc(out) : '<span class="dim">(nothing printed yet)</span>') + (err ? `\n<span class="e">${esc(err.type)}${err.line ? ` (line ${err.line})` : ''}: ${esc(err.msg)}</span>` : '');
  $('rsBadge').textContent = !S.res ? (S.status === 'loading' ? 'loading' : 'not run') : err ? 'error' : atEnd ? 'finished' : `step ${S.k + 1}`;
  $('rsBadge').className = 'badge ' + (err ? 'err' : 'dark');
  $('rsBody').innerHTML = S.loadErr ? `<div class="errbox"><b>Python didn't load</b><p>${esc(S.loadErr)}</p></div>`
    : !S.res ? `<div class="loading">${S.status === 'loading' ? '<span class="spin"></span>Starting Python… The first visit downloads about 10 MB.' : 'Press <b>Run</b> to run your program.'}</div>`
    : `<div class="cons">${out ? esc(out) : '<span style="opacity:.6">(nothing printed)</span>'}</div>${err ? errHtml(err) : ''}`;
}
function evText() {
  if (!S.res || !S.res.steps.length) return S.res && S.res.err ? 'The program didn\'t start' : '';
  const st = S.res.steps[S.k], fn = st.frames[st.frames.length - 1][0];
  const ret = st.ret ? (st.ret[0] === 'ref' ? 'an object' : st.ret[1]) : 'None';
  const what = st.ev === 'call' ? `calling ${fn}()` : st.ev === 'yield' ? `${fn}() pauses and yields ${ret}` : st.ev === 'return' && st.frames.length > 1 ? `${fn}() returns ${ret}` : st.ev === 'return' ? 'program finished' : `next: line ${st.line}`;
  return `Step ${S.k + 1} of ${S.res.steps.length} · ${esc(what)}`;
}
function render() {
  const Ls = LESSONS[S.l], st = Ls.steps[S.s], n = Ls.steps.length;
  $('cNum').textContent = String(Ls.c + 1).padStart(2, '0'); $('cChap').textContent = CH[Ls.c]; $('cLes').textContent = Ls.t;
  renderProgram(); renderOutput(); renderMemory();
  $('inpWrap').hidden = !usesInput(ed.value) && !st.inputs && !st.cases;
  const steps = S.res ? S.res.steps.length : 0;
  $('pos').textContent = steps ? `${S.k + 1} / ${steps}` : '–';
  ['firstBtn', 'prevBtn'].forEach(id => { $(id).disabled = !steps || S.k === 0; });
  ['nextStepBtn', 'lastBtn'].forEach(id => { $(id).disabled = !steps || S.k >= steps - 1; });
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const goal = st.goal ? `<div class="goal">${st.goal}</div><div class="fb ${S.fb ? (S.fb.ok ? 'ok' : 'no') : ''}">${S.fb ? (S.fb.ok ? ICON.check + ' ' : '') + esc(S.fb.m) : 'Write your code in the Python editor below, then press Run (Ctrl+Enter).'}</div><div class="mini"><button id="hintBtn">Show a hint</button><button id="ansBtn">Show the answer</button></div><div class="fb" id="hintOut" hidden></div>` : '';
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${st.k === 'try' ? 'Try it' : st.k === 'change' ? 'error' : st.k}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => {
    const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci);
    return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` +
      ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join('');
  }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';
  gutter(); $('clauses').innerHTML = evText() || 'Step through the program with the buttons under the diagram.';
  requestAnimationFrame(() => { drawArrows(); if (fitted) fit(); });
}
function renderStep() {
  renderProgram(); renderOutput(); renderMemory();
  const steps = S.res ? S.res.steps.length : 0;
  $('pos').textContent = steps ? `${S.k + 1} / ${steps}` : '–';
  ['firstBtn', 'prevBtn'].forEach(id => { $(id).disabled = !steps || S.k === 0; });
  ['nextStepBtn', 'lastBtn'].forEach(id => { $(id).disabled = !steps || S.k >= steps - 1; });
  $('clauses').innerHTML = evText();
  requestAnimationFrame(drawArrows);
}
function gutter() {
  const lines = ed.value.split('\n').length, n = Math.max(lines, 5);
  $('gut').innerHTML = Array.from({ length: n }, (_, i) => `<div${i < lines && ed.value.trim() ? ' class="on"' : ''}>${i + 1}</div>`).join('');
}

/* ---------- stepping through the program ---------- */
const setK = k => { if (!S.res) return; S.k = Math.max(0, Math.min(S.res.steps.length - 1, k)); renderStep(); };
let playT = null;
const setPlayIcon = () => { $('playBtn').innerHTML = playT ? ICON.pause : ICON.play; $('playBtn').classList.toggle('on', !!playT); $('playBtn').setAttribute('aria-label', playT ? 'Pause' : 'Play the program step by step'); };
function stopPlay() { clearInterval(playT); playT = null; setPlayIcon(); }
$('playBtn').onclick = () => {
  if (playT) return stopPlay();
  if (!S.res || !S.res.steps.length) { runEditor(); if (!S.res || !S.res.steps.length) return; S.k = 0; }
  else if (S.k >= S.res.steps.length - 1) S.k = 0;
  renderStep();
  playT = setInterval(() => { if (!S.res || S.k >= S.res.steps.length - 1) return stopPlay(); setK(S.k + 1); }, 650);
  setPlayIcon();
};
$('firstBtn').onclick = () => { stopPlay(); setK(0); };
$('prevBtn').onclick = () => { stopPlay(); setK(S.k - 1); };
$('nextStepBtn').onclick = () => { stopPlay(); setK(S.k + 1); };
$('lastBtn').onclick = () => { stopPlay(); setK(Infinity); };

/* ---------- canvas pan & zoom ---------- */
const stage = $('stage'), world = $('world');
const view = { x: 0, y: 0, s: 1 };
const apply = () => { world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`; };
let fitted = true;
function fit() {
  const r0 = stage.getBoundingClientRect();
  world.classList.toggle('narrow', r0.width < 700);
  const r = r0, W = world.offsetWidth, H = world.offsetHeight;
  const aw = r.width - 30, ah = r.height - 170;
  const s = Math.max(0.25, Math.min(aw / W, ah / H, 1.05));
  view.s = s; view.x = (r.width - W * s) / 2; view.y = 56 + Math.max(0, (ah - H * s) / 2);
  apply(); fitted = true; $('fitBtn').classList.add('on');
}
function zoomAt(mx, my, k) {
  const ns = Math.min(2.5, Math.max(0.2, view.s * k));
  view.x = mx - (mx - view.x) * (ns / view.s); view.y = my - (my - view.y) * (ns / view.s); view.s = ns;
  apply(); fitted = false; $('fitBtn').classList.remove('on');
}
let drag = null, pinch = null;
const pts = new Map();
const pinchState = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('.ui') || e.button !== 0) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); stage.setPointerCapture(e.pointerId);
  if (pts.size === 2) { drag = null; pinch = pinchState(); }
  else { drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; stage.classList.add('drag'); }
});
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size === 2) { const n = pinchState(), r = stage.getBoundingClientRect(); zoomAt(n.mx - r.left, n.my - r.top, n.d / pinch.d); view.x += n.mx - pinch.mx; view.y += n.my - pinch.my; apply(); pinch = n; return; }
  if (!drag) return;
  view.x = drag.vx + e.clientX - drag.x; view.y = drag.vy + e.clientY - drag.y; apply(); fitted = false; $('fitBtn').classList.remove('on');
});
const endDrag = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; drag = null; stage.classList.remove('drag'); };
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui')) fit(); });
const stageRO = new ResizeObserver(() => { if (fitted) fit(); }); stageRO.observe(stage);
const zc = k => { const r = stage.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, k); };
$('ziBtn').onclick = () => zc(1.2); $('zoBtn').onclick = () => zc(1 / 1.2); $('fitBtn').onclick = fit;

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'nextBtn') next();
  else if (b.id === 'backBtn') back();
  else if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + LESSONS[S.l].steps[S.s].hint; }
  else if (b.id === 'ansBtn') { GAME.hinted(S.l, S.s); ed.value = LESSONS[S.l].steps[S.s].sol; gutter(); ed.focus(); }
  else if (b.dataset.i != null && b.closest('#stepList')) go(S.l, +b.dataset.i);
  else if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
$('stepNext').onclick = next;
$('runBtn').onclick = runEditor;
ed.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runEditor(); return; }
  const v = ed.value, a = ed.selectionStart, b = ed.selectionEnd;
  const lineStart = v.lastIndexOf('\n', a - 1) + 1;
  if (e.key === 'Tab' && e.shiftKey) {
    e.preventDefault();
    const m = v.slice(lineStart).match(/^ {1,4}/);
    if (m) { ed.setRangeText('', lineStart, lineStart + m[0].length, 'preserve'); ed.selectionStart = ed.selectionEnd = Math.max(lineStart, a - m[0].length); }
  } else if (e.key === 'Tab') { e.preventDefault(); ed.setRangeText('    ', a, b, 'end'); }
  else if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    const line = v.slice(lineStart, a);
    let ind = (line.match(/^ */) || [''])[0];
    if (/:\s*$/.test(line)) ind += '    ';
    ed.setRangeText('\n' + ind, a, b, 'end');
  } else if (e.key === 'Backspace' && a === b && a > lineStart && /^ +$/.test(v.slice(lineStart, a)) && (a - lineStart) % 4 === 0) {
    e.preventDefault(); ed.setRangeText('', a - 4, a, 'end');
  } else return;
  gutter();
});
ed.addEventListener('input', () => { gutter(); $('inpWrap').hidden = !usesInput(ed.value) && !LESSONS[S.l].steps[S.s].inputs; });
const drawer = $('drawer');
const toggleDrawer = v => drawer.classList.toggle('open', v);
$('drawerBtn').onclick = () => toggleDrawer(); $('drawerClose').onclick = () => toggleDrawer(false); $('learnBtn').onclick = showMap;
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('search').classList.add('open'); $('q').focus(); showSearch(); }
  else if (e.key === 'Escape') { toggleDrawer(false); $('sr').classList.remove('on'); $('search').classList.remove('open'); }
  else if (!/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
    if (e.key === 'ArrowRight') { stopPlay(); setK(S.k + 1); }
    else if (e.key === 'ArrowLeft') { stopPlay(); setK(S.k - 1); }
  }
});

/* search */
let hits = [], hi = 0;
function showSearch() {
  const v = $('q').value.trim().toLowerCase();
  hits = [];
  LESSONS.forEach((L, li) => {
    if (!v || L.t.toLowerCase().includes(v) || CH[L.c].toLowerCase().includes(v)) hits.push({ li, si: 0, t: L.t, sub: CH[L.c] });
    else L.steps.forEach((s, si) => { if (s.t.toLowerCase().includes(v) || (s.b || '').replace(/<[^>]+>/g, '').toLowerCase().includes(v) || (s.code || '').toLowerCase().includes(v)) hits.push({ li, si, t: s.t, sub: L.t }); });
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


/* hash routing + start */
function fromHash() {
  const m = /^#l(\d+)-s(\d+)$/.exec(location.hash);
  if (!m) return showMap();
  if (m) { const l = Math.min(LESSONS.length, Math.max(1, +m[1])) - 1; const s = Math.min(LESSONS[l].steps.length, Math.max(1, +m[2])) - 1; go(l, s); }
  else go(0, 0);
}
addEventListener('hashchange', fromHash);
GAME.init({ key: 'lp-game', title: 'Learn Python', tagline: 'Your quest through Python: 40 levels in 10 worlds, from print() to decorators. Earn XP for every step, and badges as you clear each world.', chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
setPlayIcon();
fromHash();
PY.init().then(() => {
  const st = LESSONS[S.l].steps[S.s];
  if (!st.goal) execCode(); else S.status = 'idle';
  render();
}).catch(e => { S.loadErr = e.message || String(e); S.status = 'idle'; render(); });
}
