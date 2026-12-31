# Pocket Funk

A touch-first rhythm game engine and mod maker. No build step, ads or server: serve this folder and open `index.html`.

| File | Job |
|---|---|
| `js/core.js` | Registry, hooks, settings, storage |
| `js/chart.js` | Chart model and FNF / Psych / V-Slice import |
| `js/songs.js` | Built-in songs, written as step patterns |
| `js/audio.js` | Synth, stems, clock, BPM finder, auto notes |
| `js/fx.js` | Every event type and the keyframe evaluator |
| `js/sprites.js` | GIF decoder, sprite sheets, memory budget |
| `js/stage.js` | Concert stage, camera, built-in singers |
| `js/menu.js` | Title screen, song list, button sounds |
| `js/play.js` | Judging, holds, health, note field |
| `js/editor.js`, `js/maker.js` | Song page with Notes, Stage and Events screens; character maker |

## Extend it
- New event: add an entry to `EV` in `fx.js` (its form is generated) and a `case` in `eval()`.
- New character: `PF.addCharacter(id, (g, pose, time) => { ... })`, feet at 0,0.
- Hooks: `PF.on('beat' | 'hit' | 'miss' | 'sing' | 'event' | 'start' | 'end', fn)`.

## Chart JSON
`{"format":"pocket-funk","title":"","bpm":120,"start":0,"speed":1.6,"notes":[[ms,lane,holdMs]],"events":[{"t":0,"k":"flash","c":"#ffffff","d":1}]}`
Lanes 0-3 are the opponent and 4-7 the player: left, down, up, right.

`js/vendor/ogg-vorbis-decoder.min.js` is MIT licensed (eshaz/wasm-audio-decoders).
