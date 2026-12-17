/* Learn n8n: page logic */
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
const S = { l: 0, s: 0, wf: null, run: null, sel: null, view: 'out', json: false, fb: null, cron: '', done: new Set(store.get('l8-done', [])) };
const step = () => LESSONS[S.l].steps[S.s];
const isLab = st => !!st.wf && !st.tool;
function markDone() { if (!S.done.has(S.l)) { S.done.add(S.l); store.set('l8-done', [...S.done]); } GAME.lessonDone(S.l); }
function showMap() { $('appView').hidden = true; $('mapView').hidden = false; GAME.renderMap(); window.scrollTo(0, 0); try { history.replaceState(null, '', '#map'); } catch (e) { /* not allowed here */ } }
function showLesson() { if ($('appView').hidden) { $('mapView').hidden = true; $('appView').hidden = false; requestAnimationFrame(() => fit()); } }

function go(l, s) {
  showLesson(); GAME.stepSeen(l, s);
  S.l = l; S.s = s; S.fb = null; S.run = null; S.toolKey = null;
  const st = step();
  S.wf = st.wf ? WF.clone(st.wf) : null; S.sel = S.wf ? (S.wf.nodes[S.wf.nodes.length - 1] || {}).name : null; S.view = 'out';
  if (st.demo && S.wf) S.run = WF.execute(S.wf);
  S.cron = st.mode === 'cron' ? st.start : '';
  if (s === LESSONS[l].steps.length - 1 && st.k !== 'try') markDone();
  try { history.replaceState(null, '', `#l${l + 1}-s${s + 1}`); } catch (e) { /* not allowed here */ }
  $('edPanel').dataset.key = ''; render(); fitted = true;
  const on = document.querySelector('#stepList .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const next = () => { const L = LESSONS[S.l]; if (S.s < L.steps.length - 1) go(S.l, S.s + 1); else if (S.l < LESSONS.length - 1) go(S.l + 1, 0); };
const back = () => { if (S.s > 0) go(S.l, S.s - 1); else if (S.l > 0) go(S.l - 1, LESSONS[S.l - 1].steps.length - 1); };
function solved() { GAME.solved(S.l, S.s); markDone(); }
function judge() {
  const st = step(); if (st.k !== 'try' || !st.chk) return;
  let m;
  if (st.mode === 'cron') { try { m = WF.cron(S.cron, 8).join() === WF.cron(st.chk.cron, 8).join() ? null : 'Those run times don\'t match the goal yet.'; } catch (e) { m = e.message; } }
  else m = st.chk(S.run, S.wf);
  const was = S.fb && S.fb.ok;
  if (!m) { S.fb = { ok: true, m: 'Correct!' }; if (!was) solved(); } else if (!was) S.fb = { ok: false, m };
}
function execute() {
  S.run = WF.execute(S.wf); S.view = 'out';
  judge(); if ((S.fb && !S.fb.ok) || S.run.error) GAME.error();
  render();
}

/* ---------- canvas: the workflow graph ---------- */
const NW = 190, NH = 70;
const TYPE_IC = { manualTrigger: '▶', scheduleTrigger: '⏱', webhook: '⚡', set: '✎', filter: '⏷', if: '⑂', switch: '⇶', merge: '⧉', code: '{}', http: '🌐', splitOut: '⇉', aggregate: '∑', sort: '⇅', limit: '⤓', dedupe: '≠', respond: '↩', stopError: '⛔', noOp: '→' };
function layout(wf) {
  const depth = {}, inc = n => wf.conns.filter(c => c.to === n);
  const d = (n, seen = new Set()) => { if (depth[n] != null) return depth[n]; if (seen.has(n)) return 0; seen.add(n); const p = inc(n); return (depth[n] = p.length ? Math.max(...p.map(c => d(c.from, seen))) + 1 : 0); };
  wf.nodes.forEach(n => d(n.name));
  const cols = {}; const pos = {};
  const key = n => { const c = inc(n.name)[0]; return c ? (pos[c.from] ? pos[c.from].y : 0) * 10 + (c.out || 0) + (c.in || 0) * 0.5 : 0; };
  const maxD = Math.max(0, ...Object.values(depth));
  for (let k = 0; k <= maxD; k++) { const ns = wf.nodes.filter(n => depth[n.name] === k).sort((a, b) => key(a) - key(b)); ns.forEach((n, i) => { pos[n.name] = { x: 30 + k * 250, y: 40 + i * 120 }; }); cols[k] = ns.length; }
  const H = Math.max(...Object.values(cols)) * 120 + 20;
  // centre short columns vertically
  for (let k = 0; k <= maxD; k++) { const ns = wf.nodes.filter(n => depth[n.name] === k); const off = (H - 20 - ns.length * 120) / 2; ns.forEach(n => { pos[n.name].y += off; }); }
  return { pos, W: (maxD + 1) * 250 + 20, H: Math.max(H, 160) };
}
function renderGraph() {
  const wf = S.wf, { pos, W, H } = layout(wf), run = S.run;
  const edges = wf.conns.map(c => {
    const a = pos[c.from], b = pos[c.to]; if (!a || !b) return '';
    const src = wf.nodes.find(n => n.name === c.from); const outs = WF.outsOf(src); const k = outs.length;
    const y1 = a.y + NH / 2 + (k > 1 ? ((c.out || 0) - (k - 1) / 2) * 20 : 0), x1 = a.x + NW, x2 = b.x, y2 = b.y + NH / 2 + (WF.NODES[wf.nodes.find(n => n.name === c.to).type].ins === 2 ? ((c.in || 0) - 0.5) * 24 : 0);
    const cnt = run && run.nodes[c.from] && run.nodes[c.from].out[c.out || 0] ? run.nodes[c.from].out[c.out || 0].length : null;
    const lbl = (k > 1 ? `${outs[c.out || 0]}` : '') + (cnt != null ? `${k > 1 ? ' · ' : ''}${cnt} item${cnt === 1 ? '' : 's'}` : '');
    const mx = (x1 + x2) / 2;
    return `<path class="ed${cnt ? ' on' : ''}" d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}"/>${lbl ? `<text class="el" x="${x1 + 8}" y="${y1 - 7}">${esc(lbl)}</text>` : ''}`;
  }).join('');
  const nodes = wf.nodes.map(n => {
    const p = pos[n.name], r = run && run.nodes[n.name]; const st = r ? r.status : '';
    const d = WF.NODES[n.type]; const ins = d.ins === 2 ? [0, 1] : d.trig ? [] : [0];
    const badge = r ? (st === 'ok' ? `<text class="bd ok" x="${NW - 12}" y="18" text-anchor="end">✓ ${r.out.reduce((a, o) => a + o.length, 0)}</text>` : st === 'error' ? `<text class="bd er" x="${NW - 12}" y="18" text-anchor="end">✕ error</text>` : st === 'warn' ? `<text class="bd wn" x="${NW - 12}" y="18" text-anchor="end">⚠ continued</text>` : `<text class="bd sk" x="${NW - 12}" y="18" text-anchor="end">not run</text>`) : '';
    return `<g class="nd ${st}${S.sel === n.name ? ' sel' : ''}${d.trig ? ' trig' : ''}" data-node="${esc(n.name)}" transform="translate(${p.x},${p.y})"><rect width="${NW}" height="${NH}" rx="${d.trig ? 26 : 12}"/>${ins.map(i => `<circle class="pt" cx="0" cy="${NH / 2 + (ins.length > 1 ? (i - 0.5) * 24 : 0)}" r="5"/>`).join('')}${WF.outsOf(n).map((o, i, a) => `<circle class="pt" cx="${NW}" cy="${NH / 2 + (a.length > 1 ? (i - (a.length - 1) / 2) * 20 : 0)}" r="5"/>`).join('')}<text class="ic" x="16" y="44">${TYPE_IC[n.type] || '•'}</text><text class="nm" x="48" y="34">${esc(n.name.length > 17 ? n.name.slice(0, 16) + '…' : n.name)}</text><text class="ty" x="48" y="52">${esc(d.label)}</text>${badge}${n.pin ? `<text class="pn" x="12" y="18">📌</text>` : ''}</g>`;
  }).join('');
  return `<div class="zone"><h4>WORKFLOW · click a node to edit it and see its data</h4><svg class="gr" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${edges}${nodes}</svg></div>`;
}
const cell = v => v === null ? '<i>null</i>' : typeof v === 'object' ? `<span class="ob">${esc(JSON.stringify(v))}</span>` : typeof v === 'number' ? `<span class="nu">${v}</span>` : typeof v === 'boolean' ? `<span class="bo">${v}</span>` : esc(v);
function itemsHtml(list) {
  if (!list.length) return '<p class="note">No items</p>';
  const js = list.map(i => i.json);
  if (S.json) return `<pre class="js">${esc(JSON.stringify(js, null, 2))}</pre>`;
  const cols = [...new Set(js.flatMap(o => Object.keys(o || {})))];
  return `<div class="tw"><table class="tbl"><tr><th>#</th>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${js.slice(0, 30).map((o, i) => `<tr><td class="ix">${i}</td>${cols.map(c => `<td>${o && c in o ? cell(o[c]) : ''}</td>`).join('')}</tr>`).join('')}</table></div>`;
}
function renderData() {
  const n = S.wf.nodes.find(x => x.name === S.sel); if (!n) return '';
  const r = S.run && S.run.nodes[n.name];
  let body;
  if (!S.run) body = '<p class="note">Press Execute workflow to see the data that flows through each node.</p>';
  else if (!r || r.status === 'skipped') body = `<p class="note">${esc(r && r.err ? r.err : 'This node did not run: no items reached it.')}</p>`;
  else {
    const sides = S.view === 'in' ? r.in.map((a, i) => [r.in.length > 1 ? `Input ${i + 1}` : '', a]) : r.out.map((a, i) => [WF.outsOf(n).length > 1 ? `Output: ${WF.outsOf(n)[i]}` : '', a]);
    body = (r.err ? `<div class="err">${esc(r.err)}</div>` : '') + (r.log ? `<div class="log">${r.log.slice(0, 8).map(esc).join('<br>')}</div>` : '') + (S.view === 'out' && r.status === 'error' ? '' : sides.map(([t, a]) => `${t ? `<h6>${esc(t)} · ${a.length} item${a.length === 1 ? '' : 's'}</h6>` : `<h6>${a.length} item${a.length === 1 ? '' : 's'}</h6>`}${itemsHtml(a)}`).join(''));
    if (S.run.response && n.type === 'respond') body += `<h6>Webhook response</h6><pre class="js">HTTP ${S.run.response.code}\n${esc(typeof S.run.response.body === 'string' ? S.run.response.body : JSON.stringify(S.run.response.body, null, 2))}</pre>`;
  }
  const tabs = `<div class="tabs"><button data-v="in" class="${S.view === 'in' ? 'on' : ''}">Input</button><button data-v="out" class="${S.view === 'out' ? 'on' : ''}">Output</button><span></span><button data-j="0" class="${!S.json ? 'on' : ''}">Table</button><button data-j="1" class="${S.json ? 'on' : ''}">JSON</button></div>`;
  return `<div class="zone"><h4>${esc(n.name.toUpperCase())} · DATA</h4><div class="card dat">${tabs}<div class="db">${body}</div></div></div>`;
}
function renderCron() {
  let runs = [], err = null; try { runs = WF.cron(S.cron, 6); } catch (e) { err = e.message; }
  const f = String(S.cron).trim().split(/\s+/); const names = ['minute', 'hour', 'day of month', 'month', 'day of week'];
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `<div class="zone"><h4>SCHEDULE TRIGGER · cron expression</h4><div class="card crn"><input id="cronIn" value="${esc(S.cron)}" spellcheck="false" autocomplete="off" aria-label="Cron expression"><div class="cf">${names.map((nm, i) => `<div><b>${esc(f[i] || '?')}</b><span>${nm}</span></div>`).join('')}</div>${err ? `<p class="err">${esc(err)}</p>` : `<h6>Next runs (from Mon 16 Mar 2026, 08:00 UTC)</h6><ol>${runs.map(t => { const d = new Date(t); return `<li>${DAY[d.getUTCDay()]} ${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]} · ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}</li>`; }).join('')}</ol>`}<p class="note">Fields accept * (every), a number, ranges like 1-5, lists like 1,3,5 and steps like */15. Day of week: 0 or 7 = Sunday.</p></div></div>`;
}
function renderWorld() {
  const st = step(); let h;
  if (st.mode === 'cron') h = `<div class="colL">${renderCron()}</div>`;
  else if (S.wf) h = `<div class="colL">${renderGraph()}${renderData()}</div>`;
  else h = `<div class="colL"><div class="zone"><h4>N8N</h4><div class="card leg"><p>Workflow = trigger → nodes → items flowing along the connections.</p><pre class="js">[\n  { "json": { "name": "Asha Rao" } },\n  { "json": { "name": "Ben Ortiz" } }\n]</pre></div></div></div>`;
  const foc = document.activeElement && document.activeElement.id === 'cronIn' ? $('cronIn').selectionStart : null;
  $('lay').innerHTML = h;
  if (foc !== null && $('cronIn')) { $('cronIn').focus(); $('cronIn').setSelectionRange(foc, foc); }
  if (fitted) requestAnimationFrame(fit);
}

/* ---------- side panel: node editor ---------- */
const OPS = Object.entries(WF.OPS);
const TYPES = [['set', 'Edit Fields (Set)'], ['filter', 'Filter'], ['if', 'If'], ['switch', 'Switch'], ['sort', 'Sort'], ['limit', 'Limit'], ['dedupe', 'Remove Duplicates'], ['splitOut', 'Split Out'], ['aggregate', 'Aggregate'], ['code', 'Code'], ['http', 'HTTP Request'], ['respond', 'Respond to Webhook'], ['stopError', 'Stop and Error'], ['noOp', 'No Operation']];
const DEF = { set: { include: false, fields: [{ name: '', value: '', type: 'string' }] }, filter: { combine: 'and', conds: [{ left: '', op: 'equals', right: '' }] }, if: { combine: 'and', conds: [{ left: '', op: 'equals', right: '' }] }, switch: { rules: [{ out: '0', left: '', op: 'equals', right: '' }], fallback: 'none' }, sort: { field: '', order: 'asc' }, limit: { max: 1, keep: 'first' }, dedupe: { compare: 'all', fields: '' }, splitOut: { field: '' }, aggregate: { mode: 'field', field: '' }, code: { mode: 'all', code: 'return $input.all();' }, http: { method: 'GET', url: '', qs: [] }, respond: { with: 'first', code: 200, body: '' }, stopError: { message: '' }, noOp: {} };
const sel = (path, v, opts) => `<select data-p="${path}">${opts.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const txt = (path, v, ph = '', cls = '') => `<input class="${cls}" data-p="${path}" value="${esc(v == null ? '' : v)}" placeholder="${esc(ph)}" spellcheck="false" autocomplete="off" autocapitalize="off">`;
const lab = (t, inner) => `<label class="fl"><span>${t}</span>${inner}</label>`;
const rows = (path, arr, cols, addT) => `<div class="rows">${(arr || []).map((r, i) => `<div class="rw">${cols.map(([k, kind, opts, ph]) => kind === 'sel' ? sel(`${path}.${i}.${k}`, r[k], opts) : txt(`${path}.${i}.${k}`, r[k], ph, kind === 'mono' ? 'mono' : '')).join('')}<button class="x" data-del="${path}.${i}" aria-label="Remove">✕</button></div>`).join('')}<button class="add" data-add="${path}">+ ${addT}</button></div>`;
const CONDCOLS = [['left', 'mono', null, '{{ $json.field }}'], ['op', 'sel', OPS], ['right', 'mono', null, 'value']];
function form(n) {
  const P = n.p, t = n.type, pp = k => `p.${k}`;
  switch (t) {
    case 'manualTrigger': return n.pin ? lab('Pinned data (output of this trigger)', `<textarea class="mono" rows="7" readonly>${esc(JSON.stringify(n.pin, null, 2))}</textarea>`) : '<p class="note">Runs when you press Execute workflow. Outputs one empty item.</p>';
    case 'scheduleTrigger': return '<p class="note">Runs on a schedule once the workflow is published.</p>';
    case 'webhook': return lab('HTTP Method', sel(pp('method'), P.method, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'].map(x => [x, x]))) + lab('Path', txt(pp('path'), P.path)) + `<p class="note">Test URL: https://your-n8n/webhook-test/${esc(P.path || '')}</p>` + lab('Test request body (pinned)', `<textarea class="mono" rows="4" readonly>${esc(JSON.stringify(n.pin && n.pin[0] || {}, null, 2))}</textarea>`);
    case 'set': return lab('Fields to set', rows(pp('fields'), P.fields, [['name', 'mono', null, 'name'], ['type', 'sel', [['string', 'String'], ['number', 'Number'], ['boolean', 'Boolean']]], ['value', 'mono', null, 'value or {{ expression }}']], 'Add field')) + `<label class="ck"><input type="checkbox" data-p="p.include"${P.include ? ' checked' : ''}> Include other input fields</label>`;
    case 'filter': case 'if': return lab('Conditions', rows(pp('conds'), P.conds, CONDCOLS, 'Add condition')) + lab('Combine conditions', sel(pp('combine'), P.combine || 'and', [['and', 'AND (all must match)'], ['or', 'OR (any can match)']]));
    case 'switch': return lab('Routing rules (first match wins)', rows(pp('rules'), P.rules, [['out', 'mono', null, 'output name'], ...CONDCOLS], 'Add rule')) + lab('Fallback output', sel(pp('fallback'), P.fallback || 'none', [['none', 'None'], ['extra', 'Extra output']])) + '<p class="note">Connect each rule\'s output to a node under "Outputs connect to".</p>';
    case 'merge': return lab('Mode', sel(pp('mode'), P.mode, [['append', 'Append'], ['combine', 'Combine']])) + (P.mode === 'combine' ? lab('Combine by', sel(pp('by'), P.by || 'fields', [['fields', 'Matching fields'], ['position', 'Position']])) + (P.by !== 'position' ? lab('Input 1 field', txt(pp('f1'), P.f1, 'customerId', 'mono')) + lab('Input 2 field', txt(pp('f2'), P.f2, 'id', 'mono')) + lab('Output type', sel(pp('keep'), P.keep || 'matches', [['matches', 'Keep matches'], ['nonmatches', 'Keep non-matches'], ['everything', 'Keep everything'], ['enrich1', 'Enrich input 1']])) : '') : '');
    case 'code': return lab('Mode', sel(pp('mode'), P.mode, [['all', 'Run Once for All Items'], ['each', 'Run Once for Each Item']])) + lab('JavaScript', `<textarea class="mono" rows="9" data-p="p.code" spellcheck="false">${esc(P.code || '')}</textarea>`);
    case 'http': return lab('Method', sel(pp('method'), P.method || 'GET', ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(x => [x, x]))) + lab('URL', txt(pp('url'), P.url, 'https://api.example.com/…', 'mono')) + lab('Authentication', sel(pp('cred'), P.cred || '', [['', 'None'], ['Demo API key', 'Header Auth: Demo API key (saved credential)']])) + lab('Query parameters', rows(pp('qs'), P.qs, [['name', 'mono', null, 'name'], ['value', 'mono', null, 'value']], 'Add parameter')) + (P.method === 'POST' || P.method === 'PUT' || P.method === 'PATCH' ? lab('Body parameters (JSON)', rows(pp('body'), P.body, [['name', 'mono', null, 'name'], ['value', 'mono', null, 'value']], 'Add body field')) : '') + '<p class="note">Try: /customers, /customers/1, /orders?page=1, /weather?city=Paris, /tickets (POST), /private, /flaky</p>';
    case 'splitOut': return lab('Field to split out', txt(pp('field'), P.field, 'lines', 'mono'));
    case 'aggregate': return lab('Aggregate', sel(pp('mode'), P.mode || 'field', [['field', 'Individual fields'], ['all', 'All item data (into a list)']])) + (P.mode !== 'all' ? lab('Input field name', txt(pp('field'), P.field, 'email', 'mono')) : '');
    case 'sort': return lab('Field name', txt(pp('field'), P.field, 'spend', 'mono')) + lab('Order', sel(pp('order'), P.order || 'asc', [['asc', 'Ascending'], ['desc', 'Descending']]));
    case 'limit': return lab('Max items', txt(pp('max'), P.max, '3', 'mono')) + lab('Keep', sel(pp('keep'), P.keep || 'first', [['first', 'First items'], ['last', 'Last items']]));
    case 'dedupe': return lab('Compare', sel(pp('compare'), P.compare || 'all', [['all', 'All fields'], ['fields', 'Selected fields']])) + (P.compare === 'fields' ? lab('Fields to compare (comma separated)', txt(pp('fields'), P.fields, 'email', 'mono')) : '');
    case 'respond': return lab('Respond with', sel(pp('with'), P.with || 'first', [['first', 'First incoming item'], ['all', 'All incoming items'], ['text', 'Text']])) + (P.with === 'text' ? lab('Response body', txt(pp('body'), P.body, 'Thanks!', 'mono')) : '') + lab('Response code', txt(pp('code'), P.code, '200', 'mono'));
    case 'stopError': return lab('Error message', txt(pp('message'), P.message));
    default: return '<p class="note">Passes items through unchanged.</p>';
  }
}
function settings(n) {
  if (WF.NODES[n.type].trig) return '';
  const s = n.s || {};
  return `<details class="set"${s.retry || s.onError ? ' open' : ''}><summary>Settings</summary><label class="ck"><input type="checkbox" data-p="s.retry"${s.retry ? ' checked' : ''}> Retry On Fail</label>${s.retry ? lab('Max tries', txt('s.maxTries', s.maxTries || 3, '3', 'mono')) : ''}${lab('On Error', sel('s.onError', s.onError || 'stop', [['stop', 'Stop Workflow'], ['continue', 'Continue']]))}</details>`;
}
function renderEditor() {
  const st = step(), el = $('edPanel');
  if (!isLab(st) && st.mode !== 'cron') { el.hidden = true; return; }
  el.hidden = false;
  const key = `${S.l}.${S.s}.${S.sel}.${S.ver || 0}`; if (el.dataset.key === key) return; el.dataset.key = key;
  if (st.mode === 'cron') { el.innerHTML = '<p class="note" style="padding:14px 16px;margin:0">Edit the cron expression on the canvas. The run times update as you type.</p>'; return; }
  const n = S.wf.nodes.find(x => x.name === S.sel);
  const multi = n ? WF.outsOf(n) : [''];
  const conn = n && multi.length > 1 ? `<div class="fl"><span>Outputs connect to</span>${multi.map((o, i) => { const c = S.wf.conns.find(c => c.from === n.name && (c.out || 0) === i); return `<div class="rw"><b class="on">${esc(o || i)}</b><select data-conn="${i}"><option value="">(nothing)</option>${S.wf.nodes.filter(x => x !== n && !WF.NODES[x.type].trig).map(x => `<option${c && c.to === x.name ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>`; }).join('')}</div>` : '';
  el.innerHTML = `<div class="eh"><b>${n ? esc(n.name) : 'Select a node'}</b><span>${n ? esc(WF.NODES[n.type].label) : ''}</span></div>${n ? `<div class="ef">${form(n)}${conn}${settings(n)}</div>` : ''}
  <div class="eb"><button class="run" id="execBtn">▶ Execute workflow</button></div>
  ${n ? `<div class="addn"><span>Add a node after <b>${esc(n.name)}</b></span><div class="ar">${sel('', '', TYPES).replace('data-p=""', 'id="addType"')}${multi.length > 1 ? `<select id="addOut">${multi.map((o, i) => `<option value="${i}">${esc(o || i)} output</option>`).join('')}</select>` : ''}<button class="alt" id="addBtn">Add</button></div>${!WF.NODES[n.type].trig ? '<button class="lnk" id="delBtn">Delete this node</button>' : ''}</div>` : ''}`;
}
function renderTool() {
  const T = S.tool, el = $('toolPanel');
  if (!T) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="tp"><div class="quiz"><h3>${esc(T.q)}</h3>${T.opts.map((o, i) => `<button class="opt${T.pick === i ? (i === T.ans ? ' right' : ' wrong') : ''}" data-opt="${i}">${esc(o)}</button>`).join('')}${T.pick != null ? `<p style="font-size:14px;margin:8px 2px 0">${T.pick === T.ans ? '✓ ' + esc(T.why) : 'Not quite. Have another look and try again.'}</p>` : ''}</div></div>`;
}
function render() {
  const Ls = LESSONS[S.l], st = step(), n = Ls.steps.length;
  if (S.toolKey !== `${S.l}.${S.s}`) { S.tool = st.tool ? Object.assign({}, st.tool) : null; S.toolKey = `${S.l}.${S.s}`; }
  $('cNum').textContent = String(Ls.c + 1).padStart(2, '0'); $('cChap').textContent = CH[Ls.c]; $('cLes').textContent = Ls.t;
  renderWorld(); renderTool(); renderEditor();
  $('stepList').innerHTML = Ls.steps.map((x, i) => `<button class="st${i === S.s ? ' on' : ''}${i < S.s ? ' dn' : ''}" data-i="${i}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('');
  const nxt = S.s < n - 1 ? 'Next: ' + Ls.steps[S.s + 1].t : S.l < LESSONS.length - 1 ? 'Next lesson: ' + LESSONS[S.l + 1].t : 'Course complete';
  const fbHtml = S.fb ? `<div class="fb ${S.fb.ok ? 'ok' : 'no'}">${S.fb.ok ? ICON.check + ' ' : ''}<span>${esc(S.fb.m)}</span></div>` : `<div class="fb"><span>${st.tool ? 'Choose an answer below.' : st.mode === 'cron' ? 'Type a cron expression on the canvas. It is checked as you type.' : 'Edit the nodes, then press Execute workflow. Each run is checked.'}</span></div>`;
  const goal = st.goal ? `<div class="goal">${esc(st.goal)}</div>${fbHtml}<div class="mini"><button id="hintBtn">Show a hint</button>${st.sol ? '<button id="ansBtn">Show the answer</button>' : ''}</div><div class="fb" id="hintOut" hidden></div>` : (st.demo ? '<div class="fb"><span>This workflow already ran. Click its nodes to see their data.</span></div>' : '');
  $('stepCard').innerHTML = `<div class="sh"><span>STEP ${S.s + 1} / ${n}</span><span class="tag ${st.k}">${st.k === 'try' ? 'Try it' : st.k}</span></div><h2>${esc(st.t)}</h2><div class="body">${st.b || ''}${goal}</div><div class="nav"><button class="btn" id="backBtn" ${S.l === 0 && S.s === 0 ? 'disabled' : ''}>${ICON.left}Back</button><button class="btn pri" id="nextBtn" ${S.s === n - 1 && S.l === LESSONS.length - 1 ? 'disabled' : ''}><span>${esc(nxt)}</span>${ICON.right}</button></div>`;
  $('srcs').innerHTML = 'Sources: ' + Ls.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ') + '<br>Workflows run in an n8n simulator in your browser; api.example.com is a fake API for practice.';
  const tot = LESSONS.length;
  $('dCount').textContent = `· ${tot} lessons`;
  $('dList').innerHTML = CH.map((c, ci) => { const ls = LESSONS.map((x, i) => ({ x, i })).filter(o => o.x.c === ci); return `<div class="chap">${ci + 1}. ${esc(c)}<span>${ls.filter(o => S.done.has(o.i)).length}/${ls.length}</span></div>` + ls.map(o => `<button class="les${o.i === S.l ? ' on' : ''}${S.done.has(o.i) ? ' dn' : ''}" data-l="${o.i}"><i>${S.done.has(o.i) ? ICON.check : ''}</i>${esc(o.x.t)}</button>`).join(''); }).join('');
  $('dProg').textContent = `${S.done.size} / ${tot}`; $('dBar').style.width = (S.done.size / tot * 100) + '%';
}

/* ---------- editing ---------- */
const node = () => S.wf.nodes.find(x => x.name === S.sel);
function setP(path, v) { const n = node(); if (!n) return; const ks = path.split('.'); let o = n; ks.slice(0, -1).forEach(k => { if (o[k] == null) o[k] = {}; o = o[k]; }); o[ks[ks.length - 1]] = v; }
function getP(path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), node()); }
function addNode(type, out) {
  const n = node(); const base = TYPES.find(t => t[0] === type)[1].replace(/ \(Set\)$/, ''); let name = base, i = 2; while (S.wf.nodes.some(x => x.name === name)) name = `${base} ${i++}`;
  const nn = { name, type, p: WF.clone(DEF[type]), s: {} }; S.wf.nodes.push(nn);
  const o = +out || 0; S.wf.conns.filter(c => c.from === n.name && (c.out || 0) === o).forEach(c => { c.from = name; c.out = 0; });
  S.wf.conns.push({ from: n.name, out: o, to: name, in: 0 }); S.sel = name; S.run = null; S.ver = (S.ver || 0) + 1; render();
}
function delNode() {
  const n = node(); const inc = S.wf.conns.filter(c => c.to === n.name), outc = S.wf.conns.filter(c => c.from === n.name);
  S.wf.conns = S.wf.conns.filter(c => c.to !== n.name && c.from !== n.name);
  if (inc.length === 1) outc.forEach(c => S.wf.conns.push({ from: inc[0].from, out: inc[0].out || 0, to: c.to, in: c.in || 0 }));
  S.wf.nodes = S.wf.nodes.filter(x => x !== n); S.sel = inc[0] ? inc[0].from : (S.wf.nodes[0] || {}).name; S.run = null; S.ver = (S.ver || 0) + 1; render();
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const nd = e.target.closest('[data-node]');
  if (nd && !moved) { S.sel = nd.dataset.node; render(); return; }
  const b = e.target.closest('button'); if (!b) return;
  const st = step();
  if (b.id === 'nextBtn') return next();
  if (b.id === 'backBtn') return back();
  if (b.id === 'execBtn') return execute();
  if (b.id === 'addBtn') return addNode($('addType').value, $('addOut') ? $('addOut').value : 0);
  if (b.id === 'delBtn') return delNode();
  if (b.dataset.v) { S.view = b.dataset.v; renderWorld(); return; }
  if (b.dataset.j) { S.json = b.dataset.j === '1'; renderWorld(); return; }
  if (b.dataset.add) { const a = getP(b.dataset.add) || []; const k = b.dataset.add.split('.').pop(); a.push(k === 'fields' ? { name: '', value: '', type: 'string' } : k === 'conds' ? { left: '', op: 'equals', right: '' } : k === 'rules' ? { out: String(a.length), left: '', op: 'equals', right: '' } : { name: '', value: '' }); setP(b.dataset.add, a); S.ver = (S.ver || 0) + 1; renderEditor(); return; }
  if (b.dataset.del) { const ps = b.dataset.del.split('.'); const i = +ps.pop(); const a = getP(ps.join('.')); a.splice(i, 1); S.ver = (S.ver || 0) + 1; renderEditor(); return; }
  if (b.id === 'hintBtn') { GAME.hinted(S.l, S.s); const h = $('hintOut'); h.hidden = false; h.textContent = 'Hint: ' + st.hint; return; }
  if (b.id === 'ansBtn') {
    GAME.hinted(S.l, S.s);
    if (st.mode === 'cron') { S.cron = st.sol; judge(); render(); }
    else { S.wf = WF.clone(st.sol); S.run = null; if (!S.wf.nodes.some(n => n.name === S.sel)) S.sel = S.wf.nodes[S.wf.nodes.length - 1].name; S.ver = (S.ver || 0) + 1; render(); }
    const h = $('hintOut'); h.hidden = false; h.textContent = st.mode === 'cron' ? `Answer: ${st.sol}` : 'Answer: the working workflow is now on the canvas. Press Execute workflow to run it.';
    return;
  }
  if (b.dataset.opt != null) { const T = S.tool; T.pick = +b.dataset.opt; if (T.pick === T.ans) { S.fb = { ok: true, m: 'Correct.' }; solved(); } else GAME.error(); render(); return; }
  if (b.dataset.i != null && b.closest('#stepList')) return go(S.l, +b.dataset.i);
  if (b.dataset.l != null) { go(+b.dataset.l, 0); if (innerWidth < 960) toggleDrawer(false); }
});
const onField = e => {
  const t = e.target; if (t.id === 'cronIn') { S.cron = t.value; judge(); render(); return; }
  if (t.dataset && t.dataset.conn != null) { const n = node(), i = +t.dataset.conn; S.wf.conns = S.wf.conns.filter(c => !(c.from === n.name && (c.out || 0) === i)); if (t.value) S.wf.conns.push({ from: n.name, out: i, to: t.value, in: 0 }); S.run = null; S.ver = (S.ver || 0) + 1; render(); return; }
  if (!t.dataset || !t.dataset.p) return;
  const v = t.type === 'checkbox' ? t.checked : t.value; setP(t.dataset.p, v);
  if (t.tagName === 'SELECT' || t.type === 'checkbox') { S.ver = (S.ver || 0) + 1; renderEditor(); }
};
document.addEventListener('input', e => { if (e.target.tagName !== 'SELECT' && e.target.type !== 'checkbox') onField(e); });
document.addEventListener('change', e => { if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox') onField(e); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.closest && e.target.closest('#edPanel')) { e.preventDefault(); execute(); } });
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
stage.addEventListener('wheel', e => { if (e.target.closest('.ui')) return; const sc = e.target.closest('.db,pre,.tw'); if (sc && !e.ctrlKey && sc.scrollHeight > sc.clientHeight) return; e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('.ui') && !e.target.closest('button,input,textarea,[data-node],.dat')) fit(); });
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
GAME.init({ key: 'l8-game', title: 'Learn n8n', tagline: `Your quest through workflow automation with n8n: ${LESSONS.length} levels in ${CH.length} worlds, from triggers and items to expressions, Edit Fields, Filter, If, Switch, Merge, the Code node, HTTP requests, credentials, schedules, webhooks, error handling and AI agents, built and run in a workflow simulator. Earn XP for every step, and badges as you clear each world.`, chapters: CH, lessons: LESSONS, getDone: () => S.done, open: i => go(i, 0), openMap: showMap });
fromHash();
}
