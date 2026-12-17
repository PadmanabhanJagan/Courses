/* Learn Machine Learning: small from-scratch versions of the algorithms in scikit-learn, with seeded datasets, so every
   result is repeatable. Shared by the page and the tests. The page shows the equivalent scikit-learn code for each setup. */
(function (root) {
  const rng = seed => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const gauss = r => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;

  /* ---------- datasets: X is an array of feature rows, y the targets ---------- */
  const DATA = {
    houses: { kind: 'reg', names: ['size (m²)'], target: 'price (k$)', make() { const r = rng(11); const X = [], y = []; for (let i = 0; i < 50; i++) { const x = 40 + r() * 160; X.push([round(x, 1)]); y.push(round(1.2 * x + 30 + gauss(r) * 15, 1)); } return { X, y }; } },
    curve: { kind: 'reg', names: ['x'], target: 'y', make() { const r = rng(5); const X = [], y = []; for (let i = 0; i < 24; i++) { const x = r(); X.push([round(x, 4)]); y.push(round(Math.sin(2 * Math.PI * x) + gauss(r) * 0.3, 4)); } return { X, y }; } },
    students: { kind: 'clf', names: ['hours studied', 'hours slept'], classes: ['fail', 'pass'], make() { const r = rng(21); const X = [], y = []; for (let i = 0; i < 80; i++) { const a = r() * 10, b = 3 + r() * 7; X.push([round(a, 2), round(b, 2)]); y.push(0.8 * a + 0.5 * b + gauss(r) * 0.9 > 7.5 ? 1 : 0); } return { X, y }; } },
    moons: { kind: 'clf', names: ['x₁', 'x₂'], classes: ['class 0', 'class 1'], make() { const r = rng(3); const X = [], y = []; for (let i = 0; i < 160; i++) { const c = i % 2, t = r() * Math.PI; const x = c ? 1 - Math.cos(t) : Math.cos(t), z = c ? 0.5 - Math.sin(t) : Math.sin(t); X.push([round(x + gauss(r) * 0.2, 3), round(z + gauss(r) * 0.2, 3)]); y.push(c); } return { X, y }; } },
    clusters: { kind: 'unsup', names: ['x₁', 'x₂'], make() { const r = rng(8); const C = [[2, 2], [7, 3], [4.5, 7.5]]; const X = [], y = []; for (let i = 0; i < 90; i++) { const c = C[i % 3]; X.push([round(c[0] + gauss(r) * 0.9, 3), round(c[1] + gauss(r) * 0.9, 3)]); y.push(i % 3); } return { X, y }; } },
    fraud: { kind: 'clf', names: ['amount ($)', 'hour of day'], classes: ['normal', 'fraud'], make() { const r = rng(17); const X = [], y = []; for (let i = 0; i < 200; i++) { const f = i % 20 === 0 ? 1 : 0; const amt = f ? 180 + r() * 420 : Math.abs(50 + gauss(r) * 60) + (r() < 0.12 ? 80 + r() * 300 : 0), hr = f ? r() * 24 : 6 + r() * 18; X.push([round(amt, 0), round(hr, 1)]); y.push(f); } return { X, y }; } },
    customers: { kind: 'clf', names: ['age (years)', 'income ($)'], classes: ['no', 'buys'], make() { const r = rng(31); const X = [], y = []; for (let i = 0; i < 120; i++) { const a = 18 + r() * 52, inc = 20000 + r() * 100000; X.push([round(a, 0), round(inc, -2)]); y.push((a - 18) / 52 + (inc - 20000) / 100000 + gauss(r) * 0.08 > 1 ? 1 : 0); } return { X, y }; } }
  };
  const cache = {}; const data = k => cache[k] || (cache[k] = Object.assign({ key: k }, DATA[k], DATA[k].make()));

  /* ---------- splitting and scaling ---------- */
  function split(n, test, seed) { const idx = [...Array(n).keys()]; const r = rng(seed + 1); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const nt = Math.max(1, Math.ceil(n * test)); return { test: idx.slice(0, nt), train: idx.slice(nt) }; }
  function scaler(X) { const d = X[0].length; const mu = [], sd = []; for (let j = 0; j < d; j++) { const c = X.map(r => r[j]); const m = c.reduce((a, b) => a + b, 0) / c.length; mu.push(m); sd.push(Math.sqrt(c.reduce((a, b) => a + (b - m) ** 2, 0) / c.length) || 1); } return { mu, sd, t: row => row.map((v, j) => (v - mu[j]) / sd[j]) }; }

  /* ---------- linear algebra for least squares ---------- */
  function solve(A, b) { const n = b.length; const M = A.map((r, i) => [...r, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; if (Math.abs(M[c][c]) < 1e-12) M[c][c] = 1e-12; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } } return M.map((r, i) => r[n] / r[i]); }
  /* ridge regression on the given feature rows; the intercept isn't penalised (like scikit-learn) */
  function ridge(F, y, alpha) { const n = F.length, d = F[0].length; const mx = Array.from({ length: d }, (_, j) => F.reduce((a, r) => a + r[j], 0) / n), my = y.reduce((a, b) => a + b, 0) / n; const Fc = F.map(r => r.map((v, j) => v - mx[j])), yc = y.map(v => v - my); const A = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => Fc.reduce((a, r) => a + r[i] * r[j], 0) + (i === j ? alpha : 0))); const b = Array.from({ length: d }, (_, i) => Fc.reduce((a, r, k) => a + r[i] * yc[k], 0)); const w = solve(A, b); return { w, b: my - w.reduce((a, v, j) => a + v * mx[j], 0) }; }
  const poly = (x, deg) => Array.from({ length: deg }, (_, i) => x ** (i + 1));

  /* ---------- models: fit(Xtrain, ytrain, params) returns { predict(row), proba?(row) } ---------- */
  const sig = z => 1 / (1 + Math.exp(-z));
  const MODELS = {
    manual: { kind: 'reg', name: 'Your line', fit: (X, y, p) => ({ predict: r => +p.w * r[0] + +p.b, coef: [+p.w], intercept: +p.b }) },
    linreg: { kind: 'reg', name: 'LinearRegression', fit(X, y, p) { const deg = +p.degree || 1, a = +p.alpha || 0; const m = ridge(X.map(r => (X[0].length === 1 ? poly(r[0], deg) : r)), y, a); return { predict: r => m.b + (X[0].length === 1 ? poly(r[0], deg) : r).reduce((s, v, j) => s + v * m.w[j], 0), coef: m.w, intercept: m.b }; } },
    logreg: {
      kind: 'clf', name: 'LogisticRegression', fit(X, y, p) {
        const al = p.alpha == null ? 1 : +p.alpha, d = X[0].length; let w = new Array(d).fill(0), b = 0; const n = X.length;
        for (let it = 0; it < 600; it++) { const gw = new Array(d).fill(0); let gb = 0; X.forEach((r, i) => { const e = sig(b + r.reduce((s, v, j) => s + v * w[j], 0)) - y[i]; r.forEach((v, j) => { gw[j] += e * v; }); gb += e; }); w = w.map((v, j) => v - 0.5 * (gw[j] / n + al * v / n)); b -= 0.5 * gb / n; }
        const pr = r => sig(b + r.reduce((s, v, j) => s + v * w[j], 0)); const th = p.threshold == null ? 0.5 : +p.threshold;
        return { proba: pr, predict: r => (pr(r) >= th ? 1 : 0), coef: w, intercept: b };
      }
    },
    knn: { kind: 'clf', name: 'KNeighborsClassifier', fit(X, y, p) { const k = Math.max(1, +p.k || 5); const vote = r => { const ds = X.map((x, i) => [x.reduce((s, v, j) => s + (v - r[j]) ** 2, 0), y[i]]).sort((a, b) => a[0] - b[0]).slice(0, k); const ones = ds.filter(d => d[1] === 1).length; return ones / ds.length; }; return { proba: vote, predict: r => (vote(r) > 0.5 ? 1 : vote(r) < 0.5 ? 0 : 0) }; } },
    tree: { kind: 'clf', name: 'DecisionTreeClassifier', fit(X, y, p) { const t = growTree(X, y, +p.max_depth || 99, rng(7), 0); return { predict: r => leaf(t, r) > 0.5 ? 1 : 0, proba: r => leaf(t, r), tree: t, depth: depthOf(t), leaves: leavesOf(t) }; } },
    forest: { kind: 'clf', name: 'RandomForestClassifier', fit(X, y, p) { const n = +p.n_estimators || 10, r = rng(42); const trees = []; for (let i = 0; i < n; i++) { const idx = X.map(() => Math.floor(r() * X.length)); trees.push(growTree(idx.map(j => X[j]), idx.map(j => y[j]), +p.max_depth || 99, r, 1)); } const pr = row => trees.reduce((s, t) => s + (leaf(t, row) > 0.5 ? 1 : 0), 0) / trees.length; return { proba: pr, predict: row => (pr(row) > 0.5 ? 1 : 0) }; } },
    kmeans: {
      kind: 'unsup', name: 'KMeans', fit(X, y, p) {
        const k = Math.max(1, +p.n_clusters || 3), r = rng(+p.seed || 1); const d2 = (a, b) => a.reduce((s, v, j) => s + (v - b[j]) ** 2, 0);
        const C = [X[Math.floor(r() * X.length)].slice()]; while (C.length < k) { const ds = X.map(x => Math.min(...C.map(c => d2(x, c)))); let u = r() * ds.reduce((a, b) => a + b, 0), i = 0; while ((u -= ds[i]) > 0 && i < X.length - 1) i++; C.push(X[i].slice()); }
        let lab = []; for (let it = 0; it < 50; it++) { lab = X.map(x => { let b = 0; C.forEach((c, j) => { if (d2(x, c) < d2(x, C[b])) b = j; }); return b; }); C.forEach((c, j) => { const m = X.filter((x, i) => lab[i] === j); if (m.length) C[j] = c.map((v, q) => m.reduce((s, x) => s + x[q], 0) / m.length); }); }
        return { centers: C, labels: lab, inertia: X.reduce((s, x, i) => s + d2(x, C[lab[i]]), 0), predict: x => { let b = 0; C.forEach((c, j) => { if (d2(x, c) < d2(x, C[b])) b = j; }); return b; } };
      }
    }
  };
  /* CART with gini impurity; mf = 1 means "consider one random feature per split" (random forest) */
  const gini = ys => { if (!ys.length) return 0; const p = ys.filter(v => v === 1).length / ys.length; return 1 - p * p - (1 - p) * (1 - p); };
  function growTree(X, y, maxD, r, mf, d = 0) {
    const p1 = y.filter(v => v === 1).length / (y.length || 1);
    if (d >= maxD || y.length < 2 || p1 === 0 || p1 === 1) return { leaf: p1, n: y.length };
    let best = null; const feats = mf ? [Math.floor(r() * X[0].length)] : [...X[0].keys()];
    for (const f of feats) { const vs = [...new Set(X.map(x => x[f]))].sort((a, b) => a - b); for (let i = 0; i + 1 < vs.length; i++) { const t = (vs[i] + vs[i + 1]) / 2; const L = [], R = []; X.forEach((x, k) => (x[f] <= t ? L : R).push(y[k])); const g = (L.length * gini(L) + R.length * gini(R)) / y.length; if (!best || g < best.g - 1e-12) best = { f, t, g }; } }
    if (!best || best.g >= gini(y) - 1e-12) return { leaf: p1, n: y.length };
    const li = [], ri = []; X.forEach((x, k) => (x[best.f] <= best.t ? li : ri).push(k));
    return { f: best.f, t: best.t, l: growTree(li.map(k => X[k]), li.map(k => y[k]), maxD, r, mf, d + 1), r: growTree(ri.map(k => X[k]), ri.map(k => y[k]), maxD, r, mf, d + 1) };
  }
  const leaf = (t, x) => (t.leaf != null ? t.leaf : leaf(x[t.f] <= t.t ? t.l : t.r, x));
  const depthOf = t => (t.leaf != null ? 0 : 1 + Math.max(depthOf(t.l), depthOf(t.r)));
  const leavesOf = t => (t.leaf != null ? 1 : leavesOf(t.l) + leavesOf(t.r));

  /* ---------- metrics ---------- */
  const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  function regMetrics(y, p) { const m = mean(y); const sse = y.reduce((s, v, i) => s + (v - p[i]) ** 2, 0), sst = y.reduce((s, v) => s + (v - m) ** 2, 0); return { mse: sse / y.length, rmse: Math.sqrt(sse / y.length), mae: mean(y.map((v, i) => Math.abs(v - p[i]))), r2: 1 - sse / (sst || 1) }; }
  function clfMetrics(y, p) { let tp = 0, fp = 0, tn = 0, fn = 0; y.forEach((v, i) => { if (v === 1 && p[i] === 1) tp++; else if (v === 0 && p[i] === 1) fp++; else if (v === 0) tn++; else fn++; }); const prec = tp + fp ? tp / (tp + fp) : 0, rec = tp + fn ? tp / (tp + fn) : 0; return { tp, fp, tn, fn, acc: (tp + tn) / y.length, precision: prec, recall: rec, f1: prec + rec ? 2 * prec * rec / (prec + rec) : 0 }; }

  /* ---------- run a lab setup ---------- */
  function run(cfg) {
    const D = data(cfg.data), M = MODELS[cfg.model]; const p = cfg.params || {};
    const sp = cfg.noSplit || M.kind === 'unsup' ? { train: [...D.X.keys()], test: [] } : split(D.X.length, cfg.test == null ? 0.25 : +cfg.test, cfg.seed || 0);
    const Xtr = sp.train.map(i => D.X[i]), ytr = sp.train.map(i => D.y[i]), Xte = sp.test.map(i => D.X[i]), yte = sp.test.map(i => D.y[i]);
    const sc = cfg.scale || M.name === 'LogisticRegression' && !cfg.rawLogreg ? scaler(Xtr) : null; const T = sc ? sc.t : (r => r);
    const m = M.fit(Xtr.map(T), ytr, p); const pred = r => m.predict(T(r)); const proba = m.proba ? r => m.proba(T(r)) : null;
    const res = { D, M, cfg, sp, model: m, pred, proba, Xtr, ytr, Xte, yte };
    if (M.kind === 'reg') { res.train = regMetrics(ytr, Xtr.map(pred)); res.test = yte.length ? regMetrics(yte, Xte.map(pred)) : null; }
    else if (M.kind === 'clf') { res.train = clfMetrics(ytr, Xtr.map(pred)); res.test = yte.length ? clfMetrics(yte, Xte.map(pred)) : null; }
    else res.train = { inertia: m.inertia };
    if (cfg.cv) res.cv = crossVal(cfg, +cfg.cv);
    return res;
  }
  function crossVal(cfg, k) {
    const D = data(cfg.data), M = MODELS[cfg.model]; const n = D.X.length; const sp0 = split(n, 0, cfg.seed || 0), idx = sp0.test.concat(sp0.train); const sc = [];
    for (let f = 0; f < k; f++) { const te = idx.filter((v, i) => i % k === f), tr = idx.filter((v, i) => i % k !== f); const Xtr = tr.map(i => D.X[i]); const s = cfg.scale || M.name === 'LogisticRegression' ? scaler(Xtr) : null; const T = s ? s.t : (r => r); const m = M.fit(Xtr.map(T), tr.map(i => D.y[i]), cfg.params || {}); const p = te.map(i => m.predict(T(D.X[i]))); const yt = te.map(i => D.y[i]); sc.push(M.kind === 'reg' ? regMetrics(yt, p).r2 : clfMetrics(yt, p).acc); }
    return { scores: sc, mean: mean(sc) };
  }

  /* ---------- the matching scikit-learn code ---------- */
  function code(cfg) {
    const M = MODELS[cfg.model], p = cfg.params || {}; const L = [];
    const imp = { LinearRegression: (+p.alpha ? 'from sklearn.linear_model import Ridge' : 'from sklearn.linear_model import LinearRegression'), LogisticRegression: 'from sklearn.linear_model import LogisticRegression', KNeighborsClassifier: 'from sklearn.neighbors import KNeighborsClassifier', DecisionTreeClassifier: 'from sklearn.tree import DecisionTreeClassifier', RandomForestClassifier: 'from sklearn.ensemble import RandomForestClassifier', KMeans: 'from sklearn.cluster import KMeans' }[M.name];
    if (cfg.model === 'manual') return `# your hand-made model: y = w * x + b\nw, b = ${p.w}, ${p.b}\ny_pred = w * X[:, 0] + b\n\nfrom sklearn.metrics import mean_squared_error\nprint(mean_squared_error(y, y_pred))`;
    const deg = +p.degree || 1;
    const est = { LinearRegression: +p.alpha ? `Ridge(alpha=${p.alpha})` : 'LinearRegression()', LogisticRegression: p.alpha == null || +p.alpha === 1 ? 'LogisticRegression()' : `LogisticRegression(alpha=${p.alpha})`, KNeighborsClassifier: `KNeighborsClassifier(n_neighbors=${p.k || 5})`, DecisionTreeClassifier: `DecisionTreeClassifier(max_depth=${p.max_depth && +p.max_depth < 99 ? p.max_depth : 'None'}, random_state=0)`, RandomForestClassifier: `RandomForestClassifier(n_estimators=${p.n_estimators || 10}${p.max_depth && +p.max_depth < 99 ? `, max_depth=${p.max_depth}` : ''}, random_state=0)`, KMeans: `KMeans(n_clusters=${p.n_clusters || 3}, random_state=0)` }[M.name];
    const scale = cfg.scale || M.name === 'LogisticRegression'; const pipe = scale || deg > 1;
    if (!cfg.noSplit && !cfg.cv && M.kind !== 'unsup') L.push('from sklearn.model_selection import train_test_split');
    if (pipe) L.push('from sklearn.pipeline import make_pipeline');
    if (scale) L.push('from sklearn.preprocessing import StandardScaler');
    if (deg > 1) L.push('from sklearn.preprocessing import PolynomialFeatures');
    L.push(imp); if (cfg.cv) L.push('from sklearn.model_selection import cross_val_score');
    L.push('');
    const model = pipe ? `make_pipeline(${[deg > 1 ? `PolynomialFeatures(degree=${deg}, include_bias=False)` : '', scale ? 'StandardScaler()' : '', est].filter(Boolean).join(', ')})` : est;
    if (M.kind === 'unsup') { L.push(`model = ${model}`, 'labels = model.fit_predict(X)', 'print(model.inertia_)'); return L.join('\n'); }
    if (cfg.cv) { L.push(`model = ${model}`, `scores = cross_val_score(model, X, y, cv=${cfg.cv})`, 'print(scores.mean())'); return L.join('\n'); }
    if (!cfg.noSplit) L.push(`X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=${cfg.test == null ? 0.25 : cfg.test}, random_state=${cfg.seed || 0})`);
    L.push(`model = ${model}`, cfg.noSplit ? 'model.fit(X, y)' : 'model.fit(X_train, y_train)');
    if (M.kind === 'clf' && p.threshold != null && +p.threshold !== 0.5) L.push(`y_pred = (model.predict_proba(X_test)[:, 1] >= ${p.threshold}).astype(int)`);
    else L.push(cfg.noSplit ? 'y_pred = model.predict(X)' : 'y_pred = model.predict(X_test)');
    L.push(M.kind === 'reg' ? 'from sklearn.metrics import mean_squared_error, r2_score' : 'from sklearn.metrics import classification_report');
    L.push(M.kind === 'reg' ? `print(mean_squared_error(${cfg.noSplit ? 'y' : 'y_test'}, y_pred), r2_score(${cfg.noSplit ? 'y' : 'y_test'}, y_pred))` : 'print(classification_report(y_test, y_pred))');
    return L.join('\n');
  }
  const API = { DATA, data, MODELS, run, split, scaler, regMetrics, clfMetrics, crossVal, code, sig, round, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ML = API;
})(this);
