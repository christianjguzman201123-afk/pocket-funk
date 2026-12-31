// Chart model. A note is {t: ms, l: lane 0-7, d: hold ms, p?: midi pitch}.
// Lanes 0-3 belong to the opponent, 4-7 to the player (left, down, up, right).
{
const SCALE = [0, 2, 3, 5, 7, 8, 10];
const pitch = (root, d) => root + SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);

// Built-in songs are written as 16-step strings: a digit is a scale degree, - holds, . rests.
function fromPatterns(s, diff) {
  const step = 60000 / s.bpm / 4, gap = { easy: 4, normal: 2, hard: 1 }[diff], notes = [];
  let bar = s.intro;
  for (const [who, ...bars] of s.parts) {
    for (const side of who === 'b' ? ['o', 'p'] : [who]) {
      const str = bars.join(''), off = side === 'p' ? 4 : 0;
      let last = -99;
      for (let i = 0; i < str.length; i++) {
        if (str[i] === '.' || str[i] === '-') continue;
        let len = 1; while (str[i + len] === '-') len++;
        if (i - last < gap) continue;
        last = i;
        const deg = parseInt(str[i], 16), t = (bar * 16 + i) * step;
        const n = { t, l: off + deg % 4, d: len > 1 ? (len - 1) * step : 0, p: pitch(s.root, deg) + (off ? 12 : 0) };
        notes.push(n);
        if (diff === 'hard' && off && i % 16 === 0) notes.push({ ...n, l: off + (deg + 2) % 4, d: 0, p: n.p + 7 });
      }
    }
    bar += bars.length;
  }
  return notes;
}
const barsOf = s => s.intro + s.parts.reduce((a, p) => a + p.length - 1, 0) + 1;

PF.chart = {
  pitch, barsOf,
  build(s, diff) {
    const raw = s.parts ? fromPatterns(s, diff) : s.notes.map(n => ({ ...n }));
    const mul = s.parts ? { easy: .8, normal: 1, hard: 1.25 }[diff] : 1;
    const notes = raw.sort((a, b) => a.t - b.t);
    const base = s.parts ? s : PF.song(s.base);
    if (base?.parts) for (const n of notes) if (n.p == null) {
      const bar = Math.floor(Math.max(0, n.t - (s.start || 0)) / (240000 / s.bpm) + .001);
      n.p = pitch(base.root, base.prog[bar % base.prog.length] % 7 + [0, 2, 4, 7][n.l % 4]) + (n.l > 3 ? 12 : 0);
    }
    return { bpm: s.bpm, tempo: s.tempo || [[s.start || 0, s.bpm]], speed: s.speed * mul, notes, events: s.events || [] };
  },
  beatAt(tempo, ms) {
    let b = 0;
    for (let i = 0; i < tempo.length; i++) {
      const [t, bpm] = tempo[i], end = tempo[i + 1]?.[0] ?? Infinity;
      if (ms < end) return b + (ms - t) * bpm / 60000;
      b += (end - t) * bpm / 60000;
    }
    return b;
  },
  // Accepts this engine's format, the classic FNF / Psych JSON, and the newer {scrollSpeed, notes:{hard:[…]}} JSON.
  parse(text, diff = 'hard') {
    let j; try { j = JSON.parse(text.slice(0, text.lastIndexOf('}') + 1)); } catch { throw Error('That chart is not valid JSON.'); }
    const num = (x, d) => Number.isFinite(+x) && +x > 0 ? +x : d;
    const out = { title: 'Imported song', bpm: null, speed: 1.6, tempo: null, notes: [], events: [] };
    const add = (t, l, d) => { t = +t; l = +l; if (Number.isFinite(t) && l >= 0 && l < 8) out.notes.push({ t, l, d: Math.max(0, +d || 0) }); };
    if (j.format === 'pocket-funk') {
      out.title = String(j.title || out.title); out.bpm = num(j.bpm, 120); out.speed = num(j.speed, 1.6); out.base = j.base;
      for (const n of j.notes || []) add(n[0], n[1], n[2]);
      for (const k of ['events', 'objs']) if (Array.isArray(j[k])) out[k] = j[k].filter(x => x && typeof x === 'object');
      out.events = out.events.filter(e => Number.isFinite(e.t) && PF.fx.EV[e.k]); if (j.place) out.place = j.place; for (const k of ['bgc', 'color', 'mine']) if (/^#[0-9a-f]{6}$/i.test(j[k])) out[k] = j[k]; if (j.bg === '' || /^#[0-9a-f]{6}$/i.test(j.bg)) out.bg = j.bg; out.start = +j.start || 0;
    } else if (j.scrollSpeed && j.notes && !Array.isArray(j.notes)) {
      const k = j.notes[diff] ? diff : Object.keys(j.notes)[0];
      out.speed = num(j.scrollSpeed[k] ?? j.scrollSpeed.default, 1.6);
      for (const n of j.notes[k] || []) add(n.t, (n.d + 4) % 8, n.l);
    } else {
      const s = j.song && typeof j.song === 'object' ? j.song : j;
      if (!Array.isArray(s.notes)) throw Error('No notes found. Use a classic FNF, Psych or Pocket Funk chart.');
      const abs = String(s.format || j.format || '').startsWith('psych_v1');
      out.title = String(s.song || out.title).replace(/-/g, ' '); out.bpm = num(s.bpm, 120); out.speed = num(s.speed, 1.6);
      out.tempo = [[0, out.bpm]];
      let t = 0, bpm = out.bpm;
      for (const sec of s.notes) {
        if (sec.changeBPM && num(sec.bpm, bpm) !== bpm) { bpm = +sec.bpm; t ? out.tempo.push([t, bpm]) : out.tempo[0][1] = bpm; }
        for (const n of sec.sectionNotes || []) {
          if (n[1] < 0 || n[1] > 7) continue;
          const mine = (abs || sec.mustHitSection) ? n[1] < 4 : n[1] > 3;
          add(n[0], n[1] % 4 + (mine ? 4 : 0), n[2]);
        }
        t += num(sec.sectionBeats, num(sec.lengthInSteps, 16) / 4) * 60000 / bpm;
      }
    }
    // Psych stores events beside the notes as [time, [[name, value1, value2]]]
    if (j.format !== 'pocket-funk') for (const e of (j.song?.events || j.events || [])) if (Array.isArray(e?.[1])) for (const [n, v, w] of e[1]) {
      const t = +e[0], x = parseFloat(v), k = { 'Add Camera Zoom': { k: 'pulse', amt: 1 + (x || .015) * 20 }, 'Change Scroll Speed': { k: 'speed', v: x || 1, d: 1 }, 'Screen Shake': { k: 'shake', amt: 1, d: 1 }, 'Hey!': { k: 'jump', on: 'p', h: 60, d: 1 } }[n];
      if (k && Number.isFinite(t)) out.events.push({ t, ...k });
    }
    out.events.sort((a, b) => a.t - b.t);
    if (!out.notes.length) throw Error('That chart has no playable notes.');
    out.notes.sort((a, b) => a.t - b.t);
    // Drop stacked duplicates, which some charts contain and nobody could hit.
    const last = {}; out.notes = out.notes.filter(n => { const ok = !(n.t - last[n.l] < 5); if (ok) last[n.l] = n.t; return ok; });
    return out;
  },
  export(s) {
    return JSON.stringify({ format: 'pocket-funk', title: s.title, base: s.base, bpm: s.bpm, speed: s.speed, start: s.start || 0, events: s.events || [], objs: s.objs, place: s.place, bg: s.bg, bgc: s.bgc, color: s.color, mine: s.mine,
      notes: this.build(s, PF.set.diff).notes.map(n => [Math.round(n.t), n.l, Math.round(n.d)]) });
  },
};
}
