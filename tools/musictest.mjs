// node tools/musictest.mjs [URL] [--short] [--pictures] : music against picture (musiclib.mjs says how).
//   URL: a live page instead of web/; WEB=DIR: serve another copy of web/ (e.g. an older version)
//   --short: start, jumps and pause only; --pictures: only print a fingerprint of the paused picture at each jump time
import { fileURLToPath } from 'url';
import { chiptuneRender, musicTest } from './musiclib.mjs';
const web = fileURLToPath(new URL('../web', import.meta.url));
await musicTest({
  web, root: process.env.WEB, canvas: '#c', ready: 'window.tbr && tbr.ready',
  render: await chiptuneRender(web, 'vendor/chiptune3.worklet.js', { interpolationFilter: 8 }),
  modules: [{ file: 'TEDDY.MOD', from: 0, secs: 117 }],
  play: 'tbr.play()', pause: 'tbr.pause()', jump: t => `tbr.seek(${t})`, time: 'tbr.cur()',
  playing: "document.querySelector('#pp').textContent === 'Pause'",
  settled: 'tbr.shown === 50 + Math.floor(tbr.cur() * 70 + 1e-6)',
  jumps: [5.33, 12.1, 23.1, 31.3, 47.7, 58.6, 71.4, 80.05, 90.3], long: 60,
  end: { near: 101, is: 'tbr.cur() > 105.2' },
});
