// Song editor. One playhead (ed.t) drives everything: the live screen, note grid, keyframe track and forms.
{
const $ = id => document.getElementById(id), el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) n in e && n !== 'list' ? e[n] = v : e.setAttribute(n, v); e.append(...k); return e; };
const EV = PF.fx.EV, GC = { Camera: '#2fc6e6', Screen: '#ffd034', Notes: '#5fdc8c', Sprites: '#ff5a6e', World: '#c79bff' }, KEEP = ['notes', 'events', 'objs', 'place', 'bpm', 'start', 'speed', 'foe', 'me', 'bg', 'bgc', 'color', 'mine', 'tempo'];
const fit = c => { const r = c.getBoundingClientRect(), d = Math.min(PF.cap || 2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, r.width, r.height, r]; };
const fmt = (f, v) => f.show ? f.show(v) : f.type === 'range' ? +(+v).toFixed(2) + (f.unit || '') : v;

// ---- shared form builder ----
PF.form = (host, fields, val, set) => {
  host.replaceChildren(...fields.map(f => {
    const id = 'f-' + host.id + '-' + f.id, lab = el('label', { htmlFor: id, textContent: f.label });
    if (f.type === 'range') { // [◀] a bar you can drag [▶]; holding an arrow keeps going
      const out = el('output'), i = el('input', { type: 'range', id, min: f.min, max: f.max, step: f.step }), bar = el('div', { className: 'ba' }, i, lab, out); let x0 = null, tm, rep, cur, moved;
      const see = v => { cur = v; i.value = v; out.textContent = fmt(f, v); bar.style.setProperty('--p', (v - f.min) / (f.max - f.min)); }, go = (v, exact) => { v = PF.clamp(v, f.min, f.max); v = +(exact ? v : Math.round((v - f.min) / f.step) * f.step + f.min).toFixed(3); if (v === cur) return; see(v); set(f, v); };
      i.oninput = () => { const v = +i.value; see(v); set(f, v); }; see(val(f));
      bar.onpointerdown = e => { x0 = [e.clientX, cur, 0]; moved = 0; }; bar.onpointermove = e => { if (!x0) return; const d = e.clientX - x0[0]; if (!x0[2] && Math.abs(d) < 7) return; if (!x0[2]) { x0[2] = moved = 1; bar.setPointerCapture(e.pointerId); } go(x0[1] + d / bar.clientWidth * (f.max - f.min)); }; bar.onpointerup = bar.onpointercancel = () => { x0 = null; };
      // Tap the bar to type an exact number.
      if (!f.show) bar.onclick = e => { if (moved || e.target.className === 'num' || e.target === i) return; const q = el('input', { className: 'num', type: 'text', inputMode: f.min < 0 ? 'text' : 'decimal', value: +(+cur).toFixed(3), ariaLabel: f.label }); q.onblur = () => { const v = parseFloat(q.value.replace(',', '.')); q.remove(); if (Number.isFinite(v)) go(v, true); }; q.onkeydown = k => { if (k.key === 'Enter') q.blur(); }; bar.append(q); q.focus(); q.select(); };
      const b = (n, s) => { const q = el('button', { type: 'button', ariaLabel: `${f.label} ${s < 0 ? 'down' : 'up'}` }), end = () => { clearTimeout(tm); }; PF.icon(q, n); q.onpointerdown = () => { rep = 0; const run = () => { if (!q.isConnected) return; rep++; go(cur + s * f.step * (rep > 25 ? 5 : 1)); tm = setTimeout(run, 70); }; tm = setTimeout(run, 380); }; q.onpointerup = q.onpointercancel = q.onpointerleave = end; q.onclick = () => { if (!rep) go(cur + s * f.step); rep = 0; }; return q; };
      return el('div', { className: 'st' }, b('lt', -1), bar, b('gt', 1));
    }
    if (f.type === 'sprite' || f.type === 'bg') { const v = val(f), b = el('button', { type: 'button', className: 'spr', id, onclick: () => PF.pick({ bg: f.type === 'bg', title: f.label, done: q => { set(f, q); PF.form(host, fields, val, set); } }) }, PF.thumbEl(v, f.type === 'bg'), el('span', { textContent: PF.bgName(v, f.type === 'bg') }), el('small', { textContent: 'Change' })); return el('div', { className: 'fr' }, lab, b); }
    let c;
    if (f.type === 'text') { c = el('input', { id, value: val(f), maxLength: f.max || 80 }); c.oninput = () => set(f, c.value); }
    else if (f.type === 'color') { c = el('input', { type: 'color', id, value: val(f) }); c.oninput = () => set(f, c.value); }
    else if (f.type === 'check') { c = el('input', { type: 'checkbox', id, checked: !!val(f) }); c.onchange = () => set(f, c.checked ? 1 : 0); return el('div', { className: 'sw' }, lab, c); }
    else { const o = typeof f.opts === 'function' ? f.opts() : f.opts, v = String(val(f)); c = el('select', { id }, ...o.map(([k, n]) => el('option', { value: k, textContent: n }))); if (!o.some(x => String(x[0]) === v)) c.append(el('option', { value: v, textContent: f.type === 'sprite' ? PF.sprites.name(v) : v })); c.value = v; c.onchange = () => set(f, typeof o[0]?.[0] === 'number' ? +c.value : c.value); }
    return el('div', { className: 'fr' }, lab, c);
  }));
};
PF.el = el;
PF.BGS = [['', 'Concert'], ['#000000', 'Black'], ['#ffffff', 'White'], ['#e8456b', 'Red'], ['#1c1f5c', 'Midnight'], ['#ffb3c7', 'Pink']];

const ed = PF.editor = {
  song: null, t: 0, tab: 'hub', side: 'p', snap: 8, target: 'o', tool: 'draw', note: null, sel: null, playing: false, rate: 1, undo: [], redo: [], clip: null,
  get beat() { return 60000 / this.song.bpm; }, get barMs() { return this.beat * 4; }, get st() { return this.barMs / this.snap; }, vel: 0, drag: false, get start() { return this.song.start || 0; },
  get dur() { return this.stems?.dur || Math.max(8000, ...this.song.notes.map(n => n.t + n.d + 2000)); },
  async open(src) {
    this.stop(); const notes = PF.chart.build(src, PF.set.diff).notes.map(({ t, l, d, p }) => ({ t, l, d, ...(p != null && !src.inst && { p }) }));
    this.song = src.custom ? { ...src, notes, events: (src.events || []).map(e => ({ ...e })), objs: (src.objs || []).map(o => ({ ...o })), place: JSON.parse(JSON.stringify(src.place || {})) }
      : { id: PF.uid('c'), custom: true, title: src.title + ' remix', base: src.id, bpm: src.bpm, start: 0, speed: +(src.speed * { easy: .8, normal: 1, hard: 1.25 }[PF.set.diff]).toFixed(2), notes, events: [], objs: [], place: {}, foe: PF.fx.who(src).o };
    this.t = this.start; this.undo = []; this.redo = []; this.sel = null; this.stems = null; this.env = null; this.target = 'o'; this.dirty = false; PF.stage.reset(); this.build(); this.note = null; this.tabTo('hub');
    await this.reload();
  },
  async reload() { const s = this.song; this.ready = (async () => { const st = await PF.audio.load({ ...s, notes: [] }, { notes: [] }); if (this.song.id === s.id) this.stems = st; })(); try { await this.ready; } catch (e) { console.warn(e); PF.toast('The music for this song could not be loaded.'); } await this.sprites(); this.over = null; },
  async sprites() { await PF.sprites.need(PF.fx.sprites(this.song)); this.panel(); },
  build() { const st = this.pv?.st; this.pv = PF.Play.preview(this.song, PF.chart.build(this.song, 'normal')); this.pv.st = st; this.fx0 = PF.fx.compile({ ...this.song, events: [] }); this.over = null; if (this.note && !this.song.notes.includes(this.note)) this.note = null; $('edUndo').disabled = !this.undo.length; $('edRedo').disabled = !this.redo.length; },
  snapS() { return JSON.stringify(Object.fromEntries(KEEP.map(k => [k, this.song[k]]))); },
  // Every change goes through here: undo, live preview and autosave.
  edit(fn, key) {
    const n = Date.now(); if (!key || this.key !== key || n - this.keyAt > 900) { this.undo.push(this.snapS()); if (this.undo.length > 50) this.undo.shift(); this.redo = []; } this.key = key; this.keyAt = n;
    fn(this.song); this.song.events.sort((a, b) => a.t - b.t); this.build(); this.later();
  },
  later() { this.dirty = true; clearTimeout(this.sv); this.sv = setTimeout(() => this.save(), 700); },
  async save() { clearTimeout(this.sv); if (!this.dirty) return; this.dirty = false; const s = this.song; if (!PF.song(s.id)) { PF.set.song = s.id; PF.save(); } s.mb = Math.round((PF.sprites.used() + PF.audio.size()) / 1e6) || 1; PF.addSong(s); const ok = await PF.db.put('songs', s); if (!ok && !this.warned) { this.warned = 1; PF.toast('This browser blocks saving, so download a backup before you leave.'); } },
  step(a, b) { const j = a.pop(); if (!j) return; b.push(this.snapS()); const o = JSON.parse(j), bpm = this.song.bpm; for (const k of KEEP) this.song[k] = o[k]; this.key = null; this.sel = null; this.note = null; this.build(); this.later(); this.sprites(); if (bpm !== this.song.bpm && !this.song.inst) this.reload(); },
  quant(t) { return Math.max(0, this.start + Math.round((t - this.start) / this.st) * this.st); },
  seek(t, exact) { if (this.playing) this.stop(); this.moving = false; this.vel = 0; t = PF.clamp(t, 0, this.dur); this.t = exact ? t : this.quant(t); if (this.tab !== 'events' || !this.sel) this.panel(); },
  // Swiping: the chart and the keyframe track both move the playhead, coast, then settle on the grid.
  scroll(dt) { if (this.drag || !this.moving) return; if (Math.abs(this.vel) > .12) { this.t = PF.clamp(this.t + this.vel * dt, 0, this.dur); this.vel *= Math.exp(-dt / 320); if (this.t <= 0 || this.t >= this.dur) this.vel = 0; return; } const q = Math.min(this.quant(this.t), this.dur), d = q - this.t; if (Math.abs(d) > 1.5) { this.t += d * Math.min(1, dt / 55); return; } this.t = q; this.moving = false; this.vel = 0; this.panel(); },
  grab() { if (this.playing) this.stop(); this.drag = true; this.moving = true; this.vel = 0; if (this.sel) { this.sel = null; this.panel(); } },
  fling(v) { this.drag = false; this.vel = PF.clamp(v, -25, 25); },
  bar() { const a = this.start + Math.floor((this.t - this.start) / this.barMs + .001) * this.barMs; return [a, a + this.barMs]; },
  label(t) { const b = (t - this.start) / this.beat + .001; return b < 0 ? 'Intro' : `${Math.floor(b / 4) + 1}.${Math.floor(b) % 4 + 1}${b % 1 > .05 ? '+' : ''}`; },
  async play(from = this.t, until, lead = 100) {
    this.stop(); await PF.audio.unlock(); try { await this.ready; } catch {} if (!this.stems) return; this.from = from; this.until = until; this.back = until ? from : null; this.ni = this.song.notes.length ? null : 0;
    this.sorted = PF.chart.build(this.song, 'normal').notes; this.ni = this.sorted.findIndex(n => n.t >= from - 2); if (this.ni < 0) this.ni = 1e9; this.ei = this.song.events.findIndex(e => e.t >= from - 2); if (this.ei < 0) this.ei = 1e9; this.lc = 9;
    PF.audio.play(this.stems, from, lead, this.rate); this.playing = true; PF.icon($('edPlay'), 'pause'); $('edPlay').ariaLabel = 'Pause'; this.moving = false; this.vel = 0;
  },
  stop() { if (!this.playing) return; this.playing = false; PF.audio.stop(); PF.icon($('edPlay'), 'play'); $('edPlay').ariaLabel = 'Play'; this.t = this.back ?? this.quant(this.t); this.back = null; if (this.rec) { this.rec = false; document.body.classList.remove('rec'); this.panel(); } if (this.tab !== 'events' || !this.sel) this.panel(); },
  returned() { PF.stage.reset(); this.tabTo('hub'); this.sprites(); },
  tabTo(t) { if (t !== this.tab && !$('editor').hidden) PF.wipe({ hub: '#3b4694', notes: '#23263a', stage: '#1e6069', events: '#5a3791' }[t]); this.stop(); this.moving = false; this.vel = 0; this.tab = t; this.sel = null; this.note = null; $('editor').dataset.tab = t; for (const p of document.querySelectorAll('.pn')) p.hidden = p.id !== 'pn-' + t; $('edTitle').textContent = { hub: 'My song', notes: 'Notes', stage: 'Stage', events: 'Events' }[t]; if (t === 'stage') this.t = 0; else if (this.t < this.start) this.t = this.start; this.panel(); document.querySelector('#pn-' + t).scrollTop = 0; },

  // ---- drawing ----
  frame(dt) {
    if (!this.pv) return; this.scroll(dt);
    if (this.playing) {
      PF.audio.sync(); const p = PF.audio.pos(); if (p < this.from) { const c = Math.ceil((this.from - p) / this.beat); if (this.rec && c !== this.lc) { this.lc = c; PF.audio.count(1); } } this.t = Math.max(this.from, p);
      for (; this.ni < this.sorted.length && this.sorted[this.ni].t <= p; this.ni++) { const n = this.sorted[this.ni]; if (this.rec) continue; if (n.p != null) PF.audio.sing(n, n.l < 4); else if (!this.stems.vp) PF.audio.tick(n.l < 4 ? 900 : 1400, .1); }
      for (; this.ei < this.song.events.length && this.song.events[this.ei].t <= p; this.ei++) if (this.song.events[this.ei].k === 'sfx') PF.audio.sfx(this.song.events[this.ei].v);
      if (p > (this.until ?? this.dur)) this.stop();
    }
    const c = $('edView'); if (c.offsetParent) { const [g, w, h, r] = fit(c), vw = this.vw = this.tab === 'notes' && h > w ? 390 : 800, k = w / vw, d = c.width / w; g.scale(k, k); const F = this.pv.fx; if (this.tab === 'stage' && !this.playing) this.pv.fx = this.fx0; this.pv.clean = this.tab === 'stage' && !this.playing; this.pv.paused = !this.playing && !this.moving; this.pv.seek(this.t, this.dur); PF.stage.layer(r, vw); this.pv.draw(g, vw, h / k, dt, k * d); this.pv.fx = F; if (!this.playing && (this.tab === 'stage' || this.sel?.on)) this.frameBox(g); }
    if (this.tab === 'notes' || this.tab === 'events') { const l = this.label(this.t); $('edTime').textContent = l === 'Intro' ? l : 'Bar ' + l; } else $('edTime').textContent = this.song.title; if (this.tab === 'notes') this.grid(); else if (this.tab === 'events') this.track();
  },
  frameBox(g) { const o = this.pv.st?.objs[this.tab === 'stage' ? this.target : this.sel.on]; if (!o) return; const v = PF.stage.view, b = this.box(o); g.save(); PF.stage.world(g); g.strokeStyle = '#fff'; g.lineWidth = 3 / v.s; g.setLineDash([9 / v.s, 7 / v.s]); g.strokeRect(...b); g.restore(); },
  box(o) { const R = PF.sprites.live.get(o.src), h = (R?.anims ? 300 * (R.rec.size || 1) : 318) * o.s, w = Math.min(500 * o.s, R?.anims ? h * R.base.w / R.base.h : (o.src === 'speaker' ? 130 : 250) * o.s); return [o.x - w / 2, o.y - (o.src === 'speaker' ? 146 * o.s : h), w, o.src === 'speaker' ? 146 * o.s : h]; },
  lanes() { return this.side === 'o' ? [0, 1, 2, 3] : this.side === 'p' ? [4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7]; },
  grid() {
    const [g, W, H] = fit($('edGrid')); if (!W) return; const L = this.lanes(), G = 34, M = 24, cw = this.cw = (W - G - M) / L.length, ch = this.ch = 42, PH = this.PH = Math.round(H * .3), Y = t => PH + (t - this.t) / this.st * ch;
    g.fillStyle = '#1a1c2b'; g.fillRect(0, 0, W, H); const a = Math.max(0, Math.floor((this.t - this.start) / this.st - PH / ch) - 1), z = a + Math.ceil(H / ch) + 3;
    for (let i = a; i <= z; i++) {
      const t = this.start + i * this.st, y = Y(t), b = i * 4 / this.snap, on = Math.abs(b - Math.round(b)) < .01, bar = on && Math.round(b) % 4 === 0; if (t > this.dur) break;
      if (Math.floor(b + .01) % 2 === 0) { g.fillStyle = '#23263a'; g.fillRect(G, y, W - G - M, ch + .5); }
      g.fillStyle = bar ? '#fff' : on ? '#5b628a' : '#353a57'; g.fillRect(G, y - (bar ? 1 : .5), W - G - M, bar ? 2 : 1);
      if (on) { g.fillStyle = bar ? '#fff' : '#a9b0d0'; g.font = bar ? '18px "Lilita One", sans-serif' : '600 14px "Barlow Semi Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(bar ? Math.round(b / 4) + 1 : Math.round(b) % 4 + 1, G / 2 + 2, y); }
      if (this.env) { const e = this.env, j = Math.round(t / 1000 * e.fr); let m = 0; for (let k = j - 1; k < j + 3; k++) m = Math.max(m, e.flux[k] || 0); m = Math.min(1, m / 3) * 10; g.fillStyle = 'rgba(255,208,52,.7)'; g.fillRect(G - m, y - 2, m, 4); }
    }
    for (let x = 1; x < L.length; x++) { g.fillStyle = x === 4 ? '#ffd034' : 'rgba(255,255,255,.09)'; g.fillRect(G + x * cw - (x === 4 ? 1.5 : .5), 0, x === 4 ? 3 : 1, H); }
    const s = Math.min(cw * .92, ch * 1.12), d = Math.min(PF.cap || 2, devicePixelRatio || 1);
    for (const n of this.song.notes) { const x = L.indexOf(n.l); if (x < 0) continue; const y = Y(n.t), h = n.d / this.st * ch; if (y + h < -s || y > H + s) continue; const X = G + (x + .5) * cw;
      if (n.d > 10) { PF.trail(g, X, y, s * .4, h, n.l % 4); PF.rr(g, X - s * .36, y + h - 6, s * .72, 12, 6); g.fillStyle = '#fff'; g.fill(); }
      if (n === this.note) { g.fillStyle = 'rgba(255,255,255,.28)'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; PF.rr(g, X - cw / 2 + 2, y - ch * .56, cw - 4, ch * 1.12, 9); g.fill(); g.stroke(); }
      g.drawImage(PF.noteArt(n.l % 4, 'n', s, d), X - s / 2, y - s / 2, s, s); }
    g.fillStyle = '#ffd034'; g.fillRect(0, PH - 1.5, W - M, 3); g.beginPath(); g.moveTo(0, PH - 9); g.lineTo(12, PH); g.lineTo(0, PH + 9); g.fill();
    // whole-song strip
    const bh = Math.round(H * d), key = bh + ':' + W; if (!this.over || this.okey !== key) { const c = this.over = el('canvas'); this.okey = key; c.width = M * d; c.height = bh; const o = c.getContext('2d'); o.scale(d, d); o.fillStyle = '#0d0b14'; o.fillRect(0, 0, M, H); for (const n of this.song.notes) { o.fillStyle = PF.lanes[n.l % 4]; o.fillRect(5 + n.l * 2.4, n.t / this.dur * H, 2.2, Math.max(1.5, n.d / this.dur * H)); } }
    g.drawImage(this.over, W - M, 0, M, H); const y0 = this.t / this.dur * H; g.fillStyle = 'rgba(255,208,52,.3)'; g.fillRect(W - M, PF.clamp(y0 - 12, 0, H - 24), M, 24); g.fillStyle = '#ffd034'; g.fillRect(W - M, PF.clamp(y0 - 1, 0, H - 2), M, 2);
  },
  shown() { return this.song.events; },
  track() {
    const [g, W, H] = fit($('edTrack')); if (!W) return; const span = this.span = this.barMs * 2, X = this.X = t => W / 2 + (t - this.t) / span * W, t0 = this.t - span / 2; g.fillStyle = '#1a1c2b'; g.fillRect(0, 0, W, H);
    for (let i = Math.max(0, Math.floor((t0 - this.start) / this.beat)); i <= (t0 + span - this.start) / this.beat; i++) { const x = X(this.start + i * this.beat), b = i % 4 === 0; g.fillStyle = b ? '#a9b0d0' : '#353a57'; g.fillRect(x - 1, b ? 0 : 16, 2, H); if (b) { g.fillStyle = '#c3c8e2'; g.font = '600 14px "Barlow Semi Condensed", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('Bar ' + (i / 4 + 1), x + 5, 1); } }
    for (const e of this.shown()) { if (e.t + (+e.d < 100 ? e.d * this.beat : 0) < t0 - 200 || e.t > t0 + span + 200) continue; const x = X(e.t), y = H * .64, r = e === this.sel ? 10 : 8, c = GC[EV[e.k].g]; if (+e.d && +e.d < 100) { g.globalAlpha = .4; g.fillStyle = c; g.fillRect(x, y - 3, X(e.t + e.d * this.beat) - x, 6); g.globalAlpha = 1; } g.fillStyle = c; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.fill(); if (e === this.sel) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); } }
    g.fillStyle = '#ffd034'; g.fillRect(W / 2 - 1.5, 0, 3, H);
  },

  // ---- panels: hub, notes, stage, events ----
  panel() { if (!this.song) return; ({ hub: () => this.pHub(), notes: () => this.pNotes(), stage: () => this.pStage(), events: () => this.pEvents() })[this.tab](); },
  targets(k) { return [...(k && k !== 'swap' && k !== 'pose' ? [['bg', 'Background']] : []), ['o', 'Opponent'], ['p', 'You'], ['spk', 'Speaker'], ...(this.song.objs || []).map(o => [o.id, o.name])]; },
  now() { return PF.fx.eval(this.pv.fx, this.t, this.beat, PF.stage.auto, true); },
  pHub() {
    const s = this.song, n = s.notes.length, k = s.objs.length, e = s.events.length; $('sgName').value = s.title; $('hbN').textContent = n ? `${n} note${n > 1 ? 's' : ''}` : 'Start here'; $('hbN').parentElement.classList.toggle('first', !n); $('hbS').textContent = k ? `Singers and ${k} sprite${k > 1 ? 's' : ''}` : 'Singers and background'; $('hbE').textContent = e ? `${e} event${e > 1 ? 's' : ''}` : 'Camera, moves, effects';
    PF.form($('sgFields'), [{ id: 'bpm', label: 'Beats per minute', type: 'range', min: 40, max: 300, step: 1, unit: '' }, { id: 'speed', label: 'Note speed', type: 'range', min: .5, max: 4, step: .1, unit: '×' }], f => s[f.id], (f, v) => f.id === 'bpm' ? this.regrid({ bpm: v }, 'bpm') : this.edit(q => { q.speed = v; }, 'speed'));
    $('sgTime').hidden = !s.inst; PF.form($('sgTime'), [{ id: 'start', label: 'First beat at', type: 'range', min: 0, max: 5000, step: 5, unit: ' ms' }], () => s.start || 0, (f, v) => this.regrid({ start: v }, 'start'));
    $('sgMusic').textContent = s.inst ? s.file || 'Your music' : `Built-in: ${PF.song(s.base)?.title || 'song'}`; $('sgFind').hidden = !s.inst;
    PF.form($('sgColors'), [{ id: 'color', label: 'Song and opponent', type: 'color' }, { id: 'mine', label: 'Your health', type: 'color' }], f => s[f.id] || (f.id === 'mine' ? '#5be04a' : PF.song(s.base)?.color || '#e23b4e'), (f, v) => this.edit(q => { q[f.id] = v; }, f.id));
    $('sgMem').textContent = `Memory in use: ${Math.round((PF.sprites.used() + PF.audio.size()) / 1e6)} MB`;
  },
  pNotes() {
    for (const b of $('nSide').children) b.setAttribute('aria-pressed', b.dataset.v === this.side); for (const b of $('nTool').children) b.setAttribute('aria-pressed', b.dataset.v === this.tool); $('nSnap').value = this.snap; $('nPaste').disabled = !this.clip; $('edGrid').classList.toggle('erase', this.tool === 'erase');
    const n = this.note; $('nBox').classList.toggle('off', !n); for (const b of $('nBox').querySelectorAll('button')) b.disabled = !n; $('nLen').textContent = !n ? 'Tap a note' : n.d < 10 ? 'Short' : `Hold ${+(n.d / this.beat).toFixed(2)}`; $('nTip').hidden = !!PF.set.tip2 || this.song.notes.length > 5;
  },
  obj(id) { return this.song.objs.find(o => o.id === id); },
  setStart(patch, key) { this.edit(s => { const o = this.obj(this.target); if (o) Object.assign(o, patch); else { s.place[this.target] = { ...s.place[this.target], ...patch }; if (patch.src) { if (this.target === 'o') s.foe = patch.src; if (this.target === 'p') s.me = patch.src; } } }, key); },
  pStage() {
    const T = this.target, bg = T === 'bg', cam = T === 'cam', B = this.fx0.base; if (!cam && !B[T]) { this.target = 'o'; return this.pStage(); } const s = this.song, keep = $('stItems').scrollLeft;
    const card = (id, name, pic) => el('button', { className: 'it', ariaPressed: String(id === T), onclick: () => { this.target = id; this.panel(); } }, pic, el('span', { textContent: name })), eye = el('div', { className: 'ph' }); PF.icon(eye, 'camera');
    $('stItems').replaceChildren(card('bg', 'Background', PF.thumbEl(s.bg || '', true)), card('cam', 'Camera', eye), ...this.targets().map(([k, n]) => card(k, n, PF.thumbEl(B[k].src))), el('button', { className: 'it add', onclick: () => this.addSprite() }, el('div', { className: 'ph', textContent: '+' }), el('span', { textContent: 'Add' }))); $('stItems').scrollLeft = keep;
    const b = cam ? this.fx0.cam : B[T], O = !bg && !cam && this.obj(T); $('stName').textContent = bg ? 'Background' : cam ? 'Camera' : this.targets().find(t => t[0] === T)[1];
    $('stTip').textContent = cam ? 'Drag the screen to aim, pinch to zoom. This is how the song starts.' : 'Drag it on the screen. Pinch to resize.'; $('stEdit').hidden = cam || !PF.sprites.recs.has(b.src); $('stDup').hidden = $('stDel').hidden = $('stOrder').hidden = !O; $('stReset').hidden = !!O || !s.place[T];
    const M = (id, x) => ({ ...EV.move.f.find(f => f.id === id), ...x }), K = id => EV.cam.f.find(f => f.id === id), val = x => x.id === 'bg' ? s.bg || '' : x.id === 'bgc' ? s.bgc || '#0d0b14' : x.id === 'name' ? O.name : x.type === 'range' ? +(+b[x.id]).toFixed(2) : b[x.id] ?? 0;
    const set = (x, v) => { if (x.id === 'bg' || x.id === 'bgc') this.edit(q => { q[x.id] = v; }, x.id); else this.setStart({ [x.id]: x.id === 'name' ? v.trim() || 'Sprite' : v }, 'st' + x.id); if (x.type === 'sprite' || x.type === 'bg') this.sprites(); if (x.id === 'name') $('stName').textContent = v; };
    const flip = { id: 'flip', label: 'Mirror', type: 'check' }, bop = { id: 'bop', label: 'Bounce on the beat', type: 'check' }, sf = { id: 'sf', label: 'Moves with camera', type: 'range', min: 0, max: 1.5, step: .1, unit: '×' }, vis = { id: 'v', label: 'Visible at the start', type: 'check' };
    const [main, more] = cam ? [[K('z'), K('x'), K('y'), K('r')], [EV.bop.f[0], { ...EV.bop.f[1], label: 'Bounce strength' }]]
      : bg ? [[{ id: 'bg', label: 'Picture', type: 'bg' }, M('s'), M('x', { min: -1500 }), M('y', { min: -1000 }), ...(PF.sprites.recs.has(s.bg) ? [{ id: 'fit', label: 'Fit', type: 'select', opts: [['fill', 'Fill the stage'], ['whole', 'Show the whole picture'], ['stretch', 'Stretch']] }] : []), { id: 'bgc', label: 'Color behind it', type: 'color' }], [M('r'), M('a'), flip, bop, sf, vis]]
      : [[{ id: 'src', label: 'Looks like', type: 'sprite' }, M('s'), M('x'), M('y'), vis], [...(O ? [{ id: 'name', label: 'Name', type: 'text', max: 24 }] : []), M('r'), M('a'), { id: 'layer', label: 'Layer', type: 'select', opts: [['back', 'Behind singers'], ['mid', 'With singers'], ['front', 'In front'], ['top', 'Above notes']] }, flip, bop, sf]];
    PF.form($('stFields'), main, val, set); PF.form($('stMore'), more, val, set);
  },
  addSprite() { PF.pick({ title: 'Add a sprite', done: id => { const o = { id: PF.uid('s'), name: PF.sprites.name(id).slice(0, 24), src: id, x: 500, y: 480, s: 1, layer: 'front' }; this.edit(s => s.objs.push(o)); this.target = o.id; this.sprites().then(() => { $('stItems').scrollLeft = 1e5; }); } }); },
  pick(e) { this.stop(); this.moving = false; this.vel = 0; this.sel = e; this.t = e.t; this.panel(); $('pn-events').scrollTop = 0; },
  add(k, extra) { this.stop(); const last = this.song.events.filter(e => e.k === k).pop(), e = PF.fx.make(k, this.quant(this.t), extra), n = this.now(); if (k === 'move') for (const q of ['x', 'y', 's', 'r', 'a']) e[q] = +(+n.objs[e.on][q]).toFixed(2); if (k === 'cam') Object.assign(e, { x: Math.round(n.cam.x), y: Math.round(n.cam.y), z: +Math.max(n.cam.z, 1.2).toFixed(2) }); if (k === 'text' && last) Object.assign(e, { c: last.c, z: last.z, pos: last.pos }); this.edit(s => s.events.push(e)); return e; },
  sum(e) { const n = this.targets(e.k).find(t => t[0] === e.on)?.[1]; return [n, e.k === 'text' ? e.s : e.k === 'swap' ? 'to ' + PF.sprites.name(e.to) : e.k === 'pose' ? e.p : e.k === 'focus' ? { o: 'Opponent', p: 'You', mid: 'Both', auto: 'Whoever sings' }[e.who] : ''].filter(Boolean).join(', '); },
  field(f) { return f.type === 'target' ? { ...f, opts: () => this.targets(this.sel?.k) } : f.type === 'pose' ? { ...f, opts: () => { const s = this.now().objs[this.sel?.on]?.src; return PF.sprites.poses(s).map(p => [p, p[0].toUpperCase() + p.slice(1)]); } } : f; },
  pEvents() {
    const e = this.sel; $('evForm').hidden = !e; $('evList').hidden = !!e;
    if (e) {
      const d = EV[e.k], drag = e.k === 'cam' || e.k === 'move'; $('evName').textContent = d.n; $('evHint').textContent = `At bar ${this.label(e.t)}. ` + (e.k === 'cam' ? 'Drag the screen to aim, pinch to zoom.' : e.k === 'move' ? 'Drag it where it should go.' : d.h + '.'); $('evHint').classList.toggle('hot', drag);
      const set = (f, v) => { this.edit(() => { e[f.id] = v; if (f.type === 'target' && e.k === 'move') { const o = PF.fx.eval(PF.fx.compile({ ...this.song, events: this.song.events.filter(x => x !== e) }), e.t, this.beat, PF.stage.auto, true).objs[v]; for (const q of ['x', 'y', 's', 'r', 'a']) e[q] = +(+o[q]).toFixed(2); } }, e.k + f.id); if (['sprite', 'bg', 'target'].includes(f.type)) this.sprites(); }, xy = f => drag && (f.id === 'x' || f.id === 'y'), wide = f => e.on === 'bg' && xy(f) ? { ...f, min: -1500 } : f, val = f => e[f.id] ?? f.def;
      PF.form($('evFields'), d.f.filter(f => !xy(f)).map(f => this.field(f)), val, set); $('evExact').hidden = !drag; PF.form($('evMore'), d.f.filter(xy).map(wide), val, set);
      const q = this.beat / 4; PF.form($('evWhen'), [{ id: 't', label: 'Bar', type: 'range', min: 0, max: Math.max(1, Math.floor((this.dur - this.start) / q)), step: 1, show: v => this.label(this.start + v * q) }], () => (e.t - this.start) / q, (f, v) => { this.edit(() => { e.t = this.start + v * q; }, 'when'); this.t = e.t; $('evHint').textContent = $('evHint').textContent.replace(/^At bar \S+\. /, `At bar ${this.label(e.t)}. `); }); return;
    }
    const L = this.song.events; $('evCount').textContent = L.length ? 'Tap one to change it.' : 'Swipe the strip to a moment in the song, then add something.'; $('evAddAt').textContent = `at bar ${this.label(this.t)}`;
    $('evRows').replaceChildren(...L.slice(0, 400).map(e => { const b = el('button', { className: 'ev', onclick: () => this.pick(e) }, el('i', { textContent: this.label(e.t) }), el('b', { textContent: EV[e.k].n }), el('span', { textContent: this.sum(e) })); b.style.setProperty('--c', GC[EV[e.k].g]); if (Math.abs(e.t - this.t) < 5) b.setAttribute('aria-current', 'true'); return b; }));
    const cur = $('evRows').querySelector('[aria-current]'); if (cur) { const p = $('pn-events'), a = cur.offsetTop - p.offsetTop; if (a < p.scrollTop || a > p.scrollTop + p.clientHeight - 60) p.scrollTop = a - 80; }
  },
  // Changing BPM or the first beat keeps every note and event on its beat.
  regrid(p, key) { const a = this.song.bpm, b = p.bpm || a, s0 = this.start, s1 = p.start ?? s0, f = t => Math.max(0, s1 + (t - s0) * a / b); this.edit(s => { for (const n of s.notes) { n.t = f(n.t); n.d *= a / b; } for (const e of s.events) e.t = f(e.t); Object.assign(s, p); delete s.tempo; }, key); this.t = f(this.t); if (!this.song.inst && p.bpm) { clearTimeout(this.rl); this.stems = null; this.rl = setTimeout(() => this.reload(), 500); this.ready = Promise.resolve(); } },
  listen() { return this.env ||= PF.listen.env(this.stems.vp || this.stems.inst); },
  tapNote(l, at) { const t = PF.audio.pos(at), lane = l + (this.side === 'o' ? 0 : 4), q = this.quant(t); PF.stage.sing(lane < 4 ? 'o' : 'p', l, 100); if (t < this.from - this.st) return; if (this.song.notes.some(n => n.l === lane && Math.abs(n.t - q) < 5)) return; const n = { t: q, l: lane, d: 0 }; this.edit(s => s.notes.push(n), 'rec'); this.keyAt = Infinity; this.key = 'rec'; (this.hold ||= {})[l] = { n, t }; },
  liftNote(l) { const h = this.hold?.[l]; if (!h) return; delete this.hold[l]; const len = PF.audio.pos() - h.t; if (len > this.beat * .75) { h.n.d = Math.round(len / this.st) * this.st; this.build(); this.later(); } },
};
const on = (id, f, t = 'click') => $(id).addEventListener(t, f);

// ---- chart: swipe to move, tap to add or remove, press and pull down for a hold, swipe sideways to change singer ----
{ const c = $('edGrid'); let P = null; const pt = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
  const T = y => ed.t + (y - ed.PH) / ed.ch * ed.st, near = (l, t) => ed.song.notes.find(n => n.l === l && Math.abs(n.t - t) < ed.st * .5);
  const sound = n => { PF.audio.unlock(); const v = PF.chart.build({ ...ed.song, notes: [n] }, 'normal').notes[0]; v.p != null ? PF.audio.sing(v, n.l < 4) : PF.audio.tick(n.l < 4 ? 900 : 1400); };
  const pull = (n, fresh) => { ed.note = n; ed.pNotes(); P.mode = 'hold'; P.n = n; P.fresh = fresh; navigator.vibrate?.(12); };
  c.addEventListener('pointerdown', e => {
    if (P) return; const [x, y, W, H] = pt(e); try { c.setPointerCapture(e.pointerId); } catch {} P = { id: e.pointerId, x, y, y0: y, x0: x, t: performance.now(), v: 0, mode: 'wait', was: ed.moving && Math.abs(ed.vel) > .3 };
    if (x > W - 30) { ed.grab(); P.mode = 'strip'; ed.t = PF.clamp(y / H * ed.dur, 0, ed.dur); return; } const playing = ed.playing; ed.drag = true; ed.vel = 0; if (playing) { ed.stop(); P.was = true; }
    const L = ed.lanes(), i = Math.floor((x - 34) / ed.cw); P.l = L[i]; if (P.was || P.l === undefined || i < 0) { P.l = undefined; return; } P.at = ed.quant(T(y));
    const tail = ed.tool === 'draw' && ed.song.notes.find(n => n.l === P.l && n.d > 10 && Math.abs((n.t + n.d - T(y)) / ed.st * ed.ch) < 20 && Math.abs(n.t - T(y)) / ed.st * ed.ch > 18); if (tail) return pull(tail);
    if (ed.tool === 'draw') P.timer = setTimeout(() => { if (P?.mode !== 'wait') return; let n = near(P.l, P.at), f = !n; if (f) { n = { t: P.at, l: P.l, d: 0 }; ed.edit(s => s.notes.push(n)); sound(n); } pull(n, f); }, 300);
  });
  c.addEventListener('pointermove', e => {
    if (P?.id !== e.pointerId) return; const [x, y, W, H] = pt(e), now = performance.now();
    if (P.mode === 'strip') { ed.t = PF.clamp(y / H * ed.dur, 0, ed.dur); return; }
    if (P.mode === 'hold') { P.y = y; P.edge = y > H - 34 ? 1 : 0; const d = Math.max(0, Math.round((T(y) - P.n.t) / ed.st)) * ed.st; if (Math.abs(d - P.n.d) > 1 && Math.abs(y - P.y0) > 6) ed.edit(() => { P.n.d = d; }, 'hold'); return; }
    if (P.mode === 'wait') { const dx = Math.abs(x - P.x0), dy = Math.abs(y - P.y0); if (Math.max(dx, dy) < 9) return; clearTimeout(P.timer); P.mode = 'scroll'; ed.moving = true; }
    if (P.mode === 'scroll') { const m = -(y - P.y) / ed.ch * ed.st; ed.t = PF.clamp(ed.t + m, 0, ed.dur); P.v = P.v * .6 + m / Math.max(4, now - P.t) * .4; } P.y = y; P.x = x; P.t = now;
  });
  const end = up => e => { if (P?.id !== e.pointerId) return; const q = P; P = null; clearTimeout(q.timer); ed.drag = false;
    if (q.mode === 'scroll') ed.fling(performance.now() - q.t > 70 ? 0 : q.v); else if (q.mode === 'strip') ed.fling(0);
    else if (q.mode === 'hold') { if (!PF.set.tip2 && q.n.d > 10) { PF.set.tip2 = 1; PF.save(); } ed.pNotes(); }
    else if (q.mode === 'wait' && up && q.l !== undefined) {
      const n = near(q.l, q.at) || ed.song.notes.find(n => n.l === q.l && n.t < q.at && n.t + n.d > q.at + 5);
      if (ed.tool === 'erase') { if (n) ed.edit(s => s.notes.splice(s.notes.indexOf(n), 1)); }
      else if (n) ed.note = n; else { const n = { t: q.at, l: q.l, d: 0 }; ed.edit(s => s.notes.push(n)); ed.note = n; sound(n); } ed.pNotes(); }
    if (q.was && q.mode === 'wait') { ed.moving = true; ed.vel = 0; } };
  c.addEventListener('pointerup', end(true)); c.addEventListener('pointercancel', end(false));
  c.addEventListener('wheel', e => { e.preventDefault(); if (ed.playing) ed.stop(); ed.t = PF.clamp(ed.t + e.deltaY / ed.ch * ed.st, 0, ed.dur); ed.moving = true; ed.vel = 0; clearTimeout(ed.wh); ed.drag = true; ed.wh = setTimeout(() => { ed.drag = false; }, 140); }, { passive: false });
}
// ---- keyframe track: swipe to move through the song, tap a diamond to edit it, drag a diamond to retime it ----
{ const c = $('edTrack'); let P = null; const time = e => { const r = c.getBoundingClientRect(); return ed.t + (e.clientX - r.left - r.width / 2) / r.width * ed.span; };
  c.addEventListener('pointerdown', e => { if (P) return; try { c.setPointerCapture(e.pointerId); } catch {} if (ed.playing) ed.stop(); const t = time(e), n = ed.shown().map(x => [Math.abs(x.t - t), x]).sort((a, b) => a[0] - b[0])[0]; P = { id: e.pointerId, x0: e.clientX, x: e.clientX, at: performance.now(), v: 0, e: n && n[0] < ed.span * .045 ? n[1] : null }; });
  c.addEventListener('pointermove', e => { if (P?.id !== e.pointerId) return; const now = performance.now(); if (!P.go) { if (Math.abs(e.clientX - P.x0) < 8) return; P.go = true; if (!P.e) ed.grab(); }
    if (P.e) { const t = ed.quant(PF.clamp(time(e), 0, ed.dur)); if (Math.abs(t - P.e.t) > 2) ed.edit(() => { P.e.t = t; }, 'drag'); } else { const m = -(e.clientX - P.x) / c.clientWidth * ed.span; ed.t = PF.clamp(ed.t + m, 0, ed.dur); P.v = P.v * .6 + m / Math.max(4, now - P.at) * .4; } P.x = e.clientX; P.at = now; });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, e => { if (P?.id !== e.pointerId) return; const q = P; P = null; if (q.e) { ed.pick(q.e); } else if (q.go) ed.fling(performance.now() - q.at > 70 ? 0 : q.v); else if (k === 'pointerup') { ed.sel = null; ed.seek(time(e)); } });
}
// ---- the live screen: on Stage it moves sprites, on Events it aims the open camera shot or move ----
{ const c = $('edView'), P = new Map(); let base = null; const pt = e => { const r = c.getBoundingClientRect(), k = ed.vw / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  const src = () => ed.tab === 'stage' ? (ed.target === 'cam' ? ed.fx0.cam : ed.fx0.base[ed.target]) : ['cam', 'move'].includes(ed.sel?.k) ? ed.sel : null;
  const begin = () => { const o = src(); base = o && { o: { ...o }, s: PF.stage.view.s, a: [...P.values()].map(p => [...p]), go: base?.go }; };
  const put = v => { if (ed.tab === 'stage') ed.setStart(v, 'vdrag'); else { const e = ed.sel; ed.edit(() => Object.assign(e, v), 'vdrag'); } };
  c.addEventListener('pointerdown', e => { if (ed.tab === 'notes') return; if (ed.playing) ed.stop(); try { c.setPointerCapture(e.pointerId); } catch {} const p = pt(e); P.set(e.pointerId, p); if (P.size === 1) base = null;
    if (ed.tab === 'stage' && P.size === 1) { const [x, y] = PF.stage.toWorld(...p), O = ed.fx0.base, hit = k => { const b = k !== 'bg' && O[k] && ed.box(O[k]); return b && x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3]; }; if (!['bg', 'cam'].includes(ed.target) && !hit(ed.target)) { const k = Object.keys(O).reverse().find(hit); if (k) { ed.target = k; ed.panel(); } } } begin(); });
  c.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, pt(e)); if (!base) return; const a = [...P.values()], b = base.a, two = a.length > 1 && b.length > 1, dx = (a[0][0] - b[0][0]) / base.s, dy = (a[0][1] - b[0][1]) / base.s; if (!two && Math.hypot(dx, dy) * base.s < 8 && !base.go) return; base.go = true;
    const D = p => Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), z = two ? D(a) / Math.max(20, D(b)) : 1, cam = ed.tab === 'stage' ? ed.target === 'cam' : ed.sel?.k === 'cam';
    put(cam ? (two ? { z: +PF.clamp(base.o.z * z, .6, 3).toFixed(2) } : { x: Math.round(PF.clamp(base.o.x - dx, -500, 500)), y: Math.round(PF.clamp(base.o.y - dy, -400, 300)) }) : two ? { s: +PF.clamp(base.o.s * z, .1, 6).toFixed(2) } : { x: Math.round(base.o.x + dx), y: Math.round(base.o.y + dy) }); });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, e => { if (!P.delete(e.pointerId)) return; if (P.size) begin(); else { if (base?.go) ed.panel(); base = null; } });
}

for (const b of document.querySelectorAll('[data-tab-go]')) b.addEventListener('click', () => ed.tabTo(b.dataset.tabGo));
on('edPlay', () => ed.playing ? ed.stop() : ed.play()); on('edPrev', () => { ed.sel = null; ed.seek(ed.start); });
on('edRate', () => { ed.rate = { 1: .75, .75: .5, .5: 1 }[ed.rate]; $('edRate').textContent = `Speed ${ed.rate}×`; if (ed.playing) ed.play(ed.t); });
on('edUndo', () => ed.step(ed.undo, ed.redo)); on('edRedo', () => ed.step(ed.redo, ed.undo));
for (const b of $('nSide').children) b.onclick = () => { ed.side = b.dataset.v; ed.note = null; ed.pNotes(); };
for (const b of $('nTool').children) b.onclick = () => { ed.tool = b.dataset.v; ed.note = null; ed.pNotes(); };
on('nSnap', e => { ed.snap = +e.target.value; ed.moving = true; }, 'change');
for (const [id, d] of [['nShort', -1], ['nLong', 1]]) on(id, () => { const n = ed.note; if (!n) return; ed.edit(() => { n.d = Math.max(0, Math.round(n.d / ed.st + d) * ed.st); }, 'len'); ed.pNotes(); });
on('nDel', () => { const n = ed.note; ed.note = null; if (n) ed.edit(s => s.notes.splice(s.notes.indexOf(n), 1)); ed.pNotes(); });
const barNotes = () => { const L = ed.lanes(), [a, z] = ed.bar(); return ed.song.notes.filter(n => L.includes(n.l) && n.t >= a - 1 && n.t < z - 1); }, menu = v => { $('nMenu').hidden = !v; };
on('nMore', () => { ed.stop(); $('nBar').textContent = `Bar ${ed.label(ed.bar()[0] + 1).split('.')[0]}, ${ed.side === 'p' ? 'your notes' : "opponent's notes"}`; ed.pNotes(); menu(1); }); on('nMenu', e => { if (e.target === $('nMenu') || e.target.closest('button')) menu(0); });
on('nCopy', () => { const p = barNotes(); if (!p.length) return PF.toast('There are no notes in this bar.'); ed.clip = p.map(n => ({ t: n.t - ed.bar()[0], l: n.l, d: n.d })); PF.toast('Copied. Swipe to another bar, then More, Paste.'); });
on('nPaste', () => { const L = ed.lanes(), a = ed.bar()[0]; ed.edit(s => { for (const c of ed.clip) { const l = c.l % 4 + L[0], t = a + c.t; if (!s.notes.some(n => n.l === l && Math.abs(n.t - t) < 5)) s.notes.push({ t, l, d: c.d }); } }); });
on('nSwap', () => { const p = barNotes(); if (p.length) ed.edit(() => { for (const n of p) { n.l = (n.l + 4) % 8; delete n.p; } }); });
on('nClear', () => { const p = new Set(barNotes()); if (p.size) ed.edit(s => { s.notes = s.notes.filter(n => !p.has(n)); }); });
on('nWipe', () => { const L = ed.lanes(); ed.edit(s => { s.notes = s.notes.filter(n => !L.includes(n.l)); }); PF.toast('Cleared. Undo brings them back.'); });
on('nRec', async () => { if (ed.rec) return ed.stop(); if (ed.side === 'b') { ed.side = 'p'; ed.pNotes(); } const f = ed.t; ed.stop(); ed.key = null; document.body.classList.add('rec'); ed.lc = 9; await ed.play(f, undefined, ed.beat * 4 / ed.rate); ed.rec = ed.playing; if (!ed.rec) document.body.classList.remove('rec'); });
on('recStop', () => ed.stop());
[...document.querySelectorAll('.pad')].forEach((b, l) => { b.addEventListener('pointerdown', e => { e.preventDefault(); ed.tapNote(l, performance.now()); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => ed.liftNote(l)); });
on('nAuto', async () => { try { await ed.ready; } catch {} if (!ed.stems) return PF.toast('The music has not loaded yet.'); PF.toast('Listening to the song'); await new Promise(r => setTimeout(r, 60)); const notes = PF.listen.auto(ed.listen(), ed.song, ed.stems.dur, ed.snap >= 16 ? 4 : 2, ed.side === 'b' ? 'both' : ed.side), L = ed.lanes(); ed.edit(s => { s.notes = s.notes.filter(n => !L.includes(n.l)).concat(notes); }); PF.toast(`Added ${notes.length} notes. Undo brings the old ones back.`); });

// events
const HOT = ['cam', 'focus', 'move', 'swap', 'flash', 'pulse', 'shake', 'text'], evBtn = k => { const d = EV[k], b = el('button', { onclick: () => { $('evMenu').hidden = true; const on = d.f[0].type === 'target' && ed.targets(k).some(t => t[0] === ed.target) ? { on: ed.target } : {}; ed.pick(ed.add(k, on)); if (['swap', 'bg'].includes(k)) ed.sprites(); } }, el('b', { textContent: d.n }), el('span', { textContent: d.h })); b.style.setProperty('--c', GC[d.g]); return b; };
$('evPick').append(el('h3', { textContent: 'Used most' }), el('div', { className: 'picks' }, ...HOT.map(evBtn)), ...['Camera', 'Sprites', 'Screen', 'Notes', 'World'].flatMap(g => { const L = Object.keys(EV).filter(k => EV[k].g === g && !HOT.includes(k)); return [el('h3', { textContent: { Camera: 'More camera', Sprites: 'More sprites' }[g] || g }), el('div', { className: 'picks' }, ...L.map(evBtn))]; }));
on('evAdd', () => { ed.stop(); $('evMenu').hidden = false; $('evMenu').scrollTop = 0; }); on('evClose', () => { $('evMenu').hidden = true; });
on('evBack', () => { ed.sel = null; ed.panel(); }); on('evDel', () => { const e = ed.sel; ed.sel = null; ed.edit(s => s.events.splice(s.events.indexOf(e), 1)); ed.panel(); });
on('evDup', () => { const e = { ...ed.sel, t: ed.sel.t + ed.barMs }; ed.edit(s => s.events.push(e)); ed.pick(e); PF.toast('Copied to one bar later'); });
on('evTry', () => { const e = ed.sel; ed.play(Math.max(0, e.t - ed.beat), e.t + (Math.min(16, +e.d || 0) + 1.5) * ed.beat); });
// stage
on('stReset', () => { const k = ed.target; ed.edit(s => { const src = s.place[k]?.src; if (src) s.place[k] = { src }; else delete s.place[k]; }); ed.panel(); PF.toast('Back to normal. Undo brings it back.'); });
for (const [id, d] of [['stBack', -1], ['stFwd', 1]]) on(id, () => { const L = ed.song.objs, i = L.findIndex(o => o.id === ed.target), lay = o => o.layer || 'back', j = d < 0 ? L.findLastIndex((o, n) => n < i && lay(o) === lay(L[i])) : L.findIndex((o, n) => n > i && lay(o) === lay(L[i])); if (j < 0) return PF.toast(d < 0 ? 'Already at the back of its layer. Try the Layer setting.' : 'Already at the front of its layer. Try the Layer setting.'); ed.edit(s => { const [o] = s.objs.splice(i, 1); s.objs.splice(j, 0, o); }); ed.panel(); });
on('stDel', () => { const id = ed.target; ed.edit(s => { s.objs = s.objs.filter(o => o.id !== id); s.events = s.events.filter(e => e.on !== id); }); ed.target = 'o'; ed.panel(); });
on('stDup', () => { const o = { ...ed.obj(ed.target), id: PF.uid('s') }; o.x += 60; ed.edit(s => s.objs.push(o)); ed.target = o.id; ed.panel(); });
on('stEdit', () => { const id = ed.fx0.base[ed.target].src; ed.save(); PF.maker.open(id, () => { PF.show('editor'); ed.sprites(); }); PF.show('maker'); });
// song
on('sgName', e => { ed.song.title = e.target.value.trim() || 'Untitled'; ed.later(); }, 'input');
const swapAudio = k => async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const b = await f.arrayBuffer(); try { await PF.audio.unlock(); await PF.audio.decode(b); } catch { return PF.toast("This browser can't play that file. Try an MP3 version."); } const id = PF.uid('f'); await PF.files.put(id, b, f.type); ed.song[k] = id; if (k === 'inst') { ed.song.file = f.name.slice(0, 60); for (const n of ed.song.notes) delete n.p; ed.build(); } ed.env = null; ed.later(); PF.toast(k === 'inst' ? 'Music changed. Use Fix the timing if the beat is off.' : 'Vocals added'); ed.reload(); ed.panel(); };
on('sgInst', swapAudio('inst'), 'change'); on('sgVox', swapAudio('voices'), 'change');
on('sgChart', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const c = PF.chart.parse(await f.text(), PF.set.diff); ed.edit(s => { s.notes = c.notes; if (c.events.length) s.events = c.events; if (c.bpm) s.bpm = c.bpm; s.tempo = c.tempo; s.start = c.start || 0; s.speed = c.speed; }); if (!ed.song.inst) ed.reload(); ed.panel(); PF.toast(`Loaded ${c.notes.length} notes`); } catch (x) { PF.toast(x.message); } }, 'change');
let taps = []; on('sgTap', () => { const n = performance.now(); if (n - taps[taps.length - 1] > 2500) taps = []; taps.push(n); if (taps.length < 5) return PF.toast(`Keep tapping on the beat: ${5 - taps.length} more`); const bpm = Math.round(60000 * (taps.length - 1) / (n - taps[0]) * 2) / 2; ed.regrid({ bpm: PF.clamp(bpm, 40, 300) }, 'tap'); ed.panel(); });
on('sgFind', async () => { try { await ed.ready; } catch {} if (!ed.song.inst || !ed.stems) return PF.toast('Add your own music first.'); PF.toast('Listening for the beat'); await new Promise(r => setTimeout(r, 60)); const r = PF.listen.tempo(PF.listen.env(ed.stems.inst)); ed.regrid(r); ed.panel(); PF.toast(`Found ${r.bpm} BPM`); });
on('sgJson', async () => { try { await navigator.clipboard.writeText(PF.chart.export(ed.song)); PF.toast('Chart copied as JSON'); } catch { PF.toast('This browser blocked copying.'); } });
on('sgSave', () => PF.pack.save(ed.song));
on('edBack', async () => { ed.stop(); if (ed.tab !== 'hub') return ed.tabTo('hub'); await ed.save(); PF.leaveEditor(); }); on('edTest', async () => { ed.stop(); await ed.save(); PF.start(ed.song, { test: true, from: 0 }); });
}
