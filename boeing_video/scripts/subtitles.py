"""Stage: subtitles. Builds subtitles/boeing.srt and subtitles/chunks.json.

Each voice line is split into the short chunks from config/timeline.json.
Chunk timing: the voiced span of the line's wav is measured (energy), internal
pauses (>120 ms) are detected and chunk boundaries snap to the nearest pause;
otherwise time is split proportionally to the number of characters."""
import json
from pathlib import Path
import numpy as np, soundfile as sf

ROOT = Path(__file__).resolve().parent.parent


def voiced_regions(path, thr_db=-38, min_pause=0.12):
    y, sr = sf.read(str(path))
    if y.ndim > 1:
        y = y.mean(1)
    hop = int(sr * 0.01)
    rms = np.array([np.sqrt(np.mean(y[i:i + hop] ** 2) + 1e-12) for i in range(0, len(y) - hop, hop)])
    db = 20 * np.log10(rms / (rms.max() + 1e-9))
    on = db > thr_db
    idx = np.where(on)[0]
    start, end = idx[0] * 0.01, (idx[-1] + 1) * 0.01
    pauses, run = [], 0
    for i in range(idx[0], idx[-1]):
        if not on[i]:
            run += 1
        else:
            if run * 0.01 >= min_pause:
                pauses.append(((i - run) * 0.01 + i * 0.01) / 2)
            run = 0
    return start, end, pauses


def ts(t):
    h, r = divmod(t, 3600); m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}"


def main():
    tl = json.loads((ROOT / "config/timeline.json").read_text())
    man = {(m["scene"], m["index"]): m for m in json.loads((ROOT / "assets/audio/voice/manifest.json").read_text())}
    chunks = []
    for scene, idx, t0 in tl["voice"]:
        m = man[(scene, idx)]
        parts = tl["subtitle_chunks"][f"{scene}_{idx}"]
        s, e, pauses = voiced_regions(ROOT / m["file"])
        total = sum(len(p) for p in parts)
        bounds, acc = [s], 0
        for p in parts[:-1]:
            acc += len(p)
            b = s + (e - s) * acc / total
            near = [q for q in pauses if abs(q - b) < 0.35]
            bounds.append(min(near, key=lambda q: abs(q - b)) if near else b)
        bounds.append(e)
        for i, p in enumerate(parts):
            a = t0 + bounds[i] - (0.05 if i == 0 else 0)
            b = t0 + bounds[i + 1] + (0.15 if i == len(parts) - 1 else 0)
            chunks.append({"text": p, "start": round(a, 3), "end": round(b, 3), "speaker": m["speaker"]})
    # close tiny gaps so subtitles don't flicker inside one sentence
    for c, n in zip(chunks, chunks[1:]):
        if 0 < n["start"] - c["end"] < 0.3:
            c["end"] = n["start"]
    out = ROOT / "subtitles"; out.mkdir(exist_ok=True)
    (out / "chunks.json").write_text(json.dumps(chunks, ensure_ascii=False, indent=1))
    srt = "".join(f"{i + 1}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n\n" for i, c in enumerate(chunks))
    (out / "boeing.srt").write_text(srt, encoding="utf-8")
    print(f"{len(chunks)} subtitle chunks -> subtitles/boeing.srt")


if __name__ == "__main__":
    main()
