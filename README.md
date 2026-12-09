# THE LAST DECEMBER

*A music video for **Sombr — Back to Friends** (00:44–01:25), 41 s, 1080×1920, 30 fps.*

> How can you pretend to be strangers after you've been that close?

Someone lies awake on one side of a bed in cold moonlight. The other half is empty. The pillow still
holds the dent of a head, and when the song reaches *"when we just shared a bed"* the empty duvet stirs.
The camera turns to the window, and in the glass a second person appears: a silhouette against the moon,
across the room, at a distance that feels much larger than it is. On *"someone you've never met"* the
silhouette breaks up (a chromatic double, slices of the image slipping) and is gone when the camera
passes behind the one who stayed.

*"It was last December."* Snow starts in the same window, a lamp warms the room, and the grade turns
from blue to amber. Two people lie in bed: hair spread across a cotton T-shirt, a hand resting on a chest,
one long held breath. Then the snow turns to floating light, the other person comes apart into warm
particles, the duvet slowly sinks where they lay, and the moonlight comes back. The protagonist is alone
on the same side of the bed as in the first shot. Fade to black, with no title card.

Rendered output: `out/the-last-december_9x16.mp4` (H.264 High, ~28 Mbit/s, AAC 320 kbit/s, original
audio excerpt untouched; ~149 MB, so it is not committed: GitHub's limit is 100 MB).
The repository includes `out/the-last-december_9x16_web.mp4`, a 14 Mbit/s re-encode of the same master (~73 MB).
Cue sheet and sync notes: [`docs/TIMELINE.md`](docs/TIMELINE.md).

---

## How it is built

| Layer | Tech |
|---|---|
| Timeline, composition, final encode | **Remotion 4** (React) |
| 3D | **Three.js** (imperative engine driven frame-by-frame by Remotion, fully deterministic) |
| Post / VFX | custom WebGL2 shaders (`src/engine/post.ts`) |
| Audio analysis | Python + librosa (`tools/analyze_audio.py`) |

The project does not use React Three Fiber. The film needs exact control over the render loop:
several cameras composited per frame, a reprojected previous-frame camera for motion blur, and
per-layer world state. A small imperative engine inside one Remotion component does that more simply.
GSAP isn't used either: every animation is a pure function of time (`src/timeline/director.ts`), so any
frame renders identically and the frames can render in parallel.

**No external assets.** Everything is generated in code:

- **Set** (`world.ts`): a bedroom with a deep window reveal (the moon throws the mullion shadows across
  the bed), sheer curtains moving in a draught, a smoked-oak floor with clear-coat reflections, a linen
  headboard, a ceramic lamp, and a night skyline outside.
- **Duvet** (`blanket.ts`): one 78k-vertex cloth surface whose shape is computed on the GPU from the
  bodies underneath (a smooth-max of capsule "tents"), plus folds, the ghost stir and breathing. When the
  partner dissolves, the cloth sinks where they were.
- **People** (`people.ts`): sculpted as signed-distance fields (tapered capsules and ellipsoids blended
  with smooth-min) and meshed once with Naive Surface Nets (`sdf.ts`). The hand has knuckles, nails and a
  thumb rigged for a slow caress. Skin uses a wrap-lit pseudo-subsurface model with procedural pores and
  mottling.
- **Hair** (`hair.ts`): 14,000 strands for the partner, grown over the scalp, falling under gravity and
  colliding with the same SDFs the bodies come from. Kajiya–Kay shading.
- **Particles** (`particles.ts`): dust that lights up only inside the moon's beam (an analytic window-prism
  test), snow outside the window, and particles that are born exactly where the dissolve front passes.
- **Post** (`post.ts`): HDR linear pipeline:
  1. raymarched **volumetric light** (moon shafts through the window, the lamp's glow, drifting noise fog)
  2. **depth of field**: 44-tap scatter-as-gather bokeh, with rack focus driven by world-space focus points
  3. **camera motion blur** from depth reprojection (180° shutter)
  4. layer compositing: cross-dissolves, and a *reflection in float glass* (wavy distortion plus a
     second-surface ghost)
  5. **bloom + halation** (red-orange film glow), a **Pro-Mist-style diffusion** for the memory
  6. **grade**: cold split-tone for the present, amber for the memory, with a filmic shoulder and lifted
     blacks
  7. chromatic aberration, glitch slices (scene 2 only), **light leaks**, vignette, luminance-weighted
     **film grain**, dither, fade

Framing is authored for 9:16. The `LastDecember-16x9` composition (1920×1080) renders the same shots,
and the rig keeps the short-side coverage, so a 16:9 cut needs no rebuild (it may want a few
per-shot target nudges).

## Project layout

```
assets/audio/back-to-friends.mp3   original track (public/audio links to it)
src/index.ts, Root.tsx, Video.tsx  Remotion entry and compositions (9:16, 16:9, half-res preview)
src/timeline/timeline.ts           FPS, BPM, lyric/music cue sheet, easing
src/timeline/director.ts           shots, camera rigs, per-layer world state, edit, grade: f(t)
src/timeline/audio-analysis.json   beats, onsets, per-frame energy/vocal envelopes
src/engine/                        Engine, world, duvet, people, hair, particles, post, SDF mesher, textures
tools/analyze_audio.py             audio analysis
scripts/render.mjs                 stills / fragments / full renders through @remotion/renderer
scripts/render-final.sh            chunked master render, lossless concat, mux of the original audio
docs/TIMELINE.md                   cue sheet
```

## Re-rendering

Requirements: Node 18+ (tested on 22), ffmpeg, and a Chromium. With no GPU, rendering uses SwiftShader
(software WebGL). Python + librosa are needed only to re-run the audio analysis.

```bash
npm install

# live preview with scrubbing and audio
npm run studio

# single frames (PNG) -> out/stills/
node scripts/render.mjs --comp LastDecember-preview --still 210 660 960

# test fragment (default 20–24 s, the cold -> warm transition)
npm run render:test

# FINAL master -> out/the-last-december_9x16.mp4
scripts/render-final.sh LastDecember 3        # 3 chunks; CHUNK=1 to (re)render one chunk
# 16:9 version
scripts/render-final.sh LastDecember-16x9 3
```

`scripts/render.mjs` also accepts `--frames 300-420`, `--concurrency N`, `--out path`, and
`--props '{"debug":{"t":12,"pos":[x,y,z],"tgt":[x,y,z],"fov":50}}'`, which renders a free debug camera
at any time *t*.

Browser and GL: by default `/opt/pw-browsers/chromium_headless_shell` with `gl: swangle`. Override with
`REMOTION_BROWSER=/path/to/chrome` and `REMOTION_GL=angle` (GPU) for a much faster render.

**Render time.** With CPU-only SwiftShader on 4 cores, a frame takes about 5–7 s and the master takes
about 1.5 h. With a GPU (`REMOTION_GL=angle`) it is a few minutes.

### Audio sync

The video is rendered muted at exactly 1230 frames (41.000 s at 30 fps). The audio is cut from the original
MP3 by ffmpeg (`-ss 44 -t 41`) and muxed without touching the video stream. Tempo and pitch are not
changed, and sync is sample-accurate by construction. Every visual cue is placed in clip time from
`docs/TIMELINE.md`.

### Changing the edit

- Move a cue: edit `CUE` in `src/timeline/timeline.ts`. Everything keyed to it follows.
- Re-block a shot: edit the `Key[]` arrays in `director.ts` (Hermite splines with natural ease in and
  out), or find new positions with the `--props debug` camera.
- Change the look: `frameState().grade` (exposure, memory grade, bloom, halation, leaks, CA, fade) and
  the final shader in `post.ts`.
