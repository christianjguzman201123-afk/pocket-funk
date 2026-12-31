// Events and keyframes. Every event is plain data {t: ms, k: kind, ...values}; d is a length in beats.
// eval() works out the whole picture for any moment, so scrubbing, preview and play always agree.
{
const R = (id, label, min, max, step, def, unit = '') => ({ id, label, type: 'range', min, max, step, def, unit });
const S = (id, label, opts, def = opts[0][0]) => ({ id, label, type: 'select', opts, def }), C = (id, label, def) => ({ id, label, type: 'color', def });
const D = (def = 1) => S('d', 'Takes', [[0, 'Instant'], [.25, '¼ beat'], [.5, '½ beat'], [1, '1 beat'], [2, '2 beats'], [4, '1 bar'], [8, '2 bars'], [16, '4 bars']], def);
const E = (def = 'smooth') => S('e', 'Motion', [['smooth', 'Smooth'], ['out', 'Fast then slow'], ['in', 'Slow then fast'], ['linear', 'Steady'], ['back', 'Overshoot'], ['bounce', 'Bounce']], def), ON = (def = 'o') => ({ id: 'on', label: 'Who', type: 'target', def });
const EV = {
  focus: { g: 'Camera', n: 'Look at singer', h: 'Point the camera at someone', f: [S('who', 'Look at', [['auto', 'Whoever sings'], ['o', 'Opponent'], ['p', 'You'], ['mid', 'Both']], 'o'), R('z', 'Zoom', .6, 2.5, .05, 1.25, '×'), D(), E()] },
  cam: { g: 'Camera', n: 'Camera shot', h: 'Your own framing, zoom and tilt', f: [R('x', 'Left / right', -500, 500, 5, 0), R('y', 'Up / down', -400, 300, 5, 0), R('z', 'Zoom', .6, 3, .05, 1.2, '×'), R('r', 'Tilt', -45, 45, 1, 0, '°'), D(), E()] },
  pulse: { g: 'Camera', n: 'Zoom punch', h: 'A quick bump on a hit', f: [R('amt', 'Strength', .5, 6, .5, 2)] },
  shake: { g: 'Camera', n: 'Shake', h: 'Rattle the screen', f: [R('amt', 'Strength', .5, 5, .5, 1.5), D(1)] },
  bop: { g: 'Camera', n: 'Beat bounce', h: 'How often the camera bounces', f: [S('every', 'Bounce', [[0, 'Off'], [1, 'Every beat'], [2, 'Every 2 beats'], [4, 'Every bar']], 1), R('amt', 'Strength', .5, 4, .5, 1)] },
  flash: { g: 'Screen', n: 'Flash', h: 'Color that fades away', f: [C('c', 'Color', '#ffffff'), D(1)] },
  fade: { g: 'Screen', n: 'Fade', h: 'Fade out, or back in', f: [R('a', 'Darkness', 0, 1, .05, 1), C('c', 'Color', '#000000'), D(2), E('linear')] },
  tint: { g: 'Screen', n: 'Color wash', h: 'Tint the whole stage', f: [C('c', 'Color', '#ff2d55'), R('a', 'Amount', 0, .9, .05, .4), D(1), E('linear')] },
  bars: { g: 'Screen', n: 'Cinema bars', h: 'Black bars at top and bottom', f: [R('v', 'Size', 0, .4, .02, .14), D(1), E()] },
  vig: { g: 'Screen', n: 'Dark edges', h: 'Spotlight the middle', f: [R('a', 'Amount', 0, 1, .05, .7), D(1), E('linear')] },
  text: { g: 'Screen', n: 'Words', h: 'Lyrics or a title', f: [{ id: 's', label: 'Text', type: 'text', def: 'Your words' }, C('c', 'Color', '#ffffff'), R('z', 'Size', .5, 3, .1, 1, '×'), S('pos', 'Place', [['low', 'Bottom'], ['mid', 'Middle'], ['top', 'Top']]), D(2)] },
  hud: { g: 'Screen', n: 'Score and health', h: 'Hide or show the display', f: [R('a', 'Visible', 0, 1, .1, 0), D(.5), E('linear')] },
  speed: { g: 'Notes', n: 'Note speed', h: 'Speed notes up or down', f: [R('v', 'Speed', .4, 3, .1, 1.4, '×'), D(1), E()] },
  lanes: { g: 'Notes', n: 'Move notes', h: 'Slide or resize an arrow row', f: [S('side', 'Row', [['p', 'You'], ['o', 'Opponent']]), R('x', 'Left / right', -4, 4, .25, 0), R('y', 'Up / down', -4, 4, .25, 0), R('s', 'Size', .5, 1.5, .05, 1, '×'), D(1), E()] },
  laneFade: { g: 'Notes', n: 'Hide notes', h: 'Fade an arrow row', f: [S('side', 'Row', [['o', 'Opponent'], ['p', 'You']]), R('a', 'Visible', 0, 1, .1, 0), D(1), E('linear')] },
  spin: { g: 'Notes', n: 'Spin arrows', h: 'Arrows do full turns', f: [R('n', 'Turns', -4, 4, 1, 1), D(1), E('out')] },
  wave: { g: 'Notes', n: 'Wavy notes', h: 'Notes sway as they travel', f: [R('v', 'Amount', 0, 1.5, .1, .5), D(1), E()] },
  move: { g: 'Sprites', n: 'Move or resize', h: 'Slide, resize or fade anything, even the background', f: [ON(), R('x', 'Left / right', -500, 1500, 5, 500), R('y', 'Up / down', -500, 1000, 5, 532), R('s', 'Size', .1, 6, .05, 1, '×'), R('r', 'Turn', -360, 360, 5, 0, '°'), R('a', 'Visible', 0, 1, .05, 1), D(1), E()] },
  swap: { g: 'Sprites', n: 'Change sprite', h: 'Swap in another character or picture', f: [ON(), { id: 'to', label: 'Change to', type: 'sprite', def: 'amp' }] },
  pose: { g: 'Sprites', n: 'Play pose', h: 'Hold one animation', f: [ON(), { id: 'p', label: 'Pose', type: 'pose', def: 'up' }, S('d', 'Lasts', [[.5, '½ beat'], [1, '1 beat'], [2, '2 beats'], [4, '1 bar'], [8, '2 bars'], [9999, 'Until the next pose']], 2)] },
  show: { g: 'Sprites', n: 'Show or hide', h: 'Appear or vanish at once', f: [ON(), S('v', 'Make it', [[0, 'Hidden'], [1, 'Visible']])] },
  jump: { g: 'Sprites', n: 'Hop', h: 'Jump up and land', f: [ON(), R('h', 'Height', 10, 400, 10, 90), D(1)] },
  rattle: { g: 'Sprites', n: 'Rattle sprite', h: 'Shake just one sprite', f: [ON(), R('amt', 'Strength', 1, 40, 1, 10), D(1)] },
  twirl: { g: 'Sprites', n: 'Twirl', h: 'Spin a sprite around', f: [ON(), R('n', 'Turns', -5, 5, 1, 1), D(1), E('out')] },
  bg: { g: 'World', n: 'Change background', h: 'The concert, a color or your picture', f: [{ id: 'to', label: 'Background', type: 'bg', def: '#000000' }] },
  heal: { g: 'World', n: 'Change health', h: 'Give or take health', f: [R('v', 'Amount', -50, 50, 5, -10, '%')] },
  sfx: { g: 'World', n: 'Sound', h: 'Play a short sound', f: [S('v', 'Sound', [['ding', 'Ding'], ['thud', 'Thud'], ['buzz', 'Buzz'], ['rise', 'Rise']])] },
};
const ease = (k, x) => { switch (k) { case 'linear': return x; case 'in': return x * x; case 'out': return 1 - (1 - x) ** 3; case 'back': return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; case 'bounce': { const n = 7.5625, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + .75 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + .9375 : n * (x -= 2.625 / d) * x + .984375; } default: return x * x * (3 - 2 * x); } };
const mix = (a, b, q) => a + (b - a) * q, TWEEN = new Set(['focus', 'cam', 'fade', 'tint', 'bars', 'vig', 'hud', 'speed', 'lanes', 'laneFade', 'wave', 'move']);
const chan = e => e.k === 'focus' ? 'cam' : e.k + (e.on || '') + (EV[e.k].f[0].id === 'side' ? e.side : '');
const BASE = { spk: { src: 'speaker', x: 500, y: 498, s: 1 }, o: { src: 'amp', x: 262, y: 532, s: 1 }, p: { src: 'ace', x: 772, y: 532, s: 1 } };

PF.fx = {
  EV, ease,
  make(k, t, extra) { const e = { t, k }; for (const f of EV[k].f) e[f.id] = f.def; return Object.assign(e, extra); },
  who(song) { const b = PF.song(song.base); return { o: (!song.custom && PF.set.foe) || song.foe || b?.foe || 'amp', p: song.me || PF.set.me || 'ace' }; },
  // Starting look of everything on stage
  base(song) {
    const w = this.who(song), out = {}, pl = song.place || {}, d = { r: 0, a: 1, v: 1, layer: 'mid', sf: 1, bop: 0 };
    for (const o of song.objs || []) out[o.id] = { ...d, x: 500, y: 532, s: 1, layer: 'back', ...o, obj: true };
    for (const k of ['spk', 'o', 'p']) out[k] = { ...d, ...BASE[k], ...(w[k] && { src: w[k] }), ...pl[k] };
    out.bg = { ...d, x: 0, y: 0, s: 1, fit: 'fill', ...pl.bg, src: song.bg || '', layer: 'bg' }; // the background moves, turns and fades like any sprite
    return out;
  },
  sprites(song) { const s = Object.values(this.base(song)).map(o => o.src); for (const e of song.events || []) if (e.to) s.push(e.to); if (song.bg) s.push(song.bg); return s; },
  compile(song) {
    const ev = (song.events || []).filter(e => EV[e.k]).map(e => ({ ...e })).sort((a, b) => a.t - b.t), last = {};
    for (const e of ev) { const c = chan(e); if (last[c]) last[c]._n = e.t; last[c] = e; }
    return { ev, base: this.base(song), bg: song.bg || '', bgc: song.bgc || '#0d0b14', cam: { x: 0, y: 0, z: 1, r: 0, every: 4, amt: 1, ...song.place?.cam }, start: song.start || 0 };
  },
  // settle: while paused on an event, show where it ends up instead of where it begins
  eval(c, t, beatMs, auto, settle) {
    const o = {}; for (const k in c.base) o[k] = { ...c.base[k] };
    const s = { objs: o, cam: { x: (auto.x || 0) + c.cam.x, y: (auto.y || 0) + c.cam.y, z: (auto.z || 1) * c.cam.z, r: (auto.r || 0) + c.cam.r }, bgc: c.bgc, pulse: 0, shake: 0, bop: { every: +c.cam.every, amt: +c.cam.amt }, flash: null, fade: { a: 0, c: '#000000' }, tint: { a: 0, c: '#ff2d55' }, bars: 0, vig: 0, text: [], hud: 1, speed: 1, wave: 0, spin: 0, lane: { o: { x: 0, y: 0, s: 1, a: 1 }, p: { x: 0, y: 0, s: 1, a: 1 } }, bg: c.bg };
    for (const e of c.ev) {
      if (e.t > t + .5) break;
      const len = (+e.d || 0) * beatMs, dt = Math.min(t, e._n ?? Infinity) - e.t, raw = len ? PF.clamp(dt / len, 0, 1) : 1, here = settle && Math.abs(e.t - t) < 5, q = here ? 1 : TWEEN.has(e.k) || e.k === 'spin' || e.k === 'twirl' ? ease(e.e, raw) : raw, age = t - e.t, on = e.on ? o[e.on] : null;
      if (e.on && !on) continue;
      switch (e.k) {
        case 'focus': { const g = e.who === 'auto' ? { ...auto, z: +e.z } : { x: e.who === 'mid' ? 0 : (o[e.who].x - 500) * .62, y: e.who === 'mid' ? 0 : 30, z: +e.z, r: 0 }; for (const k of ['x', 'y', 'z', 'r']) s.cam[k] = mix(s.cam[k], g[k] || 0, q); break; }
        case 'cam': for (const k of ['x', 'y', 'z', 'r']) s.cam[k] = mix(s.cam[k], +e[k], q); break;
        case 'pulse': if (age < 1500) s.pulse += e.amt * .035 * Math.exp(-age / 170); break;
        case 'shake': if (age <= len) s.shake = Math.max(s.shake, e.amt * (1 - raw * .6)); break;
        case 'bop': s.bop = e; break;
        case 'flash': if (age <= Math.max(len, 60)) s.flash = { c: e.c, a: .85 * (1 - (len ? age / len : 0)) }; break;
        case 'fade': case 'tint': s[e.k] = { c: e.c, a: mix(s[e.k].a, +e.a, q) }; break;
        case 'bars': s.bars = mix(s.bars, +e.v, q); break;
        case 'vig': s.vig = mix(s.vig, +e.a, q); break;
        case 'hud': s.hud = mix(s.hud, +e.a, q); break;
        case 'text': if (age <= Math.max(len, 120)) s.text.push({ ...e, o: Math.min(1, here ? 1 : age / 90, (Math.max(len, 120) - age) / 120) }); break;
        case 'speed': s.speed = mix(s.speed, +e.v, q); break;
        case 'wave': s.wave = mix(s.wave, +e.v, q); break;
        case 'spin': if (raw < 1) s.spin += e.n * Math.PI * 2 * ease(e.e, raw); break;
        case 'lanes': for (const k of ['x', 'y', 's']) s.lane[e.side][k] = mix(s.lane[e.side][k], +e[k], q); break;
        case 'laneFade': s.lane[e.side].a = mix(s.lane[e.side].a, +e.a, q); break;
        case 'move': for (const k of ['x', 'y', 's', 'r', 'a']) on[k] = mix(on[k], +e[k], q); break;
        case 'swap': on.src = e.to; break;
        case 'pose': on.anim = age <= len || here ? e.p : null; on.animAt = age; break;
        case 'show': on.v = +e.v; break;
        case 'jump': if (raw < 1) on.jump = e.h * 4 * raw * (1 - raw); break;
        case 'rattle': if (age <= len) on.rattle = +e.amt; break;
        case 'twirl': if (raw < 1) on.twirl = e.n * 360 * ease(e.e, raw); break;
        case 'bg': s.bg = e.to; break;
      }
    }
    return s;
  },
};
}
