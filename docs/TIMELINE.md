# THE LAST DECEMBER — cue sheet & direction

Song: **Sombr — Back to Friends**, excerpt **00:44.000 → 01:25.000** (41.000 s), untouched (no tempo/pitch change).
Clip time `t` = song time − 44 s. All cues live in `src/timeline/timeline.ts` (`CUE`), all shots in `src/timeline/director.ts`.

## Audio analysis (`npm run analyze` → `src/timeline/audio-analysis.json`)

| Measure | Value |
|---|---|
| Tempo | **92.3 BPM** (beat = 0.650 s), first detected beat at t = 2.856 s |
| Strongest onsets | 12.54, 15.12, 16.42, 20.27, 23.8–25.4 (beat run), 28.03, 30.3–31.9, 34.48, 37.71 |
| Vocal-intensity lows (breaths between lines) | 9.0–10.4, 19.2–20.4, 23.5–25.2, 28.0–30.8, 33.8–35.3 |

Speech-to-text models could not be downloaded in the build environment, so the lyric anchors were placed from the
vocal-band (300–3400 Hz) energy envelope of the harmonic component and the known line order of the chorus/verse.

## Lyric anchors

| t (s) | Song | Line | Visual event |
|---|---|---|---|
| 0.27 | 00:44.3 | "How can we go back to being friends" | darkness → moonlight slowly finds the room; dolly over the empty half begins |
| 2.86 | 00:46.9 | first downbeat of the grid | exposure "settles" on the beat (subtle lift) |
| 5.50 | 00:49.5 | "When we just shared a bed?" | rack focus from the sleeper's back to the dent in the empty pillow |
| 6.93 | 00:50.9 | vocal peak on "…bed" | the empty duvet stirs — a ripple, as if a body had just moved there; focus pulls to it |
| 8.75 | 00:52.8 | phrase tail | camera turns from the bed to the window |
| 10.1–12.0 | 00:54.1 | "How can you look at me and pretend" | the stranger appears as a reflection in the glass (wavy float glass, second-surface ghost), then we pass through into the room |
| 11.7–17.3 | | | slow orbit around A; B is a silhouette against the moonlit window, ~4.6 m away |
| 16.0 | 01:00.0 | "I'm someone you've never met?" | temporal decay: chromatic double contour, slice displacement, flickers on vocal syllables 16.27 / 16.53 |
| 17.33 | 01:01.3 | vocal peak on "met" | the camera passes behind A; when B should re-appear, the window is empty |
| 18.7–20.3 | | | the empty place by the window |
| 20.30 | 01:04.3 | "It was last December" | snow begins in that same window; the lamp warms the room; grade crosses from cold to warm (pulses 20.8 / 21.6 / 22.7) |
| 21.5–23.0 | | | light leak + dissolve into the memory: the bed, two people, warm |
| 25.30 | 01:09.3 | "You were layin' on my chest" | overhead: their hair spilling across the cotton of the T-shirt |
| 30.90 | 01:14.9 | "I still remember" | the hand resting on the chest; focus slides from the strands to the fingers; thumb's slow caress |
| 33.10 | 01:17.1 | | the snow outside starts turning into warm floating light |
| 35.45 | 01:19.5 | "I was scared to take a breath" | low across the chest, snowy window as bokeh; one long held breath lifts the head on the chest |
| 37.85 | 01:21.9 | "Didn't want you to move your head" | the partner dissolves into warm particles (front sweeps up through the body); the duvet sinks where they were |
| 38.9–39.8 | | | memory → present: same camera, warm → moonlight, the sleeper alone, on the same side as in the first shot |
| 39.75–40.95 | | | slow fade to black. No title card. |

## Scenes (spec time → actual, reason)

| Scene | Spec | Built | Why |
|---|---|---|---|
| 1 The Empty Bed | 0–10 | 0–10.1 | ends inside the window glass on the breath before "How can you look at me" |
| 2 Strangers | 10–20 | 10.1–21.5 | the reflection begins with the vocal re-entry; the window holds until the warm cross-dissolve |
| 3 Last December | 20–31 | 20.3–30.9 | starts exactly on "It was last December" |
| 4 The Memory Fades | 31–41 | 30.9–41 | the real audio places "I still remember" (30.9) and "scared to take a breath" (35.45) here, so the hand and breath shots sit inside scene 4 while the memory begins to break (snow → light at 33.1, dissolve at 37.85) |
