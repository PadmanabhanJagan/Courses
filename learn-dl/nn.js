/* Learn Deep Learning: a small neural-network engine written from scratch (dense layers, ReLU/tanh/sigmoid, binary
   cross-entropy, backpropagation, SGD/momentum/Adam, L2, dropout), seeded so every run is repeatable. It also has the 2D
   convolution and attention maths used by the CNN and transformer lessons. Shared by the page and the tests. */
(function (root) {
  const rng = seed => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const gauss = r => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;

  /* ---------- datasets: points in about [-1.2, 1.2]², labels 0/1 ---------- */
  const DATA = {
    blobs: { name: 'Two blobs', make() { const r = rng(4), X = [], y = []; for (let i = 0; i < 200; i++) { const c = i % 2; X.push([(c ? 0.5 : -0.5) + gauss(r) * 0.25, (c ? 0.4 : -0.4) + gauss(r) * 0.25]); y.push(c); } return { X, y }; } },
    circle: { name: 'Circle', make() { const r = rng(9), X = [], y = []; for (let i = 0; i < 200; i++) { const c = i % 2, a = r() * 2 * Math.PI, d = c ? r() * 0.45 : 0.7 + r() * 0.35; X.push([d * Math.cos(a) + gauss(r) * 0.04, d * Math.sin(a) + gauss(r) * 0.04]); y.push(c); } return { X, y }; } },
    xor: { name: 'XOR', make() { const r = rng(12), X = [], y = []; while (X.length < 200) { const a = r() * 2 - 1, b = r() * 2 - 1; if (Math.abs(a) < 0.06 || Math.abs(b) < 0.06) continue; X.push([a, b]); y.push(a * b > 0 ? 1 : 0); } return { X, y }; } },
    spiral: { name: 'Spiral', make() { const r = rng(6), X = [], y = []; for (let i = 0; i < 240; i++) { const c = i % 2, t = (Math.floor(i / 2) / 120) * 2.6 * Math.PI + 0.3, d = t / (2.9 * Math.PI); const a = t + c * Math.PI; X.push([d * Math.cos(a) + gauss(r) * 0.03, d * Math.sin(a) + gauss(r) * 0.03]); y.push(c); } return { X, y }; } },
    noisy: { name: 'Small noisy sample', make() { const r = rng(15), X = [], y = []; for (let i = 0; i < 80; i++) { const a = r() * 2 - 1, b = r() * 2 - 1; let c = a * a + b * b < 0.45 ? 1 : 0; if (r() < 0.12) c = 1 - c; X.push([a, b]); y.push(c); } return { X, y }; } }
  };
  const cache = {}; const data = k => cache[k] || (cache[k] = Object.assign({ key: k }, DATA[k], DATA[k].make()));
  function split(n, test, seed) { const idx = [...Array(n).keys()], r = rng(seed + 1); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const nt = Math.ceil(n * test); return { test: idx.slice(0, nt), train: idx.slice(nt) }; }

  /* ---------- activations ---------- */
  const sig = z => 1 / (1 + Math.exp(-z));
  const ACT = {
    relu: { f: z => (z > 0 ? z : 0), d: (z, a) => (z > 0 ? 1 : 0), keras: 'relu', torch: 'nn.ReLU()' },
    tanh: { f: Math.tanh, d: (z, a) => 1 - a * a, keras: 'tanh', torch: 'nn.Tanh()' },
    sigmoid: { f: sig, d: (z, a) => a * (1 - a), keras: 'sigmoid', torch: 'nn.Sigmoid()' },
    linear: { f: z => z, d: () => 1, keras: 'linear', torch: '' }
  };

  /* ---------- the network ---------- */
  const sizesOf = c => [2, ...Array(+c.layers || 0).fill(+c.neurons || 4), 1];
  function init(sizes, r) { /* Glorot uniform weights, zero biases (the Keras Dense defaults) */
    return sizes.slice(1).map((n, l) => { const m = sizes[l], lim = Math.sqrt(6 / (m + n)); return { W: Array.from({ length: n }, () => Array.from({ length: m }, () => (r() * 2 - 1) * lim)), b: new Array(n).fill(0) }; });
  }
  const countParams = sizes => sizes.slice(1).reduce((s, n, l) => s + n * sizes[l] + n, 0);
  function forward(net, act, x, drop, r) {
    const zs = [], as = [x], masks = []; let a = x;
    net.forEach((L, l) => {
      const out = l === net.length - 1; const z = L.W.map((w, i) => w.reduce((s, v, j) => s + v * a[j], L.b[i]));
      let na = out ? z.map(sig) : z.map(v => ACT[act].f(v)); let m = null;
      if (!out && drop && r) { m = na.map(() => (r() < drop ? 0 : 1 / (1 - drop))); na = na.map((v, i) => v * m[i]); }
      zs.push(z); as.push(na); masks.push(m); a = na;
    });
    return { zs, as, masks, p: a[0] };
  }
  const bce = (p, y) => { const q = Math.min(1 - 1e-7, Math.max(1e-7, p)); return -(y * Math.log(q) + (1 - y) * Math.log(1 - q)); };
  function evaluate(net, act, X, y) { let loss = 0, ok = 0; X.forEach((x, i) => { const p = forward(net, act, x).p; loss += bce(p, y[i]); if ((p >= 0.5 ? 1 : 0) === y[i]) ok++; }); return { loss: loss / (X.length || 1), acc: ok / (X.length || 1) }; }

  const DEF = { data: 'circle', layers: 1, neurons: 4, act: 'relu', opt: 'adam', lr: 0.03, batch: 16, epochs: 100, l2: 0, dropout: 0, test: 0.3, seed: 1 };
  function train(cfg) {
    const c = Object.assign({}, DEF, cfg), D = data(c.data), r = rng(+c.seed * 7 + 3), sizes = sizesOf(c), sp = split(D.X.length, +c.test, 0);
    const Xtr = sp.train.map(i => D.X[i]), ytr = sp.train.map(i => D.y[i]), Xte = sp.test.map(i => D.X[i]), yte = sp.test.map(i => D.y[i]);
    const net = init(sizes, r), lr = +c.lr, l2 = +c.l2, drop = +c.dropout, B = Math.max(1, +c.batch), b1 = 0.9, b2 = 0.999, eps = 1e-7, mom = 0.9;
    const st = net.map(L => ({ mW: L.W.map(w => w.map(() => 0)), vW: L.W.map(w => w.map(() => 0)), mb: L.b.map(() => 0), vb: L.b.map(() => 0) }));
    const hist = [], g0 = []; let t = 0, diverged = false;
    const upd = (P, M, V, g) => { /* one parameter update; P, M, V are [array, index] pairs */
      if (c.opt === 'adam') { M[0][M[1]] = b1 * M[0][M[1]] + (1 - b1) * g; V[0][V[1]] = b2 * V[0][V[1]] + (1 - b2) * g * g; P[0][P[1]] -= lr * (M[0][M[1]] / (1 - b1 ** t)) / (Math.sqrt(V[0][V[1]] / (1 - b2 ** t)) + eps); }
      else if (c.opt === 'momentum') { M[0][M[1]] = mom * M[0][M[1]] - lr * g; P[0][P[1]] += M[0][M[1]]; }
      else P[0][P[1]] -= lr * g;
    };
    hist.push(Object.assign({ epoch: 0 }, pair(evaluate(net, c.act, Xtr, ytr), evaluate(net, c.act, Xte, yte))));
    for (let ep = 1; ep <= +c.epochs && !diverged; ep++) {
      const order = [...Xtr.keys()]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      for (let s = 0; s < order.length; s += B) {
        const batch = order.slice(s, s + B); const gW = net.map(L => L.W.map(w => w.map(() => 0))), gb = net.map(L => L.b.map(() => 0));
        batch.forEach(k => {
          const f = forward(net, c.act, Xtr[k], drop, r); let delta = [f.p - ytr[k]];
          for (let l = net.length - 1; l >= 0; l--) {
            const aPrev = f.as[l]; delta.forEach((d, i) => { gb[l][i] += d; aPrev.forEach((v, j) => { gW[l][i][j] += d * v; }); });
            if (l > 0) { delta = f.as[l].map((a, j) => { let s2 = 0; net[l].W.forEach((w, i) => { s2 += w[j] * delta[i]; }); const m = f.masks[l - 1]; const raw = m ? (m[j] ? a / m[j] : 0) : a; return s2 * ACT[c.act].d(f.zs[l - 1][j], raw) * (m ? m[j] : 1); }); }
          }
        });
        t++;
        net.forEach((L, l) => { L.W.forEach((w, i) => w.forEach((v, j) => { const g = gW[l][i][j] / batch.length + 2 * l2 * v; if (ep === 1 && s === 0) (g0[l] = g0[l] || []).push(Math.abs(gW[l][i][j] / batch.length)); upd([w, j], [st[l].mW[i], j], [st[l].vW[i], j], g); })); L.b.forEach((v, i) => upd([L.b, i], [st[l].mb, i], [st[l].vb, i], gb[l][i] / batch.length)); });
      }
      const e = pair(evaluate(net, c.act, Xtr, ytr), evaluate(net, c.act, Xte, yte)); if (!Number.isFinite(e.loss)) diverged = true; hist.push(Object.assign({ epoch: ep }, e));
    }
    const last = hist[hist.length - 1], best = hist.reduce((b, h) => (h.val_loss < b.val_loss ? h : b), hist[0]);
    const gradByLayer = g0.map(a => a.reduce((s, v) => s + v, 0) / a.length);
    return { cfg: c, D, sp, sizes, params: countParams(sizes), net, hist, last, best, diverged, gradByLayer, Xtr, ytr, Xte, yte, steps: Math.ceil(Xtr.length / B), proba: x => forward(net, c.act, x).p };
  }
  const pair = (a, b) => ({ loss: a.loss, acc: a.acc, val_loss: b.loss, val_acc: b.acc });

  /* ---------- convolution and attention (CNN and transformer lessons) ---------- */
  function conv2d(img, k, stride = 1, pad = 0) {
    const H = img.length, W = img[0].length, K = k.length; const P = (i, j) => (i < 0 || j < 0 || i >= H || j >= W ? 0 : img[i][j]);
    const oh = Math.floor((H + 2 * pad - K) / stride) + 1, ow = Math.floor((W + 2 * pad - K) / stride) + 1;
    return Array.from({ length: oh }, (_, i) => Array.from({ length: ow }, (_, j) => { let s = 0; for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) s += k[a][b] * P(i * stride - pad + a, j * stride - pad + b); return s; }));
  }
  const maxPool = (m, s = 2) => Array.from({ length: Math.floor(m.length / s) }, (_, i) => Array.from({ length: Math.floor(m[0].length / s) }, (_, j) => { let v = -Infinity; for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) v = Math.max(v, m[i * s + a][j * s + b]); return v; }));
  const softmax = v => { const m = Math.max(...v), e = v.map(x => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map(x => x / s); };
  function attention(Q, K, V) { const d = Q[0].length; const w = Q.map(q => softmax(K.map(k => q.reduce((s, v, i) => s + v * k[i], 0) / Math.sqrt(d)))); return { weights: w, out: w.map(row => V[0].map((_, j) => row.reduce((s, a, i) => s + a * V[i][j], 0))) }; }

  /* ---------- the same network in Keras and PyTorch ---------- */
  function code(cfg, fw) {
    const c = Object.assign({}, DEF, cfg), n = +c.layers, h = +c.neurons, A = ACT[c.act], l2 = +c.l2, dr = +c.dropout;
    if (fw === 'torch') {
      const L = []; let inp = 2; for (let i = 0; i < n; i++) { L.push(`nn.Linear(${inp}, ${h}),${A.torch ? ' ' + A.torch + ',' : ''}${dr ? ` nn.Dropout(${dr}),` : ''}`); inp = h; } L.push(`nn.Linear(${inp}, 1),  # one logit; the loss applies the sigmoid`);
      const opt = c.opt === 'adam' ? 'torch.optim.Adam' : 'torch.optim.SGD'; const extra = (c.opt === 'momentum' ? ', momentum=0.9' : '') + (l2 ? `, weight_decay=${round(2 * l2, 6)}` : '');
      return `import torch\nfrom torch import nn\nfrom torch.utils.data import DataLoader, TensorDataset\n\nmodel = nn.Sequential(\n${L.map(s => '    ' + s).join('\n')}\n)\nloss_fn = nn.BCEWithLogitsLoss()\noptimizer = ${opt}(model.parameters(), lr=${c.lr}${extra})${l2 ? `\n# weight_decay=${round(2 * l2, 6)} adds the same gradient as Keras L2(${l2})` : ''}\nloader = DataLoader(TensorDataset(X_train, y_train), batch_size=${c.batch}, shuffle=True)\n\nfor epoch in range(${c.epochs}):\n    model.train()\n    for xb, yb in loader:\n        loss = loss_fn(model(xb), yb)\n        optimizer.zero_grad()\n        loss.backward()\n        optimizer.step()`;
    }
    const reg = l2 ? `, kernel_regularizer=regularizers.L2(${l2})` : ''; const L = ['keras.Input(shape=(2,)),'];
    for (let i = 0; i < n; i++) { L.push(`layers.Dense(${h}, activation="${A.keras}"${reg}),`); if (dr) L.push(`layers.Dropout(${dr}),`); }
    L.push('layers.Dense(1, activation="sigmoid"),');
    const opt = c.opt === 'adam' ? `keras.optimizers.Adam(learning_rate=${c.lr})` : `keras.optimizers.SGD(learning_rate=${c.lr}${c.opt === 'momentum' ? ', momentum=0.9' : ''})`;
    return `import keras\nfrom keras import layers${l2 ? ', regularizers' : ''}\n\nmodel = keras.Sequential([\n${L.map(s => '    ' + s).join('\n')}\n])\nmodel.compile(\n    optimizer=${opt},\n    loss="binary_crossentropy",\n    metrics=["accuracy"],\n)\nhistory = model.fit(X_train, y_train, batch_size=${c.batch}, epochs=${c.epochs},\n                    validation_data=(X_test, y_test))`;
  }

  const KERNELS = { identity: [[0, 0, 0], [0, 1, 0], [0, 0, 0]], blur: [[1, 1, 1], [1, 1, 1], [1, 1, 1]].map(r => r.map(v => v / 9)), vertical: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], horizontal: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]] };
  const IMG = Array.from({ length: 8 }, () => Array.from({ length: 8 }, (_, j) => (j === 3 || j === 4 ? 1 : 0)));
  /* a lesson setup is either a convolution demo or a network to train */
  const run = cfg => (cfg.view === 'conv' ? { conv: true, img: IMG, k: KERNELS[cfg.kernel], out: conv2d(IMG, KERNELS[cfg.kernel], +cfg.stride || 1, +cfg.pad || 0) } : train(cfg));

  const API = { KERNELS, IMG, run, DATA, data, ACT, DEF, train, sizesOf, countParams, conv2d, maxPool, softmax, attention, code, sig, round, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NN = API;
})(this);
