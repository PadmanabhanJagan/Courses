/* Learn Python: loads Python (Pyodide) in the browser and runs programs through the harness. */
(function (root) {
  const VERSION = '0.26.4';
  const BASE = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`;
  let py = null, loading = null;
  const loadScript = src => new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('Python could not be downloaded. Check your internet connection and reload the page.'));
    document.head.appendChild(s);
  });
  function init() {
    if (py) return Promise.resolve(py);
    if (!loading) loading = (async () => {
      if (typeof loadPyodide === 'undefined') await loadScript(BASE + 'pyodide.js');
      const p = await loadPyodide({ indexURL: BASE });
      p.runPython(root.PY_HARNESS);
      py = p;
      return p;
    })().catch(e => { loading = null; throw e; });
    return loading;
  }
  const call = (name, ...args) => {
    const f = py.globals.get(name);
    try { return JSON.parse(f(...args.map(a => Array.isArray(a) ? py.toPy(a) : a))); } finally { f.destroy(); }
  };
  root.PY = {
    init,
    ready: () => !!py,
    trace: (code, inputs = []) => call('_lp_run', code, inputs),
    check: (code, inputs = [], tests = '') => call('_lp_check', code, inputs, tests || '')
  };
})(this);
