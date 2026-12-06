"""Procedural texture generation (PIL) for the courtyard scene.
All textures are generated from scratch – no third-party images."""
import math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT_BOLD = "/usr/share/fonts/opentype/montserrat/Montserrat-Bold.otf"
FONT_REG = "/usr/share/fonts/truetype/roboto/unhinted/RobotoTTF/Roboto-Medium.ttf"


def _font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", size)


def _noise(w, h, scale, rng, octaves=3):
    acc = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        sw, sh = max(2, int(w / scale * 2 ** o)), max(2, int(h / scale * 2 ** o))
        small = rng.random((sh, sw)).astype(np.float32)
        im = Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        acc += np.asarray(im, np.float32) / 255 * amp
        tot += amp; amp *= 0.5
    return acc / tot


FLOOR_H = 2.8
PX = 48  # pixels per metre on facades


def facade(path_prefix, length, floors, sections, seed, kind="front", lit_ratio=0.28,
           panel_rgb=(178, 172, 160), plinth=0.9):
    """Panel 9-storey facade. Returns dict of written maps.
    Layout: each section has 6 window modules; stairwell column in the middle for 'front'."""
    rng = random.Random(seed); nrng = np.random.default_rng(seed)
    H = floors * FLOOR_H + plinth + 1.0  # + parapet
    W_px, H_px = int(length * PX), int(H * PX)
    alb = Image.new("RGB", (W_px, H_px), panel_rgb)
    emi = Image.new("RGB", (W_px, H_px), (0, 0, 0))
    rough = Image.new("L", (W_px, H_px), 215)
    da, de, dr = ImageDraw.Draw(alb), ImageDraw.Draw(emi), ImageDraw.Draw(rough)

    def Y(z):  # metres from ground -> pixel row
        return int(H_px - z * PX)

    sec_w = length / sections
    mod_w = sec_w / 7.0  # 7 columns: 3 windows | stair | 3 windows
    # panels with slight colour variation
    for s in range(sections):
        for c in range(7):
            for f in range(floors):
                x0 = int((s * sec_w + c * mod_w) * PX); x1 = int((s * sec_w + (c + 1) * mod_w) * PX)
                z0 = plinth + f * FLOOR_H
                v = rng.randint(-9, 9)
                col = tuple(max(0, min(255, k + v)) for k in panel_rgb)
                da.rectangle([x0, Y(z0 + FLOOR_H), x1, Y(z0)], fill=col)
    # plinth & parapet
    da.rectangle([0, Y(plinth), W_px, H_px], fill=(105, 100, 95))
    da.rectangle([0, 0, W_px, Y(H - 1.0)], fill=tuple(int(k * 0.9) for k in panel_rgb))
    # seams
    for f in range(floors + 1):
        y = Y(plinth + f * FLOOR_H); da.line([0, y, W_px, y], fill=(92, 88, 82), width=3)
    for s in range(sections):
        for c in range(8):
            x = int((s * sec_w + c * mod_w) * PX); da.line([x, Y(H - 1), x, Y(plinth)], fill=(100, 96, 90), width=3)

    curtains = [(196, 170, 120), (170, 120, 90), (210, 200, 180), (150, 160, 170), (190, 150, 150),
                (120, 140, 110), (215, 210, 195), (200, 185, 150)]
    lit_cols = [(255, 196, 120), (255, 214, 150), (255, 225, 180), (250, 238, 215), (255, 180, 105)]
    windows = []
    for s in range(sections):
        for c in range(7):
            stair = (c == 3 and kind == "front")
            for f in range(floors):
                z0 = plinth + f * FLOOR_H
                if stair:
                    if f == 0:
                        continue  # entrance (door painted below)
                    ww, wh, sill = mod_w * 0.34, 1.0, 1.6 - FLOOR_H / 2 + 0.2
                else:
                    ww, wh, sill = mod_w * 0.52, 1.45, 0.85
                cx = (s * sec_w + (c + 0.5) * mod_w)
                x0, x1 = int((cx - ww / 2) * PX), int((cx + ww / 2) * PX)
                y0, y1 = Y(z0 + sill + wh), Y(z0 + sill)
                windows.append((x0, y0, x1, y1, stair))
                lit = rng.random() < (lit_ratio * (0.5 if stair else 1.0))
                frame = (236, 236, 232) if rng.random() < 0.75 else (120, 86, 60)
                da.rectangle([x0 - 4, y0 - 4, x1 + 4, y1 + 6], fill=(140, 136, 128))  # reveal shadow
                da.rectangle([x0, y0, x1, y1], fill=frame)
                gx0, gy0, gx1, gy1 = x0 + 5, y0 + 5, x1 - 5, y1 - 5
                if lit:
                    lc = rng.choice(lit_cols)
                    cur = rng.choice(curtains)
                    glass = tuple(int(0.55 * a + 0.45 * b) for a, b in zip(lc, cur))
                    da.rectangle([gx0, gy0, gx1, gy1], fill=glass)
                    k = rng.uniform(0.55, 1.0)
                    de.rectangle([gx0, gy0, gx1, gy1], fill=tuple(int(a * k) for a in lc))
                    # curtain folds as darker stripes
                    for i in range(gx0, gx1, rng.randint(6, 11)):
                        da.line([i, gy0, i, gy1], fill=tuple(int(a * 0.85) for a in glass), width=2)
                        de.line([i, gy0, i, gy1], fill=tuple(int(a * k * 0.7) for a in lc), width=2)
                else:
                    base = rng.randint(28, 52)
                    glass = (base, base + 6, base + 14)
                    da.rectangle([gx0, gy0, gx1, gy1], fill=glass)
                    if rng.random() < 0.6:  # visible curtain inside
                        cur = rng.choice(curtains)
                        cw = rng.randint(int((gx1 - gx0) * 0.2), int((gx1 - gx0) * 0.5))
                        dim = tuple(int(a * 0.35) for a in cur)
                        da.rectangle([gx0, gy0, gx0 + cw, gy1], fill=dim)
                        if rng.random() < 0.5:
                            da.rectangle([gx1 - cw, gy0, gx1, gy1], fill=dim)
                    dr.rectangle([gx0, gy0, gx1, gy1], fill=18)
                # mullion
                mx = (x0 + x1) // 2 if not stair else None
                if mx:
                    da.line([mx, y0, mx, y1], fill=frame, width=6); dr.line([mx, y0, mx, y1], fill=200, width=6)
                # sill
                da.rectangle([x0 - 6, y1 + 2, x1 + 6, y1 + 8], fill=(160, 160, 158))
                # air conditioner sometimes
                if not stair and not lit and rng.random() < 0.07:
                    ax = x1 + 8
                    da.rectangle([ax, y0 + 20, ax + 36, y0 + 52], fill=(222, 222, 218))
        if kind == "front":
            # entrance door at stairwell column
            cx = s * sec_w + 3.5 * mod_w
            x0, x1 = int((cx - 0.75) * PX), int((cx + 0.75) * PX)
            da.rectangle([x0 - 10, Y(2.45), x1 + 10, Y(0.15)], fill=(90, 86, 82))
            da.rectangle([x0, Y(2.35), x1, Y(0.15)], fill=(70, 46, 34))
            da.rectangle([x0 + 8, Y(2.25), x1 - 8, Y(1.9)], fill=(40, 40, 44))
            da.rectangle([x1 - 22, Y(1.25), x1 - 12, Y(1.05)], fill=(170, 170, 170))
            de.rectangle([x0 + 8, Y(2.25), x1 - 8, Y(1.9)], fill=(40, 34, 22))
    # grime: vertical streaks + darker at bottom
    a = np.asarray(alb, np.float32)
    n = _noise(W_px, H_px, 160, nrng)
    streak = np.asarray(Image.fromarray((nrng.random((1, W_px)) * 255).astype(np.uint8)).resize((W_px, H_px)), np.float32) / 255
    grime = 0.86 + 0.14 * n
    grime *= 0.93 + 0.07 * streak
    zgrad = np.linspace(0, 1, H_px)[:, None]
    grime *= 1 - 0.12 * np.clip((zgrad - 0.8) / 0.2, 0, 1)
    wmask = np.asarray(rough, np.float32) < 100
    grime = np.where(wmask, 1.0, grime)
    a = np.clip(a * grime[..., None], 0, 255).astype(np.uint8)
    alb = Image.fromarray(a)
    out = {}
    for name, im in (("albedo", alb), ("emission", emi), ("rough", rough)):
        p = f"{path_prefix}_{name}.png"; im.save(p); out[name] = p
    out["size_m"] = (length, H)
    return out


def blank_panels(path, w_m, h_m, seed, panel_rgb=(178, 172, 160)):
    rng = random.Random(seed); nrng = np.random.default_rng(seed)
    W, H = int(w_m * PX), int(h_m * PX)
    im = Image.new("RGB", (W, H), panel_rgb); d = ImageDraw.Draw(im)
    for f in range(int(h_m / FLOOR_H) + 1):
        for c in range(3):
            v = rng.randint(-8, 8)
            d.rectangle([int(c * w_m / 3 * PX), H - int((f + 1) * FLOOR_H * PX), int((c + 1) * w_m / 3 * PX), H - int(f * FLOOR_H * PX)],
                        fill=tuple(k + v for k in panel_rgb), outline=(98, 94, 88), width=3)
    a = np.asarray(im, np.float32) * (0.85 + 0.15 * _noise(W, H, 120, nrng))[..., None]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(path)
    return path


def livery(path, length=39.5, circumference=11.8, seed=3):
    """Fuselage UV: u along length (0=nose, 1=tail), v around (0=bottom, 0.5=top, via left side).
    Generic fictional livery (white body, grey belly, blue cheatline), registration RA-73418."""
    W, H = 4096, 1024
    im = Image.new("RGB", (W, H), (236, 238, 240))
    d = ImageDraw.Draw(im)
    rough = Image.new("L", (W, H), 90); dr = ImageDraw.Draw(rough)

    def U(x):
        return int(x / length * W)

    # v mapping: v = angle/(2pi), angle 0 at bottom, increasing towards left side(+y) then top (0.5)
    def V(angle_deg):
        return int(H - (angle_deg / 360.0) * H)

    # belly grey (both sides of bottom)
    for a0, a1 in ((0, 58), (302, 360)):
        d.rectangle([0, V(a1), W, V(a0)], fill=(150, 156, 164))
    # blue cheatline below windows, both sides
    for side in (1, -1):
        for (a0, a1, col) in ((62, 70, (20, 52, 120)), (71, 73, (196, 40, 40))):
            if side == 1:
                d.rectangle([U(3.2), V(a1), U(33.0), V(a0)], fill=col)
            else:
                d.rectangle([U(3.2), V(360 - a0), U(33.0), V(360 - a1)], fill=col)
    # windows row: angle ~ 98 deg (left side) and 262 (right)
    for side_a in (98, 262):
        x = 6.2
        while x < 31.5:
            if not (14.6 < x < 15.6) and not (17.2 < x < 18.0):  # over-wing exits break pattern slightly
                cx = U(x); cy = V(side_a)
                d.rounded_rectangle([cx - 9, cy - 15, cx + 9, cy + 15], radius=8, fill=(34, 38, 46))
                dr.rounded_rectangle([cx - 9, cy - 15, cx + 9, cy + 15], radius=8, fill=10)
            x += 0.51
        # doors (outline)
        for dx, dw in ((4.4, 0.86), (35.0, 0.76)):
            a = side_a
            d.rounded_rectangle([U(dx), V(a + 22), U(dx + dw), V(a - 52)], radius=10, outline=(170, 175, 182), width=3)
        for dx in (15.0, 17.5):
            d.rounded_rectangle([U(dx), V(side_a + 8), U(dx + 0.5), V(side_a - 18)], radius=6, outline=(175, 180, 186), width=3)
    # cockpit windows: 3 per side + split windscreen, crisp frames (u 2.2..3.3 m from nose)
    for sgn in (1, -1):
        for (u0, u1, a0, a1) in ((2.8, 3.4, 104, 127), (2.4, 3.0, 129, 153), (2.0, 2.62, 155, 178.8)):
            aa0, aa1 = (a0, a1) if sgn == 1 else (360 - a1, 360 - a0)
            poly = [(U(u0 + 0.08), V(aa1)), (U(u1), V(aa1)), (U(u1 - 0.04), V(aa0)), (U(u0), V(aa0))]
            d.polygon(poly, fill=(22, 26, 32)); dr.polygon(poly, fill=8)
    # registration on rear fuselage (both sides)
    f = _font(FONT_BOLD, 40)
    # +y side (a<180): u runs right-to-left for the viewer -> mirror horizontally;
    # -y side (a>180): angle runs downward -> mirror vertically.
    for side_a, flip in ((112, Image.FLIP_LEFT_RIGHT), (248, Image.FLIP_TOP_BOTTOM)):
        txt = Image.new("RGBA", (300, 60), (0, 0, 0, 0))
        ImageDraw.Draw(txt).text((0, 5), "RA-73418", font=f, fill=(30, 40, 70, 255))
        txt = txt.transpose(flip)
        im.paste(txt, (U(31.8), V(side_a) - 30), txt)
    # subtle panel lines
    for x in np.arange(2, 38, 1.6):
        d.line([U(x), 0, U(x), H], fill=(222, 224, 228), width=1)
    # grime
    nrng = np.random.default_rng(seed)
    a = np.asarray(im, np.float32) * (0.93 + 0.07 * _noise(W, H, 300, nrng))[..., None]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(path)
    rough.save(path.replace(".png", "_rough.png"))
    return path


def tail_livery(path):
    """Vertical stabilizer texture: navy with stylised white/red stripes (fictional)."""
    W, H = 1024, 1024
    im = Image.new("RGB", (W, H), (20, 52, 120)); d = ImageDraw.Draw(im)
    for i, col in enumerate(((236, 238, 240), (196, 40, 40), (236, 238, 240))):
        off = i * 70
        d.polygon([(0, 700 - off), (W, 300 - off), (W, 340 - off), (0, 740 - off)], fill=col)
    im.save(path); return path


def sign_plate(path, lines, size=(600, 300), bg=(28, 70, 140), fg=(245, 245, 245)):
    im = Image.new("RGB", size, bg); d = ImageDraw.Draw(im)
    d.rectangle([6, 6, size[0] - 7, size[1] - 7], outline=fg, width=6)
    y = 20
    for txt, sz in lines:
        f = _font(FONT_BOLD, sz)
        w = d.textlength(txt, font=f)
        d.text(((size[0] - w) / 2, y), txt, font=f, fill=fg); y += int(sz * 1.15)
    im.save(path); return path


def asphalt(path, seed=5, size=2048):
    nrng = np.random.default_rng(seed)
    n1 = _noise(size, size, 40, nrng, 4); n2 = _noise(size, size, 400, nrng, 3)
    g = 52 + 26 * n1 + 20 * n2
    speck = (nrng.random((size, size)) > 0.985) * 25
    a = np.clip(g + speck, 0, 255)
    Image.fromarray(np.stack([a, a * 1.0, a * 1.02], -1).clip(0, 255).astype(np.uint8)).save(path)
    # puddle mask (white = puddle)
    p = _noise(size, size, 500, nrng, 3)
    Image.fromarray((np.clip((p - 0.58) * 9, 0, 1) * 255).astype(np.uint8)).save(path.replace(".png", "_puddle.png"))
    return path


def window_room(path):
    """Interior wall / curtain for the close-up window (scene 7)."""
    W, H = 1024, 1024
    im = Image.new("RGB", (W, H), (226, 196, 150)); d = ImageDraw.Draw(im)
    for x in range(0, W, 64):  # wallpaper pattern
        for y in range(0, H, 64):
            d.ellipse([x + 22, y + 22, x + 42, y + 42], outline=(200, 160, 120), width=3)
    im.save(path); return path


def tulle(path):
    W, H = 512, 1024
    a = np.zeros((H, W, 4), np.uint8)
    xs = np.arange(W)
    fold = (0.5 + 0.5 * np.sin(xs / 9.0)) * 0.35 + 0.45
    a[..., 0:3] = 245
    a[..., 3] = (fold[None, :] * 255).astype(np.uint8)
    Image.fromarray(a, "RGBA").save(path); return path


def build_all(out_dir):
    out = Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    tex = {}
    tex["A_front"] = facade(str(out / "A_front"), 120, 9, 6, seed=11, kind="front")
    tex["A_back"] = facade(str(out / "A_back"), 120, 9, 6, seed=12, kind="back", lit_ratio=0.2)
    tex["B_front"] = facade(str(out / "B_front"), 100, 9, 5, seed=21, kind="front", panel_rgb=(186, 182, 172))
    tex["B_back"] = facade(str(out / "B_back"), 100, 9, 5, seed=22, kind="back", panel_rgb=(186, 182, 172))
    tex["C_front"] = facade(str(out / "C_front"), 80, 9, 4, seed=31, kind="front", panel_rgb=(170, 168, 162))
    tex["end"] = blank_panels(str(out / "end_panels.png"), 13, 9 * FLOOR_H + 1.9, 7)
    tex["livery"] = livery(str(out / "livery.png"))
    tex["tail"] = tail_livery(str(out / "tail.png"))
    tex["asphalt"] = asphalt(str(out / "asphalt.png"))
    tex["sign5"] = sign_plate(str(out / "sign5.png"), [("ПОДЪЕЗД 5", 70), ("кв. 145 – 180", 54)])
    tex["room"] = window_room(str(out / "room.png"))
    tex["tulle"] = tulle(str(out / "tulle.png"))
    return tex


if __name__ == "__main__":
    import sys
    build_all(sys.argv[1] if len(sys.argv) > 1 else "assets/images/textures")
