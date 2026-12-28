// node tools/jumptest.mjs [OTHER/web] : frames on the way to a jump's target are counted without drawing (Runner.goTo). Reference: a run that draws every frame (OTHER: made by another copy of web/).
// 1. runs in which 3 frames are drawn and 8 left out in turn, with all 11 phases, so that every frame is once the first right one; 2. 200 jumps from anywhere to anywhere, in slices, some of them
// redirected on the way. Pixels and palette. Then the longest jump from the start.
import fs from 'node:fs'; import zlib from 'node:zlib';
const W = new URL('../web/', import.meta.url).href;
async function load(web) {
  const core = await import(web + 'core.js'), dir = new URL(web + 'assets/').pathname; for (const f of fs.readdirSync(dir)) if (!f.endsWith('.json')) core.A[f] = new Uint8Array(fs.readFileSync(dir + f));
  core.A.texts = JSON.parse(fs.readFileSync(dir + 'texts.json')); core.A.mesh = JSON.parse(fs.readFileSync(dir + 'mesh.json')); const { Runner } = await import(web + 'engine.js');
  return { run: new Runner(), Runner, sum: () => zlib.crc32(core.M.pal, zlib.crc32(core.M.vram)) }; }
const { run, sum } = await load(W), ref = process.argv[2] ? await load(new URL(process.argv[2].replace(/\/?$/, '/'), `file://${process.cwd()}/`).href) : { run, sum };
let fails = 0; const H = []; ref.run.restart(); let c = performance.now(); while (ref.run.step()) H.push(ref.sum()); console.log(`${H.length} frames drawn, ${((performance.now() - c) / 1000).toFixed(1)} s`);
const say = (n, bad, what) => { fails += bad; console.log(`${bad ? 'FAIL' : 'ok  '} ${n} ${what}, ${bad} differing`); };
let n = 0, bad = 0; const first = []; for (let phase = 0; phase < 11; phase++) { run.restart(); for (let f = phase; f < H.length; f += 11) { run.goTo(f); n++; if (run.frame !== f || !run.right || sum() !== H[f]) { bad++; first.push(f); } } } say(n, bad, 'frames after 8 left out and 3 drawn' + (bad ? ' (' + first.slice(0, 8) + ')' : ''));
let x = 1; const rnd = m => (x = Math.imul(x, 1103515245) + 12345 >>> 0, (x >>> 8) % m); n = bad = 0;
for (let i = 0; i < 200; i++) { let f = rnd(H.length); if (i % 3 === 0) { run.goTo(f, performance.now() + rnd(20)); f = i % 2 ? Math.min(H.length - 1, run.frame + rnd(4)) : rnd(H.length); }   // redirected, half of them to just ahead
  while (!(run.goTo(f, performance.now() + 12) && run.frame === f)) ; n++; if (sum() !== H[f]) bad++; } say(n, bad, 'jumps');
run.restart(); c = performance.now(); run.goTo(H.length - 1); console.log(`from the start to the last frame: ${(performance.now() - c).toFixed(0)} ms`); process.exit(fails ? 1 : 0);
