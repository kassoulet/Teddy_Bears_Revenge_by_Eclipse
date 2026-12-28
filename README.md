# Teddybear's Revenge - JavaScript rework

<!-- screenshots -->
<p align="center">
<a href="https://kassoulet.github.io/Teddy_Bears_Revenge_by_Eclipse/"><img src="figures/screenshots/1.webp" width="24%" alt="Screenshot 1"></a>
<a href="https://kassoulet.github.io/Teddy_Bears_Revenge_by_Eclipse/"><img src="figures/screenshots/2.webp" width="24%" alt="Screenshot 2"></a>
<a href="https://kassoulet.github.io/Teddy_Bears_Revenge_by_Eclipse/"><img src="figures/screenshots/3.webp" width="24%" alt="Screenshot 3"></a>
<a href="https://kassoulet.github.io/Teddy_Bears_Revenge_by_Eclipse/"><img src="figures/screenshots/4.webp" width="24%" alt="Screenshot 4"></a>
</p>

Pictures of the web port. [Play it in the browser](https://kassoulet.github.io/Teddy_Bears_Revenge_by_Eclipse/).
<!-- /screenshots -->

A browser port of **Teddybear's Revenge** (Eclipse, Saturne Party 1996; PC 320x200 VGA demo). Music and font by Rez, graphics by Zany Bird.
The 30th-anniversary source release is by Light Show. This port was made by reading that assembly effect by effect and rewriting each algorithm in JavaScript. The executable was not reverse-engineered.

Open `web/index.html` through any static web server, for example `cd web && python3 -m http.server`. Click or press Space to start. Sound is on.

- 320x200 indexed picture shown at 4:3. The video mode is mode 13h (320x200 on a 4:3 monitor), so the pixels are not square.
- The music (`TEDDY.MOD`) plays through libopenmpt (`web/vendor/chiptune3`). Frames are driven by the audio clock.
- Pause, seek bar, -/+ 10 s, previous/next effect, effect buttons, fullscreen.
- Everything (assets and module) is preloaded before Play is enabled ("Loading n/N...").
- Optional CRT filter (Tab or the CRT button; WebGL, `web/crt.frag`). The default is the original look, without any filter.

Keys: Space play/pause, Left/Right seek 5 s (Shift 10 s), Up/Down previous/next effect, F fullscreen, Tab CRT, M mute.

## How it is built

`web/demo.js` is one JavaScript generator that mirrors `teddy.asm`. Every `yield` is one `Wait_Vbl` of the original. The demo is a deterministic state machine advanced once per vsync (70 Hz); the order/row of the module comes from a libopenmpt timeline (`web/timeline.js`, `tools/mk_timeline.py`), as the original reads it from the player.
Seeking backwards restarts the generator and replays it, time-sliced so the page stays responsive.
Since 2026-12-28 the frames on the way to a jump's target are only counted, not drawn, except the last three (a picture is the page drawn one frame earlier). One thing is still drawn on the way: the parts of the 3D bears that fall more than 30 lines outside the page. The original never clears those lines, and they show later when the picture shakes. The picture also stands still until the new one is made, where it used to flash through the frames in between.

| jump to (part of the length), in Firefox | 0.95 | 0.6 (backwards) | 0.3 (backwards) | 0.97 |
|---|---|---|---|---|
| before | 2.85 s | 2.21 s | 1.32 s | 1.84 s |
| now | 0.44 s | 0.40 s | 0.21 s | 0.23 s |

One run each, headless, paused, one jump after the other in this order, load 1.5 and 1.6. From the first to the last frame in node: about 1.8 s of drawing before, 0.25 s now. `node tools/jumptest.mjs`: every one of the 7418 frames, reached after 8 left out and 3 drawn, and 200 jumps, a third of them redirected on the way, equal a run that draws everything (picture and palette).

| Effect | Frames | Source | JS |
|---|---|---|---|
| Rotozoom with typewriter text | 50-1067 | rotozoom.asm | web/fx/roto.js |
| Intro (big bear + logo zoom over snow) | 1068-1502 | intro.asm | web/fx/intro.js |
| 3D glenz bears (shadow, clones) | 1503-2393 | object3d.asm, 3dkernel.asm, fillglen.asm | web/fx/threed.js, web/fx/engine3d.js |
| Lines + credits | 2394-3719 | line.asm | web/fx/line.js |
| Bitmap (polar warp), first pass | 3720-3940 | bitmap.asm | web/fx/bitmap.js |
| 3D phong bears | 3941-4824 | object3d.asm, fillmap.asm | web/fx/threed.js |
| Bitmap, second pass | 4825-5046 | bitmap.asm | web/fx/bitmap.js |
| Tunnel | 5047-5928 | tunnel.asm | web/fx/tunnel.js |
| Bitmap, third pass | 5929-6149 | bitmap.asm | web/fx/bitmap.js |
| Rotozoom, ending with a palette fade | 6150-7417 | rotozoom.asm | web/fx/roto.js |

## Verification: the oracle

The reference is not the exe but the original assembly itself, run frame by frame:

1. `re/build.sh` assembles the upstream `teddy`, `fillflat`, `fillglen`, `fillmap` NASM sources untouched, plus `re/stubs.asm`, into a flat 32-bit image.
2. `re/oracle.py` runs that image in Unicorn. The WinEOS services are Python stubs, with a virtual 70 Hz vsync clock and the MOD position from the libopenmpt timeline. It captures one golden frame (VRAM, palette, order/row) per `Wait_Vbl`: 7418 frames, about 127 s of emulation. They are stored zlib-compressed in `re/golden/` (not committed, about 137 MB; regenerate with `python3 re/oracle.py`).
3. `node tools/difftest.mjs [from] [to]` steps the JS generator and compares each frame (all 64000 VRAM bytes and the palette) with the golden one. `node tools/cmpframe.mjs N out.ppm` writes a JS | golden | diff picture for one frame.

Unicorn quirks handled in the oracle: `fyl2x` with a zero operand does not pop the x87 stack (x=1 is fed instead), `fsin` uses the host double sine, and a BIOS mode set clears VRAM.

## Bit-exact versus approximated

**Result: all 7418 captured frames are identical to the original code's output (every VRAM byte and the 6-bit palette).** That covers every effect:
rotozoom, intro, both 3D parts (including the Rotate_Normal/Rotate_Phong integer arithmetic, quicksort order, glenz and phong fillers, and the glenz clipping quirk), lines and credits, the three bitmap passes and the tunnel.

What is **not** exact, honestly:

- **Snow noise (intro and 3D backgrounds).** `Create_Neige` seeds its generator from code bytes and a heap address, so its output cannot be rederived outside the original program. `web/assets/snow.bin` is a sample of the 4 snow pages taken from the oracle run. The pixels shown are identical, but they are replayed data, not computed.
- **Unused palette tail.** `Palette_Phong` (and `Palette_Tunnel`) in the source are shorter than 768 bytes, yet `Set_Palette` reads 768. The last entries (index 226 and up) read adjacent assembler variables and heap pointers. This is undefined in the original, no pixel uses those colours, and it cannot be reproduced; `difftest` ignores palette bytes from 678 on and reports the frame count that differs only there (884 frames).
- **Timing.** The original polls the VGA retrace and a timer; the port runs a 70 Hz virtual clock locked to the libopenmpt audio position. Browser audio latency and `requestAnimationFrame` (which is not 70 Hz) make the exact on-screen frame within about one display frame of the ideal. Frames themselves are never skipped by design in the diff, but live playback may show frame n+1 or n+2 together, as any vsync-less browser would.
- **Music** is rendered by libopenmpt, not by the original sound routine, so it can sound slightly different from the original player. The module itself is unchanged.
- **End of the demo.** The original fades the picture to black; the audio ends abruptly. The port fades the sound with a short gain ramp (about 1.8 s) matching the picture.
- **CRT filter** is an optional addition (not in the original).
- Assets and sample data (`web/assets`) come from the release's data directory; the data tables that the asm only has as assembled `.data` blobs (3D meshes, palettes, wobble tables, scroller texts) are exported from the oracle's memory image by `tools/export_assets.py`. They are data, not code.

## Music and picture

libopenmpt goes to the next row when it is sent to a time, so after a jump the music was ahead of the picture by up to a row, and the player only corrected more than 250 ms. Now the picture's time comes from the audio clock without its steps (`web/playclock.js`), and the module starts at the picture's time to the sample (`setPosAt`, added to `web/vendor/chiptune3.worklet.js`).

| music minus picture, ms (Firefox, 48 kHz, 2026-12-27) | before | now |
|---|---|---|
| played from the start | -90.5 | +5.9 |
| after 9 jumps | -2.5 to +33.6 | +0.2 to +2.8 |
| after a pause | +13.1 | +1.9 |
| after 20 s of playing | +10.2 | +1.9 |

Measured with `node tools/musictest.mjs` (headless, muted): the samples the player really puts out are recorded in the page, found again in an uninterrupted rendering of the module, and compared with the picture's time at every refresh; one run each. It fails on the old player (`WEB=DIR` serves another copy). The pictures at the 9 jump times are the same as before (`--pictures`). Not checked: the delay of the sound card and the screen, 44.1 kHz, Chrome, the sound by ear.

The figures compare the music with the time the player wants a picture for. After a jump the state machine is run up to that picture (up to 12 ms of work per refresh, 40 ms in a jump since 2026-12-28), and until it has caught up the picture shown is older; that is as before and was not measured. New pictures per second in Firefox at 60 refreshes per second: 59.6 before, 59.9 now. The table is one run; earlier ones the same day, with other programs running, had a largest value of +6.6 and +6.0 and +5.6 ms.

## Layout

```
web/       the browser port (index.html, player.js, engine.js, demo.js, core.js, fx/, vendor/, assets/, writeups/)
re/        the oracle: build.sh, oracle.py, stubs.asm, timeline.json (golden/ is generated and not committed)
tools/     difftest.mjs, cmpframe.mjs, uitest.mjs, export_assets.py, mk_timeline.py, frame2png.py
sources/   the upstream source release (its own git repo, ignored here; never modified)
```

Rebuild the golden frames: `nasm`, `ld`, Python with `unicorn`, then `re/build.sh && python3 re/oracle.py`.
Refresh assets from the oracle: `DUMPF=5 python3 re/oracle.py 6 /some/scratch/dir`, copy `mem_5.bin` to `re/golden/`, then `python3 tools/export_assets.py`.

## Tests

- `node tools/difftest.mjs` : frame-by-frame diff against the golden frames (0 differing).
- `node tools/jumptest.mjs [OTHER/web]` : jumps against a run that draws every frame (of another copy of `web/` if given).
- `node tools/musictest.mjs` : headless Firefox, music against picture.
- `node tools/uitest.mjs` : headless Chrome UI test (play gating, play/pause, seek by slider/API/buttons/keys, every effect renders, backward seek determinism, CRT toggle, no page exceptions).

## Credits

Original demo: Eclipse (code, Saturne Party 1996), music and font Rez, graphics Zany Bird, source release 2026 by Light Show. All rights on the original demo, its data and its music belong to their authors. Player library: libopenmpt via chiptune3 (see `web/vendor/LICENSE`).
