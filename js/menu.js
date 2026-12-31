// Title screen and song list: the parts that should feel like a game, not an app.
{
const $ = id => document.getElementById(id), el = PF.el, calm = matchMedia('(prefers-reduced-motion:reduce)');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = c => `rgb(${c.map(Math.round).join()})`;
const HUES = ['#2f9bff', '#ff8a1f', '#19b38a', '#ff4fa3', '#8b5cff', '#e23b4e'], INK = '#14101f', GAP = 84;
const hue = s => s.color || PF.song(s.base)?.color || HUES[[...s.id].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];
const SING = [0, 3, 1, 2, 3, 0, 2, 1];

const M = PF.menu = {
  mode: 'play', on: false, i: 0, list: [], sel: 0, pos: 0, to: 0, vel: 0, beat: -1, col: rgb('#6a35e0'), busy: 0,
  // One tap wakes the sound, then everything slams in.
  begin() { if (this.on) return; this.on = true; $('title').classList.remove('idle'); PF.audio.unlock(); PF.audio.ui('ok'); PF.audio.menu(true); flash(); this.pick(0, true); },
  pick(i, quiet) { const b = [...$('menu').children]; this.i = (i + b.length) % b.length; b.forEach((x, n) => x.classList.toggle('on', n === this.i)); if (!quiet) { PF.audio.ui('move'); this.pose(1 + (this.up || 0)); } },
  pose(d) { Object.assign(PF.stage.p, { dir: d, at: performance.now(), until: performance.now() + 330, miss: false }); },
  // The chosen line flickers before the screen changes.
  confirm(node, go) { if (this.busy) return; this.busy = 1; PF.audio.ui('ok'); node?.classList.add('hit'); setTimeout(() => { this.busy = 0; node?.classList.remove('hit'); go(); }, calm.matches ? 0 : 260); },
  go() { const b = $('menu').children[this.i]; this.pose(2); this.confirm(b, () => { const m = b.dataset.m; if (m === 'play' || m === 'make') { this.mode = m; PF.show('home'); } else PF.show(m); }); },
  open() {
    const mine = PF.songs.filter(s => s.custom).reverse(), own = PF.songs.filter(s => !s.custom), make = this.mode === 'make'; $('hmTitle').textContent = make ? 'Create' : 'Free play';
    this.list = make ? [{ id: '+', title: 'New song', sub: 'Start with your music', color: '#19b38a' }, ...mine, ...own] : [...own, ...mine];
    const nodes = this.list.map((s, i) => { const t = el('b', { textContent: s.title }), b = el('button', { className: 'song' }, el('span', { className: 'sx' }, t, el('small', { textContent: this.sub(s) }))); t.style.fontSize = PF.clamp(560 / Math.max(8, s.title.length), 21, 40) + 'px'; if (s.id === '+') b.append(el('i', { textContent: '+' })); else { const h = PF.head(PF.fx.base(s).o.src); if (h) b.append(h); } b.onclick = e => { if (e.detail === 0) this.tap(i); }; return b; });
    $('list').replaceChildren(...nodes); let k = this.list.findIndex(s => s.id === PF.set.song); if (k < 0 || (make && !mine.length)) k = 0; this.sel = -1; this.pos = this.to = k; this.vel = 0; this.select(k, true); this.place();
  },
  sub(s) { if (s.sub) return s.sub; const mb = s.mb ? `${s.mb} MB` : ''; if (this.mode === 'make') return s.custom ? [`${s.notes.length} notes`, mb].filter(Boolean).join(', ') : 'Make a remix'; return s.custom ? mb || 'Your song' : `vs ${s.foeName}`; },
  select(k, quiet) {
    if (k === this.sel) return; this.sel = k; const s = this.list[k]; this.arm = 0; if (!quiet) PF.audio.ui('move'); [...$('list').children].forEach((b, i) => b.classList.toggle('on', i === k));
    if (s.id !== '+') { PF.set.song = s.id; PF.save(); } $('diff').hidden = this.mode === 'make' || !!s.custom; $('del').hidden = !(this.mode === 'make' && s.custom); $('del').classList.remove('red'); this.best();
  },
  best() { const s = this.list[this.sel], r = PF.best[s.id + (s.custom ? '' : PF.set.diff)]; $('hmBest').textContent = this.mode === 'play' ? r ? `Best ${r.score.toLocaleString()} (${r.rank})` : 'No score yet' : ''; for (const b of $('diff').children) b.setAttribute('aria-pressed', b.dataset.d === PF.set.diff); },
  move(d) { this.to = PF.clamp(this.sel + d, 0, this.list.length - 1); this.vel = 0; if (this.to === this.sel) return; this.select(this.to); },
  tap(i) { if (i === this.sel) this.ok(); else { this.to = i; this.vel = 0; this.select(i); } },
  ok() { const s = this.list[this.sel], b = $('list').children[this.sel]; this.confirm(b, () => { if (this.mode === 'play') PF.start(s); else if (s.id === '+') { $('imErr').textContent = ''; PF.show('import'); } else PF.edit(s); }); },
  async remove() {
    const s = this.list[this.sel]; if (!s?.custom) return; if (!this.arm) { this.arm = 1; $('del').classList.add('red'); return PF.toast(`Tap the bin again to delete ${s.title}`); }
    await PF.db.del('songs', s.id); for (const k of [s.inst, s.voices]) if (k && !PF.songs.some(x => x !== s && (x.inst === k || x.voices === k))) PF.files.del(k); PF.songs.splice(PF.songs.indexOf(s), 1); PF.set.song = PF.songs[0].id; PF.save(); this.open();
  },
  // List lines sit on a diagonal and spring into place.
  place() { const H = $('list').clientHeight, y0 = H / 2; [...$('list').children].forEach((b, i) => { const d = i - this.pos, a = Math.abs(d); b.style.visibility = a * GAP > H / 2 + 60 ? 'hidden' : ''; b.style.transform = `translate(${Math.max(12, 44 + d * 18 - Math.min(1, a) * 14).toFixed(1)}px,${(y0 + d * GAP - 36).toFixed(1)}px) scale(${(1 - Math.min(1, a) * .14).toFixed(3)})`; }); },
  slide(dt) {
    if (this.drag) return; const n = this.list.length - 1; if (Math.abs(this.vel) > .0012) { this.pos += this.vel * dt; this.vel *= Math.exp(-dt / 260); if (this.pos < -.3 || this.pos > n + .3) this.vel = 0; this.to = PF.clamp(Math.round(this.pos), 0, n); if (this.to !== this.sel) this.select(this.to); }
    else { this.vel = 0; const d = this.to - this.pos; if (Math.abs(d) < .001) { this.pos = this.to; return; } this.pos += d * (1 - Math.exp(-dt / 62)); }
    this.place();
  },
  draw(g, W, H, dt, scr) {
    const now = performance.now(), bt = PF.audio.menuBeat(now), b = calm.matches ? 0 : Math.max(0, 1 - bt % 1 * 2.2), wide = W > H * 1.05, L = this.list[this.sel];
    this.col = mix(this.col, rgb(scr === 'title' ? '#6a35e0' : hue(L)), 1 - Math.exp(-dt / 140));
    const base = mix(this.col, [20, 16, 31], .16), lite = mix(this.col, [255, 255, 255], .14); g.fillStyle = css(base); g.fillRect(0, 0, W, H);
    g.fillStyle = css(lite); g.beginPath(); g.moveTo(0, H * .36); g.lineTo(W, H * .36 - W * .32); g.lineTo(W, H * .74 - W * .3); g.lineTo(0, H * .74); g.fill();
    // arrows drifting behind everything
    const S = 92, o = calm.matches ? 0 : now / 38 % (S * 2); g.fillStyle = 'rgba(255,255,255,.07)'; for (let y = -2; y * S < H + S * 2; y++) for (let x = -2; x * S < W + S * 2; x++) { if ((x + y) & 1) continue; const l = ((x + 40) / 1 + (y + 40) * 3 >> 1) & 3; PF.arrow(g, x * S + o - S, y * S + o - S, 27, l); g.fill(); }
    if (scr === 'title') {
      if (Math.floor(bt) !== this.beat) { this.beat = Math.floor(bt); if (this.on && now > PF.stage.p.until && this.beat % 8 > 3) this.pose(SING[this.beat & 7]); $('logo').animate?.(calm.matches ? [] : [{ scale: 1.05 }, { scale: 1 }], 260); }
      const k = Math.min(H * (wide ? .0027 : .00205), W * (wide ? .0016 : .0036)), x = wide ? W * .6 : W * .71, y = wide ? H * .97 : H - 124; g.fillStyle = INK; g.beginPath(); g.moveTo(0, y - 18); g.lineTo(W, y - 46); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      const src = PF.set.me || 'ace'; PF.stage.view = { w: W, h: H, s: k, r: 0, cx: 500, cy: 0, m: [k, 0, 0, k, x, y] }; PF.stage.veil = 1; g.save(); g.translate(x, y); g.scale(k, k); PF.stage.item(g, 'p', { v: 1, a: 1, x: 0, y: 0, s: 1, sf: 1, src }, bt, b); g.restore();
    } else { this.slide(dt); g.fillStyle = INK; g.beginPath(); if (!wide) { g.moveTo(0, H - 150); g.lineTo(W, H - 176); g.lineTo(W, H); g.lineTo(0, H); } else { g.moveTo(W - 350, H); g.lineTo(W - 310, 0); g.lineTo(W, 0); g.lineTo(W, H); } g.fill(); }
  },
};
function flash() { const f = $('flash'); if (calm.matches || !PF.set.flash) return; f.hidden = false; f.animate([{ opacity: .85 }, { opacity: 0 }], 420).onfinish = () => { f.hidden = true; }; }

const on = (id, f) => $(id).addEventListener('click', f);
$('title').addEventListener('click', e => { if (!M.on && !e.target.closest('#full')) M.begin(); });
[...$('menu').children].forEach((b, i) => b.addEventListener('click', () => { if (!M.on || M.busy) return; M.pick(i, true); M.go(); }));
on('mUp', () => { M.up = 1; M.pick(M.i - 1); M.up = 0; }); on('mDown', () => M.pick(M.i + 1)); on('mOk', () => { if (M.on) M.go(); });
on('hUp', () => M.move(-1)); on('hDown', () => M.move(1)); on('go', () => M.ok()); on('hBack', () => PF.show('title')); on('del', () => M.remove());
for (const b of $('diff').children) b.addEventListener('click', () => { PF.set.diff = b.dataset.d; PF.save(); M.best(); });
{ const c = $('list'); let p = null;
  c.addEventListener('pointerdown', e => { if (p) return; p = { id: e.pointerId, y: e.clientY, s: M.pos, go: false, ly: e.clientY, lt: e.timeStamp, v: 0, b: e.target.closest('.song') }; M.vel = 0; M.drag = true; });
  addEventListener('pointermove', e => { if (p?.id !== e.pointerId) return; const d = e.clientY - p.y; if (!p.go && Math.abs(d) < 8) return; p.go = true; const n = M.list.length - 1; let q = p.s - d / GAP; if (q < 0) q *= .35; if (q > n) q = n + (q - n) * .35; M.pos = q; const dt = Math.max(1, e.timeStamp - p.lt); p.v = p.v * .5 - (e.clientY - p.ly) / GAP / dt * .5; p.ly = e.clientY; p.lt = e.timeStamp; M.to = PF.clamp(Math.round(q), 0, n); if (M.to !== M.sel) M.select(M.to); M.place(); });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (p?.id !== e.pointerId) return; const q = p; p = null; M.drag = false; if (q.go) { if (e.timeStamp - q.lt < 70) M.vel = PF.clamp(q.v, -.02, .02); } else if (k === 'pointerup' && q.b) M.tap([...c.children].indexOf(q.b)); });
  c.addEventListener('wheel', e => M.move(Math.sign(e.deltaY)), { passive: true }); }
addEventListener('keydown', e => { const s = document.body.dataset.s, d = { ArrowUp: -1, ArrowDown: 1 }[e.code], ok = e.code === 'Enter' && !e.target.closest('button'); if (s === 'title') { if (!M.on) { if (e.code === 'Enter' || e.code === 'Space') M.begin(); } else if (d) M.pick(M.i + d); else if (ok) M.go(); } else if (s === 'home') { if (d) M.move(d); else if (ok) M.ok(); else if (e.code === 'Escape') PF.show('title'); } });

// Every button answers with a sound.
document.addEventListener('click', e => { const b = e.target.closest('button,.pick,.sw input,summary'); if (!b || b.disabled || b.closest('#title,#list') || ['edPlay', 'go', 'hUp', 'hDown', 'cal', 'sgTap'].includes(b.id) || b.classList.contains('pad') || PF.editor.playing) return; PF.audio.ui(['back', 'home', 'close', 'x'].includes(b.dataset.i) ? 'back' : b.classList.contains('red') ? 'del' : b.matches('.green,.big,.go') ? 'ok' : 'tap'); }, true);
}
