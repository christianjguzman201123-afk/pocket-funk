// Gameplay: timing, judging, holds, health, and the note field.
{
const JUDGE = [['Sick!', 45, 350, 1, 2.4], ['Good', 90, 200, .75, 1.2], ['Bad', 135, 100, .4, 0], ['Awful', 166, 50, .1, -2]];
const JC = ['#5fdc8c', '#2fc6e6', '#ffd034', '#ff8a3c'], ROT = [Math.PI, Math.PI / 2, -Math.PI / 2, 0], WIN = 166;
const art = new Map();
const SHAPE = [[.84, 0], [.06, -.8], [-.26, -.5], [.02, -.21], [-.8, -.21], [-.8, .21], [.02, .21], [-.26, .5], [.06, .8]];
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(PF.clamp(parseInt(hex.slice(i, i + 2), 16) * k + (k > 1 ? 40 * (k - 1) : 0), 0, 255)).toString(16).padStart(2, '0')).join('');
// kind: n = note, r = resting target, g = lit target
function sprite(l, kind, size, dpr) {
  const n = Math.max(8, Math.ceil(size * dpr)), key = l + kind + n + PF.lanes[l]; let c = art.get(key); if (c) return c;
  if (art.size > 90) art.clear(); c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = n / 2 * .92, col = PF.lanes[l]; g.translate(n / 2, n / 2); g.lineJoin = 'round';
  const path = k => { g.beginPath(); SHAPE.forEach(([x, y], i) => { const a = ROT[l], X = (x * Math.cos(a) - y * Math.sin(a)) * r * k, Y = (x * Math.sin(a) + y * Math.cos(a)) * r * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); }, line = (w, s) => { g.lineWidth = r * w; g.strokeStyle = s; g.stroke(); };
  path(.86); line(.34, '#0d0b14');
  if (kind === 'r') { line(.2, '#a9b0d0'); g.fillStyle = '#3a3d55'; g.fill(); }
  else { line(.2, kind === 'g' ? '#fff' : shade(col, 1.35)); const q = g.createLinearGradient(0, -r, 0, r); q.addColorStop(0, kind === 'g' ? '#fff' : col); q.addColorStop(1, kind === 'g' ? col : shade(col, .82)); g.fillStyle = q; g.fill(); if (kind === 'n') { g.save(); path(.86); g.clip(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-r * .1, -r * .62, r * .95, r * .5, -.2, 0, 7); g.fill(); g.restore(); } }
  art.set(key, c); return c;
}
PF.noteArt = sprite;
PF.arrow = (g, x, y, r, l) => { const a = ROT[l], C = Math.cos(a) * r, Z = Math.sin(a) * r; g.beginPath(); SHAPE.forEach(([p, q], i) => { const X = x + p * C - q * Z, Y = y + p * Z + q * C; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
// Hold trail: dark edge, bright core, rounded end.
PF.trail = (g, x, y, w, h, l) => { if (h < 1) return; const r = Math.min(w / 2, h / 2), c = PF.lanes[l]; PF.rr(g, x - w / 2, y, w, h, r); g.fillStyle = shade(c, .7); g.fill(); g.lineWidth = Math.max(1.5, w * .14); g.strokeStyle = '#0d0b14'; g.stroke(); if (h > w * .5) { PF.rr(g, x - w * .17, y + w * .16, w * .34, Math.max(1, h - w * .32), Math.min(w * .17, h / 4)); g.fillStyle = shade(c, 1.35); g.fill(); } };

class Play {
  constructor(song, diff, chart, stems, opt) {
    this.init(song, chart, opt.from || 0); Object.assign(this, { diff, stems, opt }); this.bot = PF.set.bot || opt.bot;
    this.lead = this.beatMs * 4 + 250;
    const end = Math.max(0, ...chart.notes.map(n => n.t + n.d), ...chart.events.map(e => e.t));
    this.end = song.inst ? stems.dur : Math.max(end + 900, Math.min(stems.dur, end + 4000));
    while (this.ev < this.fx.ev.length && this.fx.ev[this.ev].t < this.from) this.ev++;
    PF.stage.reset(); PF.audio.play(stems, this.from, this.lead); PF.emit('start', this);
  }
  // A silent copy that the editor drives by time, so the small screen is the real game view.
  static preview(song, chart) { const p = Object.create(Play.prototype); p.init(song, chart, 0); p.bot = p.pv = true; p.end = 1; return p; }
  seek(t, end) {
    this.t = t; this.end = end; this.beat = PF.chart.beatAt(this.chart.tempo, t); this.fs = this.ms = 0; this.word = this.pop = null; const now = performance.now(); let hit = 0;
    for (const [L, w] of [[this.foe, 'o'], [this.me, 'p']]) { let s = null; for (const n of L) { n.st = n.t <= t ? 1 : 0; if (n.t > t) break; if (w === 'p') hit++; s = n; if (t - n.t < Math.max(130, n.d)) this.glow[n.l] = now + 40; }
      for (let i = L.length - 1; i >= 0 && L[i].t > t; i--) L[i].st = 0;
      const c = PF.stage[w]; if (s && t - s.t < Math.max(320, s.d)) { if (c.n !== s || c.dir < 0) PF.stage.target = w === 'o' ? -1 : 1; Object.assign(c, { n: s, dir: s.l % 4, miss: false, at: now - (t - s.t), until: now + Math.max(320, s.d) - (t - s.t) }); } else c.until = 0; }
    this.score = hit * 350; this.seen = this.acc = hit; this.combo = hit; for (let l = 0; l < 8; l++) if (this.glow[l] > now + 60) this.glow[l] = 0;
  }
  init(song, chart, from) {
    Object.assign(this, { song, chart, from }); this.fx = PF.fx.compile({ ...song, events: chart.events });
    this.foe = []; this.me = [];
    for (const n of chart.notes) if (n.t >= this.from - 1) (n.l < 4 ? this.foe : this.me).push(Object.assign(n, { st: 0 }));
    this.fi = 0; this.mi = 0; this.held = [0, 0, 0, 0]; this.glow = new Float64Array(8); this.press = [0, 0, 0, 0]; this.holds = [];
    this.score = 0; this.hp = 50; this.combo = 0; this.max = 0; this.miss = 0; this.cnt = [0, 0, 0, 0]; this.acc = 0; this.seen = 0; this.pop = null; this.splash = [];
    this.last = -9; this.cd = -1; this.state = 'play'; this.ev = 0;
    this.beatMs = 60000 / chart.bpm; PF.stage.beatMs = this.beatMs;
  }
  get pos() { return PF.audio.pos(); }
  down(l, at) {
    if (this.state !== 'play' || this.bot) return;
    this.held[l] = 1; this.press[l] = performance.now();
    const t = PF.audio.pos(at);
    if (PF.set.ticks) PF.audio.tick();
    for (let i = this.mi; i < this.me.length; i++) {
      const n = this.me[i]; if (n.t - t > WIN) break;
      if (n.st || n.l !== l + 4 || t - n.t > WIN) continue;
      return this.hit(n, t - n.t);
    }
    if (!PF.set.ghost && t > this.from - 200) this.fail(l, 2);
  }
  up(l) { this.held[l] = 0; }
  hit(n, err) {
    const j = JUDGE.findIndex(x => Math.abs(err) <= x[1]), J = JUDGE[j < 0 ? 3 : j], l = n.l - 4, now = performance.now();
    n.st = 1; this.seen++; this.acc += J[3]; this.cnt[j]++; this.score += J[2]; this.hp = Math.min(100, this.hp + J[4]);
    this.combo++; this.max = Math.max(this.max, this.combo);
    this.pop = { s: J[0], c: JC[j], at: now, e: Math.round(err) }; this.glow[n.l] = now + 130;
    if (!j) this.splash.push({ l, at: now });
    if (n.d > 40) this.holds.push(n);
    PF.audio.mute(false); PF.stage.sing('p', l, n.d); PF.emit('hit', n, J[0], err); PF.emit('sing', 'player', l);
  }
  fail(l, dmg = 4.8) {
    this.combo = 0; this.miss++; this.score = Math.max(0, this.score - 10); this.hp -= dmg;
    this.pop = { s: 'Miss', c: '#ff5a6e', at: performance.now() }; PF.audio.bad(); PF.stage.sing('p', l, 200, true); PF.emit('miss', l);
  }
  pause() { if (this.state !== 'play') return false; this.state = 'pause'; this.held.fill(0); PF.audio.ctx().suspend(); return true; }
  async resume() { await PF.audio.ctx().resume(); PF.audio.resync(); this.state = 'play'; }
  stop() { this.state = 'done'; PF.audio.stop(); PF.audio.ctx().resume(); }
  update(dt) {
    if (this.state !== 'play') return;
    PF.audio.sync(); const t = this.t = this.pos, now = performance.now();
    if (t < this.from) { const c = Math.floor((this.from - t) / this.beatMs); if (c !== this.cd && c < 4) { this.cd = c; PF.audio.count(c); this.word = { s: ['Go!', '1', '2', '3'][c], at: now }; } }
    const beat = PF.chart.beatAt(this.chart.tempo, t); this.beat = beat;
    if (Math.floor(beat) !== this.last) { this.last = Math.floor(beat); if (this.last >= 0) { PF.emit('beat', this.last); } }
    while (this.ev < this.fx.ev.length && this.fx.ev[this.ev].t <= t) { const e = this.fx.ev[this.ev++]; if (e.k === 'heal') this.hp = Math.min(100, this.hp + +e.v); if (e.k === 'sfx') PF.audio.sfx(e.v); PF.emit('event', e); }
    for (; this.fi < this.foe.length && this.foe[this.fi].t <= t; this.fi++) { const n = this.foe[this.fi]; n.st = 1; this.glow[n.l] = now + Math.max(130, n.d); PF.stage.sing('o', n.l, n.d); PF.emit('sing', 'opponent', n.l); }
    while (this.mi < this.me.length && (this.me[this.mi].st || t - this.me[this.mi].t > WIN)) { const n = this.me[this.mi++]; if (!n.st) { n.st = 2; this.seen++; PF.audio.mute(true); this.fail(n.l - 4); } }
    if (this.bot) for (let i = this.mi; i < this.me.length && this.me[i].t <= t; i++) if (!this.me[i].st) this.hit(this.me[i], 0);
    this.holds = this.holds.filter(n => {
      if (t >= n.t + n.d) return false;
      if (this.held[n.l - 4] || this.bot) { this.glow[n.l] = now + 60; this.score += dt * .25; this.hp = Math.min(100, this.hp + dt * .004); return true; }
      if (n.t + n.d - t < 130) return false;
      n.st = 3; PF.audio.mute(true); this.fail(n.l - 4, 2.5); return false;
    });
    if (this.hp <= 0) { this.hp = 0; if (!PF.set.nofail && !this.bot && !this.opt.test) { this.state = 'dead'; PF.audio.stop(); PF.audio.lose(); PF.stage.p.sad = true; this.opt.onDead?.(); return; } }
    if (t > this.end) { this.state = 'done'; PF.audio.stop(); PF.emit('end', this); this.opt.onEnd?.(this.result()); }
  }
  result() { const a = this.seen ? this.acc / this.seen * 100 : 0; return { score: Math.round(this.score), acc: a, max: this.max, miss: this.miss, cnt: this.cnt, bot: this.bot, rank: a >= 98 && !this.miss ? 'S' : a >= 90 ? 'A' : a >= 80 ? 'B' : a >= 65 ? 'C' : 'D' }; }

  draw(g, W, H, dt, dpr, sg = g) {
    const port = H > W * 1.05, down = PF.set.down, now = performance.now(), t = this.t ?? this.pos;
    const lw = port ? Math.min(W / 4.15, H * .13) : Math.min(H * .185, W * .1);
    const F = port ? { y: H * .41, h: H * .59 } : { y: 0, h: H };
    const st = this.st = PF.fx.eval(this.fx, t, this.beatMs, PF.stage.auto, this.paused), SH = port ? H * .41 : H;
    PF.stage.draw(sg, W, SH, this.beat || 0, dt, st);
    if (this.clean) { g.save(); PF.stage.world(g); PF.stage.layerItems(g, 'top', st, this.beat || 0, 0); g.restore(); return; }
    if (port) { g.fillStyle = '#0d0b14'; g.fillRect(0, F.y, W, F.h); }
    const px = port ? W / 2 : W * .76, sy = down ? F.y + F.h - lw * (port ? .95 : .75) : F.y + lw * (port ? 1.15 : .75);
    // touch columns span the whole width, so thumbs never need to aim
    if (!this.pv && (PF.set.hints || port)) for (let l = 0; l < 4; l++) {
      const on = this.held[l] || now - this.press[l] < 90, y = port ? F.y : H * .62, q = g.createLinearGradient(0, y, 0, H);
      g.globalAlpha = on ? .5 : port ? .13 : .1; q.addColorStop(0, 'transparent'); q.addColorStop(1, PF.lanes[l]); g.fillStyle = q; const cx = port ? px + (l - 2) * lw : l * W / 4; g.fillRect(cx + 1, y, (port ? lw : W / 4) - 2, H - y); g.globalAlpha = 1;
    }
    if (!port) { g.fillStyle = 'rgba(8,34,42,.28)'; g.globalAlpha = st.lane.p.a; g.fillRect(px + (st.lane.p.x - 2.1 * st.lane.p.s) * lw, 0, lw * 4.2 * st.lane.p.s, H); g.globalAlpha = 1; }
    const small = port ? lw * .42 : lw * .8, oy = port ? small * .5 + 14 : sy;
    this.field(g, this.foe, 0, port ? small * 2 + 12 : W * .235, oy, small, port ? 1 : down ? -1 : 1, port ? H * .24 : F.h, t, now, dpr, port ? .8 : .7, st, st.lane.o);
    g.save(); g.beginPath(); g.rect(0, F.y, W, F.h); g.clip(); this.field(g, this.me, 4, px, sy, lw, down ? -1 : 1, F.h, t, now, dpr, 1, st, st.lane.p); g.restore();
    if (st.hud > .01) { g.save(); this.ha = g.globalAlpha = st.hud; this.hud(g, W, H, port, px, sy, lw, now, F, down); g.restore(); }
    const bop = Math.max(0, 1 - ((((this.beat || 0) % 1) + 1) % 1) * 2.6); g.save(); g.beginPath(); g.rect(0, 0, W, SH); g.clip(); PF.stage.world(g); PF.stage.layerItems(g, 'top', st, this.beat || 0, bop); g.restore();
    for (const x of st.text) { const z = Math.min(W * .07, 46) * x.z, y = x.pos === 'top' ? z * 1.3 : x.pos === 'mid' ? SH * .45 : SH - z * (port ? 1.5 : 1.8); g.globalAlpha = Math.max(0, x.o); g.font = `${z}px "Lilita One", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * .2; g.strokeStyle = '#0d0b14'; g.fillStyle = x.c; g.strokeText(x.s, W / 2, y, W * .94); g.fillText(x.s, W / 2, y, W * .94); g.globalAlpha = 1; }
  }
  field(g, notes, off, cx, sy, lw, dir, fh, t, now, dpr, alpha, st, L) {
    if (L.a < .01) return; cx += L.x * lw; sy += L.y * lw; const full = lw; lw *= L.s; alpha *= L.a;
    const k = fh / 1500 * this.chart.speed * PF.set.speed * st.speed, s = full * 1.02, Z = s * L.s, wv = (y) => st.wave ? Math.sin(y / full * 1.3 + now / 260) * st.wave * full : 0, pic = (sp, x, y, z) => { if (st.spin) { g.save(); g.translate(x, y); g.rotate(st.spin); g.drawImage(sp, -z / 2, -z / 2, z, z); g.restore(); } else g.drawImage(sp, x - z / 2, y - z / 2, z, z); }, X = l => cx + (l - 1.5) * lw;
    g.globalAlpha = alpha;
    for (let l = 0; l < 4; l++) { const on = this.glow[l + off] > now, z = Z * (on ? 1.06 : this.held[l] && off ? .9 : 1); pic(sprite(l, on ? 'g' : 'r', s, dpr), X(l), sy, z); }
    const far = fh * 1.1 / k;
    for (let i = this[off ? 'ms' : 'fs'] || 0, lead = true; i < notes.length; i++) {
      const n = notes[i], l = n.l - off, dead = n.t + n.d < t - 500; if (dead && lead) { this[off ? 'ms' : 'fs'] = i + 1; continue; } lead = false;
      if (n.t - t > far) break;
      const holding = n.st === 1, y = sy + dir * (n.t - t) * k;
      g.globalAlpha = n.st >= 2 ? .28 * alpha : alpha;
      if (n.d > 40 && n.t + n.d > t) {
        const y0 = holding ? sy : y, y1 = sy + dir * (n.t + n.d - t) * k, a = Math.min(y0, y1), h = Math.abs(y1 - y0);
        PF.trail(g, X(l) + (holding ? 0 : wv(y - sy)), a, s * .36, h, l);
      }
      if (!holding && !(this.pv && n.st) && Math.abs(y - sy) < fh * 1.1) pic(sprite(l, 'n', s, dpr), X(l) + wv(y - sy), y, Z);
    }
    g.globalAlpha = 1;
    if (off) this.splash = this.splash.filter(p => { const a = (now - p.at) / 260; if (a >= 1) return false; g.globalAlpha = 1 - a; for (let i = 0; i < 7; i++) { const q = i * .9 + p.l, r = s * (.45 + a * .5); PF.circ(g, X(p.l) + Math.cos(q) * r, sy + Math.sin(q) * r, s * .1 * (1 - a * .5), 'rgba(255,255,255,.35)', '#fff', 2); } g.globalAlpha = 1; return true; });
  }
  hud(g, W, H, port, px, sy, lw, now, F, down) {
    const T = (s, x, y, z, c, al = 'center', o = z * .2) => { g.font = `${z}px "Lilita One", sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o) { g.lineWidth = o; g.strokeStyle = '#0d0b14'; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); };
    const bw = port ? W - 32 : Math.min(W * .34, 420), bx = port ? 16 : (W - bw) / 2, by = port ? F.y - 9 : down ? 28 : H - 62, f = this.hp / 100;
    const foe = (this.song.color || PF.song(this.song.base)?.color || '#e23b4e');
    PF.rr(g, bx, by, bw, 18, 9); g.fillStyle = foe; g.fill(); g.save(); g.clip(); g.fillStyle = this.song.mine || '#5be04a'; g.fillRect(bx + bw * (1 - f), by, bw * f, 18); g.restore(); g.lineWidth = 4; g.strokeStyle = '#0d0b14'; PF.rr(g, bx, by, bw, 18, 9); g.stroke();
    const hx = bx + bw * (1 - f), z = (port ? 54 : 62) * (1 + .16 * Math.max(0, 1 - ((((this.beat || 0) % 1) + 1) % 1) * 2.6)); this.ic ||= [PF.head(this.fx.base.o.src), PF.head(this.fx.base.p.src, 'p')]; for (const [i, x] of [[0, hx - z * .92], [1, hx - z * .08]]) { const c = this.ic[i]; if (c?.width) g.drawImage(c, x, by + 6 - z / 2, z, z); else PF.circ(g, x + z / 2, by + 9, 15, i ? this.song.mine || '#5be04a' : foe, '#0d0b14', 5); }
    if (this.pv) return;
    const a = this.seen ? (this.acc / this.seen * 100).toFixed(1) + '%' : '–';
    T(`${this.bot ? 'Autoplay' : Math.round(this.score)}   ${a}   Miss ${this.miss}`, W / 2, by + 47, 16, '#fff');
    const cy = port ? F.y + F.h * (down ? .36 : .66) : H * .45;
    if (this.pop) { const q = (now - this.pop.at) / 520; if (q < 1) { g.globalAlpha = Math.min(1, 2 - q * 2); const z = lw * .42 * (1 + .25 * Math.max(0, 1 - q * 6)); T(this.pop.s, px, cy, z, this.pop.c); if (this.combo > 2) T(this.combo + '', px, cy + z * .95, z * .72, '#fff'); g.globalAlpha = this.ha; } }
    if (this.word) { const q = (now - this.word.at) / this.beatMs; if (q < 1) { g.globalAlpha = 1 - q * q; T(this.word.s, W / 2, port ? H * .22 : H * .42, Math.min(W * .17, 90) * (1.15 - q * .15), '#ffd034'); g.globalAlpha = this.ha; } }
    const p = Math.min(1, Math.max(0, (this.t || 0) / this.end)); g.fillStyle = '#ffd034'; g.fillRect(0, 0, W * p, 4);
  }
}
PF.Play = Play;
}
