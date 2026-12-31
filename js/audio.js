// Everything you hear is synthesised, then rendered to three stems: band, opponent voice, player voice.
{
let ac, out;
const hz = m => 440 * 2 ** ((m - 69) / 12);
function ctx() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  }
  return ac;
}
function noise(c) { const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function env(c, dst, t, peak, len, atk = .004) { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + len); g.connect(dst); return g; }
function tone(c, dst, type, f, t, len, vol, f2) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len * .6); o.connect(env(c, dst, t, vol, len)); o.start(t); o.stop(t + len); }
function hiss(c, dst, buf, t, len, vol, type, f) { const s = c.createBufferSource(), q = c.createBiquadFilter(); s.buffer = buf; q.type = type; q.frequency.value = f; s.connect(q).connect(env(c, dst, t, vol, len, .001)); s.start(t, Math.random() * .4, len); }

const render = c => new Promise((ok, no) => { c.oncomplete = e => ok(e.renderedBuffer); const p = c.startRendering(); p?.catch?.(no); });
// Render in two-second windows and mix them down. One long graph with thousands of nodes is slow and memory hungry.
async function windows(sec, rate, items, rig) {
  const out = ctx().createBuffer(1, Math.ceil(sec * rate), rate), D = out.getChannelData(0), W = 2, by = [];
  for (const it of items) (by[Math.floor(Math.max(0, it.t) / W)] ||= []).push(it);
  for (let w = 0; w < by.length; w++) {
    if (!by[w]) continue; const len = Math.max(...by[w].map(i => i.t + i.n)) - w * W + .05, c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil(len * rate), rate), r = rig(c);
    for (const i of by[w]) i.f(c, r, i.t - w * W); const src = (await render(c)).getChannelData(0), o = Math.round(w * W * rate); for (let i = 0, n = Math.min(src.length, D.length - o); i < n; i++) D[o + i] += src[i];
  }
  return out;
}
function band(s) {
  const bars = PF.chart.barsOf(s), st = 15 / s.bpm, rate = 32000, nb = noise(ctx()), L = [], P = PF.chart.pitch;
  const add = (t, n, f) => L.push({ t, n, f });
  for (let b = 0; b < bars; b++) {
    const ch = s.prog[b % s.prog.length], end = b === bars - 1;
    for (let i = 0; i < 16; i++) {
      const t = (b * 16 + i) * st; if (end && i) break;
      if (end || s.kick[i] === 'x') add(t, .22, (c, r, t) => tone(c, r.m, 'sine', 160, t, .22, .95, 42));
      if (!end && b >= 1 && s.snare[i] === 'x') add(t, .16, (c, r, t) => { hiss(c, r.m, nb, t, .16, .5, 'highpass', 1500); tone(c, r.m, 'triangle', 220, t, .1, .35, 140); });
      if (!end && s.hat[i] === 'x') add(t, .05, (c, r, t) => hiss(c, r.m, nb, t, .045, .16, 'highpass', 7500));
      if (end || (b >= 1 && s.bass[i] !== '.')) { const l = end ? 1.2 : st * 2.4; add(t, l, (c, r, t) => tone(c, r.lp, 'sawtooth', hz(P(s.root - 24, ch % 7 + (+s.bass[i] || 0))), t, l, .5)); }
      if (end || s.stab[i] === 'x') { const l = end ? 1.2 : .2; add(t, l, (c, r, t) => { for (const d of [0, 2, 4]) tone(c, r.bp, 'square', hz(P(s.root, ch % 7 + d)), t, l, .07); }); }
      if (!end && s.arp && b >= s.intro / 2) { const a = s.arp[i % s.arp.length]; if (a !== '.') add(t, .14, (c, r, t) => tone(c, r.m, 'triangle', hz(P(s.root + 12, ch % 7 + +a)), t, .14, .09)); }
      if (b && b % 8 === 0 && i === 0) add(t, .9, (c, r, t) => hiss(c, r.m, nb, t, .9, .25, 'highpass', 5000));
    }
  }
  return windows(bars * 16 * st + 1.5, rate, L, c => { const m = c.createGain(), lp = c.createBiquadFilter(), bp = c.createBiquadFilter(); m.gain.value = .75; m.connect(c.destination); lp.type = bp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 5; bp.frequency.value = 2400; lp.connect(m); bp.connect(m); return { m, lp, bp }; });
}

const VOWEL = [[530, 1840], [430, 1020], [350, 2300], [780, 1250]]; // eh, oh, ee, ah
function voiceNote(c, dst, n, t, foe) {
  const len = Math.max(.15, n.d / 1000 + .12), f = hz(n.p), g = c.createGain(), o = c.createOscillator();
  o.type = foe ? 'square' : 'sawtooth';
  o.frequency.setValueAtTime(f * .86, t); o.frequency.exponentialRampToValueAtTime(f, t + .035);
  if (len > .3) for (let k = .22; k < len; k += .045) o.frequency.linearRampToValueAtTime(f * (1 + .014 * Math.sin(k * 36)), t + k);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .012); g.gain.setValueAtTime(.8, t + len - .05); g.gain.linearRampToValueAtTime(0, t + len);
  VOWEL[n.l % 4].forEach((q, i) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = q * (foe ? .8 : 1.12); b.Q.value = 3.5; const v = c.createGain(); v.gain.value = i ? .55 : .8; o.connect(b).connect(v).connect(g); });
  const dry = c.createGain(); dry.gain.value = .07; o.connect(dry).connect(g);
  g.connect(dst); o.start(t); o.stop(t + len);
}
function voice(notes, foe) {
  if (!notes.length) return null; const it = notes.map(n => ({ t: n.t / 1000, n: Math.max(.15, n.d / 1000 + .12), f: (c, r, t) => voiceNote(c, c.destination, n, t, foe) }));
  return windows(Math.max(...it.map(i => i.t + i.n)) + .1, 32000, it, () => 0);
}
// Older iPhones cannot decode .ogg, so a small decoder is loaded only when the browser refuses a file.
let ogg;
async function decodeOgg(buf) {
  ogg ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/vendor/ogg-vorbis-decoder.min.js'; s.charset = 'utf-8'; s.onload = ok; s.onerror = no; document.head.append(s); }); await ogg;
  const d = new window['ogg-vorbis-decoder'].OggVorbisDecoder(); await d.ready; const r = await d.decodeFile(new Uint8Array(buf)); d.free();
  if (!r.samplesDecoded) throw Error('No audio in that file'); const b = ctx().createBuffer(r.channelData.length, r.samplesDecoded, r.sampleRate); r.channelData.forEach((c, i) => b.copyToChannel(c, i)); return b;
}
// Vocals sit in the middle anyway: folding them to mono halves their memory.
function mono(b) { if (!b || b.numberOfChannels < 2) return b; const o = ctx().createBuffer(1, b.length, b.sampleRate), d = o.getChannelData(0), l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < d.length; i++) d[i] = (l[i] + r[i]) / 2; return o; }

let cache = null; // decoded music for one song at a time
const bands = new Map();
const MENU = { bpm: 126, root: 52, intro: 0, prog: [0, 5, 3, 4], kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: '..x...x...x...xx', bass: '0.00..0.0..4.0..', stab: '...x..x....x..x.', arp: '0.4.7.4.2.4.7.9.'.replace(/9/g, '7'), parts: [['b', ...Array(9).fill('')]] };
let mb = null, mn = null, mg = null, want = false, mt = 0;
let src = [], startAt = 0, from0 = 0, rate = 1, off = null, pg, nb;
PF.audio = {
  ctx,
  unlock() { const c = ctx(); if (c.state !== 'running') return c.resume(); },
  decode: buf => new Promise((ok, no) => { const p = ctx().decodeAudioData(buf.slice(0), ok, no); p?.catch?.(no); }).catch(e => new Uint8Array(buf, 0, 4).join() === '79,103,103,83' ? decodeOgg(buf) : Promise.reject(e)),
  size() { return cache ? [cache.inst, cache.vp].reduce((a, b) => a + (b ? b.length * b.numberOfChannels * 4 : 0), 0) : 0; },
  free() { cache = null; bands.clear(); },
  async load(song, chart) {
    if (song.inst) {
      if (cache?.id !== song.inst + song.voices) {
        cache = null; const one = async k => { const f = k && await PF.files.get(k); return f ? this.decode(f.b) : null; };
        const inst = await one(song.inst); if (!inst) throw Error('The music file is missing.'); const vp = mono(await one(song.voices)); cache = { id: song.inst + song.voices, inst, vp };
      }
      return { inst: cache.inst, vo: null, vp: cache.vp, dur: cache.inst.duration * 1000 };
    }
    cache = null; const base = song.parts ? song : PF.song(song.base) || PF.songs[0], key = base.id + song.bpm;
    if (!bands.has(key)) { bands.clear(); bands.set(key, await band({ ...base, bpm: song.bpm })); }
    const inst = bands.get(key), vo = await voice(chart.notes.filter(n => n.l < 4), true), vp = await voice(chart.notes.filter(n => n.l > 3), false);
    return { inst, vo, vp, dur: inst.duration * 1000 };
  },
  play(stems, fromMs, leadMs, r = 1) {
    this.stop(); const c = ctx(); off = null; rate = r; from0 = fromMs; startAt = c.currentTime + leadMs / 1000;
    pg = c.createGain(); pg.connect(out);
    for (const [b, vol] of [[stems.inst, .8], [stems.vo, .62], [stems.vp, .7]]) {
      if (!b) continue;
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = vol;
      s.connect(g).connect(b === stems.vp ? pg : out);
      if (fromMs / 1000 < b.duration) { s.start(startAt, Math.max(0, fromMs / 1000)); src.push(s); }
    }
  },
  stop() { for (const s of src) try { s.stop(); } catch {} src = []; },
  // Audio time only advances in blocks on phones, so track its offset from the frame clock and smooth it.
  sync() {
    const c = ctx(); if (c.state !== 'running') return;
    const d = c.currentTime * 1000 - performance.now();
    off = off === null || Math.abs(d - off) > 60 ? d : off + (d - off) * .06;
  },
  pos(at = performance.now()) { const c = ctx(); return from0 + rate * ((off === null ? c.currentTime * 1000 : at + off) - startAt * 1000 - (c.outputLatency || c.baseLatency || 0) * 1000 - PF.set.offset); },
  resync() { off = null; },
  mute(m) { pg?.gain.setTargetAtTime(m ? 0 : 1, ctx().currentTime, .008); },
  sing(n, foe) { voiceNote(ctx(), out, n, ctx().currentTime + .01, foe); },
  tick(f = 1200, v = .15) { tone(ctx(), out, 'square', f, ctx().currentTime, .05, v); },
  count(i) { tone(ctx(), out, 'triangle', i ? 520 : 1040, ctx().currentTime, .25, .5); },
  bad() { nb ||= noise(ctx()); hiss(ctx(), out, nb, ctx().currentTime, .12, .25, 'lowpass', 700); },
  lose() { tone(ctx(), out, 'sawtooth', 300, ctx().currentTime, 1.1, .3, 45); },
  sfx(v) { const t = ctx().currentTime; if (v === 'ding') { tone(ctx(), out, 'sine', 1568, t, .7, .35); tone(ctx(), out, 'sine', 2093, t + .08, .7, .25); } else if (v === 'thud') tone(ctx(), out, 'sine', 140, t, .35, .9, 35); else if (v === 'buzz') tone(ctx(), out, 'square', 110, t, .4, .25); else tone(ctx(), out, 'sawtooth', 160, t, .7, .2, 1300); },
  // Menu music loops while you are in the menus and fades when a song or the editor opens.
  async menu(v) {
    want = v && PF.set.music; if (!want) { if (mn) { const n = mn; mg.gain.setTargetAtTime(0, ctx().currentTime, .06); setTimeout(() => { try { n.stop(); } catch {} }, 400); mn = null; } return; }
    if (mn || ctx().state === 'closed') return; const b = await (mb ||= band(MENU)); if (!want || mn) return; const c = ctx(), bar = 240 / MENU.bpm; mn = c.createBufferSource(); mg = c.createGain(); mn.buffer = b; mn.loop = true; mn.loopStart = bar; mn.loopEnd = bar * 9; mg.gain.value = .5; mn.connect(mg).connect(out); mt = c.currentTime + .03; mn.start(mt);
  },
  menuBeat(now) { return mn ? Math.max(0, (ctx().currentTime - mt - (ctx().outputLatency || 0)) * MENU.bpm / 60) : now / 60000 * MENU.bpm; },
  ui(k) { if (!PF.set.clicks || !ac || ac.state !== 'running') return; const t = ac.currentTime, T = (ty, f, d, l, v, f2) => tone(ac, out, ty, f, t + d, l, v, f2); if (k === 'move') T('square', 740, 0, .05, .07, 980); else if (k === 'ok') { T('square', 660, 0, .08, .08); T('square', 990, .07, .16, .09); } else if (k === 'back') T('square', 520, 0, .1, .07, 300); else if (k === 'del') T('sawtooth', 260, 0, .16, .1, 90); else T('triangle', 900, 0, .04, .16, 600); },
  click(when) { tone(ctx(), out, 'square', 1000, when, .05, .3); },
};

// ---- listening tools: onset strength, tempo guess, automatic notes ----
PF.listen = {
  // One value per ~11 ms: how sharply the sound rises, plus how bright it is.
  env(b) {
    const hop = Math.round(b.sampleRate / 90), n = Math.floor(b.length / hop), L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L, flux = new Float32Array(n), bright = new Float32Array(n), loud = new Float32Array(n);
    let lp = 0, pa = 0, pb = 0; const k = 1 - Math.exp(-2 * Math.PI * 200 / b.sampleRate);
    for (let i = 0; i < n; i++) { let a = 0, h = 0; for (let j = i * hop, e = j + hop; j < e; j++) { const x = (L[j] + R[j]) / 2; lp += k * (x - lp); a += lp * lp; const y = x - lp; h += y * y; } const la = Math.log(1 + 300 * a / hop), lh = Math.log(1 + 900 * h / hop); flux[i] = Math.max(0, la - pa) + Math.max(0, lh - pb); pa = la; pb = lh; bright[i] = lh / (la + lh + .01); loud[i] = Math.sqrt((a + h) / hop); }
    return { fr: b.sampleRate / hop, flux, bright, loud };
  },
  tempo({ fr, flux }) {
    const n = Math.min(flux.length, Math.floor(fr * 90)), at = x => { const i = x | 0; return i + 1 < n ? flux[i] + (flux[i + 1] - flux[i]) * (x - i) : 0; };
    const comb = (bpm, ph) => { const p = fr * 60 / bpm; let s = 0, c = 0; for (let x = ph; x < n; x += p) { s += at(x); c++; } return s / c; };
    const c = []; for (let b = 70; b <= 200; b += .5) { const lag = fr * 60 / b; let s = 0; for (let i = 0; i < n - lag * 4; i += 1) s += flux[i] * (at(i + lag) + .5 * at(i + lag * 2) + .5 * at(i + lag * 4)); c.push([b, s * Math.exp(-.5 * (Math.log2(b / 125) / .9) ** 2)]); }
    c.sort((a, b) => b[1] - a[1]); let best = [0, 120, 0];
    for (let b = c[0][0] - 1.5; b <= c[0][0] + 1.5; b += .05) for (let q = 0; q < 32; q++) { const ph = q / 32 * fr * 60 / b, s = comb(b, ph); if (s > best[0]) best = [s, b, ph]; }
    let bpm = best[1]; const r = Math.round(bpm); if (Math.abs(bpm - r) < .16) bpm = r; bpm = Math.round(bpm * 100) / 100; let bp = 0, bs = 0; for (let q = 0; q < 64; q++) { const ph = q / 64 * fr * 60 / bpm, s = comb(bpm, ph); if (s > bs) { bs = s; bp = ph; } }
    let start = bp / fr * 1000 - 4; const beat = 60000 / bpm; if (start > beat * .85) start -= beat; return { bpm, start: Math.max(0, Math.round(start)) };
  },
  // Turn the loudest hits on the grid into notes, trading two bars each.
  auto(e, song, dur, div = 2, who = 'both') {
    const st = 60000 / song.bpm / div, S = song.start || 0, N = Math.floor((dur - S) / st), v = [], br = [], at = (a, t, m) => { const i = Math.round(t / 1000 * e.fr); let x = 0; for (let j = i - 1; j <= i + 2; j++) x = Math.max(x, a[j] || 0); return x; };
    for (let i = 0; i < N; i++) { v.push(at(e.flux, S + i * st)); br.push(at(e.bright, S + i * st)); }
    const out = []; let lane = 1, pb = 0, same = 0;
    for (let i = 0; i < N; i++) { let m = 0, c = 0; for (let j = Math.max(0, i - 12); j < Math.min(N, i + 13); j++) { m += v[j]; c++; } if (v[i] < Math.max(.12, m / c * (i % div ? 1.08 : .8))) continue;
      const d = br[i] - pb; pb = br[i]; let l = Math.abs(d) < .03 ? lane + (same++ > 0 ? 1 : 0) : (same = 0, lane + (d > 0 ? 1 : 3)); if (Math.abs(d) < .03 && same > 1) same = 0; lane = l % 4;
      const side = who === 'both' ? Math.floor(i / (div * 8)) % 2 : +(who === 'p'); out.push({ t: S + i * st, l: lane + side * 4, d: 0 }); }
    return out;
  },
};
}
