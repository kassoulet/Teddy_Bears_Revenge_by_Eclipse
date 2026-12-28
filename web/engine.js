// engine.js - runs the ported demo generator (demo.js) one vsync at a time; seeking backwards restarts it. Frames on the way to the wanted one are only counted, not drawn.
import { A, M, loadAssets } from './core.js';
import { demo } from './demo.js';
export { loadAssets, A, M };
// A picture is the page drawn one frame earlier, and the page is painted over completely in every frame: three drawn frames in a row make it right (tools/jumptest.mjs)
const LEAD = 3;
export class Runner {
  constructor() { this.restart(); }
  restart() { this.g = demo(); this.frame = -1; this.done = false; this.drawn = LEAD; }       // drawn = frames drawn in a row, up to LEAD; frame = index of the last captured frame
  step() { if (this.done) return false; if (this.g.next().done) { this.done = true; return false; } this.frame++; return true; }
  // Towards frame f until performance.now() is past `until`; true when it is reached. When the pages needed for f have been left out on the way to a later frame, it starts again
  goTo(f, until = Infinity) {
    if (f < this.frame || this.drawn + f - this.frame < LEAD) this.restart();
    while (this.frame < f && !this.done && performance.now() < until) {
      M.quiet = f - this.frame > LEAD; const quiet = M.quiet; this.step(); M.quiet = false;
      this.drawn = quiet ? 0 : Math.min(LEAD, this.drawn + 1);
    }
    return this.right;
  }
  get right() { return this.drawn === LEAD || this.done; }             // is the picture that of `frame`?
  rgba(px) {                                            // 320x200 indexed + 6-bit palette -> 0xAABBGGRR words
    const v = M.vram, p = M.pal, lut = new Uint32Array(256);
    for (let i = 0; i < 256; i++) { const r = p[i * 3], g = p[i * 3 + 1], b = p[i * 3 + 2]; lut[i] = 0xff000000 | (b << 2 | b >> 4) << 16 | (g << 2 | g >> 4) << 8 | (r << 2 | r >> 4); }
    for (let k = 0; k < 64000; k++) px[k] = lut[v[k]];
  }
}
