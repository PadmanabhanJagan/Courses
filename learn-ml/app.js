/* Learn Machine Learning: page logic */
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
const ALPHAS = [0, 1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 0.1, 1, 10];
const S = { l: 0, s: 0, cfg: null, res: null, fb: null, calc: {}, calcOk: null, done: new Set(store.get('lm-done', [])) };
const step = () => LESSONS[S.l].steps[S.s];
const getP = (o, p) => p.split('.').reduce((t, k) => (t == null ? t : t[k]), o);
const setP = (o, p, v) => { const k = p.split('.'); let t = o; k.slice(0, -1).forEach(x => { t = t[x] = t[x] || {}; }); t[k[k.length - 1]] = v; };
/* steps without their own setup show the nearest one in the same lesson */
function cfgFor(l, s) {
  const st = LESSONS[l].steps;
  for (let i = s; i >= 0; i--) if (st[i].cfg) return st[i].cfg;
  for (let i = s + 1; i < st.length; i++) if (st[i].cfg) return st[i].cfg;
  return null;
}
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('lm-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() { $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0); try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ } }
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => fit()); } }

function go(l, s) {
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s; S.fb = null; S.calc = {}; S.calcOk = null; S.tool = null;
  const st = step(), c = cfgFor(l, s);
  S.cfg = c ? structuredClone(c) : null;
  S.res = S.cfg ? ML.run(S.cfg) : null;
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
  S.res = ML.run(S.cfg);
  const st = step();
  if (st.chk) { const m = st.chk(S.res, S.cfg); const was = S.fb && S.fb.ok; S.fb = m ? { ok: false, m } : { ok: true, m: 'Goal reached. Well done!' }; if (!m && !was) solved(); }
  renderWorld(); renderFb(); renderCtlVals();
}

/* ---------- plotting ---------- */
const C0 = '#ffb45c', C1 = '#5ef2c2', CR = '#9db8ff', CT = '#ffd166', PAL = ['#5ef2c2', '#ffb45c', '#9db8ff', '#ff8ad8', '#ffd166', '#a6f59f', '#ff7a7a', '#c8c2ff'];
function ticks(a, b, n = 5) { const r = b - a || 1, m = 10 ** Math.floor(Math.log10(r / n)), st = [1, 2, 5, 10].map(k => k * m).find(k => r / k <= n) || 10 * m; const t = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) t.push(+v.toPrecision(10)); return t; }
const fmtT = v => Math.abs(v) >= 10000 ? (v / 1000) + 'k' : String(v);
function frame(xs, ys, W, H, xl, yl) {
  const pad = (a, b) => { const d = (b - a) * 0.06 || 1; return [a - d, b + d]; };
  const [x0, x1] = pad(Math.min(...xs), Math.max(...xs)), [y0, y1] = pad(Math.min(...ys), Math.max(...ys));
  const L = 58, R = 12, T = 12, B = 42; const pw = W - L - R, ph = H - T - B;
  const sx = v => L + (v - x0) / (x1 - x0) * pw, sy = v => T + ph - (v - y0) / (y1 - y0) * ph;
  let g = `<rect x="${L}" y="${T}" width="${pw}" height="${ph}" fill="#0b0e20" stroke="#2c3263"/>`;
  ticks(x0, x1).forEach(v => { g += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${T}" y2="${T + ph}" stroke="#1a1f40"/><text x="${sx(v)}" y="${T + ph + 15}" text-anchor="middle">${fmtT(v)}</text>`; });
  ticks(y0, y1).forEach(v => { g += `<line x1="${L}" x2="${L + pw}" y1="${sy(v)}" y2="${sy(v)}" stroke="#1a1f40"/><text x="${L - 6}" y="${sy(v) + 4}" text-anchor="end">${fmtT(v)}</text>`; });
  g += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" class="ax">${esc(xl)}</text><text transform="translate(14 ${T + ph / 2}) rotate(-90)" text-anchor="middle" class="ax">${esc(yl)}</text>`;
  return { sx, sy, x0, x1, y0, y1, L, T, pw, ph, g };
}
const dot = (x, y, col, test) => test ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#0b0e20" stroke="${col}" stroke-width="2.2"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${col}" stroke="#0b0e20" stroke-width="1"/>`;
function plot(r) {
  const D = r.D, W = 560, H = 420, M = r.M, X = D.X, isTest = new Set(r.sp.test);
  if (M.kind === 'reg') {
    const f = frame(X.map(x => x[0]), D.y, W, H, D.names[0], D.target); let g = f.g + `<defs><clipPath id="clp"><rect x="${f.L}" y="${f.T}" width="${f.pw}" height="${f.ph}"/></clipPath></defs>`;
    if (D.key === 'houses') X.forEach((x, i) => { g += `<line x1="${f.sx(x[0])}" x2="${f.sx(x[0])}" y1="${f.sy(D.y[i])}" y2="${f.sy(r.pred(x))}" stroke="#ff7a7a" stroke-width="1.6" opacity=".75"/>`; });
    const pts = []; for (let i = 0; i <= 160; i++) { const v = f.x0 + (f.x1 - f.x0) * i / 160; pts.push(`${f.sx(v).toFixed(1)},${f.sy(r.pred([v])).toFixed(1)}`); }
    g += `<polyline clip-path="url(#clp)" points="${pts.join(' ')}" fill="none" stroke="${C1}" stroke-width="3"/>`;
    X.forEach((x, i) => { g += dot(f.sx(x[0]), f.sy(D.y[i]), isTest.has(i) ? CT : CR, isTest.has(i)); });
    return { svg: g, legend: [[CR, 'training data', 0], ...(r.sp.test.length ? [[CT, 'test data (held out)', 1]] : []), [C1, 'model prediction', 2], ...(D.key === 'houses' ? [['#ff7a7a', 'error (residual)', 2]] : [])] };
  }
  const f = frame(X.map(x => x[0]), X.map(x => x[1]), W, H, D.names[0], D.names[1]); let g = f.g;
  if (M.kind === 'unsup') {
    const lab = r.model.labels, k = r.model.centers.length; X.forEach((x, i) => { g += dot(f.sx(x[0]), f.sy(x[1]), k === 1 ? CR : PAL[lab[i] % 8], false); });
    r.model.centers.forEach((c, j) => { const x = f.sx(c[0]), y = f.sy(c[1]); g += `<path d="M${x - 8} ${y - 8}L${x + 8} ${y + 8}M${x + 8} ${y - 8}L${x - 8} ${y + 8}" stroke="#0b0e20" stroke-width="6"/><path d="M${x - 8} ${y - 8}L${x + 8} ${y + 8}M${x + 8} ${y - 8}L${x - 8} ${y + 8}" stroke="#fff" stroke-width="3"/>`; });
    return { svg: g, legend: [[PAL[0], 'points, coloured by cluster', 0], ['#fff', '× cluster centre', 3]] };
  }
  const nx = 56, ny = 42, cw = f.pw / nx, ch = f.ph / ny, th = r.cfg.params && r.cfg.params.threshold != null ? +r.cfg.params.threshold : 0.5;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const v = [f.x0 + (i + 0.5) / nx * (f.x1 - f.x0), f.y1 - (j + 0.5) / ny * (f.y1 - f.y0)];
    const c = r.pred(v), p = r.proba ? r.proba(v) : c; const op = 0.1 + 0.32 * Math.min(1, Math.abs(p - th) / Math.max(th, 1 - th));
    g += `<rect x="${(f.L + i * cw).toFixed(1)}" y="${(f.T + j * ch).toFixed(1)}" width="${(cw + 0.6).toFixed(1)}" height="${(ch + 0.6).toFixed(1)}" fill="${c ? C1 : C0}" opacity="${op.toFixed(2)}"/>`;
  }
  X.forEach((x, i) => { if (!isTest.has(i)) g += dot(f.sx(x[0]), f.sy(x[1]), D.y[i] ? C1 : C0, false); });
  X.forEach((x, i) => { if (isTest.has(i)) g += dot(f.sx(x[0]), f.sy(x[1]), D.y[i] ? C1 : C0, true); });
  return { svg: g, legend: [[C0, D.classes[0], 0], [C1, D.classes[1], 0], ['#fff', 'hollow = test data', 1], ['#888', 'shading = model\'s prediction', 2]] };
}
const legendHtml = L => `<div class="plg">${L.map(([c, t, k]) => `<span><i class="k${k}" style="--c:${c}"></i>${esc(t)}</span>`).join('')}</div>`;
function elbow(cfg) {
  const ks = [1, 2, 3, 4, 5, 6, 7, 8], v = ks.map(k => ML.run(Object.assign({}, cfg, { params: Object.assign({}, cfg.params, { n_clusters: k }) })).model.inertia);
  const W = 360, H = 200, f = frame(ks, [0, ...v], W, H, 'n_clusters (k)', 'inertia'); const cur = +cfg.params.n_clusters;
  let g = f.g + `<polyline points="${ks.map((k, i) => `${f.sx(k)},${f.sy(v[i])}`).join(' ')}" fill="none" stroke="${C1}" stroke-width="2.5"/>`;
  ks.forEach((k, i) => { g += `<circle cx="${f.sx(k)}" cy="${f.sy(v[i])}" r="${k === cur ? 7 : 4}" fill="${k === cur ? CT : C1}" stroke="#0b0e20"/>`; });
  return `<div class="zone"><h4>ELBOW CHART · INERTIA FOR EACH K</h4><div class="card pc"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg></div></div>`;
}
function cvBars(cv) {
  const W = 360, H = 190, n = cv.scores.length, L = 40, B = 30, T = 14, bw = (W - L - 10) / n;
  const sy = v => T + (H - T - B) * (1 - v);
  let g = [0, 0.25, 0.5, 0.75, 1].map(v => `<line x1="${L}" x2="${W - 6}" y1="${sy(v)}" y2="${sy(v)}" stroke="#1a1f40"/><text x="${L - 6}" y="${sy(v) + 4}" text-anchor="end">${v}</text>`).join('');
  cv.scores.forEach((s, i) => { g += `<rect x="${L + i * bw + 4}" y="${sy(s)}" width="${bw - 8}" height="${sy(0) - sy(s)}" rx="3" fill="${C1}" opacity=".8"/><text x="${L + i * bw + bw / 2}" y="${H - 12}" text-anchor="middle">fold ${i + 1}</text>`; });
  g += `<line x1="${L}" x2="${W - 6}" y1="${sy(cv.mean)}" y2="${sy(cv.mean)}" stroke="${CT}" stroke-width="2" stroke-dasharray="6 4"/>`;
  return `<div class="zone"><h4>CROSS-VALIDATION · ${n} FOLDS</h4><div class="card pc"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg><div class="cvm">mean accuracy <b>${(cv.mean * 100).toFixed(1)}%</b> <span>(dashed line)</span></div></div></div>`;
}
/* PCA on the houses' size and price, standardised: eigenvectors of the 2×2 covariance matrix */
function pcaView() {
  const D = ML.data('houses'), raw = D.X.map((x, i) => [x[0], D.y[i]]), sc = ML.scaler(raw), Z = raw.map(sc.t), n = Z.length;
  const a = Z.reduce((s, z) => s + z[0] * z[0], 0) / n, b = Z.reduce((s, z) => s + z[0] * z[1], 0) / n, c = Z.reduce((s, z) => s + z[1] * z[1], 0) / n;
  const tr = a + c, dt = a * c - b * b, l1 = tr / 2 + Math.sqrt(tr * tr / 4 - dt), l2 = tr / 2 - Math.sqrt(tr * tr / 4 - dt);
  const v1 = [b, l1 - a], n1 = Math.hypot(...v1), e1 = [v1[0] / n1, v1[1] / n1], e2 = [-e1[1], e1[0]];
  const W = 460, H = 420, f = frame([-3, 3], [-3, 3], W, H, 'size (standardised)', 'price (standardised)'); let g = f.g;
  Z.forEach(z => { g += dot(f.sx(z[0]), f.sy(z[1]), CR, false); });
  const arrow = (e, l, col, t) => { const x2 = f.sx(e[0] * 2.2 * Math.sqrt(l)), y2 = f.sy(e[1] * 2.2 * Math.sqrt(l)); return `<line x1="${f.sx(0)}" y1="${f.sy(0)}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="4" marker-end="url(#ah${t})"/><text x="${x2 + 8}" y="${y2 - 6}" fill="${col}" class="lb">PC${t}</text>`; };
  g = `<defs>${[[1, CT], [2, '#ff8ad8']].map(([t, col]) => `<marker id="ah${t}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker>`).join('')}</defs>` + g + arrow(e1, l1, CT, 1) + arrow(e2, l2, '#ff8ad8', 2);
  const r1 = l1 / (l1 + l2);
  return `<div class="colL"><div class="zone"><h4>PCA ON TWO FEATURES</h4><div class="card pc"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg></div></div></div><div class="colL"><div class="zone"><h4>EXPLAINED VARIANCE RATIO</h4><div class="card mt"><table class="tbl"><tr><th>component</th><th>share of variance</th></tr><tr><td>PC1</td><td><b>${(r1 * 100).toFixed(1)}%</b></td></tr><tr><td>PC2</td><td>${((1 - r1) * 100).toFixed(1)}%</td></tr></table><p class="cap">Keeping only PC1 turns 2 features into 1 while keeping ${(r1 * 100).toFixed(0)}% of the variance.</p></div></div>
  <div class="zone"><h4>SCIKIT-LEARN</h4><div class="card cc"><pre>${esc('from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.decomposition import PCA\n\npca = make_pipeline(StandardScaler(), PCA(n_components=1))\nX_1d = pca.fit_transform(X)\nprint(pca[-1].explained_variance_ratio_)')}</pre></div></div></div>`;
}
const pct = v => (v * 100).toFixed(1) + '%', num = v => Math.abs(v) >= 100 ? v.toFixed(1) : v.toFixed(3);
function metricsHtml(r) {
  const M = r.M;
  if (M.kind === 'unsup') { const k = r.model.centers.length, sizes = Array.from({ length: k }, (_, j) => r.model.labels.filter(v => v === j).length); return `<table class="tbl"><tr><th>metric</th><th>value</th></tr><tr><td>n_clusters</td><td>${k}</td></tr><tr><td>inertia</td><td><b>${r.model.inertia.toFixed(1)}</b></td></tr><tr><td>cluster sizes</td><td>${sizes.join(', ')}</td></tr></table>`; }
  if (M.kind === 'reg') {
    const cols = r.test ? [['train', r.train], ['test', r.test]] : [['all data', r.train]];
    let h = `<table class="tbl"><tr><th>metric</th>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr>${[['MSE', 'mse'], ['RMSE', 'rmse'], ['MAE', 'mae'], ['R²', 'r2']].map(([t, k]) => `<tr><td>${t}</td>${cols.map(c => `<td>${k === 'mse' ? `<b>${num(c[1][k])}</b>` : num(c[1][k])}</td>`).join('')}</tr>`).join('')}</table>`;
    if (r.model.coef && r.model.coef.length === 1) h += `<p class="cap">Learned line: ${esc(r.D.target.split(' ')[0])} = <b>${r.model.coef[0].toFixed(3)}</b> × ${esc(r.D.names[0].split(' ')[0])} + <b>${r.model.intercept.toFixed(2)}</b></p>`;
    return h;
  }
  const te = r.test, tr = r.train;
  let h = `<table class="tbl"><tr><th>metric</th><th>train</th><th>test</th></tr><tr><td>accuracy</td><td>${pct(tr.acc)}</td><td><b>${pct(te.acc)}</b></td></tr><tr><td>precision</td><td>${pct(tr.precision)}</td><td>${pct(te.precision)}</td></tr><tr><td>recall</td><td>${pct(tr.recall)}</td><td>${pct(te.recall)}</td></tr><tr><td>F1</td><td>${pct(tr.f1)}</td><td>${pct(te.f1)}</td></tr></table>`;
  h += `<div class="cmw"><div class="cmt">Confusion matrix · test set (${r.yte.length} rows)</div><table class="cm"><tr><td></td><th>predicted ${esc(r.D.classes[0])}</th><th>predicted ${esc(r.D.classes[1])}</th></tr><tr><th>actual ${esc(r.D.classes[0])}</th><td class="g">TN <b>${te.tn}</b></td><td class="b">FP <b>${te.fp}</b></td></tr><tr><th>actual ${esc(r.D.classes[1])}</th><td class="b">FN <b>${te.fn}</b></td><td class="g">TP <b>${te.tp}</b></td></tr></table></div>`;
  if (r.model.depth != null) h += `<p class="cap">Tree depth <b>${r.model.depth}</b> · <b>${r.model.leaves}</b> leaves</p>`;
  return h;
}
function dataHtml(r) {
  const D = r.D, te = new Set(r.sp.test), rows = D.X.slice(0, 6);
  const head = [...D.names, D.kind === 'unsup' ? '' : D.target || 'label', D.kind === 'unsup' ? '' : 'set'].filter(Boolean);
  return `<table class="tbl"><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map((x, i) => `<tr>${x.map(v => `<td>${v}</td>`).join('')}${D.kind === 'unsup' ? '' : `<td>${D.classes ? esc(D.classes[D.y[i]]) : D.y[i]}</td><td class="${te.has(i) ? 'te' : 'tr'}">${r.cfg.noSplit ? 'all' : te.has(i) ? 'test' : 'train'}</td>`}</tr>`).join('')}</table><p class="cap">${D.X.length} rows in total · ${D.kind === 'unsup' ? 'no labels' : `X has ${D.names.length} feature${D.names.length > 1 ? 's' : ''}, y is the ${D.kind === 'reg' ? 'number to predict' : 'class'}`}</p>`;
}
function renderWorld() {
  const st = step(); let h;
  if (st.view === 'pca') h = pcaView();
  else if (!S.res) h = `<div class="colL"><div class="zone"><h4>THE SCIKIT-LEARN PATTERN</h4><div class="card cc"><pre>${esc('model = SomeModel(**settings)\nmodel.fit(X_train, y_train)\ny_pred = model.predict(X_test)')}</pre></div></div></div>`;
  else {
    const r = S.res, p = plot(r);
    h = `<div class="colL"><div class="zone"><h4>${esc(r.M.name.toUpperCase())} · ${esc(r.D.key.toUpperCase())} DATA</h4><div class="card pc"><svg viewBox="0 0 560 420" width="560" height="420" id="plotSvg">${p.svg}</svg>${legendHtml(p.legend)}</div></div>${r.M.kind === 'unsup' ? elbow(S.cfg) : ''}${r.cv ? cvBars(r.cv) : ''}</div>
    <div class="colL"><div class="zone"><h4>METRICS</h4><div class="card mt" id="metrics">${metricsHtml(r)}</div></div><div class="zone"><h4>DATA · FIRST 6 ROWS</h4><div class="card mt">${dataHtml(r)}</div></div><div class="zone"><h4>THE SAME IN SCIKIT-LEARN</h4><div class="card cc"><pre id="code">${esc(ML.code(S.cfg))}</pre></div></div></div>`;
  }
  $('lay').innerHTML = h;
  if (fitted) requestAnimationFrame(fit);
}

/* ---------- side panel: controls, calculator, quiz ---------- */
function ctlVal(c) { const v = getP(S.cfg, c[0]); if (c[2] === 'log') return v ? String(v) : '0 (off)'; if (c[2] === 'check') return v ? 'on' : 'off'; if (c[2] === 'select') return ''; return c[0] === 'params.max_depth' && +v >= 99 ? 'None' : String(v); }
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
    const v = getP(S.cfg, c[0]); const lab = `<span>${esc(c[1])}</span><b id="cv${i}">${esc(ctlVal(c))}</b>`;
    if (c[2] === 'range') return `<label class="ct">${lab}<input type="range" data-ctl="${i}" min="${c[3]}" max="${c[4]}" step="${c[5]}" value="${Math.min(+v, c[4])}"></label>`;
    if (c[2] === 'log') return `<label class="ct">${lab}<input type="range" data-ctl="${i}" min="0" max="${ALPHAS.length - 1}" step="1" value="${Math.max(0, ALPHAS.indexOf(+v || 0))}"></label>`;
    if (c[2] === 'check') return `<label class="ck"><input type="checkbox" data-ctl="${i}" ${v ? 'checked' : ''}><span>${esc(c[1])}</span></label>`;
    return `<label class="ct sel"><span>${esc(c[1])}</span><select data-ctl="${i}">${c[3].map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  }).join('') + `<p class="cap">Every change retrains the model and is checked.</p>`;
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
  el.innerHTML = S.fb ? `${S.fb.ok ? ICON.check + ' ' : ''}<span>${esc(S.fb.m)}</span>` : `<span>${st.tool ? 'Choose an answer below.' : st.calc ? 'Type your answers below and press Check.' : 'Change the settings below. Each change retrains the model and is checked.'}</span>`;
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
  $('srcs').innerHTML = 'Sources: ' + Ls.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ') + '<br>The lab runs small from-scratch versions of these algorithms in your browser. Numbers can differ slightly from scikit-learn\'s, but the ideas and the code shown are the same.';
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
    Object.entries(st.sol).forEach(([p, v]) => setP(S.cfg, p, v)); $('edPanel').dataset.key = ''; renderCtl(); rerun();
    h.hidden = false; h.textContent = 'Answer: ' + Object.entries(st.sol).map(([p, v]) => `${p.replace('params.', '')} = ${v}`).join(', ') + '. The settings are now changed.';
    return;
  }
  if (b.dataset.opt != null) { const T = S.tool; T.pick = +b.dataset.opt; if (T.pick === T.ans) { S.fb = { ok: true, m: 'Correct.' }; solved(); } else GAME.error(); renderTool(); renderFb(); return; }
  if (b.dataset.i != null && b.closest('#stepList')) return go(S.l, +b.dataset.i);
  if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
const onCtl = t => {
  const c = step().ctl[+t.dataset.ctl];
  const v = c[2] === 'check' ? t.checked : c[2] === 'select' ? t.value : c[2] === 'log' ? ALPHAS[+t.value] : +t.value;
  setP(S.cfg, c[0], v); rerun();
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
GAME.init({ key: 'lm-game', title: 'Learn Machine Learning', tagline: `Your quest through machine learning: ${LESSONS.length} levels in ${CH.length} worlds, from features and labels to linear and logistic regression, train/test splits, overfitting and regularization, precision and recall, k-NN, decision trees, random forests, k-means, PCA, cross-validation and pipelines. Every model trains live in your browser, with the matching scikit-learn code. Earn XP for every step, and badges as you clear each world.`, chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
fromHash();
}
