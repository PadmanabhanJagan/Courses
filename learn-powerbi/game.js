/* Shared game layer for the Courses: a night-time level map of lessons, XP and levels,
   badges, daily streaks, toasts and celebrations. Progress is saved in this browser. */
(function (root) {
  const css = `
#mapView{position:relative;min-height:calc(100vh - 64px);padding:0 16px 40px}
#mapView[hidden],#appView[hidden]{display:none!important}
.sky{position:fixed;inset:0;pointer-events:none;z-index:-1;background:
 radial-gradient(1px 1px at 12% 18%,#fff8 50%,transparent 51%),radial-gradient(1px 1px at 72% 8%,#fff9 50%,transparent 51%),
 radial-gradient(1.5px 1.5px at 33% 62%,#fff6 50%,transparent 51%),radial-gradient(1px 1px at 88% 44%,#fff8 50%,transparent 51%),
 radial-gradient(1px 1px at 52% 84%,#fff5 50%,transparent 51%),radial-gradient(1.5px 1.5px at 6% 78%,#fff7 50%,transparent 51%),
 radial-gradient(1px 1px at 94% 90%,#fff6 50%,transparent 51%),radial-gradient(1px 1px at 41% 30%,#fff5 50%,transparent 51%),
 radial-gradient(1200px 600px at 80% -10%,#2a2f6b55,transparent),radial-gradient(900px 500px at -10% 110%,#13406055,transparent);background-size:340px 340px,420px 420px,380px 380px,300px 300px,460px 460px,350px 350px,390px 390px,310px 310px,100% 100%,100% 100%}
.mapwrap{max-width:1180px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:28px;align-items:start}
@media(max-width:960px){.mapwrap{grid-template-columns:1fr}}
.hero{padding:28px 0 8px;display:flex;align-items:flex-end;gap:20px;justify-content:space-between;flex-wrap:wrap}
.hero h1{margin:0;font-size:clamp(34px,5vw,52px);line-height:1.02;letter-spacing:-.03em}
.hero p{margin:8px 0 0;color:var(--mute);font-size:16.5px;max-width:52ch}
.moon{width:84px;height:84px;flex:none;filter:drop-shadow(0 0 24px #ffd16655)}
.mworld{margin-top:26px}
@media(max-width:600px){.moon{display:none}}
.wb{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;background:linear-gradient(90deg,var(--panel),transparent);border:1px solid var(--line)}
.wb .medal{width:46px;height:46px}
.wb h2{margin:0;font-size:20px;letter-spacing:-.01em}
.wb small{display:block;color:var(--mute);font-size:13px;font-weight:500}
.wb .wp{margin-left:auto;font:600 13px var(--mono);color:var(--mute);white-space:nowrap}
.trail{position:relative}
.trail svg{position:absolute;inset:0;overflow:visible}
.trail path.base{stroke:var(--line);stroke-width:6;fill:none;stroke-linecap:round;stroke-dasharray:2 12}
.trail path.lit{stroke:var(--acc);stroke-width:6;fill:none;stroke-linecap:round;filter:drop-shadow(0 0 6px var(--acc))}
.node{position:absolute;width:68px;height:68px;margin:-34px 0 0 -34px;border-radius:50%;display:grid;place-items:center;font:800 20px var(--sans);color:var(--mute);background:radial-gradient(circle at 35% 30%,#2a3066,#171b3a);border:3px solid var(--line);box-shadow:0 6px 0 #0a0c1d;transition:transform .15s}
.node:hover{transform:translateY(-3px)}
.node.dn{background:radial-gradient(circle at 35% 30%,#7fffd8,var(--acc));color:#062b22;border-color:#b5ffe9;box-shadow:0 6px 0 #1d8f6f,0 0 24px #5ef2c255}
.node.cur{color:var(--ink);border-color:var(--gold);box-shadow:0 6px 0 #0a0c1d,0 0 0 8px #ffd16622}
.node.cur::after{content:"";position:absolute;inset:-12px;border-radius:50%;border:2px solid var(--gold);animation:pulse 1.8s infinite}
@keyframes pulse{0%{transform:scale(.85);opacity:1}100%{transform:scale(1.25);opacity:0}}
.node .st{position:absolute;bottom:-6px;right:-6px;width:24px;height:24px;border-radius:50%;background:var(--gold);display:grid;place-items:center;color:#3a2800;border:2px solid var(--bg)}
.nlabel{position:absolute;transform:translateY(-50%);font-size:14.5px;font-weight:600;max-width:210px;line-height:1.25;cursor:pointer}
.nlabel small{display:block;color:var(--mute);font-weight:500;font-size:12px}
.nlabel.l{text-align:right}
.you{position:absolute;margin:44px 0 0 -46px;font:700 11px var(--mono);background:var(--gold);color:#3a2800;padding:3px 7px;border-radius:7px;white-space:nowrap;animation:bob 2s ease-in-out infinite}
.you::after{content:"";position:absolute;left:40px;top:-5px;border:5px solid transparent;border-bottom-color:var(--gold);border-top:0}
@keyframes bob{50%{transform:translateY(-4px)}}
.side2{position:sticky;top:76px;display:grid;gap:14px;margin-top:28px}
@media(max-width:960px){.side2{position:static;order:-1;margin-top:8px}.side2 .pc:not(:first-child){display:none}}
.pc{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:18px}
.pc h3{margin:0 0 10px;font-size:15px;color:var(--mute);font-weight:600}
.lvl{display:flex;gap:14px;align-items:center}
.ring{width:74px;height:74px;flex:none;position:relative}
.ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:24px}
.lvl strong{font-size:20px;display:block}
.lvl span{color:var(--mute);font-size:13.5px}
.xpbar{height:10px;border-radius:9px;background:var(--grid);overflow:hidden;margin-top:12px}
.xpbar i{display:block;height:100%;background:linear-gradient(90deg,var(--acc),var(--gold));border-radius:9px;transition:width .6s}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px;text-align:center}
.stats div{background:var(--grid);border-radius:12px;padding:8px 4px}
.stats b{display:block;font-size:20px}
.stats span{font-size:12px;color:var(--mute)}
.go{width:100%;margin-top:14px;height:48px;border-radius:13px;background:var(--acc);color:var(--on-acc);font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 0 #1d8f6f}
.go:active{transform:translateY(2px);box-shadow:0 2px 0 #1d8f6f}
.bgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:10px}
.bgrid button{display:grid;justify-items:center;gap:4px;font-size:11px;color:var(--mute);text-align:center;line-height:1.2}
.medal{width:56px;height:56px}
.medal.off{opacity:.28;filter:grayscale(1)}
.linkb{color:var(--acc);font-weight:700;font-size:14px;margin-top:10px}
#hud{display:flex;align-items:center;gap:10px}
.hchip{display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;border-radius:12px;background:var(--panel);border:1px solid var(--line);font-weight:700;font-size:14px;white-space:nowrap}
.hchip .mini{width:70px;height:6px;border-radius:6px;background:var(--grid);overflow:hidden}
.hchip .mini i{display:block;height:100%;background:linear-gradient(90deg,var(--acc),var(--gold))}
.hchip .fl{color:var(--gold)}
@media(max-width:760px){.hchip .mini,.hchip .t{display:none}}
.toasts{position:fixed;bottom:16px;right:16px;display:grid;gap:8px;z-index:60;pointer-events:none}
.toast{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--acc);border-radius:12px;padding:10px 14px;font-weight:700;box-shadow:0 10px 30px #0008;animation:tin .35s cubic-bezier(.2,.9,.3,1.3);display:flex;gap:10px;align-items:center;max-width:320px}
.toast.gold{border-left-color:var(--gold)}
.toast small{display:block;font-weight:500;color:var(--mute)}
.toast .medal{width:40px;height:40px}
@keyframes tin{from{transform:translateX(40px);opacity:0}}
#confetti{position:fixed;inset:0;pointer-events:none;z-index:70}
.modal{position:fixed;inset:0;background:#05061199;display:grid;place-items:center;z-index:80;padding:16px}
.modal[hidden]{display:none}
.mbox{background:var(--panel);border:1px solid var(--line);border-radius:20px;max-width:720px;width:100%;max-height:86vh;overflow:auto;padding:22px}
.mbox h2{margin:0 0 4px;font-size:24px}
.mbox>p{margin:0 0 16px;color:var(--mute)}
.blist{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.bitem{display:flex;gap:12px;align-items:center;background:var(--grid);border-radius:14px;padding:10px}
.bitem b{display:block;font-size:14.5px}
.bitem span{font-size:12.5px;color:var(--mute)}
.mclose{float:right;width:36px;height:36px;border-radius:10px;border:1px solid var(--line)}
`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  const LEVELS = ['Stargazer', 'Apprentice', 'Explorer', 'Builder', 'Pathfinder', 'Navigator', 'Architect', 'Wizard', 'Master', 'Legend', 'Supernova'];
  const xpFor = n => 100 * n * (n - 1) / 2; // XP needed to reach level n
  const levelOf = xp => { let n = 1; while (xp >= xpFor(n + 1)) n++; return n; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dayNum = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = id => document.getElementById(id);

  const HUES = ['#5ef2c2', '#8fb3ff', '#ffd166', '#ff8fa3', '#b18cff', '#6fe3ff', '#ffb36b', '#9cf27a', '#f78cff', '#7aa2ff'];
  function medal(label, hue, on, size) {
    return `<svg class="medal${on ? '' : ' off'}" viewBox="0 0 64 64"${size ? ` style="width:${size}px;height:${size}px"` : ''} aria-hidden="true">
      <path d="M20 2h8l4 14-8 2zM44 2h-8l-4 14 8 2z" fill="${on ? '#ff7a7a' : '#555b85'}"/>
      <path d="M32 12l17 10v20L32 52 15 42V22z" fill="${on ? hue : '#2c3263'}" stroke="${on ? '#fff8' : '#3a4080'}" stroke-width="2"/>
      <path d="M32 18l12 7v14l-12 7-12-7V25z" fill="#0d102444"/>
      <text x="32" y="38" text-anchor="middle" font-size="${label.length > 2 ? 10 : 14}" font-weight="800" fill="${on ? '#0d1024' : '#8a90c0'}" font-family="system-ui,sans-serif">${esc(label)}</text></svg>`;
  }

  let C = null, G = null;
  const save = () => { try { localStorage.setItem(C.key, JSON.stringify(G)); } catch (e) { /* storage unavailable */ } };
  function load() {
    let g = null; try { g = JSON.parse(localStorage.getItem(C.key)); } catch (e) { /* ignore */ }
    G = Object.assign({ xp: 0, seen: {}, solved: {}, hinted: {}, clean: 0, errors: 0, badges: [], days: [], done: {} }, g || {});
  }
  const doneSet = () => C.getDone();

  /* ---------- badges ---------- */
  function badgeDefs() {
    const n = C.lessons.length;
    const defs = [
      { id: 'first', label: '1', name: 'First Light', desc: 'Finish your first lesson', test: () => doneSet().size >= 1 },
      { id: 'half', label: '½', name: 'Halfway There', desc: `Finish ${Math.ceil(n / 2)} lessons`, test: () => doneSet().size >= Math.ceil(n / 2) },
      { id: 'grad', label: '★', name: 'Graduate', desc: 'Finish every lesson', test: () => doneSet().size >= n },
      { id: 'sharp', label: '◎', name: 'Sharpshooter', desc: 'Solve 5 exercises without a hint', test: () => G.clean >= 5 },
      { id: 'sharp2', label: '◎◎', name: 'Eagle Eye', desc: 'Solve 20 exercises without a hint', test: () => G.clean >= 20 },
      { id: 'bugs', label: '!', name: 'Bug Hunter', desc: 'Meet 10 error messages', test: () => G.errors >= 10 },
      { id: 'streak3', label: '3', name: 'On a Roll', desc: 'Study 3 days in a row', test: () => streak() >= 3 },
      { id: 'streak7', label: '7', name: 'Unstoppable', desc: 'Study 7 days in a row', test: () => streak() >= 7 },
      { id: 'owl', label: '☾', name: 'Night Owl', desc: 'Study after 10 pm', test: () => new Date().getHours() >= 22 }
    ];
    C.chapters.forEach((ch, i) => defs.push({ id: 'ch' + i, label: String(i + 1), name: `${ch}`, desc: `Complete world ${i + 1}: ${ch}`, chapter: i, test: () => C.lessons.every((L, li) => L.c !== i || doneSet().has(li)) }));
    return defs;
  }
  const hueOf = (d, i) => d.chapter != null ? HUES[d.chapter % HUES.length] : HUES[(i + 3) % HUES.length];
  function checkBadges() {
    badgeDefs().forEach((d, i) => {
      if (!G.badges.includes(d.id) && d.test()) {
        G.badges.push(d.id); save();
        toast(`${medal(d.label, hueOf(d, i), true)}<div>Badge unlocked<small>${esc(d.name)}</small></div>`, 'gold');
        confetti();
      }
    });
  }

  /* ---------- XP, levels, streaks ---------- */
  function streak() {
    const ds = [...new Set(G.days)].sort().map(dayNum);
    if (!ds.length) return 0;
    let s = 1;
    for (let i = ds.length - 1; i > 0; i--) { if (ds[i] - ds[i - 1] === 1) s++; else break; }
    return dayNum(today()) - ds[ds.length - 1] > 1 ? 0 : s;
  }
  function addXp(n, why) {
    const before = levelOf(G.xp);
    G.xp += n;
    if (!G.days.includes(today())) G.days.push(today());
    save();
    toast(`<div>+${n} XP<small>${esc(why)}</small></div>`);
    const after = levelOf(G.xp);
    if (after > before) { toast(`<div>Level ${after}!<small>New rank: ${esc(LEVELS[Math.min(after - 1, LEVELS.length - 1)])}</small></div>`, 'gold'); confetti(); }
    checkBadges(); hud();
  }

  /* ---------- toasts & confetti ---------- */
  function toast(html, cls) {
    let box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'toast' + (cls ? ' ' + cls : ''); t.innerHTML = html;
    box.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 450); }, cls ? 3600 : 1800);
    while (box.children.length > 4) box.firstChild.remove();
  }
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cv = $('confetti');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv); }
    const ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const P = Array.from({ length: 120 }, () => ({ x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - 0.5) * 14, vy: Math.random() * -12 - 2, c: HUES[Math.floor(Math.random() * HUES.length)], s: Math.random() * 6 + 3, r: Math.random() * 6 }));
    let f = 0;
    const tick = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= 0.99; p.r += 0.2; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (++f < 110) requestAnimationFrame(tick); else ctx.clearRect(0, 0, cv.width, cv.height);
    };
    tick();
  }

  /* ---------- HUD in the header ---------- */
  function hud() {
    const el = $('hud'); if (!el) return;
    const lv = levelOf(G.xp), lo = xpFor(lv), hi = xpFor(lv + 1);
    el.innerHTML = `<button class="hchip" id="hudLevel" title="${G.xp} XP"><span>Lv ${lv}</span><span class="mini"><i style="width:${(G.xp - lo) / (hi - lo) * 100}%"></i></span><span class="t">${G.xp} XP</span></button><span class="hchip" title="Days in a row"><svg class="fl" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/></svg>${streak()}</span><button class="hchip" id="hudBadges" title="Badges"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" stroke-width="2"><circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 8 5-3 5 3-1.5-8"/></svg>${G.badges.length}</button>`;
    $('hudBadges').onclick = showBadges; $('hudLevel').onclick = () => C.openMap();
  }
  function showBadges() {
    let m = $('badgeModal');
    if (!m) { m = document.createElement('div'); m.className = 'modal'; m.id = 'badgeModal'; document.body.appendChild(m); m.addEventListener('click', e => { if (e.target === m || e.target.closest('.mclose')) m.hidden = true; }); }
    const defs = badgeDefs();
    m.innerHTML = `<div class="mbox" role="dialog" aria-label="Badges"><button class="mclose" aria-label="Close">✕</button><h2>Badges</h2><p>${G.badges.length} of ${defs.length} unlocked</p><div class="blist">${defs.map((d, i) => `<div class="bitem">${medal(d.label, hueOf(d, i), G.badges.includes(d.id))}<div><b>${esc(d.name)}</b><span>${esc(d.desc)}</span></div></div>`).join('')}</div></div>`;
    m.hidden = false;
  }

  /* ---------- the level map ---------- */
  function nextLesson() { const d = doneSet(); const i = C.lessons.findIndex((_, li) => !d.has(li)); return i < 0 ? 0 : i; }
  function renderMap() {
    const el = $('mapView'); if (!el) return;
    const d = doneSet(), cur = nextLesson(), lv = levelOf(G.xp), lo = xpFor(lv), hi = xpFor(lv + 1);
    const pct = Math.round(d.size / C.lessons.length * 100);
    const defs = badgeDefs();
    el.innerHTML = `<div class="mapwrap" style="display:block"><div class="hero"><div><h1>${esc(C.title)}</h1><p>${esc(C.tagline)}</p></div>
      <svg class="moon" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="32" fill="#ffe7a3"/><circle cx="56" cy="32" r="28" fill="var(--bg)"/><circle cx="30" cy="50" r="4" fill="#f2d27e"/><circle cx="24" cy="36" r="2.5" fill="#f2d27e"/></svg></div></div><div class="mapwrap"><div>
      ${C.chapters.map((ch, ci) => {
        const ls = C.lessons.map((L, i) => ({ L, i })).filter(o => o.L.c === ci);
        const got = ls.filter(o => d.has(o.i)).length;
        return `<section class="mworld"><div class="wb">${medal(String(ci + 1), HUES[ci % HUES.length], got === ls.length)}<div><small>World ${ci + 1}</small><h2>${esc(ch)}</h2></div><span class="wp">${got}/${ls.length}</span></div><div class="trail" data-ch="${ci}" style="height:${ls.length * 112 + 40}px"></div></section>`;
      }).join('')}
    </div>
    <aside class="side2">
      <div class="pc"><div class="lvl"><div class="ring"><svg viewBox="0 0 74 74" width="74" height="74"><circle cx="37" cy="37" r="31" fill="none" stroke="var(--grid)" stroke-width="8"/><circle cx="37" cy="37" r="31" fill="none" stroke="var(--acc)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 31}" stroke-dashoffset="${2 * Math.PI * 31 * (1 - (G.xp - lo) / (hi - lo))}" transform="rotate(-90 37 37)"/></svg><b>${lv}</b></div>
        <div><strong>${esc(LEVELS[Math.min(lv - 1, LEVELS.length - 1)])}</strong><span>${G.xp} XP · ${hi - G.xp} XP to level ${lv + 1}</span></div></div>
        <div class="xpbar"><i style="width:${pct}%"></i></div><div style="font-size:12.5px;color:var(--mute);margin-top:6px">${d.size} of ${C.lessons.length} lessons · ${pct}% of the map</div>
        <div class="stats"><div><b>${streak()}</b><span>day streak</span></div><div><b>${G.badges.length}</b><span>badges</span></div><div><b>${Object.keys(G.solved).length}</b><span>solved</span></div></div>
        <button class="go" id="mapGo">${d.size ? 'Continue' : 'Start'}: ${esc(C.lessons[cur].t)} <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>
      <div class="pc"><h3>Badges</h3><div class="bgrid">${defs.slice(0, 8).map((b, i) => `<button data-badges>${medal(b.label, hueOf(b, i), G.badges.includes(b.id))}${esc(b.name)}</button>`).join('')}</div><button class="linkb" data-badges>See all ${defs.length} badges →</button></div>
      <div class="pc"><h3>How to earn XP</h3><div style="font-size:14px;line-height:1.7">New step read <b style="color:var(--acc)">+10</b><br>Exercise solved <b style="color:var(--acc)">+50</b>, without a hint <b style="color:var(--gold)">+25</b><br>Lesson finished <b style="color:var(--acc)">+30</b></div></div>
    </aside></div>`;
    $('mapGo').onclick = () => C.open(cur);
    el.querySelectorAll('[data-badges]').forEach(b => { b.onclick = showBadges; });
    drawTrails();
  }
  function drawTrails() {
    const d = doneSet(), cur = nextLesson();
    document.querySelectorAll('#mapView .trail').forEach(tr => {
      const ci = +tr.dataset.ch, W = tr.clientWidth;
      const ls = C.lessons.map((L, i) => ({ L, i })).filter(o => o.L.c === ci);
      const amp = W < 560 ? 0.2 : 0.3;
      const pts = ls.map((o, j) => ({ x: W * (0.5 + amp * Math.sin(j * 1.15 + ci * 0.9)), y: 56 + j * 112, o }));
      const seg = (a, b) => { const my = (a.y + b.y) / 2; return `C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`; };
      let base = '', lit = '';
      pts.forEach((p, j) => { if (j) { base += seg(pts[j - 1], p); if (d.has(pts[j - 1].o.i) && d.has(p.o.i)) lit += `M${pts[j - 1].x} ${pts[j - 1].y} ` + seg(pts[j - 1], p); } else base = `M${p.x} ${p.y} `; });
      tr.innerHTML = `<svg width="${W}" height="${tr.clientHeight}"><path class="base" d="${base}"/>${lit ? `<path class="lit" d="${lit}"/>` : ''}</svg>` + pts.map(p => {
        const i = p.o.i, isD = d.has(i), isC = i === cur && !isD, left = p.x > W * 0.5;
        return `<button class="node${isD ? ' dn' : ''}${isC ? ' cur' : ''}" style="left:${p.x}px;top:${p.y}px" data-open="${i}" aria-label="Lesson ${i + 1}: ${esc(p.o.L.t)}${isD ? ' (done)' : ''}">${i + 1}${isD ? '<span class="st"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3 7 7 .6-5.4 4.7 1.7 7.2L12 17.8 5.7 21.5l1.7-7.2L2 9.6 9 9z"/></svg></span>' : ''}</button>${isC ? `<span class="you" style="left:${p.x}px;top:${p.y}px">YOU ARE HERE</span>` : ''}<span class="nlabel${left ? ' l' : ''}" data-open="${i}" style="top:${p.y}px;max-width:${Math.max(90, Math.min(210, (left ? p.x : W - p.x) - 52))}px;${left ? `right:${W - p.x + 46}px` : `left:${p.x + 46}px`}">${esc(p.o.L.t)}<small>${p.o.L.steps.length} steps${isD ? ' · done' : ''}</small></span>`;
      }).join('');
    });
    document.querySelectorAll('#mapView [data-open]').forEach(b => { b.onclick = () => C.open(+b.dataset.open); });
  }

  root.GAME = {
    init(cfg) {
      C = cfg; load();
      if (!G.days.includes(today())) { G.days.push(today()); save(); }
      hud();
      const ro = new ResizeObserver(() => { if (!$('mapView').hidden) drawTrails(); }); ro.observe($('mapView'));
      setTimeout(checkBadges, 600);
    },
    renderMap, hud,
    stepSeen(l, s) { const k = l + '-' + s; if (!G.seen[k]) { G.seen[k] = 1; addXp(10, 'New step'); } },
    hinted(l, s) { G.hinted[l + '-' + s] = 1; save(); },
    solved(l, s) {
      const k = l + '-' + s; if (G.solved[k]) return;
      G.solved[k] = 1;
      const clean = !G.hinted[k];
      if (clean) G.clean++;
      addXp(clean ? 75 : 50, clean ? 'Solved without a hint' : 'Exercise solved');
    },
    lessonDone(l) { if (!G.done[l]) { G.done[l] = 1; addXp(30, 'Lesson finished'); } else checkBadges(); },
    error() { G.errors++; save(); checkBadges(); },
    medal
  };
})(this);
