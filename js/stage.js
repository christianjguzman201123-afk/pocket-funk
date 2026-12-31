// The concert stage and its singers. Characters are draw functions: (g, pose, time) with the feet at 0,0, facing right.
// pose = {dir: -1 idle or 0-3, k: 0-1 sing strength, bop: 0-1, miss: bool, sad: bool}
{
const INK = '#14101f', TAU = Math.PI * 2;
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const circ = (g, x, y, r, f, s, w = 6) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(); } };
const DX = [-1, 0, 0, 1], DY = [0, 1, -1, 0];
const poly = (g, f, ...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = f; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); };
const limb = (g, w, c, x0, y0, x1, y1, x2, y2) => { for (const [q, s] of [[w + 13, INK], [w, c]]) { g.lineWidth = q; g.strokeStyle = s; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); } };

// One body, many looks. c.head draws the head around 0,0 and gets (g, pose, s, dx, dy, time).
function singer(g, p, t, c) {
  const s = p.dir < 0 ? 0 : p.k, dx = p.dir < 0 ? 0 : DX[p.dir] * s, dy = p.dir < 0 ? 0 : DY[p.dir] * s, bob = p.bop * 9 + Math.sin(t / 420) * 1.5, sad = p.sad ? 1 : 0;
  const hy = -78 + Math.max(0, dy) * 20 + bob * .5 + sad * 14, hx = dx * -8, sx = hx + dx * 20 - dy * 4, sy = -150 + dy * 20 + bob + sad * 20, X = sx + dx * 16 + 4 + sad * 8, Y = sy - 62 + dy * 8 + sad * 14, W = c.w || 1;
  g.save(); g.lineCap = g.lineJoin = 'round'; if (p.miss) g.filter = 'saturate(.45) brightness(.8)';
  if (c.back) c.back(g, X, Y, sx, sy, dx, t);
  for (const q of [-1, 1]) { const fx = q * 44 * W; limb(g, 34, c.legs, hx + q * 16 * W, hy, fx * 1.05, hy * .5, fx * .92, -20); g.beginPath(); g.ellipse(fx + 10, -13, 34, 16, 0, 0, TAU); g.fillStyle = c.shoes; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.fillRect(fx - 18, -7, 56, 6); }
  // body
  const a = 34 * W, b = 46 * W; g.beginPath(); g.moveTo(hx - a, hy + 8); g.quadraticCurveTo(hx, hy + 24, hx + a, hy + 8); g.lineTo(sx + b, sy + 16); g.quadraticCurveTo(sx + b - 6, sy - 8, sx + 18, sy - 10); g.lineTo(sx - 18, sy - 10); g.quadraticCurveTo(sx - b + 6, sy - 8, sx - b, sy + 16); g.closePath(); g.fillStyle = c.top; g.fill(); g.save(); g.clip(); c.shirt?.(g, sx, sy, hx, hy); g.fillStyle = 'rgba(20,16,31,.2)'; g.fillRect(sx - 90, sy - 20, 62 - dx * 10, 130); g.restore(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  // free arm points where the note goes
  const R = [[-104, -8], [-74, 76], [-58, -118], [104, 4]][p.dir], fx = R ? sx + (R[0] * s + -58 * (1 - s)) : sx - 60 * W, fy = R ? sy + (R[1] * s + 62 * (1 - s)) : sy + 64 - bob * .7 + sad * 18, ax = p.dir === 3 ? sx + 26 : sx - 36 * W;
  const arm = () => { limb(g, 24, c.sleeve || c.top, ax, sy + 12, (ax + fx) / 2 - (p.dir === 3 ? 0 : 20), (sy + fy) / 2 + 20, fx, fy); circ(g, fx, fy, 15, c.hand || c.skin, INK, 6); }; if (p.dir !== 3) arm();
  g.save(); g.translate(X, Y); g.rotate(dx * .1 - (p.dir === 2 ? s * .12 : 0) + (p.dir === 1 ? s * .1 : 0) + sad * .22); c.head(g, p, s, dx, dy, t); g.restore();
  // microphone hand
  const mx = X + 66 + dx * 3 + sad * 6, my = Y + 38 + sad * 66; limb(g, 24, c.sleeve || c.top, sx + 34 * W, sy + 16, sx + 66 * W, sy + 44, mx + 6, my + 20);
  g.save(); g.translate(mx, my); g.rotate(-.5); g.lineWidth = 17; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 44); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#6d6f86'; g.stroke(); circ(g, 0, -8, 16, '#c9cbdc', INK, 6); g.lineWidth = 3; g.strokeStyle = '#8b8ea8'; g.beginPath(); g.moveTo(-9, -14); g.lineTo(9, -2); g.moveTo(-9, -3); g.lineTo(8, -15); g.stroke(); g.restore(); circ(g, mx + 8, my + 18, 15, c.hand || c.skin, INK, 6);
  if (p.dir === 3) arm(); g.restore();
}
function eyes(g, p, x, y, gap, w, h, iris = INK) {
  for (const q of [0, 1]) { const X = x + q * gap; g.lineWidth = 6; g.strokeStyle = INK; if (p.miss || p.sad) { g.beginPath(); g.moveTo(X - 9, y - 8); g.lineTo(X + 8, y + 1); g.lineTo(X - 9, y + 9); g.stroke(); continue; }
    g.beginPath(); g.ellipse(X, y, w, h, 0, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = iris; g.beginPath(); g.ellipse(X + (p.dir < 0 ? 4 : DX[p.dir] * 5), y + (p.dir < 0 ? 1 : DY[p.dir] * 6), w * .52, h * .52, 0, 0, TAU); g.fill(); }
}
function mouth(g, p, s, x, y) {
  g.lineWidth = 6; g.strokeStyle = INK; if (p.miss || p.sad) { g.beginPath(); g.moveTo(x - 16, y + 7); g.quadraticCurveTo(x, y - 8, x + 16, y + 6); g.stroke(); return; } if (s < .12) { g.beginPath(); g.moveTo(x - 15, y); g.quadraticCurveTo(x + 4, y + 12, x + 18, y - 5); g.stroke(); return; }
  const [w, h] = [[21, 13], [17, 17], [12, 20], [22, 15]][p.dir] || [16, 12]; g.beginPath(); g.ellipse(x, y + 3, w, 4 + h * s, 0, 0, TAU); g.fillStyle = '#5b1030'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ff6b81'; g.beginPath(); g.ellipse(x, y + h * s + 8, w, 10, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 24, y - h * s - 4, 48, 8); g.restore(); g.stroke();
}
const face = (g, skin) => { g.beginPath(); g.moveTo(-52, -20); g.quadraticCurveTo(-52, -62, 4, -62); g.quadraticCurveTo(60, -60, 60, -8); g.quadraticCurveTo(60, 42, 26, 50); g.quadraticCurveTo(-8, 56, -34, 36); g.quadraticCurveTo(-52, 20, -52, -20); g.closePath(); g.fillStyle = skin; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); };

const ACE = { skin: '#f0b98d', top: '#ff8a1f', legs: '#34385c', shoes: '#e23b4e', shirt(g, x, y) { g.fillStyle = '#fff'; g.fillRect(x + 2, y - 20, 9, 60); g.fillRect(x + 18, y - 20, 9, 52); g.fillStyle = '#ffc04a'; g.fillRect(x - 70, y + 48, 150, 12); },
  head(g, p, s) {
    poly(g, '#fff3c9', [-52, 14], [-74, 0], [-58, -14], [-84, -38], [-54, -44], [-66, -78], [-28, -72], [-14, -102], [12, -78], [44, -92], [46, -64], [70, -58], [58, -30], [30, 0], [-20, 20]); face(g, '#f0b98d');
    poly(g, '#fff3c9', [-54, 2], [-58, -40], [-34, -74], [8, -82], [50, -66], [62, -28], [44, -40], [36, -22], [18, -42], [4, -20], [-12, -42], [-26, -14], [-34, 8]);
    g.lineWidth = 15; g.strokeStyle = INK; g.beginPath(); g.arc(-4, -14, 69, 3.3, 5.35); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#8b5cff'; g.stroke(); rr(g, -56, -24, 34, 46, 13); g.fillStyle = '#8b5cff'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); circ(g, -39, -1, 7, '#fff'); eyes(g, p, 12, -4, 31, 10, 15); mouth(g, p, s, 26, 28);
  } };
PF.addCharacter('ace', (g, p, t) => singer(g, p, t, ACE)); PF.characters.ace.look = ACE;

const AMP = { w: 1.18, skin: '#c9cbdc', hand: '#fff', top: '#22243a', legs: '#22243a', shoes: '#0f0f18', shirt(g, x, y) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 6, y - 12); g.lineTo(x + 40, y - 12); g.lineTo(x + 18, y + 52); g.fill(); g.fillStyle = '#2f9bff'; g.fillRect(x + 13, y - 6, 10, 46); },
  head(g, p, s, dx, dy, t) {
    rr(g, -76, -84, 150, 136, 16); g.fillStyle = '#e9822b'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); rr(g, -60, -52, 118, 90, 9); g.fillStyle = '#12182e'; g.fill(); g.lineWidth = 6; g.stroke();
    for (let i = 0; i < 4; i++) circ(g, -46 + i * 22, -68, 6, i === 3 ? '#ff3b52' : '#ffe9c7', INK, 3); rr(g, -28, -106, 56, 24, 9); g.lineWidth = 7; g.stroke();
    g.save(); rr(g, -60, -52, 118, 90, 9); g.clip(); const c = p.miss ? '#ff5a5a' : '#5ff0ff'; g.strokeStyle = g.fillStyle = c; g.lineWidth = 8;
    for (const x of [-22, 24]) if (p.miss || p.sad) { g.beginPath(); g.moveTo(x - 10, -34); g.lineTo(x + 10, -16); g.moveTo(x + 10, -34); g.lineTo(x - 10, -16); g.stroke(); } else { rr(g, x - 9 + dx * 7, -38 + dy * 5, 18, 26, 6); g.fillStyle = c; g.fill(); }
    if (s > .1) for (let i = 0; i < 9; i++) { const h = 6 + s * 26 * Math.abs(Math.sin(i * 1.7 + t / 60)); g.fillRect(-46 + i * 11, 15 - h / 2, 7, h); } else { g.lineWidth = 6; g.beginPath(); g.moveTo(-34, 12); g.lineTo(-14, 12); g.lineTo(-4, 4); g.lineTo(6, 20); g.lineTo(14, 12); g.lineTo(36, 12); g.stroke(); } g.restore();
  } };
PF.addCharacter('amp', (g, p, t) => singer(g, p, t, AMP)); PF.characters.amp.look = AMP;

const NOVA = { w: .84, skin: '#a9683f', top: '#1fc7b6', sleeve: '#2a2140', legs: '#2a2140', shoes: '#ffcf33', shirt(g, x, y) { g.fillStyle = '#2a2140'; g.fillRect(x - 70, y - 20, 52, 130); g.fillRect(x + 28, y - 20, 50, 130); g.fillStyle = '#fff'; g.fillRect(x - 20, y + 40, 50, 7); },
  back(g, X, Y, sx, sy, dx, t) { const w = Math.sin(t / 260) * 10 - dx * 26; poly(g, '#ff4fa3', [X - 34, Y - 62], [X - 84, Y - 74], [X - 112 + w * .5, Y - 20], [X - 104 + w, Y + 62], [X - 88 + w, Y + 104], [X - 78 + w * .7, Y + 50], [X - 60, Y], [X - 26, Y - 24]); },
  head(g, p, s) {
    face(g, '#a9683f'); poly(g, '#ff4fa3', [-54, 26], [-62, -24], [-42, -72], [6, -86], [52, -70], [68, -22], [62, 14], [52, -26], [24, -44], [-8, -40], [-24, -10], [-30, 28]); circ(g, -48, -58, 13, '#ffcf33', INK, 6); poly(g, '#ffb3d6', [-26, -64], [4, -74], [8, -66], [-20, -54]);
    g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, -19); g.lineTo(-8, -26); g.moveTo(52, -19); g.lineTo(60, -26); g.stroke(); eyes(g, p, 11, -5, 31, 10, 14, '#0b7d74'); mouth(g, p, s, 26, 28); circ(g, -26, 32, 6, '#ffcf33', INK, 4);
  } };
PF.addCharacter('nova', (g, p, t) => singer(g, p, t, NOVA)); PF.characters.nova.look = NOVA;

const GRIM = { w: 1.1, skin: '#6d5a8f', hand: '#6d5a8f', top: '#2b2338', legs: '#1b1626', shoes: '#e23b4e', shirt(g, x, y) { g.strokeStyle = '#e23b4e'; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(x - 22, y + 14 + i * 18); g.quadraticCurveTo(x + 10, y + 26 + i * 18, x + 40, y + 14 + i * 18); } g.stroke(); },
  head(g, p, s, dx, dy, t) {
    poly(g, '#f2e2c4', [-40, -58], [-70, -92], [-66, -132], [-44, -98], [-10, -72]); poly(g, '#f2e2c4', [26, -72], [58, -98], [78, -132], [84, -92], [56, -52]);
    g.beginPath(); g.moveTo(-66, 50); g.quadraticCurveTo(-88, -84, 8, -86); g.quadraticCurveTo(86, -80, 66, 48); g.quadraticCurveTo(0, 74, -66, 50); g.closePath(); g.fillStyle = '#2b2338'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.ellipse(14, -4, 52, 54, 0, 0, TAU); g.fillStyle = '#120d1c'; g.fill(); g.lineWidth = 6; g.stroke();
    const c = p.miss ? '#8a6f78' : '#ff3b52', e = DX[p.dir] || 0; for (const q of [-1, 1]) { g.fillStyle = c; g.beginPath(); g.moveTo(14 + q * 8 + e * 5, -10); g.lineTo(14 + q * 36 + e * 5, -28); g.quadraticCurveTo(14 + q * 36 + e * 5, 0, 14 + q * 14 + e * 5, 0); g.fill(); }
    const m = 5 + s * 22; g.fillStyle = c; g.beginPath(); g.moveTo(-20, 14); g.quadraticCurveTo(14, 14 + m * .4, 48, 14); g.quadraticCurveTo(14, 20 + m * 1.7, -20, 14); g.fill(); g.fillStyle = '#120d1c'; if (s < .15) for (let i = 0; i < 6; i++) g.fillRect(-10 + i * 9, 10, 3, 18);
  } };
PF.addCharacter('grim', (g, p, t) => singer(g, p, t, GRIM)); PF.characters.grim.look = GRIM;

// Backdrop, drawn once. World spans x -300..1300, y -420..880, floor line at 470.
let back;
function backdrop() {
  const k = 1.25, c = document.createElement('canvas'); c.width = 1600 * k; c.height = 1300 * k;
  const g = c.getContext('2d'); g.scale(k, k); g.translate(300, 420);
  let q = g.createLinearGradient(0, -420, 0, 470); q.addColorStop(0, '#150f2e'); q.addColorStop(1, '#4a2f8f'); g.fillStyle = q; g.fillRect(-300, -420, 1600, 900);
  // back wall panels and a big light screen
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 4; g.beginPath(); for (let x = -300; x < 1300; x += 100) { g.moveTo(x, -300); g.lineTo(x, 470); } for (let y = -100; y < 470; y += 190) { g.moveTo(-300, y); g.lineTo(1300, y); } g.stroke();
  rr(g, 190, -70, 620, 330, 14); g.fillStyle = '#0d0b14'; g.fill(); g.save(); rr(g, 206, -54, 588, 298, 8); g.clip(); q = g.createLinearGradient(200, 0, 800, 0); q.addColorStop(0, '#7a2fd0'); q.addColorStop(1, '#2468d6'); g.fillStyle = q; g.fillRect(200, -60, 600, 310);
  for (let i = 0; i < 24; i++) { const h = 40 + Math.abs(Math.sin(i * .9) * 110 + Math.sin(i * 2.3) * 60); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(212 + i * 24.500, 244 - h, 17, h); } g.fillStyle = 'rgba(0,0,0,.13)'; for (let y = -54; y < 250; y += 8) g.fillRect(200, y, 600, 3); g.restore();
  // speaker stacks
  for (const x of [20, 850]) for (let i = 0; i < 3; i++) { const y = 300 - i * 172; rr(g, x, y, 134, 168, 8); g.fillStyle = '#1f1b30'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#0d0b14'; g.stroke(); circ(g, x + 67, y + 102, 48, '#0d0b14', '#4b4569', 6); circ(g, x + 67, y + 102, 18, '#39335a'); circ(g, x + 67, y + 30, 17, '#0d0b14', '#4b4569', 5); }
  // truss, lamps and beams
  g.strokeStyle = '#6a6590'; g.lineWidth = 7; g.beginPath(); g.moveTo(-300, -236); g.lineTo(1300, -236); g.moveTo(-300, -186); g.lineTo(1300, -186); for (let x = -300; x < 1300; x += 50) { g.moveTo(x, -186); g.lineTo(x + 25, -236); g.lineTo(x + 50, -186); } g.stroke();
  [[-20, 160, '#ff4fa3'], [170, 262, '#5ff0ff'], [500, 500, '#fff2b8'], [830, 738, '#5ff0ff'], [1020, 840, '#ff4fa3']].forEach(([x, to, f]) => { q = g.createLinearGradient(0, -170, 0, 500); q.addColorStop(0, f + '66'); q.addColorStop(1, f + '00'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 20, -160); g.lineTo(x + 20, -160); g.lineTo(to + 130, 520); g.lineTo(to - 130, 520); g.fill(); rr(g, x - 28, -196, 56, 42, 8); g.fillStyle = '#1f1b30'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#0d0b14'; g.stroke(); g.fillStyle = f; g.fillRect(x - 19, -160, 38, 8); });
  // wooden stage floor
  q = g.createLinearGradient(0, 470, 0, 880); q.addColorStop(0, '#8a4d3b'); q.addColorStop(1, '#552a35'); g.fillStyle = q; g.fillRect(-300, 470, 1600, 420); g.strokeStyle = 'rgba(20,10,25,.35)'; g.lineWidth = 4; g.beginPath(); for (let i = -16; i <= 16; i++) { g.moveTo(500 + i * 62, 470); g.lineTo(500 + i * 150, 890); } g.stroke(); g.fillStyle = 'rgba(20,10,25,.35)'; g.fillRect(-300, 470, 1600, 12);
  for (const [x, f] of [[262, '95,240,255'], [738, '95,240,255'], [500, '255,242,184']]) { g.save(); g.translate(x, 530); g.scale(1, .2); q = g.createRadialGradient(0, 0, 10, 0, 0, 190); q.addColorStop(0, `rgba(${f},.38)`); q.addColorStop(1, `rgba(${f},0)`); g.fillStyle = q; g.fillRect(-200, -200, 400, 400); g.restore(); }
  // curtains
  for (const m of [1, -1]) { g.save(); if (m < 0) { g.translate(1000, 0); g.scale(-1, 1); } for (let i = 0; i < 5; i++) { const x = -300 + i * 44; q = g.createLinearGradient(x, 0, x + 48, 0); q.addColorStop(0, '#7d1230'); q.addColorStop(.5, '#d42a48'); q.addColorStop(1, '#7d1230'); g.fillStyle = q; g.beginPath(); g.moveTo(x, -420); g.lineTo(x + 48, -420); g.quadraticCurveTo(x + 58 - i * 5, 100, x + 40 - i * 16, 530); g.lineTo(x - 10 - i * 14, 530); g.fill(); } g.restore(); }
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#a51c3b' : '#d42a48'; g.beginPath(); g.ellipse(-250 + i * 100, -420, 62, 138, 0, 0, Math.PI); g.fill(); g.lineWidth = 5; g.strokeStyle = '#5d0d24'; g.stroke(); }
  return c;
}

// The boombox keeps time in the middle.
PF.addCharacter('speaker', (g, p) => { const b = 1 + p.bop * .07; g.save(); g.scale(b, b); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = INK; rr(g, -52, -158, 104, 40, 14); g.stroke(); g.lineWidth = 7; rr(g, -104, -132, 208, 132, 14); g.fillStyle = '#454062'; g.fill(); g.stroke(); g.fillStyle = '#2f9bff'; g.fillRect(-40, -116, 80, 26); g.lineWidth = 5; g.strokeRect(-40, -116, 80, 26); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) g.fillRect(-33 + i * 12, -94 - 4 - (i * 7 % 13) - p.bop * 5, 7, 4 + (i * 7 % 13) + p.bop * 5); for (const x of [-56, 56]) { circ(g, x, -50, 36 + p.bop * 4, INK, '#d6d3ea', 6); circ(g, x, -50, 13, '#ff4fa3'); } g.restore(); });
// Round face used on the health bar and song list.
const heads = new Map();
PF.head = (id, side = 'o') => {
  const key = id + side, r = PF.sprites.recs.get(id); if (r?.kind === 'html' || (!r && !PF.characters[id])) return null; if (r && !PF.sprites.live.get(id)) { if (!r.thumb?.startsWith('data:image/')) return null; const i = new Image(); i.src = r.thumb; i.alt = ''; return i; }
  if (heads.has(key) && !r) { const c = heads.get(key), d = document.createElement('canvas'); d.width = d.height = 144; d.getContext('2d').drawImage(c, 0, 0); return d; }
  const c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d'), L = PF.characters[id]?.look, P = { dir: -1, k: 0, bop: 0 }; g.lineCap = g.lineJoin = 'round';
  if (L) { g.translate(id === 'nova' ? (side === 'p' ? 62 : 82) : 72, 86); g.scale(side === 'p' ? -.62 : .62, .62); L.back?.(g, 0, 0, 0, 0, 0, 0); L.head(g, P, 0, 0, 0, 0); heads.set(key, c); return c; }
  if (r) { g.translate(72, 138); g.scale(.44, .44); } else { g.translate(72, 128); g.scale(.6, .6); }
  PF.sprites.draw(g, id, { side, dir: -1, k: 0, bop: 0, idle: 0 }, 0); if (!r) heads.set(key, c); return c;
};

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
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = st.bgc || '#0d0b14'; g.fillRect(0, 0, w, h);
    g.save(); this.world(g); g.imageSmoothingQuality = 'high';
    const B = st.bg, P = B && PF.sprites.live.get(B), b = st.objs.bg, sh = b.rattle && !calm.matches ? b.rattle : 0;
    if (b.v && b.a > .004) { g.save(); g.globalAlpha = Math.min(1, b.a); g.translate(500 + b.x + (1 - b.sf) * (cx - 500) + Math.sin(now * .09) * sh, 210 + b.y - (b.jump || 0)); g.rotate(((b.r || 0) + (b.twirl || 0)) * Math.PI / 180); const z = b.s * (b.bop ? 1 + bop * .02 : 1); g.scale(b.flip ? -z : z, z); g.translate(-500, -210);
    if (!B) g.drawImage(back, -300, -420, 1600, 1300);
    else if (B[0] === '#') { g.fillStyle = B; g.fillRect(-900, -900, 2800, 2400); }
    else if (P?.anims) { const A = P.anims.idle || Object.values(P.anims)[0]; if (A) { let e = now % A.total, i = 0; while (i < A.f.length - 1 && e >= A.f[i].d) e -= A.f[i++].d; const f = A.f[i], X = 1400 / f.fw, Y = 940 / f.fh, k = b.fit === 'whole' ? Math.min(X, Y) : Math.max(X, Y), kx = b.fit === 'stretch' ? X : k, ky = b.fit === 'stretch' ? Y : k; g.drawImage(f.i, f.x, f.y, f.sw ?? f.w, f.sh ?? f.h, 500 - f.fw * kx / 2 + f.ox * kx, 210 - f.fh * ky / 2 + f.oy * ky, f.w * kx, f.h * ky); } }
    g.restore(); }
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
