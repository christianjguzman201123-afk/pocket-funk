// Sprite maker: turn photos, GIFs, sprite sheets or HTML into a character.
{
const $ = id => document.getElementById(id), el = PF.el, POSES = PF.sprites.POSES, cap = s => s[0].toUpperCase() + s.slice(1);
const EXAMPLE = `<style>
  body{display:grid;place-items:end center}
  .bun{width:190px;height:230px;border-radius:95px 95px 40px 40px;background:#ffb3c7;border:8px solid #14101f;position:relative;transition:transform .08s}
  .bun:before,.bun:after{content:"";position:absolute;top:70px;width:26px;height:36px;border-radius:50%;background:#14101f}
  .bun:before{left:44px}.bun:after{right:44px}
  .mouth{position:absolute;left:67px;top:122px;width:40px;height:10px;border-radius:0 0 40px 40px;background:#7d1530;transition:height .08s}
  [data-pose=left] .bun{transform:translateX(-34px) rotate(-10deg)}
  [data-pose=down] .bun{transform:scale(1.12,.82) translateY(24px)}
  [data-pose=up] .bun{transform:scale(.92,1.12) translateY(-24px)}
  [data-pose=right] .bun{transform:translateX(34px) rotate(10deg)}
  [data-pose=miss] .bun{background:#a9b7bd}
  body:not([data-pose=idle]) .mouth{height:46px}
</style>
<div class="bun"><div class="mouth"></div></div>
<script>
  // Fires on every beat. "pose" events work the same way.
  document.addEventListener('beat', () => document.querySelector('.bun').animate([{scale:'1.05 .95'},{scale:'1'}], 240));
<\/script>`;
// Keep big camera photos from filling memory: stills are resized before they are stored.
async function shrink(f, max) {
  const b = await f.arrayBuffer(), h = new Uint8Array(b, 0, 3), out = { b, type: f.type };
  if ((h[0] === 71 && h[1] === 73) || /webp|avif|svg/.test(f.type) || b.byteLength < 4e5) return out;
  try { const u = URL.createObjectURL(f), i = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }), k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const type = f.type === 'image/jpeg' || f.type === 'image/heic' ? 'image/jpeg' : 'image/png', q = await new Promise(r => c.toBlob(r, type, .9)); c.width = 0; return q ? { b: await q.arrayBuffer(), type } : out; } catch { return out; }
}
const M = PF.maker = {
  rec: null, pose: 'idle',
  async store(f, max) { const x = await shrink(f, max), id = PF.uid('f'); await PF.files.put(id, x.b, x.type); return id; },
  async fromPicture(f, big) {
    const rec = { id: PF.uid('k'), name: f.name.replace(/\.\w+$/, '').slice(0, 24) || 'Picture', kind: 'pics', files: { idle: await this.store(f, 1400) }, faces: 'none', size: 1, off: {}, big: !!big };
    try { PF.sprites.live.set(rec.id, await PF.sprites.compile(rec)); } catch (e) { PF.files.del(rec.files.idle); PF.toast(e.message); return null; }
    rec.thumb = this.thumb(rec.id); await PF.sprites.save(rec); return rec.id;
  },
  thumb(id) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.translate(48, 90); g.scale(.27, .27); PF.sprites.draw(g, id, { side: '', dir: -1, k: 0, bop: 0, idle: 0 }, 0); try { return c.toDataURL('image/webp', .7); } catch { return ''; } },
  open(id, ret) { this.ret = ret; this.rec = id ? JSON.parse(JSON.stringify(PF.sprites.recs.get(id))) : { id: PF.uid('k'), name: 'My character', kind: 'pics', files: {}, data: [], map: {}, faces: 'left', size: 1, x: 0, y: 0, off: {}, html: '' }; this.pose = 'idle'; this.err = ''; this.arm = 0; this.ui(); this.make(); },
  leave(gone) { const r = this.ret, id = !gone && this.has() ? this.rec.id : null; this.ret = null; if (r) r(id); else PF.show('chars'); },
  has() { const r = this.rec; return r.kind === 'html' ? !!r.html : r.kind === 'sheet' ? !!r.files.sheet : Object.keys(r.files).some(k => k !== 'sheet'); },
  // Recompile and autosave.
  make(wait = 0) { clearTimeout(this.tm); this.tm = setTimeout(async () => { const r = this.rec; this.err = ''; if (!this.has()) return this.ui(); try { const R = await PF.sprites.compile({ ...r, files: r.kind === 'pics' ? Object.fromEntries(Object.entries(r.files).filter(([k]) => k !== 'sheet')) : r.files }); PF.sprites.live.set(r.id, R); if (r.kind !== 'html') r.thumb = this.thumb(r.id); await PF.sprites.save({ ...r }); } catch (e) { this.err = e.message; } if (this.rec === r) this.ui(); }, wait); },
  tweak() { const R = PF.sprites.live.get(this.rec.id); if (R) { R.rec = this.rec; if (this.rec.kind === 'pics') R.faces = this.rec.faces; } clearTimeout(this.ts); this.ts = setTimeout(() => this.has() && !this.err && PF.sprites.save({ ...this.rec }), 500); },
  ui() {
    const r = this.rec, R = PF.sprites.live.get(r.id); $('mkName').value = r.name; for (const b of $('mkKind').children) b.setAttribute('aria-pressed', b.dataset.k === r.kind); for (const k of ['pics', 'sheet', 'html']) $('mk-' + k).hidden = r.kind !== k; $('mkErr').textContent = this.err;
    const extra = Object.keys(r.files).filter(k => !POSES.includes(k) && k !== 'sheet'), slots = [...POSES, ...extra, 'Picture ' + (extra.length + 1)];
    $('mkTiles').replaceChildren(...slots.map(k => {
      const has = r.files[k], c = el('canvas', { width: 128, height: 128 }), i = el('input', { type: 'file', accept: 'image/*', ariaLabel: `Picture or GIF for ${k}`, id: 'pic-' + k.replace(/\s/g, '-') }), f = R?.anims?.[k]?.f?.[0];
      if (has && f?.i) { const z = Math.min(120 / f.w, 120 / f.h); c.getContext('2d').drawImage(f.i, f.x, f.y, f.w, f.h, 64 - f.w * z / 2, 64 - f.h * z / 2, f.w * z, f.h * z); }
      i.onchange = async () => { const q = i.files[0]; if (!q) return; const id = await this.store(q, 900); r.files[k] = id; this.pose = k; this.make(); };
      const n = R?.anims?.[k]?.f?.length || 0, t = el('div', { className: 'tile' + (has ? ' has' : '') }, el('label', {}, c, el('span', { textContent: POSES.includes(k) ? cap(k) : has ? k : 'Add extra' }), el('small', { textContent: has ? (n > 1 ? `${n} frames` : 'Picture') : k === 'miss' || !POSES.includes(k) ? 'Optional' : 'Photo or GIF' }), i));
      if (has) t.append(el('button', { textContent: '×', ariaLabel: `Remove ${k}`, onclick: () => { PF.files.del(r.files[k]); delete r.files[k]; this.make(); } })); return t; }));
    $('mkData').value = (r.data || []).join('\n'); $('mkGrid').hidden = !!(r.data || []).length; $('mkSheetOk').textContent = r.files.sheet ? 'Sheet image added' : 'No sheet image yet';
    $('mkMap').replaceChildren(...(r.kind === 'sheet' && R?.groups ? POSES.map(p => { const s = el('select', { id: 'map-' + p }, el('option', { value: '', textContent: 'None' }), ...R.groups.map(g => el('option', { value: g, textContent: g }))); s.value = R.map[p] || ''; s.onchange = () => { r.map[p] = s.value; this.pose = p; this.make(); }; return el('div', { className: 'fr' }, el('label', { htmlFor: 'map-' + p, textContent: cap(p) }), s); }) : []));
    if (document.activeElement !== $('mkHtml')) $('mkHtml').value = r.html || '';
    const ps = r.kind === 'html' || !R?.anims ? POSES : [...new Set([...POSES, ...extra])]; $('mkPoses').replaceChildren(...ps.map(p => el('button', { textContent: cap(p), ariaPressed: String(p === this.pose), onclick: () => { this.pose = p; this.at = performance.now(); this.ui(); } })));
    PF.form($('mkAdj'), [{ id: 'size', label: 'Size', type: 'range', min: .2, max: 3, step: .05, unit: '×' }, { id: 'x', label: 'Left / right', type: 'range', min: -200, max: 200, step: 2, unit: '' }, { id: 'y', label: 'Up / down', type: 'range', min: -200, max: 200, step: 2, unit: '' }, ...(r.kind === 'sheet' ? [{ id: 'fps', label: 'Speed', type: 'range', min: 4, max: 60, step: 1, unit: ' fps' }] : []), ...(r.kind === 'html' ? [] : [{ id: 'faces', label: 'Artwork faces', type: 'select', opts: [['left', 'Left'], ['right', 'Right'], ['none', 'Never mirror']] }, { id: 'cut', label: 'Cut out plain background', type: 'check' }, { id: 'pixel', label: 'Crisp pixel art', type: 'check' }])],
      f => f.id === 'fps' ? r.fps || R?.sheet?.fps || 24 : f.id === 'faces' ? r.faces || R?.faces || 'left' : r[f.id] ?? (f.id === 'size' ? 1 : 0), (f, v) => { r[f.id] = v; ['cut', 'fps', 'faces'].includes(f.id) ? (f.id === 'faces' ? (R && (R.faces = v), this.tweak()) : this.make(250)) : this.tweak(); });
  },
  draw(g, w, h) {
    const r = this.rec, k = Math.min(w / 520, h / 400), ox = w / 2, oy = h * .92, now = performance.now(); g.fillStyle = '#23263a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; g.beginPath(); for (let x = ox % 28; x < w; x += 28) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = oy % 28; y < h; y += 28) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); g.strokeStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(ox, 0); g.lineTo(ox, h); g.moveTo(0, oy); g.lineTo(w, oy); g.stroke();
    if (!this.has() || !PF.sprites.live.has(r.id)) { g.fillStyle = '#fff'; g.font = '22px "Lilita One", sans-serif'; g.textAlign = 'center'; g.fillText('Add an idle picture to begin', ox, h / 2); return; }
    PF.stage.view = { w, h, s: k, r: 0, cx: 500, cy: 0, m: [k, 0, 0, k, ox, oy] }; PF.stage.veil = 1; const o = { v: 1, a: 1, x: 0, y: 0, s: 1, sf: 1, src: r.id }, beat = now / 500, bop = Math.max(0, 1 - beat % 1 * 2.6); g.save(); g.translate(ox, oy); g.scale(k, k);
    if (this.pose !== 'idle' && r.kind !== 'html') { PF.stage.item(g, 'ghost', { ...o, a: .22 }, beat, 0); } PF.stage.item(g, 'm', { ...o, anim: this.pose === 'idle' ? null : this.pose, animAt: (now - (this.at || 0)) % 1200 }, beat, bop); g.restore();
  },
};
const on = (id, f, t = 'click') => $(id).addEventListener(t, f);
for (const b of $('mkKind').children) b.onclick = () => { M.rec.kind = b.dataset.k; if (b.dataset.k === 'sheet') M.rec.faces = undefined; else M.rec.faces ||= 'left'; M.make(); M.ui(); };
on('mkName', e => { M.rec.name = e.target.value.trim() || 'My character'; M.tweak(); }, 'input');
on('mkSheet', async e => { const f = e.target.files[0]; if (!f) return; const id = PF.uid('f'); await PF.files.put(id, await f.arrayBuffer(), f.type); if (M.rec.files.sheet) PF.files.del(M.rec.files.sheet); M.rec.files.sheet = id; e.target.value = ''; M.make(); }, 'change');
on('mkDataFile', async e => { const t = await Promise.all([...e.target.files].map(f => f.text())); e.target.value = ''; if (t.length) { M.rec.data = t; M.rec.map = {}; M.make(); } }, 'change');
on('mkData', e => { M.rec.data = e.target.value.trim() ? [e.target.value] : []; M.rec.map = {}; M.make(); }, 'change');
for (const k of ['cols', 'rows']) on('mk-' + k, e => { M.rec[k] = PF.clamp(Math.round(+e.target.value) || 1, 1, 100); M.make(); }, 'change');
on('mkHtml', e => { M.rec.html = e.target.value; M.make(500); }, 'input'); on('mkEx', () => { M.rec.html = EXAMPLE; $('mkHtml').value = EXAMPLE; M.make(); });
on('mkHtmlFile', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const t = await f.text(); if (/<TextureAtlas/i.test(t) || /^\s*[{[]/.test(t)) { M.rec.kind = 'sheet'; M.rec.data = [t]; PF.toast('That is sprite sheet data, so it was added there. Now add the sheet image.'); } else M.rec.html = t; M.make(); M.ui(); }, 'change');
for (const b of $('mkNudge').children) b.onclick = () => { const r = M.rec, o = r.off[M.pose] ||= [0, 0, 1], [x, y, s] = b.dataset.n.split(',').map(Number); o[0] += x; o[1] += y; o[2] = +PF.clamp(o[2] * (1 + s), .1, 5).toFixed(3); M.tweak(); };
on('mkDel', async () => { if (!M.arm) { M.arm = 1; $('mkDel').textContent = 'Tap again to delete'; return; } clearTimeout(M.ts); clearTimeout(M.tm); await PF.sprites.remove(M.rec.id); for (const k of ['me', 'foe']) if (PF.set[k] === M.rec.id) PF.set[k] = ''; PF.save(); M.leave(true); });
on('mkBack', () => M.leave());

// ---- thumbnails and the picture picker used everywhere a sprite is chosen ----
PF.bgName = (v, bg) => (bg && PF.BGS.find(b => b[0] === v)?.[1]) || (bg && v[0] === '#' ? 'Color' : PF.sprites.name(v));
PF.thumbEl = (id, bg) => {
  if (bg && (!id || id[0] === '#')) { const d = el('div', { className: 'ph' }); d.style.background = id || 'linear-gradient(#4a2f8f 62%,#8a4d3b 62%)'; return d; }
  const r = PF.sprites.recs.get(id); if (r?.thumb?.startsWith('data:image/')) return el('img', { src: r.thumb, alt: '' }); if (r || !PF.characters[id]) return el('div', { className: 'ph', textContent: r ? 'HTML' : '?' });
  const c = el('canvas', { width: 144, height: 144 }), g = c.getContext('2d'), k = id === 'speaker' ? .62 : .46; g.translate(id === 'speaker' ? 72 : 68, 138); g.scale(k, k); PF.sprites.draw(g, id, { side: 'o', dir: -1, k: 0, bop: 0 }, 0); return c;
};
let ask = null;
PF.pick = o => {
  ask = o; $('pkTitle').textContent = o.title; $('pkMake').hidden = !!o.bg; const done = v => { $('picker').hidden = true; o.done(v); };
  const card = (v, bg) => el('button', { className: 'card', onclick: () => done(v) }, PF.thumbEl(v, bg), el('span', { textContent: PF.bgName(v, bg) })), mine = [...PF.sprites.recs.keys()].reverse();
  const ci = el('input', { type: 'color', value: '#3366ff' }), any = el('label', { className: 'pick card' }, el('div', { className: 'ph rain' }), el('span', { textContent: 'Any color' }), ci); ci.onchange = () => done(ci.value);
  $('pkGrid').replaceChildren(...(o.bg ? [any, ...PF.BGS.map(b => card(b[0], true))] : []), ...mine.map(k => card(k)), ...(o.bg ? [] : Object.keys(PF.characters).map(k => card(k)))); $('picker').hidden = false; $('picker').scrollTop = 0;
};
on('pkClose', () => { $('picker').hidden = true; });
on('pkPhoto', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const id = await M.fromPicture(f, !!ask.bg); if (id) { $('picker').hidden = true; ask.done(id); } }, 'change');
on('pkMake', () => { const a = ask; $('picker').hidden = true; M.open(null, id => { PF.show('editor'); if (id) a.done(id); }); PF.show('maker'); });

// ---- character picker ----
let who = 'me';
PF.charsUI = () => {
  for (const b of $('chWho').children) b.setAttribute('aria-pressed', b.dataset.w === who);
  $('chNote').textContent = who === 'me' ? 'Who you play as. A song with its own character keeps it.' : 'Who you face in the built-in songs.';
  const cards = PF.sprites.all().filter(s => s.id !== 'speaker').map(s => { const on = who === 'me' ? (PF.set.me || 'ace') === s.id : PF.set.foe === s.id, b = el('button', { className: 'card', ariaPressed: String(on), onclick: () => { PF.set[who] = s.id; PF.save(); PF.charsUI(); } });
    b.append(PF.thumbEl(s.id));
    b.append(el('span', { textContent: s.name })); const d = el('div', { className: 'cw' }, b); if (!s.builtin) d.append(el('button', { textContent: 'Edit', onclick: () => { M.open(s.id); PF.show('maker'); } })); return d; });
  if (who === 'foe') cards.unshift(el('div', { className: 'cw' }, el('button', { className: 'card', ariaPressed: String(!PF.set.foe), onclick: () => { PF.set.foe = ''; PF.save(); PF.charsUI(); } }, el('div', { className: 'ph', textContent: 'Auto' }), el('span', { textContent: "Song's own" })))); $('chGrid').replaceChildren(...cards);
};
for (const b of $('chWho').children) b.onclick = () => { who = b.dataset.w; PF.charsUI(); };
on('chNew', () => { M.open(); PF.show('maker'); });

// ---- one-file backups: song, music and every sprite it uses ----
const b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1] || ''); r.onerror = no; r.readAsDataURL(new Blob([f.b])); });
PF.pack = {
  async save(song) {
    PF.toast('Packing the song'); const ids = [...new Set(PF.fx.sprites(song))], chars = ids.map(i => PF.sprites.recs.get(i)).filter(Boolean), keys = [song.inst, song.voices, ...chars.flatMap(c => Object.values(c.files || {}))].filter(Boolean), parts = [`{"format":"pocket-funk-pack","song":${JSON.stringify(song)},"chars":${JSON.stringify(chars)},"files":{`];
    let n = 0; for (const k of new Set(keys)) { const f = await PF.files.get(k); if (f) parts.push(`${n++ ? ',' : ''}${JSON.stringify(k)}:{"type":${JSON.stringify(f.type)},"b":"${await b64(f)}"}`); } parts.push('}}');
    const blob = new Blob(parts, { type: 'application/json' }), name = song.title.replace(/[^\w -]/g, '').trim().replace(/ +/g, '-').toLowerCase() || 'song';
    try { const d = window.claude?.use ? await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(r, 6000, null))]) : null; if (d) await d.save({ filename: name + '.json', data: blob }); else if (window.claude?.use) return PF.toast('Downloads are not available in this view.'); else { const a = el('a', { href: URL.createObjectURL(blob), download: name + '.funk.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } PF.toast('Backup ready'); } catch { PF.toast('The backup was not saved.'); }
  },
  async load(text) {
    const j = JSON.parse(text), S = j.song; if (!S || !Array.isArray(S.notes) || !S.notes.every(n => Number.isFinite(n.t) && n.l >= 0 && n.l < 8)) throw Error('That backup is damaged.');
    const map = {}; for (const [k, f] of Object.entries(j.files || {})) { const r = atob(f.b), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); map[k] = PF.uid('f'); await PF.files.put(map[k], u.buffer, String(f.type || '')); }
    const cm = {}; for (const c of j.chars || []) { cm[c.id] = PF.uid('k'); await PF.sprites.save({ ...c, id: cm[c.id], files: Object.fromEntries(Object.entries(c.files || {}).map(([k, v]) => [k, map[v]])) }); }
    const m = v => cm[v] || v; const s = { ...S, id: PF.uid('c'), custom: true, inst: map[S.inst], voices: map[S.voices], foe: m(S.foe), me: m(S.me), bg: m(S.bg), events: (S.events || []).filter(e => PF.fx.EV[e.k]).map(e => e.to ? { ...e, to: m(e.to) } : e), objs: (S.objs || []).map(o => ({ ...o, src: m(o.src) })) };
    for (const k in s.place) if (s.place[k].src) s.place[k].src = m(s.place[k].src); PF.fix(s); PF.addSong(s); await PF.db.put('songs', s); return s;
  },
};
}
