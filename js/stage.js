// The laundromat and its singers. Characters are draw functions: (g, pose, time) with the feet at 0,0.
// pose = {dir: -1 idle or 0-3, k: 0-1 sing strength, bop: 0-1, miss: bool, sad: bool}
{
const INK = '#12303a', TAU = Math.PI * 2;
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const circ = (g, x, y, r, f, s, w = 6) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(); } };
const DX = [-1, 0, 0, 1], DY = [0, 1, -1, 0];

function eye(g, x, y, r, p, look) {
  circ(g, x, y, r, '#fff', INK, 5);
  if (p.miss) { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(x - r * .5, y - r * .5); g.lineTo(x + r * .5, y + r * .5); g.moveTo(x + r * .5, y - r * .5); g.lineTo(x - r * .5, y + r * .5); g.stroke(); return; }
  circ(g, x + (p.dir < 0 ? look : DX[p.dir]) * r * .4, y + (p.dir < 0 ? 0 : DY[p.dir]) * r * .4, r * .45, INK);
}

PF.addCharacter('sock', (g, p, t) => {
  const s = p.dir < 0 ? 0 : p.k, dx = p.dir < 0 ? 0 : DX[p.dir] * 38 * s, dy = p.dir < 0 ? 0 : DY[p.dir] * 34 * s;
  const hx = dx + Math.sin(t / 700) * 4, hy = -205 + dy + p.bop * 14 + (p.sad ? 70 : 0), open = p.miss ? .18 : s * .62;
  const jaw = (len, a, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - Math.cos(a) * len, hy + Math.sin(a) * len); g.stroke(); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  const body = () => { g.beginPath(); g.moveTo(10, -22); g.quadraticCurveTo(34, -110, hx + 4, hy + 6); };
  const col = p.miss || p.sad ? '#c9a2ad' : '#ff5a6e';
  body(); g.lineWidth = 98; g.strokeStyle = INK; g.stroke(); jaw(92, -.12 - open * .5, 72, INK); jaw(78, .3 + open, 50, INK);
  if (open > .1) jaw(66, .1 + open * .3, 40, '#7d1530');
  jaw(78, .3 + open, 36, '#e8445a'); jaw(92, -.12 - open * .5, 58, col);
  body(); g.lineWidth = 84; g.strokeStyle = col; g.stroke();
  g.lineCap = 'butt'; g.setLineDash([15, 17]); g.strokeStyle = '#fff3df'; g.beginPath(); g.moveTo(12, -40); g.quadraticCurveTo(32, -100, (hx + 34) / 2 + 6, -148 + dy * .3); g.stroke(); g.setLineDash([]);
  g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(hx + 28, hy + 2); g.quadraticCurveTo(hx + 20, hy - 28, hx - 18, hy - 30); g.stroke();
  // toe cap, darned patch, eyes
  const a = -.12 - open * .5; circ(g, hx - Math.cos(a) * 98, hy + Math.sin(a) * 98, 23, '#ffd034');
  eye(g, hx - 24, hy - 38, 21, p, -1); eye(g, hx + 16, hy - 36, 21, p, -1);
  rr(g, -46, -36, 112, 40, 14); g.fillStyle = '#ffd034'; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
  // clothes-peg microphone
  g.save(); g.translate(-128, -128 + dy * .4); g.rotate(-.1); g.lineWidth = 9; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, 20); g.lineTo(-12, 130); g.stroke();
  rr(g, -13, -12, 26, 62, 6); g.fillStyle = '#e6b36a'; g.fill(); g.lineWidth = 5; g.stroke(); circ(g, 0, -18, 19, '#dfe9ea', INK, 5); g.restore();
});

function machine(g, p, t, c) {
  const s = p.dir < 0 ? 0 : p.k, dx = p.dir < 0 ? 0 : DX[p.dir] * s, dy = p.dir < 0 ? 0 : DY[p.dir] * s;
  g.save(); g.transform(1, 0, -dx * .13, 1, dx * 10, 0); g.scale(1 + p.bop * .03 + dy * .05, 1 - p.bop * .045 - dy * .09);
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 8;
  for (const x of [-92, 62]) { rr(g, x, -16, 30, 18, 5); g.fillStyle = INK; g.fill(); }
  rr(g, -122, -272, 244, 260, 26); g.fillStyle = c.body; g.fill();
  g.save(); g.clip(); g.fillStyle = c.shade; g.fillRect(78, -280, 60, 280); g.fillStyle = c.panel; g.fillRect(-130, -280, 270, 88); g.restore();
  rr(g, -122, -272, 244, 260, 26); g.stroke(); g.beginPath(); g.moveTo(-122, -192); g.lineTo(122, -192); g.stroke();
  eye(g, -48, -232, 28, p, 1); eye(g, 28, -232, 28, p, 1);
  g.lineWidth = 9; g.lineCap = 'round'; const br = p.dir < 0 ? 0 : 8; g.beginPath(); g.moveTo(-82, -274 - br); g.lineTo(-24, -262); g.moveTo(4, -262); g.lineTo(62, -274 - br); g.stroke();
  circ(g, 92, -232, 11, c.lamp, INK, 5);
  // the door is the mouth
  const r = 66 + s * 8; circ(g, 0, -98, r + 8, '#dfe9ea', INK, 8); circ(g, 0, -98, r - 8, '#0c2a33', INK, 6);
  g.save(); g.beginPath(); g.arc(0, -98, r - 11, 0, TAU); g.clip();
  if (c.hot) { g.lineWidth = 7; for (let i = 0; i < 4; i++) { g.strokeStyle = i % 2 ? '#ff5a2c' : '#ffb03c'; g.beginPath(); for (let x = -70; x <= 70; x += 10) g.lineTo(x, -130 + i * 18 + Math.sin(x / 9 + t / 130 + i) * 5); g.stroke(); } }
  const lift = s * 34; g.fillStyle = c.liquid; g.beginPath(); g.moveTo(-80, 0); for (let x = -80; x <= 80; x += 8) g.lineTo(x, -72 + lift * .7 + Math.sin(x / 16 + t / 170) * 5 + x * dx * .2); g.lineTo(80, 0); g.fill();
  if (s > .15) { g.fillStyle = '#ff6d86'; g.beginPath(); g.ellipse(dx * 14, -52, 36, 24 * s + 4, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; for (let i = -2; i < 3; i++) g.fillRect(i * 20 - 8, -168, 16, 18); }
  else for (let i = 0; i < 5; i++) circ(g, Math.sin(i * 9) * 40, -58 - ((t / 26 + i * 23) % 60), 5 + i % 3 * 2, 'rgba(255,255,255,.4)');
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; g.beginPath(); g.arc(0, -98, r - 22, 3.5, 4.4); g.stroke();
  g.restore();
}
PF.addCharacter('washer', (g, p, t) => machine(g, p, t, { body: '#f4f7f2', shade: '#cfdedd', panel: '#2fc6e6', lamp: '#ff5a6e', liquid: '#4bd3ee' }));
PF.addCharacter('dryer', (g, p, t) => machine(g, p, t, { body: '#ffb066', shade: '#e88540', panel: '#d64a35', lamp: '#ffd034', liquid: '#8c2f2a', hot: true }));
PF.addCharacter('iron', (g, p, t) => {
  const s = p.dir < 0 ? 0 : p.k, dx = p.dir < 0 ? 0 : DX[p.dir] * s, dy = p.dir < 0 ? 0 : DY[p.dir] * s;
  for (let i = 0; i < 5; i++) { const a = (t / 900 + i / 5) % 1; circ(g, -128 - a * 60 + Math.sin(i * 7) * 14, -60 - a * 210, 14 + a * 32, `rgba(255,255,255,${(.5 * (1 - a) * (.5 + s)).toFixed(2)})`); }
  g.save(); g.translate(dx * 26, dy * 14 - 14); g.rotate(dx * .1 - dy * .07); g.scale(1 + p.bop * .03, 1 - p.bop * .05);
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 9;
  g.lineWidth = 46; g.beginPath(); g.moveTo(-104, -150); g.quadraticCurveTo(-110, -262, -20, -258); g.quadraticCurveTo(66, -252, 74, -166); g.stroke();
  g.lineWidth = 28; g.strokeStyle = '#5b3fb0'; g.stroke(); g.strokeStyle = INK; g.lineWidth = 9;
  const hull = () => { g.beginPath(); g.moveTo(-138, -22); g.lineTo(-138, -128); g.quadraticCurveTo(-134, -178, -80, -178); g.lineTo(30, -178); g.quadraticCurveTo(120, -160, 168, -22); g.closePath(); };
  hull(); g.fillStyle = '#b99cff'; g.fill(); g.save(); g.clip(); g.fillStyle = '#8d6ce6'; g.fillRect(-150, -62, 340, 60); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-150, -172, 340, 14); g.restore(); hull(); g.stroke();
  rr(g, -150, -26, 330, 26, 12); g.fillStyle = '#e8f0f2'; g.fill(); g.stroke();
  eye(g, -46, -128, 27, p, 1); eye(g, 32, -128, 27, p, 1);
  g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(-80, -168); g.lineTo(-24, -152); g.moveTo(8, -152); g.lineTo(66, -168); g.stroke();
  g.fillStyle = '#35105c'; g.lineWidth = 6; g.beginPath(); g.ellipse(-2, -66, 46 - s * 6, 7 + s * 24, 0, 0, TAU); g.fill(); g.stroke();
  if (s > .2) { g.fillStyle = '#ff6d86'; g.beginPath(); g.ellipse(-2, -54, 24, 10 * s, 0, 0, TAU); g.fill(); }
  g.restore();
});

// Backdrop, drawn once. World spans x -300..1300, y -420..880, floor line at 500.
let back;
function backdrop() {
  const k = 1.25, c = document.createElement('canvas'); c.width = 1600 * k; c.height = 1300 * k;
  const g = c.getContext('2d'); g.scale(k, k); g.translate(300, 420);
  let q = g.createLinearGradient(0, -420, 0, 470); q.addColorStop(0, '#0a4350'); q.addColorStop(1, '#17808a'); g.fillStyle = q; g.fillRect(-300, -420, 1600, 900);
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 3; g.beginPath(); for (let x = -300; x < 1300; x += 50) { g.moveTo(x, 230); g.lineTo(x, 470); } for (let y = 230; y < 470; y += 40) { g.moveTo(-300, y); g.lineTo(1300, y); } g.stroke();
  // night window with a moon and rooftops
  rr(g, 310, -90, 380, 250, 18); g.save(); g.clip(); q = g.createLinearGradient(0, -90, 0, 160); q.addColorStop(0, '#1c1f5c'); q.addColorStop(1, '#a3427e'); g.fillStyle = q; g.fillRect(300, -100, 400, 270);
  circ(g, 610, -25, 34, '#ffe9a8'); circ(g, 596, -34, 30, '#3a2a66'); g.fillStyle = '#16183f'; [[300, 90, 90], [380, 50, 70], [445, 100, 80], [520, 70, 60], [575, 105, 130]].forEach(([x, y, w]) => g.fillRect(x, y, w, 120));
  g.fillStyle = '#ffd034'; for (let i = 0; i < 16; i++) g.fillRect(396 + (i * 53) % 280, 112 + (i * 17) % 42, 7, 9); g.restore();
  g.strokeStyle = '#f3e6cf'; g.lineWidth = 14; rr(g, 310, -90, 380, 250, 18); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(500, -90); g.lineTo(500, 160); g.stroke();
  // wall of machines
  for (let i = 0; i < 9; i++) { const x = -290 + i * 178; rr(g, x, 250, 164, 220, 14); g.fillStyle = i % 2 ? '#0f6470' : '#115b68'; g.fill(); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x + 12, 262, 140, 26); circ(g, x + 82, 382, 58, '#0b4552', '#1f909b', 9); circ(g, x + 64, 362, 14, 'rgba(255,255,255,.1)'); }
  // washing line
  g.strokeStyle = '#f3e6cf'; g.lineWidth = 4; g.beginPath(); g.moveTo(-300, -190); g.quadraticCurveTo(500, -90, 1300, -190); g.stroke();
  [[-60, '#ff5a6e'], [90, '#ffd034'], [235, '#f3e6cf'], [760, '#5fdc8c'], [900, '#ff8a3c'], [1050, '#f3e6cf']].forEach(([x, f], i) => { const u = (x + 300) / 1600, y = -190 + 200 * u * (1 - u); g.fillStyle = f;
    if (i % 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y); g.lineTo(x + 34, y + 60); g.quadraticCurveTo(x + 34, y + 92, x + 4, y + 92); g.lineTo(x - 18, y + 92); g.quadraticCurveTo(x - 26, y + 66, x, y + 62); g.fill(); }
    else { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 80, y); g.lineTo(x + 106, y + 32); g.lineTo(x + 86, y + 46); g.lineTo(x + 78, y + 36); g.lineTo(x + 78, y + 100); g.lineTo(x + 2, y + 100); g.lineTo(x + 2, y + 36); g.lineTo(x - 6, y + 46); g.lineTo(x - 26, y + 32); g.fill(); } });
  // lamps
  for (const x of [120, 880]) { q = g.createLinearGradient(0, -260, 0, 480); q.addColorStop(0, 'rgba(255,240,190,.32)'); q.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 60, -260); g.lineTo(x + 60, -260); g.lineTo(x + 260, 480); g.lineTo(x - 260, 480); g.fill(); rr(g, x - 70, -280, 140, 24, 12); g.fillStyle = '#fff4cf'; g.fill(); }
  // checker floor in perspective
  g.fillStyle = '#f3e6cf'; g.fillRect(-300, 470, 1600, 420); g.fillStyle = '#ef6f74';
  let y0 = 470; for (let r = 0; r < 9; r++) { const y1 = y0 + 16 + r * 9, a = (y0 - 470) / 380 + .75, b = (y1 - 470) / 380 + .75; for (let i = -14; i < 14; i++) if ((i + r) & 1) { g.beginPath(); g.moveTo(500 + i * 100 * a, y0); g.lineTo(500 + (i + 1) * 100 * a, y0); g.lineTo(500 + (i + 1) * 100 * b, y1); g.lineTo(500 + i * 100 * b, y1); g.fill(); } y0 = y1; }
  g.fillStyle = 'rgba(18,48,58,.28)'; g.fillRect(-300, 470, 1600, 14);
  return c;
}

// The speaker keeps time in the middle.
PF.addCharacter('speaker', (g, p) => { const b = 1 + p.bop * .07; g.save(); g.scale(b, b); g.lineWidth = 7; g.strokeStyle = INK; rr(g, -62, -146, 124, 146, 10); g.fillStyle = '#ffd034'; g.fill(); g.stroke(); circ(g, 0, -54, 38 + p.bop * 4, INK, '#fff3df', 7); circ(g, 0, -54, 13, '#ff5a6e'); circ(g, 0, -118, 14, INK, '#fff3df', 5); g.restore(); });

// HTML characters run in locked-down frames that sit just above the stage canvas.
const BRIDGE = '<style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}</style><script>addEventListener("message",e=>{const d=e.data||{};if(d.pose){document.body.dataset.pose=d.pose;document.dispatchEvent(new CustomEvent("pose",{detail:d.pose}))}if(d.beat!==undefined)document.dispatchEvent(new CustomEvent("beat",{detail:d.beat}))})</'+'script>';
const pool = new Map(), dom = document.getElementById('dom');
function htmlSprite(key, id, m, alpha, pose, beat) {
  const src = PF.sprites.live.get(id); let f = pool.get(key);
  if (!f || f.id !== id || f.html !== src.html) { f?.el.remove(); const el = document.createElement('iframe'); el.setAttribute('sandbox', 'allow-scripts'); el.title = 'Character'; el.tabIndex = -1; el.srcdoc = '<!DOCTYPE html><body data-pose="idle">' + BRIDGE + src.html; dom.append(el); f = { id, el, html: src.html }; pool.set(key, f); el.onload = () => { f.pose = null; f.beat = null; }; }
  const r = src.rec, k = r.size || 1; f.el.style.transform = `matrix(${m.join()}) translate(${r.x || 0}px,${r.y || 0}px) scale(${k}) translate(-200px,-400px)`; f.el.style.opacity = alpha; f.used = true;
  if (f.pose !== pose) { f.pose = pose; f.el.contentWindow?.postMessage({ pose }, '*'); } if (f.beat !== beat) { f.beat = beat; f.el.contentWindow?.postMessage({ beat }, '*'); }
}
const mulM = (m, a, b, c, d, e, f) => [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]];
const calm = matchMedia('(prefers-reduced-motion:reduce)');

PF.stage = {
  auto: { x: 0, y: 0, z: 1, r: 0 }, view: null,
  o: { dir: -1, until: 0, at: 0 }, p: { dir: -1, until: 0, at: 0 },
  reset() { Object.assign(this.auto, { x: 0, y: 0, z: 1, r: 0 }); this.target = 0; for (const c of [this.o, this.p]) Object.assign(c, { dir: -1, until: 0, miss: false, sad: false }); },
  sing(who, dir, hold, miss) { const n = performance.now(), c = this[who]; Object.assign(c, { dir, at: n, until: n + Math.max(320, hold), miss: !!miss }); if (!miss) this.target = who === 'o' ? -1 : 1; },
  toWorld(x, y) { const v = this.view, a = x - v.w / 2, b = y - v.h / 2, c = Math.cos(v.r), s = Math.sin(v.r); return [(a * c + b * s) / v.s + v.cx, (-a * s + b * c) / v.s + v.cy]; },
  // Place the HTML layer over whichever canvas is showing the stage.
  layer(rect, w) { const s = dom.style; s.left = rect.left + 'px'; s.top = rect.top + 'px'; s.width = rect.width + 'px'; s.height = rect.height + 'px'; this.dk = rect.width / w; for (const f of pool.values()) f.used = false; },
  sweep() { for (const [k, f] of pool) if (!f.used) { f.el.remove(); pool.delete(k); } },
  item(g, key, o, beat, bop) {
    if (!o.v || o.a <= .004) return; const now = performance.now(), c = key === 'o' ? this.o : key === 'p' ? this.p : null, v = this.view;
    if (c && now > c.until) { c.dir = -1; c.miss = false; }
    const dir = c && !c.sad ? c.dir : -1, sh = o.rattle && !calm.matches ? o.rattle : 0, x = o.x + (1 - o.sf) * (v.cx - 500) + (sh ? Math.sin(now * .09) * sh : 0), y = o.y - (o.jump || 0) + (sh ? Math.cos(now * .11) * sh * .5 : 0), rot = ((o.r || 0) + (o.twirl || 0)) * Math.PI / 180, fl = o.flip ? -1 : 1;
    const R = PF.sprites.live.get(o.src), k = c && dir >= 0 ? Math.min(1, .55 + (now - c.at) / 90) * PF.clamp((c.until - now) / 110, 0, 1) : 0, off = rot ? 120 * o.s : 0;
    if (R?.html !== undefined) { let m = mulM(v.m, 1, 0, 0, 1, x, y - off); m = mulM(m, Math.cos(rot) * o.s * fl, Math.sin(rot) * o.s, -Math.sin(rot) * o.s, Math.cos(rot) * o.s, 0, 0); if (off) m = mulM(m, 1, 0, 0, 1, 0, off / o.s); htmlSprite(key, o.src, m.map(q => q * this.dk), o.a * this.veil, o.anim || (c?.miss ? 'miss' : dir < 0 ? 'idle' : ['left', 'down', 'up', 'right'][dir]), Math.floor(beat)); }
    if (c && !o.jump && o.y > 480) { g.globalAlpha = .35 * o.a; g.fillStyle = INK; g.beginPath(); g.ellipse(x, o.y, 148 * o.s, 20 * o.s, 0, 0, TAU); g.fill(); }
    g.save(); g.globalAlpha = o.a; g.translate(x, y - off); g.rotate(rot); g.scale(o.s * fl, o.s); g.translate(0, off / o.s);
    PF.sprites.draw(g, o.src, { side: c ? key : '', dir, k, miss: c?.miss, sad: c?.sad, anim: o.anim, el: o.anim ? o.animAt : c ? now - c.at : 0, idle: ((beat % 2 + 2) % 2) * (this.beatMs || 500), bop: dir < 0 && !o.anim ? bop : 0, beat: o.bop }, now); g.restore();
  },
  layerItems(g, L, st, beat, bop) { for (const k in st.objs) if (st.objs[k].layer === L) this.item(g, k, st.objs[k], beat, bop); },
  world(g) { const v = this.view; g.translate(v.w / 2, v.h / 2); g.rotate(v.r); g.scale(v.s, v.s); g.translate(-v.cx, -v.cy); },
  draw(g, w, h, beat, dt, st) {
    back ||= backdrop(); const now = performance.now(), bop = Math.max(0, 1 - (((beat % 1) + 1) % 1) * 2.6);
    this.auto.x += ((this.target || 0) * 34 - this.auto.x) * Math.min(1, dt * .005);
    const bz = st.bop.every && beat >= 0 ? .03 * st.bop.amt * Math.exp(-(beat - Math.floor(beat / st.bop.every) * st.bop.every) * 3) : 0, s0 = Math.max(Math.min(w / 780, h / 480), w / 1480), c = st.cam, s = Math.max(.05, s0 * c.z * (1 + bz + st.pulse)), hw = w / 2 / s, hh = h / 2 / s, q = !calm.matches && PF.set.flash ? st.shake * 7 : 0;
    const cx = (hw < 800 ? PF.clamp(500 + c.x, -300 + hw, 1300 - hw) : 500) + Math.sin(now * .071) * q, cy = PF.clamp(530 - .4 * h / s0 + c.y, Math.min(-420 + hh, 230), Math.max(880 - hh, 230)) + Math.cos(now * .083) * q, r = c.r * Math.PI / 180, C = Math.cos(r) * s, Z = Math.sin(r) * s;
    this.view = { w, h, s, r, cx, cy, m: [C, Z, -Z, C, w / 2 - C * cx + Z * cy, h / 2 - Z * cx - C * cy] }; this.veil = 1 - st.fade.a;
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = '#08222a'; g.fillRect(0, 0, w, h);
    g.save(); this.world(g); g.imageSmoothingQuality = 'high';
    const B = st.bg, P = B && PF.sprites.live.get(B);
    if (!B) g.drawImage(back, -300, -420, 1600, 1300);
    else if (B[0] === '#') { g.fillStyle = B; g.fillRect(-900, -900, 2800, 2400); }
    else if (P?.anims) { const A = P.anims.idle || Object.values(P.anims)[0]; if (A) { let e = now % A.total, i = 0; while (i < A.f.length - 1 && e >= A.f[i].d) e -= A.f[i++].d; const f = A.f[i], k = Math.max(1400 / f.fw, 940 / f.fh); g.drawImage(f.i, f.x, f.y, f.sw ?? f.w, f.sh ?? f.h, 500 - f.fw * k / 2 + f.ox * k, 210 - f.fh * k / 2 + f.oy * k, f.w * k, f.h * k); } }
    this.layerItems(g, 'back', st, beat, bop); this.layerItems(g, 'mid', st, beat, bop); this.layerItems(g, 'front', st, beat, bop); g.restore();
    const wash = (c, a) => { if (a > .003) { g.globalAlpha = Math.min(1, a); g.fillStyle = c; g.fillRect(0, 0, w, h); g.globalAlpha = 1; } };
    wash(st.tint.c, st.tint.a); if (st.vig > .003) { const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, Math.hypot(w, h) * .55); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${st.vig})`); g.fillStyle = v; g.fillRect(0, 0, w, h); }
    if (st.bars > .002) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h * st.bars); g.fillRect(0, h * (1 - st.bars), w, h * st.bars); }
    wash(st.fade.c, st.fade.a); if (st.flash) wash(st.flash.c, st.flash.a * (PF.set.flash && !calm.matches ? 1 : .2));
    g.restore();
  },
};
PF.rr = rr; PF.circ = circ;
}
