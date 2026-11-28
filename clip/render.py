"""Render the clip.

usage:
  python3 render.py audio <frag.wav>                 # compute lip-sync envelope -> venv.npy
  python3 render.py still <out.png> <song_time> ...  # contact sheet of stills
  python3 render.py video <frag.wav> <out.mp4> [workers]
"""
import os
import sys
import math
import subprocess
import multiprocessing as mp
import numpy as np
import cairo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from engine import W, H, FPS, CLIP_START, D, hsh, nz, clamp, BLACK, WHITE  # noqa
import scenes  # noqa

DURATION = 133.47  # 132.47s of song + 1s silent tail on the final title
NFRAMES = int(round(DURATION * FPS))


def make_grain(n=4, seed=3):
    rng = np.random.default_rng(seed)
    out = []
    for _ in range(n):
        w, h = W // 2, H // 2
        v = rng.integers(0, 255, (h, w), dtype=np.uint8)
        a = (rng.random((h, w)) < 0.5).astype(np.uint8) * 40
        arr = np.zeros((h, w, 4), np.uint8)
        # premultiplied ARGB
        arr[..., 0] = (v.astype(np.uint16) * a // 255).astype(np.uint8)
        arr[..., 1] = arr[..., 0]
        arr[..., 2] = arr[..., 0]
        arr[..., 3] = a
        s = cairo.ImageSurface.create_for_data(memoryview(arr).cast("B"), cairo.FORMAT_ARGB32, w, h, w * 4)
        out.append((s, arr))
    return out


_GRAIN = None


def draw_frame(f):
    global _GRAIN
    if _GRAIN is None:
        _GRAIN = make_grain()
    T = CLIP_START + f / FPS
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    c = cairo.Context(surf)
    c.set_source_rgb(*WHITE)
    c.paint()
    d = D(c, f)
    # global camera FX: shake + idle drift
    sx = sy = 0.0
    for t0, dur, amp in scenes.SHAKE:
        if t0 <= T < t0 + dur:
            k = 1 - (T - t0) / dur
            sx += nz(T * 40, 1) * amp * k
            sy += nz(T * 40, 2) * amp * k
    drift = 1.0 + 0.012 * (1 + nz(T * 0.4, 9))
    c.save()
    c.translate(W / 2 + sx, H / 2 + sy)
    c.rotate(0.006 * nz(T * 0.5, 4))
    c.scale(drift, drift)
    c.translate(-W / 2, -H / 2)
    fn = scenes.scene_at(T)
    fn(d, T)
    c.restore()
    # flash
    for t0 in scenes.FLASH:
        if t0 <= T < t0 + 0.1:
            c.set_source_rgba(1, 1, 1, 0.75 * (1 - (T - t0) / 0.1))
            c.paint()
    # vignette
    g = cairo.RadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.62)
    g.add_color_stop_rgba(0, 0, 0, 0, 0)
    g.add_color_stop_rgba(1, 0, 0, 0, 0.42)
    c.set_source(g)
    c.paint()
    # grain
    gs, _ = _GRAIN[f % len(_GRAIN)]
    c.save()
    c.scale(2, 2)
    c.set_source_surface(gs, 0, 0)
    c.paint_with_alpha(0.35)
    c.restore()
    surf.flush()
    return surf


def frame_bytes(f):
    s = draw_frame(f)
    a = np.ndarray((H, s.get_stride() // 4, 4), np.uint8, s.get_data())[:, :W, :3]
    return a[..., ::-1].tobytes()  # BGRx -> RGB


def render_chunk(args):
    i, f0, f1, path = args
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                          "-pix_fmt", "yuv420p", path], stdin=subprocess.PIPE)
    for f in range(f0, f1):
        p.stdin.write(frame_bytes(f))
    p.stdin.close()
    p.wait()
    return path


def compute_env(wav):
    import wave
    w = wave.open(wav)
    sr = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).mean(1).astype(np.float32)
    n = int(sr / FPS)
    F = int(math.ceil(len(a) / n))
    out = []
    for f in range(F):
        s = a[f * n:f * n + 2048]
        if len(s) < 256:
            out.append(0)
            continue
        S = np.abs(np.fft.rfft(s * np.hanning(len(s))))
        fr = np.fft.rfftfreq(len(s), 1 / sr)
        out.append(S[(fr > 350) & (fr < 2500)].sum() / (S[(fr > 40) & (fr < 200)].sum() + S.sum() * 0.3 + 1))
    e = np.array(out)
    e = (e - np.percentile(e, 20)) / (np.percentile(e, 95) - np.percentile(e, 20))
    e = np.clip(e, 0, 1)
    np.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "venv.npy"), e)
    print("env frames", len(e))


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "audio":
        compute_env(sys.argv[2])
    elif mode == "still":
        out = sys.argv[2]
        ts = [float(t) for t in sys.argv[3:]]
        cols = min(4, len(ts))
        rows = math.ceil(len(ts) / cols)
        sw, sh = W // 3, H // 3
        sheet = cairo.ImageSurface(cairo.FORMAT_RGB24, sw * cols, sh * rows)
        sc = cairo.Context(sheet)
        for i, t in enumerate(ts):
            f = int(round((t - CLIP_START) * FPS))
            s = draw_frame(f)
            sc.save()
            sc.translate((i % cols) * sw, (i // cols) * sh)
            sc.scale(1 / 3, 1 / 3)
            sc.set_source_surface(s, 0, 0)
            sc.paint()
            sc.restore()
            sc.set_source_rgb(1, 0, 0)
            sc.select_font_face("DejaVu Sans")
            sc.set_font_size(18)
            sc.move_to((i % cols) * sw + 6, (i // cols) * sh + 22)
            sc.show_text(f"{t:.2f}")
        sheet.write_to_png(out)
    elif mode == "video":
        wav, out = sys.argv[2], sys.argv[3]
        nw = int(sys.argv[4]) if len(sys.argv) > 4 else os.cpu_count()
        tmp = out + ".parts"
        os.makedirs(tmp, exist_ok=True)
        nch = nw * 3
        b = np.linspace(0, NFRAMES, nch + 1).astype(int)
        jobs = [(i, b[i], b[i + 1], os.path.join(tmp, f"p{i:03d}.mp4")) for i in range(nch)]
        with mp.Pool(nw) as pool:
            for k, pth in enumerate(pool.imap(render_chunk, jobs)):
                print("chunk", k + 1, "/", nch, flush=True)
        lst = os.path.join(tmp, "list.txt")
        with open(lst, "w") as fh:
            for j in jobs:
                fh.write(f"file '{os.path.abspath(j[3])}'\n")
        subprocess.check_call(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", wav,
                               "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
                               "-t", f"{DURATION:.3f}", "-movflags", "+faststart", out])
        print("done", out)
