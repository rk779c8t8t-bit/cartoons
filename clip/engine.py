"""Hand-drawn style 2D engine on top of pycairo.

Everything is drawn with thick black outlines whose vertices "boil" (jitter)
a few times per second, imitating frame-by-frame hand-drawn animation.
"""
import math
import cairo
import numpy as np

W, H = 1080, 1920
FPS = 30
CLIP_START = 30.70  # song time of the first clip frame

BLACK = (0.07, 0.07, 0.07)
WHITE = (0.96, 0.96, 0.95)
G1 = (0.86, 0.86, 0.85)
G2 = (0.70, 0.70, 0.69)
G3 = (0.48, 0.48, 0.48)
G4 = (0.28, 0.28, 0.28)
RED = (0.80, 0.10, 0.10)

LW = 7.0  # default outline width


# ---------------------------------------------------------------- math utils
def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def lerp(a, b, t):
    return a + (b - a) * t


def ease(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def ease_out(t):
    t = clamp(t)
    return 1 - (1 - t) ** 3


def ease_in(t):
    t = clamp(t)
    return t ** 3


def back_out(t, s=2.2):
    t = clamp(t) - 1
    return t * t * ((s + 1) * t + s) + 1


def prog(T, t0, dur):
    return clamp((T - t0) / dur) if dur > 0 else float(T >= t0)


def pop(T, t0, dur=0.25):
    """0 before t0, overshooting pop to 1."""
    if T < t0:
        return 0.0
    return back_out(prog(T, t0, dur))


def kf(T, keys, fn=ease):
    """Keyframe interpolate list of (time, value) (value scalar or tuple)."""
    if T <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if T <= t1:
            u = fn((T - t0) / (t1 - t0)) if t1 > t0 else 1
            if isinstance(v0, tuple):
                return tuple(lerp(a, b, u) for a, b in zip(v0, v1))
            return lerp(v0, v1, u)
    return keys[-1][1]


def hsh(*a):
    x = math.sin(sum(v * k for v, k in zip(a, (12.9898, 78.233, 37.719, 4.581, 91.3)))) * 43758.5453
    return x - math.floor(x)


def nz(t, seed=0.0):
    """smooth 1D noise in [-1, 1]"""
    i = math.floor(t)
    f = t - i
    a = hsh(i, seed) * 2 - 1
    b = hsh(i + 1, seed) * 2 - 1
    u = f * f * (3 - 2 * f)
    return a + (b - a) * u


# beat grid (half beats of a 94 bpm track) in song time
BEAT0 = 0.16
HALF = 60 / 94.0 / 2


def beat_phase(T, div=2):
    p = HALF * div
    return ((T - BEAT0) % p) / p


def beat_bump(T, div=2, sharp=6.0):
    return math.exp(-beat_phase(T, div) * sharp)


# ---------------------------------------------------------------- drawing ctx
class D:
    """Frame drawing context."""

    def __init__(self, ctx, frame):
        self.c = ctx
        self.frame = frame
        self.boil = frame // 3  # new "drawing" every 3 frames (10 fps boil)
        self.rough = 1.0

    # -- jitter
    def j(self, x, y, amp=None):
        a = (1.7 if amp is None else amp) * self.rough
        if a == 0:
            return x, y
        s = self.boil
        return (x + (hsh(round(x, 1), round(y, 1), s) * 2 - 1) * a,
                y + (hsh(round(y, 1), round(x, 1), s + 7.3) * 2 - 1) * a)

    def _sub(self, pts, closed, step=38.0):
        out = []
        n = len(pts)
        rng = n if closed else n - 1
        for i in range(rng):
            x0, y0 = pts[i]
            x1, y1 = pts[(i + 1) % n]
            L = math.hypot(x1 - x0, y1 - y0)
            k = max(1, int(L / step))
            for s in range(k):
                u = s / k
                out.append((x0 + (x1 - x0) * u, y0 + (y1 - y0) * u))
        if not closed:
            out.append(pts[-1])
        return out

    def path(self, pts, closed=True, sub=True, amp=None):
        c = self.c
        if sub:
            pts = self._sub(pts, closed)
        pts = [self.j(x, y, amp) for x, y in pts]
        c.move_to(*pts[0])
        for p in pts[1:]:
            c.line_to(*p)
        if closed:
            c.close_path()

    def shape(self, pts, fill=WHITE, stroke=BLACK, lw=LW, closed=True, amp=None, sub=True, alpha=1.0):
        c = self.c
        self.path(pts, closed, sub, amp)
        if fill is not None and closed:
            if isinstance(fill, cairo.Pattern):
                c.set_source(fill)
            else:
                c.set_source_rgba(*fill, alpha)
            if stroke is not None and lw > 0:
                c.fill_preserve()
            else:
                c.fill()
        if stroke is not None and lw > 0:
            c.set_source_rgba(*stroke, alpha)
            c.set_line_width(lw)
            c.set_line_join(cairo.LINE_JOIN_ROUND)
            c.set_line_cap(cairo.LINE_CAP_ROUND)
            c.stroke()

    def line(self, pts, color=BLACK, lw=LW, amp=None, alpha=1.0):
        self.shape(pts, fill=None, stroke=color, lw=lw, closed=False, amp=amp, alpha=alpha)

    def ell(self, cx, cy, rx, ry, fill=WHITE, stroke=BLACK, lw=LW, amp=None, rot=0.0, a0=0, a1=2 * math.pi, closed=True, alpha=1.0):
        n = max(10, int((rx + ry) * (a1 - a0) / 26))
        cr, sr = math.cos(rot), math.sin(rot)
        pts = []
        full = abs(a1 - a0 - 2 * math.pi) < 1e-6
        for i in range(n if full else n + 1):
            a = a0 + (a1 - a0) * i / n
            x, y = rx * math.cos(a), ry * math.sin(a)
            pts.append((cx + x * cr - y * sr, cy + x * sr + y * cr))
        self.shape(pts, fill=fill if closed else None, stroke=stroke, lw=lw, closed=closed, amp=amp, sub=False, alpha=alpha)

    def rect(self, x, y, w, h, fill=WHITE, stroke=BLACK, lw=LW, amp=None, alpha=1.0):
        self.shape([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], fill, stroke, lw, amp=amp, alpha=alpha)

    def rrect(self, x, y, w, h, r, fill=WHITE, stroke=BLACK, lw=LW, amp=None, alpha=1.0):
        r = min(r, w / 2, h / 2)
        pts = []
        for cx, cy, a in ((x + w - r, y + r, -math.pi / 2), (x + w - r, y + h - r, 0),
                          (x + r, y + h - r, math.pi / 2), (x + r, y + r, math.pi)):
            for i in range(5):
                aa = a + math.pi / 2 * i / 4
                pts.append((cx + r * math.cos(aa), cy + r * math.sin(aa)))
        self.shape(pts, fill, stroke, lw, amp=amp, alpha=alpha)

    def limb(self, pts, width, fill=WHITE, stroke=BLACK, lw=LW):
        """thick limb as outlined polyline"""
        c = self.c
        pj = [self.j(x, y) for x, y in pts]
        for col, wd in ((stroke, width + 2 * lw), (fill, width)):
            c.move_to(*pj[0])
            for p in pj[1:]:
                c.line_to(*p)
            c.set_source_rgb(*col)
            c.set_line_width(wd)
            c.set_line_cap(cairo.LINE_CAP_ROUND)
            c.set_line_join(cairo.LINE_JOIN_ROUND)
            c.stroke()

    def dots(self, pts, r=3.2, color=BLACK):
        c = self.c
        c.set_source_rgb(*color)
        for x, y in pts:
            x, y = self.j(x, y, 0.8)
            c.arc(x, y, r, 0, 2 * math.pi)
            c.fill()

    # -- transforms
    def push(self, x=0, y=0, s=1.0, rot=0.0, sx=None, sy=None):
        c = self.c
        c.save()
        c.translate(x, y)
        if rot:
            c.rotate(rot)
        s = s if abs(s) > 1e-3 else 1e-3
        c.scale(s * (sx if sx else 1), s * (sy if sy else 1))

    def pop(self):
        self.c.restore()


# ---------------------------------------------------------------- patterns
_pat_cache = {}


def hatch_pattern(bg=G1, fg=G3, spacing=16, lw=3, angle=1):
    key = ("h", bg, fg, spacing, lw, angle)
    if key not in _pat_cache:
        n = spacing * 4
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, n, n)
        c = cairo.Context(s)
        c.set_source_rgb(*bg)
        c.paint()
        c.set_source_rgb(*fg)
        c.set_line_width(lw)
        for i in range(-n, 2 * n, spacing):
            if angle > 0:
                c.move_to(i, 0); c.line_to(i + n, n)
            else:
                c.move_to(i + n, 0); c.line_to(i, n)
        c.stroke()
        p = cairo.SurfacePattern(s)
        p.set_extend(cairo.EXTEND_REPEAT)
        _pat_cache[key] = p
    return _pat_cache[key]


def diamond_pattern(bg=G1, fg=G2, w=150, h=230, lw=4):
    key = ("d", bg, fg, w, h, lw)
    if key not in _pat_cache:
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
        c = cairo.Context(s)
        c.set_source_rgb(*bg)
        c.paint()
        c.set_source_rgb(*fg)
        c.set_line_width(lw)
        cx, cy = w / 2, h / 2
        c.move_to(cx, cy - h * 0.32); c.line_to(cx + w * 0.26, cy); c.line_to(cx, cy + h * 0.32); c.line_to(cx - w * 0.26, cy); c.close_path()
        c.stroke()
        p = cairo.SurfacePattern(s)
        p.set_extend(cairo.EXTEND_REPEAT)
        _pat_cache[key] = p
    return _pat_cache[key]


def tile_pattern(bg=G1, fg=G2, size=120, lw=3):
    key = ("t", bg, fg, size, lw)
    if key not in _pat_cache:
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
        c = cairo.Context(s)
        c.set_source_rgb(*bg)
        c.paint()
        c.set_source_rgb(*fg)
        c.set_line_width(lw)
        c.rectangle(0, 0, size, size)
        c.stroke()
        p = cairo.SurfacePattern(s)
        p.set_extend(cairo.EXTEND_REPEAT)
        _pat_cache[key] = p
    return _pat_cache[key]


# ---------------------------------------------------------------- pixel font
_glyph_cache = {}


def text_bitmap(text, size=11, font="DejaVu Sans"):
    key = (text, size, font)
    if key in _glyph_cache:
        return _glyph_cache[key]
    tmp = cairo.ImageSurface(cairo.FORMAT_A8, 10, 10)
    tc = cairo.Context(tmp)
    tc.select_font_face(font, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    tc.set_font_size(size)
    ext = tc.text_extents(text)
    w = int(ext.x_advance + 4)
    h = int(size * 1.4)
    s = cairo.ImageSurface(cairo.FORMAT_A8, w, h)
    c = cairo.Context(s)
    fo = cairo.FontOptions()
    fo.set_antialias(cairo.ANTIALIAS_NONE)
    fo.set_hint_style(cairo.HINT_STYLE_FULL)
    c.set_font_options(fo)
    c.select_font_face(font, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    c.set_font_size(size)
    c.move_to(1, size)
    c.show_text(text)
    s.flush()
    arr = np.ndarray((h, s.get_stride()), np.uint8, s.get_data())[:, :w] > 100
    ys, xs = np.nonzero(arr)
    if len(ys):
        arr = arr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    _glyph_cache[key] = arr
    return arr


def ptext(d, text, cx, cy, px=9, color=BLACK, box=True, rot=0.0, scale=1.0, boxcol=WHITE, pad=2, size=11, alpha=1.0):
    """pixel-font caption, optionally in a white box (like the reference)."""
    if scale <= 0.001:
        return
    lines = text.split("\n")
    bms = [text_bitmap(l, size) for l in lines]
    gap = 4
    bw = max(b.shape[1] for b in bms)
    bh = sum(b.shape[0] for b in bms) + gap * (len(bms) - 1)
    c = d.c
    c.save()
    c.translate(cx, cy)
    c.rotate(rot)
    c.scale(scale, scale)
    tw, th = bw * px, bh * px
    if box:
        p = pad * px
        d.rect(-tw / 2 - p, -th / 2 - p, tw + 2 * p, th + 2 * p, fill=boxcol, lw=6, amp=1.2, alpha=alpha)
    c.set_source_rgba(*color, alpha)
    y0 = -th / 2
    for b in bms:
        x0 = -b.shape[1] * px / 2
        for r in range(b.shape[0]):
            row = b[r]
            cc = 0
            while cc < len(row):
                if row[cc]:
                    e = cc
                    while e < len(row) and row[e]:
                        e += 1
                    c.rectangle(x0 + cc * px, y0 + r * px, (e - cc) * px + 0.6, px + 0.6)
                    cc = e
                else:
                    cc += 1
        y0 += (b.shape[0] + gap) * px
    c.fill()
    c.restore()


def btext(d, text, cx, cy, size=60, color=BLACK, font="Inter", weight=cairo.FONT_WEIGHT_BOLD, rot=0.0, sx=1.0, alpha=1.0, outline=None):
    c = d.c
    c.save()
    c.translate(cx, cy)
    c.rotate(rot)
    c.scale(sx, 1)
    c.select_font_face(font, cairo.FONT_SLANT_NORMAL, weight)
    c.set_font_size(size)
    e = c.text_extents(text)
    c.move_to(-e.x_advance / 2, e.height / 2 - (e.height + e.y_bearing))
    c.text_path(text)
    if outline:
        c.set_source_rgba(*outline[0], alpha)
        c.set_line_width(outline[1])
        c.set_line_join(cairo.LINE_JOIN_ROUND)
        c.stroke_preserve()
    c.set_source_rgba(*color, alpha)
    c.fill()
    c.restore()
