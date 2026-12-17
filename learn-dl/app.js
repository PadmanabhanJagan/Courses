/* Learn Deep Learning: page logic */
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
const S = { l: 0, s: 0, cfg: null, res: null, fb: null, calc: {}, fw: 'keras', busy: 0, done: new Set(store.get('ld-done', [])) };
const step = () => LESSONS[S.l].steps[S.s];
/* steps without their own setup show the nearest one in the same lesson */
function cfgFor(l, s) {
  const st = LESSONS[l].steps;
  for (let i = s; i >= 0; i--) if (st[i].cfg) return st[i].cfg;
  for (let i = s + 1; i < st.length; i++) if (st[i].cfg) return st[i].cfg;
  return null;
}
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('ld-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() { $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0); try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ } }
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => fit()); } }

function go(l, s) {
  showLesson(); GAME.stepSeen(l, s); clearTimeout(S.busy);
  S.l = l; S.s = s; S.fb = null; S.calc = {}; S.tool = null;
  const st = step(), c = cfgFor(l, s);
  S.cfg = c ? structuredClone(c) : null;
  S.res = S.cfg ? NN.run(S.cfg) : null;
  if (s === LESSONS[l].steps.length - 1 && st.k !== 'try') markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  $('edPanel').dataset.key = '';
  render();
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };
function solved() { GAME.solved(S.l, S.s); markDone(); }
function rerun() {
  clearTimeout(S.busy); S.busy = 0; document.body.classList.remove('training');
  S.res = NN.run(S.cfg);
  const st = step();
  if (st.chk) { const m = st.chk(S.res, S.cfg); const was = S.fb && S.fb.ok; S.fb = m ? { ok: false, m } : { ok: true, m: 'Goal reached. Well done!' }; if (!m && !was) solved(); }
  renderWorld(); renderFb(); renderCtlVals();
}
/* training takes up to a second, so slider drags retrain once the slider rests */
const later = () => { clearTimeout(S.busy); document.body.classList.add('training'); renderCtlVals(); S.busy = setTimeout(rerun, 160); };

/* ---------- drawing ---------- */
const C0 = '#ffb45c', C1 = '#5ef2c2', CT = '#ffd166';
function frame(x0, x1, y0, y1, W, H, xl, yl, tx = 5, ty = 5) {
  const L = 52, R = 12, T = 12, B = 40; const pw = W - L - R, ph = H - T - B;
  const sx = v => L + (v - x0) / (x1 - x0) * pw, sy = v => T + ph - (v - y0) / (y1 - y0) * ph;
  let g = `<rect x="${L}" y="${T}" width="${pw}" height="${ph}" fill="#0b0e20" stroke="#2c3263"/>`;
  for (let i = 0; i <= tx; i++) { const v = x0 + (x1 - x0) * i / tx; g += `<text x="${sx(v)}" y="${T + ph + 15}" text-anchor="middle">${+v.toFixed(2)}</text>`; }
  for (let i = 0; i <= ty; i++) { const v = y0 + (y1 - y0) * i / ty; g += `<line x1="${L}" x2="${L + pw}" y1="${sy(v)}" y2="${sy(v)}" stroke="#1a1f40"/><text x="${L - 6}" y="${sy(v) + 4}" text-anchor="end">${+v.toFixed(2)}</text>`; }
  g += `<text x="${L + pw / 2}" y="${H - 5}" text-anchor="middle" class="ax">${esc(xl)}</text><text transform="translate(13 ${T + ph / 2}) rotate(-90)" text-anchor="middle" class="ax">${esc(yl)}</text>`;
  return { sx, sy, L, T, pw, ph, g };
}
const dot = (x, y, col, test) => test ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="#0b0e20" stroke="${col}" stroke-width="2.2"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${col}" stroke="#0b0e20" stroke-width="1"/>`;
const zone = (t, inner, cls = 'pc') => `<div class="zone"><h4>${esc(t)}</h4><div class="card ${cls}">${inner}</div></div>`;
function boundary(r) {
  const W = 440, H = 420, f = frame(-1.25, 1.25, -1.25, 1.25, W, H, 'x₁', 'x₂'); let g = f.g; const n = 50, cw = f.pw / n, ch = f.ph / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = r.proba([-1.25 + (i + 0.5) / n * 2.5, 1.25 - (j + 0.5) / n * 2.5]); g += `<rect x="${(f.L + i * cw).toFixed(1)}" y="${(f.T + j * ch).toFixed(1)}" width="${(cw + 0.6).toFixed(1)}" height="${(ch + 0.6).toFixed(1)}" fill="${p >= 0.5 ? C1 : C0}" opacity="${(0.08 + 0.4 * Math.abs(p - 0.5) * 2).toFixed(2)}"/>`; }
  const te = new Set(r.sp.test); r.D.X.forEach((x, i) => { if (!te.has(i)) g += dot(f.sx(x[0]), f.sy(x[1]), r.D.y[i] ? C1 : C0, false); }); r.D.X.forEach((x, i) => { if (te.has(i)) g += dot(f.sx(x[0]), f.sy(x[1]), r.D.y[i] ? C1 : C0, true); });
  return zone(`DECISION BOUNDARY · ${r.D.name.toUpperCase()}`, `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg><div class="plg"><span><i style="--c:${C0}"></i>class 0</span><span><i style="--c:${C1}"></i>class 1</span><span><i class="k1" style="--c:#fff"></i>hollow = test data</span><span>shading = predicted probability</span></div>`);
}
function netDiagram(r) {
  const sz = r.sizes, W = Math.max(300, sz.length * 110), H = 260, cx = l => 40 + l * (W - 80) / (sz.length - 1), cy = (n, i) => H / 2 + (i - (n - 1) / 2) * Math.min(26, (H - 40) / n);
  let g = ''; const mx = Math.max(...r.net.flatMap(L => L.W.flat().map(Math.abs)), 1e-9);
  r.net.forEach((L, l) => L.W.forEach((w, i) => w.forEach((v, j) => { g += `<line x1="${cx(l)}" y1="${cy(sz[l], j)}" x2="${cx(l + 1)}" y2="${cy(sz[l + 1], i)}" stroke="${v >= 0 ? C1 : C0}" stroke-width="${(0.4 + 3.2 * Math.abs(v) / mx).toFixed(2)}" opacity=".75"/>`; })));
  sz.forEach((n, l) => { for (let i = 0; i < n; i++) g += `<circle cx="${cx(l)}" cy="${cy(n, i)}" r="8" fill="#1d2246" stroke="${l === 0 || l === sz.length - 1 ? CT : '#eceefe'}" stroke-width="2"/>`; g += `<text x="${cx(l)}" y="${H - 6}" text-anchor="middle">${l === 0 ? 'input' : l === sz.length - 1 ? 'output' : 'hidden ' + l}</text>`; });
  return zone(`NETWORK · ${sz.join(' → ')} · ${r.params} PARAMETERS`, `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg><div class="plg"><span><i class="k2" style="--c:${C1}"></i>positive weight</span><span><i class="k2" style="--c:${C0}"></i>negative weight</span><span>thicker = larger</span></div>`);
}
function lossCurve(r) {
  const W = 440, H = 230, h = r.hist, top = Math.min(2, Math.max(...h.map(e => Math.max(e.loss, e.val_loss)).filter(Number.isFinite), 0.1));
  const f = frame(0, h.length - 1, 0, top, W, H, 'epoch', 'loss', 5, 4); const cl = v => f.sy(Math.min(top, Number.isFinite(v) ? v : top));
  let g = f.g + `<polyline points="${h.map((e, i) => `${f.sx(i).toFixed(1)},${cl(e.loss).toFixed(1)}`).join(' ')}" fill="none" stroke="#9db8ff" stroke-width="2.4"/><polyline points="${h.map((e, i) => `${f.sx(i).toFixed(1)},${cl(e.val_loss).toFixed(1)}`).join(' ')}" fill="none" stroke="${CT}" stroke-width="2.4"/>`;
  g += `<line x1="${f.sx(r.best.epoch)}" x2="${f.sx(r.best.epoch)}" y1="${f.T}" y2="${f.T + f.ph}" stroke="#ff8ad8" stroke-dasharray="4 4"/>`;
  return zone('LOSS PER EPOCH', `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg><div class="plg"><span><i class="k2" style="--c:#9db8ff"></i>training loss</span><span><i class="k2" style="--c:${CT}"></i>test loss</span><span><i class="k2" style="--c:#ff8ad8"></i>lowest test loss (epoch ${r.best.epoch})</span></div>`);
}
function gradBars(r) {
  const g0 = r.gradByLayer; if (g0.length < 2) return '';
  const W = 440, H = 180, lo = -6, hi = 0, bw = (W - 60) / g0.length; const sy = v => 14 + (H - 44) * (1 - (Math.log10(Math.max(v, 1e-6)) - lo) / (hi - lo));
  let g = [-6, -4, -2, 0].map(e => `<line x1="44" x2="${W - 6}" y1="${sy(10 ** e)}" y2="${sy(10 ** e)}" stroke="#1a1f40"/><text x="38" y="${sy(10 ** e) + 4}" text-anchor="end">1e${e}</text>`).join('');
  g0.forEach((v, i) => { g += `<rect x="${50 + i * bw + 6}" y="${sy(v)}" width="${bw - 12}" height="${H - 30 - sy(v)}" rx="3" fill="${C1}" opacity=".8"/><text x="${50 + i * bw + bw / 2}" y="${H - 12}" text-anchor="middle">${i === g0.length - 1 ? 'output' : 'layer ' + (i + 1)}</text>`; });
  return zone('GRADIENT SIZE PER LAYER · FIRST STEP (LOG SCALE)', `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg>`);
}
const pct = v => (v * 100).toFixed(1) + '%';
function metricsHtml(r) {
  const c = r.cfg;
  return `<table class="tbl"><tr><th>after epoch ${r.last.epoch}</th><th>train</th><th>test</th></tr><tr><td>accuracy</td><td>${pct(r.last.acc)}</td><td><b>${pct(r.last.val_acc)}</b></td></tr><tr><td>loss</td><td>${r.last.loss.toFixed(3)}</td><td><b>${r.last.val_loss.toFixed(3)}</b></td></tr></table>
  <p class="cap">${r.Xtr.length} training and ${r.Xte.length} test points · batch ${c.batch} → <b>${r.steps}</b> steps per epoch · ${esc(c.opt === 'momentum' ? 'SGD + momentum' : c.opt === 'adam' ? 'Adam' : 'SGD')}, learning rate ${c.lr}${+c.l2 ? ` · L2 ${c.l2}` : ''}${+c.dropout ? ` · dropout ${c.dropout}` : ''}</p>${r.diverged ? '<p class="cap warn">Training diverged: the loss became infinite.</p>' : ''}`;
}
function codeCard() {
  return `<div class="zone"><h4>THE SAME IN CODE</h4><div class="card cc"><div class="tabs"><button data-fw="keras" class="${S.fw === 'keras' ? 'on' : ''}">Keras</button><button data-fw="torch" class="${S.fw === 'torch' ? 'on' : ''}">PyTorch</button></div><pre id="code">${esc(NN.code(S.cfg, S.fw))}</pre></div></div>`;
}
const cell = (v, mx) => { const a = Math.min(1, Math.abs(v) / (mx || 1)); return `<td style="background:${v >= 0 ? `rgba(94,242,194,${(a * 0.8).toFixed(2)})` : `rgba(255,138,92,${(a * 0.8).toFixed(2)})`}">${+v.toFixed(2)}</td>`; };
const grid = (m, mx) => `<table class="gr">${m.map(row => `<tr>${row.map(v => cell(v, mx)).join('')}</tr>`).join('')}</table>`;
function convView(r) {
  const c = S.cfg, pad = +c.pad || 0, H = r.img.length, P = Array.from({ length: H + 2 * pad }, (_, i) => Array.from({ length: H + 2 * pad }, (_, j) => (i < pad || j < pad || i >= H + pad || j >= H + pad ? 0 : r.img[i - pad][j - pad])));
  const mx = Math.max(...r.out.flat().map(Math.abs), 1e-9);
  return `<div class="colL">${zone(`INPUT IMAGE ${H}×${H}${pad ? ` + PADDING ${pad} → ${H + 2 * pad}×${H + 2 * pad}` : ''}`, grid(P, 1), 'gc')}${zone('KERNEL 3×3', grid(r.k, Math.max(...r.k.flat().map(Math.abs))), 'gc')}</div><div class="colL">${zone(`FEATURE MAP ${r.out.length}×${r.out[0].length} · STRIDE ${c.stride}`, grid(r.out, mx), 'gc')}${zone('IN PYTORCH', `<pre>${esc(`conv = nn.Conv2d(in_channels=1, out_channels=1,\n                 kernel_size=3, stride=${c.stride}, padding=${pad})\n# output size = floor((${H} + 2*${pad} - 3) / ${c.stride}) + 1 = ${r.out.length}`)}</pre>`, 'cc')}</div>`;
}
function attnView() {
  const tok = ['the', 'cat', 'sat'], Q = [[0.2, 0.1], [1.0, 0.3], [0.9, 1.0]], Kk = [[0.1, 0.1], [1.2, 0.2], [0.8, 1.1]], V = [[1, 0], [0, 1], [1, 1]];
  const a = NN.attention(Q, Kk, V);
  const t = `<table class="gr at"><tr><th></th>${tok.map(x => `<th>${x}</th>`).join('')}</tr>${a.weights.map((row, i) => `<tr><th>${tok[i]}</th>${row.map(v => cell(v, 1)).join('')}</tr>`).join('')}</table><p class="cap">Row = the token asking (query); column = the token it attends to (key). Each row adds up to 1.</p>`;
  return `<div class="colL">${zone('ATTENTION WEIGHTS · softmax(QKᵀ / √2)', t, 'gc')}</div><div class="colL">${zone('IN PYTORCH', `<pre>${esc('import torch.nn.functional as F\n\n# q, k, v: (batch, tokens, d)\nout = F.scaled_dot_product_attention(q, k, v)\n# same as: softmax(q @ k.transpose(-2, -1) / sqrt(d)) @ v')}</pre>`, 'cc')}</div>`;
}
function renderWorld() {
  const st = step(); let h;
  if (st.view === 'attn') h = attnView();
  else if (!S.res) h = `<div class="colL">${zone('THE IDEA', `<pre>${esc('output = activation(W · input + b)\nloss = how wrong the outputs are\nW = W - learning_rate * gradient')}</pre>`, 'cc')}</div>`;
  else if (S.res.conv) h = convView(S.res);
  else { const r = S.res; h = `<div class="colL">${boundary(r)}${lossCurve(r)}</div><div class="colL">${netDiagram(r)}${zone('METRICS', metricsHtml(r), 'mt')}${gradBars(r)}</div><div class="colL">${codeCard()}</div>`; }
  $('lay').innerHTML = h;
  if (fitted) requestAnimationFrame(fit);
}

/* ---------- side panel: controls, calculator, quiz ---------- */
function ctlVal(c) { const v = S.cfg[c[0]]; if (c[2] === 'select') return ''; return String(v); }
function renderCtl() {
  const st = step(), el = $('edPanel'), ctl = st.ctl;
  if (!ctl && !st.calc) { el.hidden = true; return; }
  el.hidden = false;
  if (el.dataset.key === `${S.l}.${S.s}`) return;
  el.dataset.key = `${S.l}.${S.s}`;
  if (st.calc) {
    el.innerHTML = `<div class="bl">Your answers</div>${st.calc.map((f, i) => `<label class="cf"><span>${esc(f.label)}</span><input id="cf${i}" inputmode="decimal" autocomplete="off" value="${esc(S.calc[i] || '')}"><i id="cm${i}"></i></label>`).join('')}<div class="eb"><button class="run" id="calcBtn">Check</button></div>`;
    return;
  }
  el.innerHTML = `<div class="bl">Settings</div>` + ctl.map((c, i) => {
    const v = S.cfg[c[0]]; const lab = `<span>${esc(c[1])}</span><b id="cv${i}">${esc(ctlVal(c))}</b>`;
    if (c[2] === 'range') return `<label class="ct">${lab}<input type="range" data-ctl="${i}" min="${c[3]}" max="${c[4]}" step="${c[5]}" value="${v}"></label>`;
    if (c[2] === 'list') return `<label class="ct">${lab}<input type="range" data-ctl="${i}" min="0" max="${c[3].length - 1}" step="1" value="${Math.max(0, c[3].indexOf(+v))}"></label>`;
    return `<label class="ct sel"><span>${esc(c[1])}</span><select data-ctl="${i}">${c[3].map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  }).join('') + `<p class="cap">${S.cfg.view === 'conv' ? 'Every change recomputes the feature map and is checked.' : 'Every change retrains the network from the same starting weights and is checked.'}</p>`;
}
function renderCtlVals() { const st = step(); if (!st.ctl) return; st.ctl.forEach((c, i) => { const b = $('cv' + i); if (b) b.textContent = ctlVal(c); }); }
function renderTool() {
  const T = S.tool, el = $('toolPanel');
  if (!T) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="tp"><div class="quiz"><h3>${esc(T.q)}</h3>${T.opts.map((o, i) => `<button class="opt${T.pick === i ? (i === T.ans ? ' right' : ' wrong') : ''}" data-opt="${i}">${esc(o)}</button>`).join('')}${T.pick != null ? `<p style="font-size:14px;margin:8px 2px 0">${T.pick === T.ans ? '✓ ' + esc(T.why) : 'Not quite. Have another look and try again.'}</p>` : ''}</div></div>`;
}
function renderFb() {
  const st = step(), el = $('fbBox'); if (!el) return;
  el.className = 'fb' + (S.fb ? (S.fb.ok ? ' ok' : ' no') : '');
  el.innerHTML = S.fb ? `${S.fb.ok ? ICON.check + ' ' : ''}<span>${esc(S.fb.m)}</span>` : `<span>${st.tool ? 'Choose an answer below.' : st.calc ? 'Type your answers below and press Check.' : (S.cfg && S.cfg.view === 'conv' ? 'Change the settings below. Each change is checked.' : 'Change the settings below. Each change retrains the network and is checked.')}</span>`;
}
function render() {
  const Ls = LESSONS[S.l], st = step(), n = Ls.steps.length;
  if (!S.tool && st.tool) S.tool = Object.assign({}, st.tool);
  $('cNum').textContent = String(Ls.c + 1).padStart(2, '0'); $('cChap').textContent = CH[Ls.c]; $('cLes').textContent = Ls.t;
  renderWorld(); renderTool(); renderCtl();
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const goal = st.goal ? `<div class="goal">${esc(st.goal)}</div><div class="fb" id="fbBox"></div><div class="mini"><button id="hintBtn">Show a hint</button>${st.sol || st.calc ? '<button id="ansBtn">Show the answer</button>' : ''}</div><div class="fb" id="hintOut" hidden></div>` : (st.ctl ? '<div class="fb"><span>Try the setting in the side panel and watch the canvas.</span></div>' : '');
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${st.k === 'try' ? 'Try it' : st.k === 'change' ? 'gotcha' : st.k}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;
  renderFb();
  $('srcs').innerHTML = 'Sources: ' + Ls.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ') + '<br>The lab trains a small neural network written from scratch in your browser. Keras and PyTorch give slightly different numbers, but the ideas and the code shown are the same.';
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => { const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci); return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` + ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join(''); }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';
}
function checkCalc() {
  const st = step(); let all = true;
  st.calc.forEach((f, i) => { const v = parseFloat(String(S.calc[i] || '').replace(',', '.')); const ok = Number.isFinite(v) && Math.abs(v - f.ans) <= f.tol; all = all && ok; $('cm' + i).textContent = ok ? '✓' : '✗'; $('cm' + i).className = ok ? 'y' : 'n'; });
  const was = S.fb && S.fb.ok;
  S.fb = all ? { ok: true, m: 'All correct.' } : { ok: false, m: 'Some answers are off. Check the ✗ ones.' };
  if (all && !was) solved(); if (!all) GAME.error();
  renderFb();
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const st = step();
  if (b.id === 'nextBtn') return next();
  if (b.id === 'backBtn') return back();
  if (b.id === 'calcBtn') return checkCalc();
  if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + st.hint; return; }
  if (b.id === 'ansBtn') {
    GAME.hinted(S.l, S.s); const h = $('hintOut');
    if (st.calc) { st.calc.forEach((f, i) => { S.calc[i] = String(f.ans); }); $('edPanel').dataset.key = ''; renderCtl(); checkCalc(); h.hidden = false; h.textContent = 'Answer: the correct values are filled in.'; return; }
    Object.assign(S.cfg, st.sol); $('edPanel').dataset.key = ''; renderCtl(); rerun();
    h.hidden = false; h.textContent = 'Answer: ' + Object.entries(st.sol).map(([p, v]) => `${p} = ${v}`).join(', ') + '. The settings are now changed.';
    return;
  }
  if (b.dataset.fw) { S.fw = b.dataset.fw; renderWorld(); return; }
  if (b.dataset.opt != null) { const T = S.tool; T.pick = +b.dataset.opt; if (T.pick === T.ans) { S.fb = { ok: true, m: 'Correct.' }; solved(); } else GAME.error(); renderTool(); renderFb(); return; }
  if (b.dataset.i != null && b.closest('#stepList')) return go(S.l, +b.dataset.i);
  if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
const onCtl = t => {
  const c = step().ctl[+t.dataset.ctl];
  S.cfg[c[0]] = c[2] === 'select' ? t.value : c[2] === 'list' ? c[3][+t.value] : +t.value;
  if (c[2] === 'select' || S.cfg.view === 'conv') rerun(); else later();
};
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.ctl != null) return onCtl(t);
  if (/^cf\d+$/.test(t.id)) S.calc[+t.id.slice(2)] = t.value;
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && /^cf\d+$/.test(e.target.id || '')) { e.preventDefault(); checkCalc(); } });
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
stage.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; const sc = e.target.closest('pre'); if (sc && !e.ctrlKey && sc.scrollHeight > sc.clientHeight) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui') && !e.target.closest('button,input,textarea,pre')) fit(); });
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
GAME.init({ key: 'ld-game', title: 'Learn Deep Learning', tagline: `Your quest through deep learning: ${LESSONS.length} levels in ${CH.length} worlds, from a single neuron to hidden layers, activation functions, loss, gradient descent and backpropagation, Adam, dropout and L2, vanishing gradients, softmax, convolutions, LSTMs, embeddings and attention. Train real neural networks live in your browser and see the matching Keras and PyTorch code. Earn XP for every step, and badges as you clear each world.`, chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
fromHash();
}
