// Sprite packs: photos and GIFs per pose, sprite sheets with XML/JSON, or HTML characters.
// Memory rules: packs decode only when a song uses them, frames are trimmed and downscaled,
// and the least recently used packs are dropped once the budget is passed.
{
const POSES = ['idle', 'left', 'down', 'up', 'right', 'miss'], BUDGET = (navigator.deviceMemory || 4) <= 2 ? 60e6 : 140e6;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

// GIF decoder. Streams frame by frame and keeps only a scaled copy of each one.
function gif(buf, max = 320, cap = 36) {
  const d = new Uint8Array(buf), u16 = i => d[i] | d[i + 1] << 8, W = u16(6), H = u16(8), k = Math.min(1, max / Math.max(W, H));
  if (!W || !H) throw Error('That GIF is damaged.');
  let p = 13, gct = null; if (d[10] & 128) { const n = 3 * (2 << (d[10] & 7)); gct = d.subarray(p, p + n); p += n; }
  const skip = q => { while (d[q]) q += d[q] + 1; return q + 1; };
  let total = 0; for (let q = p; q < d.length && d[q] !== 0x3b;) { if (d[q] === 0x21) q = skip(q + 2); else if (d[q] === 0x2c) { total++; const f = d[q + 9]; q += 10 + (f & 128 ? 3 * (2 << (f & 7)) : 0); q = skip(q + 1); } else break; }
  const every = Math.ceil(total / cap), full = canvas(W, H), g = full.getContext('2d', { willReadFrequently: true }), out = [];
  let delay = 100, tr = -1, disp = 0, n = 0;
  while (p < d.length && d[p] !== 0x3b) {
    if (d[p] === 0x21) { if (d[p + 1] === 0xf9) { const f = d[p + 3]; disp = f >> 2 & 7; delay = u16(p + 4) * 10; if (delay < 20) delay = 100; tr = f & 1 ? d[p + 6] : -1; } p = skip(p + 2); continue; }
    if (d[p] !== 0x2c) break;
    const x = u16(p + 1), y = u16(p + 3), w = u16(p + 5), h = u16(p + 7), f = d[p + 9]; p += 10;
    let pal = gct; if (f & 128) { const m = 3 * (2 << (f & 7)); pal = d.subarray(p, p + m); p += m; }
    const min = d[p++], px = new Uint8Array(w * h), pre = new Uint16Array(4096), suf = new Uint8Array(4096), st = new Uint8Array(4097), clr = 1 << min, eoi = clr + 1;
    let size = min + 1, next = eoi + 1, old = -1, first = 0, bits = 0, nb = 0, o = 0; for (let i = 0; i < clr; i++) suf[i] = i;
    done: while (d[p]) {
      const e = p + 1 + d[p];
      for (let i = p + 1; i < e; i++) { bits |= d[i] << nb; nb += 8;
        while (nb >= size) {
          let c = bits & (1 << size) - 1; bits >>= size; nb -= size;
          if (c === clr) { size = min + 1; next = eoi + 1; old = -1; continue; } if (c === eoi) break done;
          if (old < 0) { px[o++] = suf[c]; first = suf[c]; old = c; continue; }
          const inc = c; let s = 0; if (c >= next) { st[s++] = first; c = old; } while (c > eoi) { st[s++] = suf[c]; c = pre[c]; } first = suf[c]; st[s++] = first;
          if (next < 4096) { pre[next] = old; suf[next++] = first; if (next === 1 << size && size < 12) size++; } old = inc;
          while (s && o < px.length) px[o++] = st[--s];
        } }
      p = e;
    }
    p = skip(p);
    const keep = disp === 3 ? g.getImageData(0, 0, W, H) : null, im = g.getImageData(x, y, w, h), D = im.data;
    const row = f & 64 ? [[0, 8], [4, 8], [2, 4], [1, 2]].flatMap(([a, s]) => { const r = []; for (; a < h; a += s) r.push(a); return r; }) : null;
    for (let r = 0, i = 0; r < h; r++) { let q = (row ? row[r] : r) * w * 4; for (let c = 0; c < w; c++, i++, q += 4) { const v = px[i]; if (v === tr) continue; D[q] = pal[v * 3]; D[q + 1] = pal[v * 3 + 1]; D[q + 2] = pal[v * 3 + 2]; D[q + 3] = 255; } }
    g.putImageData(im, x, y);
    if (n % every === 0) { const c = canvas(W * k, H * k), cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(full, 0, 0, c.width, c.height); out.push({ c, d: delay }); } else out[out.length - 1].d += delay;
    n++; if (disp === 2) g.clearRect(x, y, w, h); else if (keep) g.putImageData(keep, 0, 0);
    tr = -1; disp = 0;
  }
  if (!out.length) throw Error('That GIF has no frames.'); full.width = 0; return out;
}
function loadImg(file) {
  return new Promise((ok, no) => { const u = URL.createObjectURL(new Blob([file.b], { type: file.type || '' })), i = new Image(); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 1000); }; i.onerror = () => { URL.revokeObjectURL(u); no(Error('This browser could not open that picture. Try a PNG, JPG or GIF.')); }; i.src = u; });
}
async function frames(file, big) {
  const h = new Uint8Array(file.b, 0, 6); if (h[0] === 71 && h[1] === 73 && h[2] === 70) return gif(file.b);
  if (window.ImageDecoder && /webp|png|avif/.test(file.type)) try {
    const de = new ImageDecoder({ data: file.b, type: file.type }); await de.tracks.ready; const n = de.tracks.selectedTrack?.frameCount || 1;
    if (n > 1) { const every = Math.ceil(n / 36), out = []; for (let i = 0; i < n; i++) { const { image: v } = await de.decode({ frameIndex: i }), ms = (v.duration || 1e5) / 1000; if (i % every === 0) { const k = Math.min(1, 320 / Math.max(v.displayWidth, v.displayHeight)), c = canvas(v.displayWidth * k, v.displayHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); out.push({ c, d: ms }); } else out[out.length - 1].d += ms; v.close(); } de.close(); return out; }
    de.close();
  } catch {}
  const i = await loadImg(file), w = i.naturalWidth || 512, H = i.naturalHeight || 512, k = Math.min(1, (big || 560) / Math.max(w, H)), c = canvas(w * k, H * k), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return [{ c, d: 100 }];
}
// Remove a plain background by flooding inward from the edges.
function cut(c) {
  const g = c.getContext('2d', { willReadFrequently: true }), { width: w, height: h } = c, im = g.getImageData(0, 0, w, h), D = im.data, q = [], seen = new Uint8Array(w * h);
  const at = [0, w - 1, (h - 1) * w, h * w - 1].filter(i => D[i * 4 + 3] > 200); if (!at.length) return;
  const m = [0, 1, 2].map(k => at.map(i => D[i * 4 + k]).sort((a, b) => a - b)[at.length >> 1]), push = i => { if (!seen[i]) { seen[i] = 1; q.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (q.length) { const i = q.pop(), o = i * 4, e = Math.abs(D[o] - m[0]) + Math.abs(D[o + 1] - m[1]) + Math.abs(D[o + 2] - m[2]); if (e > 96 && D[o + 3] > 30) continue; D[o + 3] = 0; const x = i % w; if (x) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < w * (h - 1)) push(i + w); }
  g.putImageData(im, 0, 0);
}
// Crop transparent edges: most sprite GIFs are largely empty pixels.
function trim(c) {
  const { width: w, height: h } = c, D = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data; let a = w, b = h, r = -1, t = -1;
  for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (D[i] > 8) { if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > t) t = y; }
  if (r < 0) return { i: canvas(1, 1), x: 0, y: 0, w: 1, h: 1, ox: 0, oy: 0, fw: w, fh: h };
  const n = canvas(r - a + 1, t - b + 1); n.getContext('2d').drawImage(c, -a, -b); c.width = 0;
  return { i: n, x: 0, y: 0, w: n.width, h: n.height, ox: a, oy: b, fw: w, fh: h };
}

// ---- sprite sheet data ----
const group = n => n.replace(/\.(png|aseprite|ase|gif)$/i, '').replace(/[\s_\-(]*\d+\)?$/, '').trim() || 'sprite';
function parseSheet(texts) {
  const out = { groups: {}, map: {}, off: {}, fps: 24 }, add = (n, f) => (out.groups[n] ||= []).push(f); let psych;
  for (let t of texts) {
    t = t.trim(); if (!t) continue;
    if (/<TextureAtlas/i.test(t)) {
      const x = new DOMParser().parseFromString(t.slice(t.search(/<TextureAtlas/i)), 'text/xml'), all = [...x.getElementsByTagName('SubTexture')]; if (!all.length) throw Error('That XML has no SubTexture frames.');
      const A = (e, k) => +e.getAttribute(k) || 0; all.sort((a, b) => a.getAttribute('name') < b.getAttribute('name') ? -1 : 1);
      for (const e of all) { const w = A(e, 'width'), h = A(e, 'height'), rot = e.getAttribute('rotated') === 'true', dw = rot ? h : w, dh = rot ? w : h; add(group(e.getAttribute('name')), { x: A(e, 'x'), y: A(e, 'y'), sw: w, sh: h, w: dw, h: dh, rot, ox: -A(e, 'frameX'), oy: -A(e, 'frameY'), fw: A(e, 'frameWidth') || dw, fh: A(e, 'frameHeight') || dh }); }
      continue;
    }
    let j; try { j = JSON.parse(t.replace(/^\uFEFF/, '')); } catch { throw Error('That sheet data is not valid XML or JSON.'); }
    if (j.ATLAS || j.AN || j.ANIMATION) throw Error('Adobe Animate atlases are not supported yet. Export a sprite sheet with XML instead.');
    if (Array.isArray(j.animations) && j.animations[0]?.name !== undefined) psych = j;
    else if (j.frames) {
      const L = Array.isArray(j.frames) ? j.frames.map((f, i) => [f.filename || String(i), f]) : Object.entries(j.frames), tags = j.meta?.frameTags;
      const mk = f => { const r = f.frame || f, s = f.sourceSize || r, q = f.spriteSourceSize || { x: 0, y: 0 }; return { x: r.x, y: r.y, sw: f.rotated ? r.h : r.w, sh: f.rotated ? r.w : r.h, w: r.w, h: r.h, rot: !!f.rotated, ox: q.x, oy: q.y, fw: s.w, fh: s.h, d: f.duration }; };
      if (tags?.length) for (const g of tags) for (let i = g.from; i <= g.to; i++) add(g.name, mk(L[i][1])); else for (const [n, f] of L) add(group(n), mk(f));
      if (!Array.isArray(j.animations) && j.animations) for (const [n, l] of Object.entries(j.animations)) if (Array.isArray(l)) { const got = l.map(x => (Array.isArray(j.frames) ? L[+x] : L.find(q => q[0] === x))?.[1]).filter(Boolean).map(mk); if (got.length) out.groups[n] = got; }
    } else if (j.frameWidth && j.frameHeight) out.grid = j;
    else throw Error('That JSON is not a sprite sheet or character file.');
  }
  const names = Object.keys(out.groups), pick = r => names.filter(n => r.test(n)).sort((a, b) => (/miss|alt|dead|death/i.test(a) - /miss|alt|dead|death/i.test(b)) || a.length - b.length)[0];
  Object.assign(out.map, { idle: pick(/idle|dance|stand|danc/i) || names[0], left: pick(/left/i), down: pick(/down/i), up: pick(/\bup\b|up$|up[^a-z]/i), right: pick(/right/i), miss: names.find(n => /miss/i.test(n)) });
  if (psych) {
    out.fps = psych.animations[0].fps || 24; out.faces = psych.flip_x ? 'left' : 'right'; out.exact = true;
    for (const a of psych.animations) {
      const k = { idle: 'idle', danceLeft: 'idle', singLEFT: 'left', singDOWN: 'down', singUP: 'up', singRIGHT: 'right', singLEFTmiss: 'miss' }[a.anim], src = names.find(n => n === a.name.trim()) || names.find(n => n.startsWith(group(a.name)));
      if (!src) continue; let nm = src; if (a.indices?.length) { nm = a.anim; out.groups[nm] = a.indices.map(i => out.groups[src][i]).filter(Boolean); if (!out.groups[nm].length) { delete out.groups[nm]; continue; } }
      if (k) { out.map[k] = nm; out.off[k] = a.offsets || [0, 0]; }
    }
  }
  return out;
}

// ---- library ----
const live = new Map(); // id -> compiled pack
const bytes = R => R.bytes || 0;
PF.sprites = {
  POSES, recs: new Map(), live, parseSheet, frames,
  add(rec) { this.recs.set(rec.id, rec); },
  name(id) { return this.recs.get(id)?.name || { sock: 'Odd Sock', washer: 'Big Rinse', dryer: 'Hot Lint', iron: 'Sir Press', speaker: 'Soap speaker' }[id] || 'Missing sprite'; },
  all() { return [...Object.keys(PF.characters).map(id => ({ id, name: this.name(id), builtin: true })), ...[...this.recs.values()].map(r => ({ id: r.id, name: r.name, kind: r.kind }))]; },
  poses(id) { const R = live.get(id); return R?.anims ? Object.keys(R.anims) : POSES; },
  used() { let n = 0; for (const R of live.values()) n += bytes(R); return n; },
  async save(rec) { this.recs.set(rec.id, rec); return PF.db.put('chars', rec); },
  async remove(id) { const r = this.recs.get(id); this.recs.delete(id); live.delete(id); await PF.db.del('chars', id); for (const k of Object.values(r?.files || {})) await PF.files.del(k); },
  // Load what a song needs, then drop everything else if the budget is passed.
  async need(ids) {
    ids = [...new Set(ids)].filter(i => this.recs.has(i));
    for (const id of ids) { if (!live.has(id)) try { live.set(id, await this.compile(this.recs.get(id))); } catch (e) { console.warn(e); live.set(id, { anims: {}, bad: e.message }); } const R = live.get(id); live.delete(id); live.set(id, R); }
    for (const id of [...live.keys()]) { if (this.used() < BUDGET) break; if (!ids.includes(id)) live.delete(id); }
    return ids.map(i => live.get(i));
  },
  flush(keep = []) { for (const id of [...live.keys()]) if (!keep.includes(id)) live.delete(id); },
  async compile(rec) {
    const R = { rec, anims: {}, base: { w: 300, h: 300 }, faces: rec.faces, bytes: 0 };
    if (rec.kind === 'html') { R.html = rec.html || ''; return R; }
    if (rec.kind === 'pics') {
      for (const [k, key] of Object.entries(rec.files)) { const f = await PF.files.get(key); if (!f) continue; const fr = await frames(f, rec.big && 1400);
        const list = fr.map(({ c, d }) => { if (rec.cut) cut(c); const t = trim(c); R.bytes += t.i.width * t.i.height * 4; return { ...t, d }; }); R.anims[k] = { f: list, loop: true, total: list.reduce((a, x) => a + x.d, 0) }; await new Promise(r => setTimeout(r)); }
    } else {
      const f = await PF.files.get(rec.files.sheet); if (!f) throw Error('The sheet image is missing.');
      let img = await loadImg(f), k = 1; const lim = 4096, W = img.naturalWidth, H = img.naturalHeight;
      if (rec.cut || Math.max(W, H) > lim) { k = Math.min(1, lim / Math.max(W, H)); const c = canvas(W * k, H * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); if (rec.cut) cut(c); img = c; }
      R.bytes = W * H * k * k * 4; const S = parseSheet(rec.data || []); R.sheet = S;
      if (!Object.keys(S.groups).length) { const fw = S.grid?.frameWidth || W / (rec.cols || 1), fh = S.grid?.frameHeight || H / (rec.rows || 1), cols = Math.max(1, Math.floor(W / fw + .01)), cell = i => ({ x: i % cols * fw, y: Math.floor(i / cols) * fh, sw: fw, sh: fh, w: fw, h: fh, ox: 0, oy: 0, fw, fh });
        if (S.grid?.animations) for (const [n, l] of Object.entries(S.grid.animations)) S.groups[n] = l.map(cell); else for (let r = 0; r < (rec.rows || 1); r++) S.groups['Row ' + (r + 1)] = Array.from({ length: cols }, (_, i) => cell(r * cols + i));
        const g = Object.keys(S.groups); POSES.forEach((p, i) => S.map[p] = S.groups[p] ? p : g[i]); S.map.idle ||= g[0]; }
      const conv = l => { const fr = l.map(q => ({ ...q, i: img, x: q.x * k, y: q.y * k, sw: q.sw * k, sh: q.sh * k, d: q.d || 1000 / (rec.fps || S.fps) })); return { f: fr, total: fr.reduce((a, x) => a + x.d, 0) }; };
      R.groups = Object.keys(S.groups); const map = { ...S.map, ...rec.map };
      for (const p of POSES) if (S.groups[map[p]]) { R.anims[p] = conv(S.groups[map[p]]); if (S.exact && S.off[p]) R.anims[p].off = S.off[p]; }
      for (const n of R.groups) R.anims[n] ||= conv(S.groups[n]); R.map = map; R.exact = S.exact; R.faces = rec.faces || S.faces;
    }
    const b = (R.anims.idle || Object.values(R.anims)[0])?.f[0]; if (b) R.base = { w: b.fw, h: b.fh }; return R;
  },
  // Draw at the feet (0,0). p: {dir,k,bop,miss,side,anim,el,idle}
  draw(g, id, p, t) {
    if (PF.characters[id]) { g.save(); if (id === 'sock') { const s = 1.12; g.scale(p.side === 'o' ? -s : s, s); if (p.side === 'o' && (p.dir === 0 || p.dir === 3)) p = { ...p, dir: 3 - p.dir }; } else if (p.side === 'p' && id !== 'speaker') { g.scale(-1, 1); if (p.dir === 0 || p.dir === 3) p = { ...p, dir: 3 - p.dir }; } if (p.anim) p = { ...p, dir: { left: 0, down: 1, up: 2, right: 3 }[p.anim] ?? -1, k: 1, miss: p.anim === 'miss' }; PF.characters[id](g, p, t); g.restore(); return; }
    const R = live.get(id), rec = R?.rec; if (!R || R.html !== undefined) return;
    const flip = p.side === 'o' ? R.faces === 'left' : p.side === 'p' ? R.faces === 'right' : false, S = ['left', 'down', 'up', 'right'];
    const want = p.anim || (p.miss ? 'miss' : p.dir < 0 ? 'idle' : S[flip && (p.dir === 0 || p.dir === 3) ? 3 - p.dir : p.dir]);
    const A = R.anims[want] || (p.miss && R.anims[S[p.dir]]) || R.anims.idle || Object.values(R.anims)[0];
    if (!A) { g.fillStyle = '#ff5a6e'; g.globalAlpha *= .5; g.fillRect(-60, -120, 120, 120); return; }
    let e = want === 'idle' || (p.anim && A.loop) ? (A.loop ? t : p.idle || 0) : p.el || 0; e = A.loop ? e % A.total : Math.min(e, A.total - 1);
    let i = 0; while (i < A.f.length - 1 && e >= A.f[i].d) e -= A.f[i++].d;
    const f = A.f[i], o = rec.off?.[want] || [0, 0, 1], k = 300 * (rec.size || 1) / R.base.h * (o[2] || 1); g.save();
    const sq = p.bop && (A.f.length === 1 || p.beat) ? p.bop : 0; g.scale((flip ? -1 : 1) * (1 + sq * .025), 1 - sq * .045);
    if (!R.anims[want] && p.dir >= 0) g.translate([-16, 0, 0, 16][p.dir] * p.k * (flip ? -1 : 1), [0, 10, -16, 0][p.dir] * p.k);
    g.translate(o[0] + (rec.x || 0), o[1] + (rec.y || 0)); g.scale(k, k);
    if (A.off && R.exact) { const z = R.anims.idle?.off || [0, 0]; g.translate(-R.base.w / 2 - (A.off[0] - z[0]), -R.base.h - (A.off[1] - z[1])); } else g.translate(-f.fw / 2, -f.fh);
    if (rec.pixel) g.imageSmoothingEnabled = false;
    if (f.rot) { g.translate(f.ox, f.oy + f.h); g.rotate(-Math.PI / 2); g.drawImage(f.i, f.x, f.y, f.sw, f.sh, 0, 0, f.h, f.w); } else g.drawImage(f.i, f.x, f.y, f.sw ?? f.w, f.sh ?? f.h, f.ox, f.oy, f.w, f.h);
    g.restore();
  },
};
}
