"""Stage: edit. Builds output/boeing_final.mp4 (1080x1920, 30 fps, H.264 + AAC 48 kHz).

1. every shot -> assets/videos/shots/<id>.mp4 (stills get a smooth 2D camera move with subtle
   handheld drift; 3D animations are upscaled and motion-interpolated 15 -> 30 fps)
2. hard-cut concat, colour grade, vignette, film grain
3. title + subtitle overlays (PIL-rendered PNGs)
4. mux with assets/audio/mix.wav
usage: python3 scripts/edit.py [--force-shots]"""
import argparse, json, math, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, H, FPS = 1080, 1920, 30
FONT_SUB = "/usr/share/fonts/opentype/montserrat/Montserrat-ExtraBold.otf"
FONT_TITLE = "/usr/share/fonts/opentype/montserrat/Montserrat-Black.otf"


def run(cmd, **kw):
    subprocess.run([str(c) for c in cmd], check=True, **kw)


def smoothstep(t):
    t = min(max(t, 0), 1)
    return t * t * (3 - 2 * t)


def drift(n, seed, amp):
    """low-frequency handheld drift in pixels"""
    r = np.random.default_rng(seed)
    k = np.linspace(0, 1, n)
    out = np.zeros(n)
    for f in (0.35, 0.8, 1.7):
        out += np.sin(2 * np.pi * (f * k * n / FPS) + r.uniform(0, 6.28)) / f
    return out / np.abs(out).max() * amp if n > 1 else out


def still_clip(shot, dur, dst):
    src = Image.open(ROOT / f"assets/images/scenes/{shot['id']}.png").convert("RGB")
    sw, sh = src.size
    mv = shot.get("move", {"z0": 1, "z1": 1.04, "dx": 0, "dy": 0})
    n = int(round(dur * FPS))
    jx, jy = drift(n, hash(shot["id"]) & 0xff, 2.2), drift(n, (hash(shot["id"]) >> 8) & 0xff, 1.8)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", "12", "-preset", "fast",
                          "-pix_fmt", "yuv420p", str(dst)], stdin=subprocess.PIPE)
    base = sw / W  # source pixels per output pixel at zoom 1 (full source width visible)
    for i in range(n):
        t = smoothstep(i / max(n - 1, 1)) * 0.85 + (i / max(n - 1, 1)) * 0.15
        z = mv["z0"] + (mv["z1"] - mv["z0"]) * t
        scale = base / z  # source px per output px
        cw, ch = W * scale, H * scale
        cx = sw / 2 + mv.get("dx", 0) * sw * t + jx[i] * scale
        cy = sh / 2 + mv.get("dy", 0) * sh * t + jy[i] * scale
        cx = min(max(cx, cw / 2), sw - cw / 2); cy = min(max(cy, ch / 2), sh - ch / 2)
        x0, y0 = cx - cw / 2, cy - ch / 2
        fr = src.transform((W, H), Image.AFFINE, (scale, 0, x0, 0, scale, y0), resample=Image.BICUBIC)
        p.stdin.write(fr.tobytes())
    p.stdin.close(); p.wait()


def anim_clip(shot, dur, dst):
    src = ROOT / f"assets/videos/frames/{shot['id']}"
    prov = json.loads((ROOT / "config/providers.json").read_text())["visuals"]
    run(["ffmpeg", "-v", "error", "-y", "-framerate", prov["anim_fps"], "-i", src / "%04d.png",
         "-vf", f"scale={W}:{H}:flags=lanczos,minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,"
                f"unsharp=5:5:0.6,tpad=stop_mode=clone:stop_duration=1,trim=duration={dur},setpts=PTS-STARTPTS",
         "-r", FPS, "-c:v", "libx264", "-crf", "12", "-preset", "fast", "-pix_fmt", "yuv420p", dst])


# ----------------------------------------------------------------------------- text overlays
def text_png(path, text, size, font, y_center, stroke, box_w=980, shadow=True):
    f = ImageFont.truetype(font, size)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # wrap
    lines = []
    for para in text.split("\n"):
        words = para.split()
        if d.textlength(para, font=f) <= box_w or len(words) < 2:
            lines.append(para); continue
        # balanced two-line split (no orphan words)
        best = min(range(1, len(words)), key=lambda k: max(d.textlength(" ".join(words[:k]), font=f),
                                                            d.textlength(" ".join(words[k:]), font=f)))
        lines += [" ".join(words[:best]), " ".join(words[best:])]
    lh = int(size * 1.18)
    y = y_center - lh * len(lines) / 2
    if shadow:
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
        for i, ln in enumerate(lines):
            tw = d.textlength(ln, font=f)
            sd.text(((W - tw) / 2 + 3, y + i * lh + 5), ln, font=f, fill=(0, 0, 0, 170), stroke_width=stroke, stroke_fill=(0, 0, 0, 170))
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(6)))
        d = ImageDraw.Draw(im)
    for i, ln in enumerate(lines):
        tw = d.textlength(ln, font=f)
        d.text(((W - tw) / 2, y + i * lh), ln, font=f, fill=(255, 255, 255, 255), stroke_width=stroke, stroke_fill=(0, 0, 0, 255))
    bbox = im.getbbox()
    crop = im.crop(bbox)
    crop.save(path)
    return bbox[0], bbox[1]


def build_overlays():
    tl = json.loads((ROOT / "config/timeline.json").read_text())
    chunks = json.loads((ROOT / "subtitles/chunks.json").read_text())
    od = ROOT / "assets/images/overlays"; od.mkdir(parents=True, exist_ok=True)
    ovs = []
    for i, t in enumerate(tl["titles"]):
        big = t["style"] == "title_big"
        p = od / f"title_{i}.png"
        x, y = text_png(p, t["text"], 88 if big else 76, FONT_TITLE, 370 if big else 330, 7, box_w=1010)
        ovs.append((p, x, y, t["start"], t["end"]))
    for i, c in enumerate(chunks):
        p = od / f"sub_{i:02d}.png"
        x, y = text_png(p, c["text"], 54, FONT_SUB, 1395, 6, box_w=980)
        ovs.append((p, x, y, c["start"], c["end"]))
    return ovs


# ----------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--force-shots", action="store_true")
    a = ap.parse_args()
    tl = json.loads((ROOT / "config/timeline.json").read_text())
    shots = {s["id"]: s for s in json.loads((ROOT / "config/shots.json").read_text())["shots"]}
    sd = ROOT / "assets/videos/shots"; sd.mkdir(parents=True, exist_ok=True)
    lst = []
    for sid, t0, t1 in tl["shots"]:
        dur = round(t1 - t0, 3)
        dst = sd / f"{sid}.mp4"
        if not dst.exists() or a.force_shots:
            print("shot", sid, dur, flush=True)
            (anim_clip if "anim" in shots[sid] else still_clip)(shots[sid], dur, dst)
        lst.append(dst)
    (sd / "list.txt").write_text("".join(f"file '{p}'\n" for p in lst))
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", sd / "list.txt", "-c", "copy", sd / "_concat.mp4"])

    ovs = build_overlays()
    inputs = ["-i", sd / "_concat.mp4"]
    for p, *_ in ovs:
        inputs += ["-i", p]
    inputs += ["-i", ROOT / "assets/audio/mix.wav"]
    grade = ("eq=contrast=1.07:saturation=0.9:gamma=0.98,"
             "colorbalance=rs=-0.03:gs=0.0:bs=0.04:rh=0.04:gh=0.01:bh=-0.03,"
             "vignette=angle=PI/5,noise=alls=6:allf=t+u")
    fc = f"[0:v]{grade}[v0]"
    last = "v0"
    for i, (p, x, y, s, e) in enumerate(ovs):
        fc += f";[{last}][{i + 1}:v]overlay={x}:{y}:enable='between(t,{s},{e})'[v{i + 1}]"
        last = f"v{i + 1}"
    fc += f";[{last}]format=yuv420p[vout]"
    out = ROOT / "output"; out.mkdir(exist_ok=True)
    final = out / "boeing_final.mp4"
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "[vout]", "-map", f"{len(ovs) + 1}:a",
         "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "18", "-r", FPS,
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", tl["duration"], "-movflags", "+faststart", final])
    # previews
    run(["ffmpeg", "-v", "error", "-y", "-i", final, "-vf", "fps=1,scale=180:-1,tile=8x6", "-frames:v", "1", out / "preview_contact_sheet.jpg"])
    run(["ffmpeg", "-v", "error", "-y", "-ss", "31", "-i", final, "-frames:v", "1", "-q:v", "2", out / "preview_thumbnail.jpg"])
    run(["ffmpeg", "-v", "error", "-y", "-i", final, "-vf", "scale=540:960", "-c:v", "libx264", "-crf", "26",
         "-c:a", "aac", "-b:a", "96k", out / "preview_540p.mp4"])
    print("written", final)


if __name__ == "__main__":
    main()
