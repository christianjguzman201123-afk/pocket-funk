// Screens, input and the frame loop.
{
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d'), sc = $('sc'), sg = sc.getContext('2d');
let W = 0, H = 0, dpr = 1, game = null, screen = '', prev = 0, last = null, token = 0;
function size() { dpr = Math.min(PF.cap || 2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; for (const c of [cv, sc]) { c.width = W * dpr; c.height = H * dpr; } if (PF.editor) PF.editor.over = null; }
addEventListener('resize', size);
// Screens change at once; a slanted wipe in the new room's color covers the cut.
const ROOM = { title: '#6a35e0', home: '#2f9bff', import: '#1f5f96', chars: '#97345f', settings: '#3a4370', editor: '#3b4694', maker: '#97345f', load: '#14101f', play: '#14101f' }, MENU = ['title', 'home', 'import', 'chars', 'settings'];
PF.wipe = c => { const w = $('wipe'); if (calm.matches) return; w.style.setProperty('--w', c); w.className = ''; void w.offsetWidth; w.className = 'go'; };
function show(s) { const was = screen; if (s !== was && ROOM[s] && was !== 'pause') PF.wipe(ROOM[s]); screen = s; if (PF.menu.on) { const m = MENU.includes(s); if (m !== MENU.includes(was) || !m) PF.audio.menu(m); } for (const e of document.querySelectorAll('.scr')) e.hidden = e.id !== s; $('pauseBtn').hidden = s !== 'play'; document.body.dataset.s = s; if (s === 'title' || s === 'home') PF.stage.reset(); if (s === 'home') PF.menu.open(); if (s === 'title') PF.sprites.need([PF.set.me || 'ace'].filter(i => PF.sprites.recs.has(i))); if (s === 'chars') PF.charsUI(); }
PF.show = s => show(s);
let toastT; const toast = PF.toast = function (m) { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 3200); };

async function start(song, opt = {}) {
  const my = ++token; last = { song, opt }; PF.audio.unlock(); game?.stop(); game = null; show('load');
  await new Promise(r => setTimeout(r, 40));
  try {
    const chart = PF.chart.build(song, PF.set.diff), stems = await PF.audio.load(song, chart); await PF.sprites.need(PF.fx.sprites(song)); if (my !== token) return;
    PF.sprites.flush(PF.fx.sprites(song)); await PF.audio.unlock();
    game = new PF.Play(song, PF.set.diff, chart, stems, { ...opt, onDead: () => setTimeout(() => screen === 'play' && show('dead'), 900), onEnd: done }); show('play');
    if (document.hidden) pause();
  } catch (e) { console.error(e); if (my === token) { show(opt.test ? 'editor' : 'home'); toast('This song could not be loaded. Its audio format may not be supported here.'); } }
}
function done(r) {
  const s = last.song; if (last.opt.test) return leave();
  const k = s.id + (s.custom ? '' : PF.set.diff), rec = !r.bot && !(PF.best[k]?.score >= r.score); if (rec) { PF.best[k] = { score: r.score, rank: r.rank }; PF.save(); }
  $('rank').textContent = r.rank; $('resTitle').textContent = s.title; $('resScore').textContent = r.score.toLocaleString(); $('resNote').textContent = r.bot ? 'Autoplay, so no score saved' : rec ? 'New best' : `Best ${PF.best[k].score.toLocaleString()}`;
  $('resRows').innerHTML = [['Accuracy', r.acc.toFixed(1) + '%'], ['Best combo', r.max], ['Sick', r.cnt[0]], ['Good', r.cnt[1]], ['Bad', r.cnt[2]], ['Awful', r.cnt[3]], ['Missed', r.miss]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); show('result');
}
function pause() { if (game?.pause()) show('pause'); }
function leave() { token++; const t = last?.opt.test; game?.stop(); game = null; show(t ? 'editor' : 'home'); if (t) PF.editor.returned(); }
PF.leaveEditor = () => { PF.audio.free(); PF.menu.mode = 'make'; show('home'); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (PF.menu.on && MENU.includes(screen)) PF.audio.menu(true); } else { PF.audio.menu(false); pause(); if (screen === 'editor') { PF.editor.stop(); PF.editor.save(); } } });
const on = (id, f) => $(id).addEventListener('click', f);
on('pauseBtn', pause);
on('resume', async () => { show('play'); await game?.resume(); });
for (const i of ['retry1', 'retry2', 'retry3']) on(i, () => start(last.song, last.opt));
for (const i of ['quit1', 'quit2', 'quit3']) on(i, leave);
for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => show(b.dataset.go));
on('full', async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { toast('Full screen is not available in this browser.'); } });

// Input. Each finger owns a lane and can slide to another one.
const fingers = new Map(), lane = x => { const c = H > W * 1.05 ? Math.min(W / 4.15, H * .13) : W / 4; return Math.max(0, Math.min(3, Math.floor((x - W / 2) / c + 2))); };
const stamp = e => { const n = performance.now(); return Math.abs(n - e.timeStamp) < 300 ? e.timeStamp : n; };
const release = l => { if (![...fingers.values()].includes(l)) game?.up(l); };
cv.addEventListener('pointerdown', e => { if (screen !== 'play') return; e.preventDefault(); const l = lane(e.clientX); fingers.set(e.pointerId, l); game?.down(l, stamp(e)); });
addEventListener('pointermove', e => { const o = fingers.get(e.pointerId); if (o === undefined) return; const l = lane(e.clientX); if (l !== o) { fingers.set(e.pointerId, l); release(o); game?.down(l, stamp(e)); } });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { const l = fingers.get(e.pointerId); if (l === undefined) return; fingers.delete(e.pointerId); release(l); });
for (const k of ['touchstart', 'touchmove']) cv.addEventListener(k, e => e.preventDefault(), { passive: false });
addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });
// Stop the page itself from zooming or rubber-banding under your fingers.
for (const k of ['gesturestart', 'dblclick']) document.addEventListener(k, e => e.preventDefault(), { passive: false });
const KEY = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
addEventListener('keydown', e => { if (screen === 'editor' && !e.repeat && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { const E = PF.editor; if (E.rec && e.code in KEY) { e.preventDefault(); return E.tapNote(KEY[e.code], stamp(e)); } if (e.code === 'Space') { e.preventDefault(); document.activeElement?.blur?.(); return E.playing ? E.stop() : E.play(); } if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); return e.shiftKey ? E.step(E.redo, E.undo) : E.step(E.undo, E.redo); } } if (e.repeat || screen !== 'play') return; if (e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); return pause(); } if (e.code in KEY) { e.preventDefault(); game?.down(KEY[e.code], stamp(e)); } });
addEventListener('keyup', e => { if (e.code in KEY) { game?.up(KEY[e.code]); if (PF.editor.rec) PF.editor.liftNote(KEY[e.code]); } });

// Settings
const OPT = [['music', 'Menu music'], ['clicks', 'Button sounds'], ['down', 'Notes fall down'], ['ghost', 'Forgive extra taps'], ['hints', 'Show touch columns'], ['ticks', 'Tap sounds'], ['flash', 'Screen flashes'], ['nofail', 'No fail'], ['bot', 'Autoplay']];
$('opts').innerHTML = OPT.map(([k, l]) => `<label class="sw"><span>${l}</span><input type="checkbox" id="set-${k}"></label>`).join('');
for (const [k] of OPT) { const i = $('set-' + k); i.checked = PF.set[k]; i.onchange = () => { PF.set[k] = i.checked; PF.save(); if (k === 'music') PF.audio.menu(i.checked); }; }
function ranges() { PF.form($('setR'), [{ id: 'speed', label: 'Scroll speed', type: 'range', min: .5, max: 2, step: .05, unit: '×' }, { id: 'offset', label: 'Audio offset', type: 'range', min: -200, max: 400, step: 5, unit: ' ms' }], f => PF.set[f.id], (f, v) => { PF.set[f.id] = v; PF.save(); }); }
ranges();
function colors() { PF.form($('setC'), ['Left', 'Down', 'Up', 'Right'].map((label, id) => ({ id, label, type: 'color' })), f => PF.lanes[f.id], (f, v) => { (PF.set.arrows ||= [...PF.lanes])[f.id] = v; PF.paint(); PF.save(); }); }
colors(); on('setCr', () => { PF.set.arrows = null; PF.paint(); PF.save(); colors(); });
// Tap along to twelve clicks; the median error becomes the audio offset.
let cal = null;
on('cal', async e => {
  await PF.audio.unlock(); const c = PF.audio.ctx();
  if (!cal) { PF.audio.menu(false); const t0 = c.currentTime + .6; cal = { t0, d: [] }; for (let i = 0; i < 12; i++) PF.audio.click(t0 + i * .6); $('cal').textContent = 'Tap here on every click'; const me = cal;
    setTimeout(() => { if (cal !== me) return; cal = null; $('cal').textContent = 'Set it by tapping'; if (screen === 'settings') PF.audio.menu(true); const d = me.d.sort((a, b) => a - b); if (d.length < 5) return toast('Not enough taps. Try again and tap on every click.'); PF.set.offset = Math.max(-200, Math.min(400, Math.round(d[d.length >> 1] / 5) * 5)); ranges(); PF.save(); toast(`Offset set to ${PF.set.offset} ms`); }, 8200); return; }
});
$('cal').addEventListener('pointerdown', () => { if (!cal) return; const c = PF.audio.ctx(), x = (c.currentTime - cal.t0) * 1000 - (c.outputLatency || c.baseLatency || 0) * 1000, i = Math.round(x / 600), d = x - i * 600; if (i >= 0 && i < 12) cal.d.push(d); });

PF.edit = s => { show('editor'); PF.editor.open(s); };

// New song: music first, everything else optional.
$('imInst').onchange = e => { const f = e.target.files[0]; $('imPick').textContent = f ? f.name : 'Choose your music'; if (f && !$('imName').value) $('imName').value = f.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ').slice(0, 60); };
$('imForm').addEventListener('submit', async e => {
  e.preventDefault(); const f = i => $(i).files[0], err = m => { $('imErr').textContent = m; }, btn = $('imGo'); err(''); btn.disabled = true; btn.textContent = 'Getting it ready';
  try {
    if (f('imPack')) { const s = await PF.pack.load(await f('imPack').text()); PF.set.song = s.id; PF.save(); e.target.reset(); PF.menu.mode = 'make'; show('home'); return toast(`${s.title} is back`); }
    const text = f('imChart') ? await f('imChart').text() : $('imText').value.trim(), c = text ? PF.chart.parse(text, PF.set.diff) : null;
    if (!f('imInst') && !c) return err('Choose a music file first.');
    await PF.audio.unlock(); const s = { id: PF.uid('c'), custom: true, title: $('imName').value.trim() || c?.title || 'My song', bpm: c?.bpm || 120, start: c?.start || 0, tempo: c?.tempo, speed: c?.speed || 1.6, notes: c?.notes || [], events: c?.events || [], objs: c?.objs || [], place: c?.place || {}, foe: 'amp', bg: c?.bg, bgc: c?.bgc, color: c?.color, mine: c?.mine, file: f('imInst')?.name.slice(0, 60) };
    if (f('imInst')) for (const [i, k, n] of [['imInst', 'inst', 'music'], ['imVox', 'voices', 'vocals']]) { const x = f(i); if (!x) continue; const b = await x.arrayBuffer(); let a; try { a = await PF.audio.decode(b); } catch { return err(`This browser can't play the ${n} file. Try an MP3 version.`); }
      if (k === 'inst' && !c?.bpm) { await new Promise(r => setTimeout(r, 30)); Object.assign(s, PF.listen.tempo(PF.listen.env(a))); } s[k] = PF.uid('f'); await PF.files.put(s[k], b, x.type); }
    else s.base = PF.song(c.base)?.parts ? c.base : PF.songs[0].id;
    PF.addSong(s); const ok = await PF.db.put('songs', s); navigator.storage?.persist?.().catch(() => {}); PF.set.song = s.id; PF.save(); e.target.reset(); $('imPick').textContent = 'Choose your music';
    show('editor'); PF.editor.open(s); toast(!ok ? 'This browser blocks saving, so download a backup before you leave.' : c ? `${s.title} is ready` : `Found ${s.bpm} BPM. Tap Notes to start.`);
  } catch (x) { console.warn(x); err(x.message || 'That file could not be read.'); } finally { btn.disabled = false; btn.textContent = 'Create song'; }
});

// If a phone can't keep up, draw fewer pixels instead of dropping frames.
let slow = 0;
function frame(now) {
  if (now - prev > 25 && now - prev < 200) slow++; else if (slow > 0) slow -= .5; if (slow > 50 && (PF.cap || 2) > 1) { PF.cap = (PF.cap || 2) - .5; slow = 0; size(); }
  const dt = Math.min(60, now - prev || 16); prev = now;
  if (screen === 'editor') PF.editor.frame(dt);
  else {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); sg.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); PF.stage.layer({ left: 0, top: 0, width: W, height: H }, W); const wide = W > H * 1.05, sw = wide ? W - Math.min(420, W * .5) : W, sh = wide ? H : H * .42;
    if (game && ['play', 'pause', 'dead', 'result'].includes(screen)) { if (wide || !game.port) PF.stage.layer({ left: 0, top: 0, width: W, height: wide ? H : H * .41 }, W); game.update(dt); game?.draw(g, W, H, dt, dpr, sg); }
    else if (screen === 'maker') { PF.stage.layer({ left: 0, top: 0, width: sw, height: sh }, sw); PF.maker.draw(sg, sw, sh); }
    else if (screen === 'title' || screen === 'home') PF.menu.draw(sg, W, H, dt, screen);
  }
  PF.stage.sweep();
  requestAnimationFrame(frame);
}
size(); requestAnimationFrame(frame);
Promise.all([PF.db.all('songs'), PF.db.all('chars')]).then(([a, c]) => { c.forEach(r => PF.sprites.add(r)); a.forEach(s => PF.addSong(PF.fix(s))); if (screen === 'home') PF.menu.open(); if (screen === 'title') show('title'); });
show('title');
PF.start = start; Object.defineProperty(PF, 'game', { get: () => game });
}
