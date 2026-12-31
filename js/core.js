// Pocket Funk core: registry, hooks, settings, saved songs.
const PF = window.PF = {
  songs: [], characters: {}, hooks: {},
  // PF.on('beat', b=>...)  events: beat, step, hit, miss, sing, start, end
  on(name, fn) { (this.hooks[name] ||= []).push(fn); },
  emit(name, ...a) { for (const f of this.hooks[name] || []) f(...a); },
  addSong(s) { const i = this.songs.findIndex(x => x.id === s.id); i < 0 ? this.songs.push(s) : this.songs[i] = s; return s; },
  addCharacter(id, draw) { this.characters[id] = draw; },
  song(id) { return this.songs.find(s => s.id === id); },
  lanes: ['#c65be0', '#22cdf5', '#46dd4f', '#fb4250'],
  diffs: ['easy', 'normal', 'hard'],
  set: { speed: 1, down: true, ghost: true, bot: false, nofail: false, ticks: false, hints: true, flash: true, offset: 0, song: 'warm-up', music: true, clicks: true, diff: 'normal', me: '', foe: '' },
  best: {},
  save() { try { localStorage.pfSet = JSON.stringify(this.set); localStorage.pfBest = JSON.stringify(this.best); } catch {} },
};
try { Object.assign(PF.set, JSON.parse(localStorage.pfSet || '{}')); PF.best = JSON.parse(localStorage.pfBest || '{}'); } catch {}

// Songs saved by early versions used other names for the built-in songs and singers.
PF.old = { 'cold-wash': 'warm-up', tumble: 'neon-nights', 'full-steam': 'last-stand', sock: 'ace', washer: 'amp', dryer: 'nova', iron: 'grim' };
PF.fix = s => { const f = (o, k) => { if (o && PF.old[o[k]]) o[k] = PF.old[o[k]]; }; for (const k of ['base', 'foe', 'me']) f(s, k); for (const o of [...(s.objs || []), ...Object.values(s.place || {})]) f(o, 'src'); for (const e of s.events || []) f(e, 'to'); return s; };
for (const k of ['song', 'me', 'foe']) if (PF.old[PF.set[k]]) PF.set[k] = PF.old[PF.set[k]];
for (const k in PF.best) for (const d of PF.diffs) { const id = k.slice(0, -d.length); if (k.endsWith(d) && PF.old[id]) { PF.best[PF.old[id] + d] ||= PF.best[k]; delete PF.best[k]; } }

// Saved work lives in IndexedDB: song data, sprite packs, and big files kept apart so autosave stays light.
PF.db = {
  open() {
    return this.p ||= new Promise((ok, no) => {
      const r = indexedDB.open('pocket-funk', 2);
      r.onupgradeneeded = () => { for (const s of ['songs', 'chars', 'files']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
  },
  async run(st, mode, fn) {
    const d = await this.open();
    return new Promise((ok, no) => {
      const tx = d.transaction(st, mode), r = fn(tx.objectStore(st));
      tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error);
    });
  },
  all(st) { return this.run(st, 'readonly', s => s.getAll()).catch(() => []); },
  put(st, x) { return this.run(st, 'readwrite', s => s.put(x)).then(() => true, () => false); },
  del(st, id) { return this.run(st, 'readwrite', s => s.delete(id)).catch(() => {}); },
};
// Music and images. Bytes stay on disk; the map is only used when the browser refuses storage.
PF.files = {
  mem: new Map(),
  async get(id) { if (this.mem.has(id)) return this.mem.get(id); const r = await PF.db.run('files', 'readonly', s => s.get(id)).catch(() => null); return r ? { b: r.b, type: r.type } : null; },
  async put(id, b, type = '') { this.mem.delete(id); if (await PF.db.put('files', { id, b, type })) return true; this.mem.set(id, { b, type }); return false; },
  del(id) { this.mem.delete(id); return PF.db.del('files', id); },
};
PF.LANES = [...PF.lanes];
PF.paint = () => { PF.lanes = PF.LANES.map((c, i) => PF.set.arrows?.[i] || c); PF.lanes.forEach((c, i) => document.documentElement.style.setProperty('--l' + i, c)); }; PF.paint();
PF.uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
PF.clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Icons are single paths on a 24 grid, so the interface needs no icon font.
{ const I = { back: 'M15 5l-7 7 7 7', play: 'F7 4.5v15l13-7.500z', pause: 'M8 5v14M16 5v14', prev: 'M17 6l-6 6 6 6M8 6v12', next: 'M7 6l6 6-6 6M16 6v12', undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 010 10H9', redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 000 10h5', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', more: 'M5 12h.01M12 12h.01M19 12h.01', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', pen: 'M4 20l1-5L16 4l4 4L9 19z', start: 'M18 6l-8 6 8 6zM6 6v12', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', erase: 'M9 19l-5-5L14 4l6 6-9 9zM8 9l7 7M9 19h11', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', stage: 'M4 5h16v11H4zM8 20l2-4M16 20l-2-4', rec: 'F6 12a6 6 0 1012 0 6 6 0 00-12 0z', ok: 'M4 13l5 5L20 7', lt: 'F16 4.500v15l-11-7.500z', gt: 'F8 4.500v15l11-7.500z', x: 'M6 6l12 12M18 6L6 18', close: 'M6 6l12 12M18 6L6 18',
  songs: 'M9 18V6l11-2v12M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z', plus: 'M12 5v14M5 12h14', face: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8.500 10h.01M15.500 10h.01M8 14.500c2 2.500 6 2.500 8 0', gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5', notes: 'M12 4l7 7h-4v9H9v-9H5z', events: 'M12 3l9 9-9 9-9-9z', camera: 'M3 7h12v10H3zM15 11l6-3v8l-6-3', sprites: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01' };
  PF.icon = (b, n) => { let s = b.querySelector('svg'); if (!s) { b.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>'); s = b.querySelector('svg'); } const f = I[n][0] === 'F', p = s.firstChild; p.setAttribute('d', f ? 'M' + I[n].slice(1) : I[n]); p.style.fill = f ? 'currentColor' : 'none'; };
  for (const b of document.querySelectorAll('[data-i]')) PF.icon(b, b.dataset.i); }
