"""Character rigs. All characters share one skeleton; origin = point between feet
on the ground, y grows downward, unit scale ~ 700px tall."""
import math
from engine import *

SPECS = {
    "nagano": dict(leg=250, legw=46, hip=60, tw=210, th=250, tw_top=230, neck=10, hrx=118, hry=124,
                   up=120, fore=115, armw=36, body=BLACK, arm=BLACK, pants=BLACK, shoe=WHITE, skin=WHITE),
    "bankok": dict(leg=300, legw=34, hip=45, tw=150, th=250, tw_top=170, neck=30, hrx=88, hry=118,
                   up=125, fore=120, armw=28, body="stripes", arm=WHITE, pants=G3, shoe=BLACK, skin=WHITE),
    "zhora": dict(leg=210, legw=50, hip=70, tw=320, th=290, tw_top=280, neck=5, hrx=104, hry=98,
                  up=125, fore=120, armw=40, body=WHITE, arm=WHITE, pants=G4, shoe=BLACK, skin=WHITE),
    "kupe": dict(leg=165, legw=34, hip=45, tw=170, th=195, tw_top=170, neck=5, hrx=140, hry=132,
                 up=95, fore=90, armw=30, body=G2, arm=G2, pants=G4, shoe=WHITE, skin=WHITE),
    "lenya": dict(leg=240, legw=36, hip=46, tw=170, th=230, tw_top=180, neck=12, hrx=100, hry=100,
                  up=110, fore=105, armw=30, body=G2, arm=G2, pants=G4, shoe=BLACK, skin=WHITE),
    "podel": dict(leg=320, legw=30, hip=40, tw=150, th=250, tw_top=160, neck=30, hrx=80, hry=100,
                  up=130, fore=125, armw=26, body=WHITE, arm=WHITE, pants=G1, shoe=BLACK, skin=WHITE),
    "oper": dict(leg=230, legw=30, hip=42, tw=160, th=220, tw_top=170, neck=20, hrx=92, hry=104,
                 up=105, fore=100, armw=28, body=BLACK, arm=BLACK, pants=G4, shoe=BLACK, skin=WHITE),
    "hool": dict(leg=230, legw=36, hip=46, tw=180, th=220, tw_top=200, neck=8, hrx=92, hry=96,
                 up=110, fore=105, armw=32, body=G4, arm=G4, pants=G3, shoe=WHITE, skin=WHITE),
    "builder": dict(leg=240, legw=38, hip=48, tw=190, th=230, tw_top=200, neck=10, hrx=90, hry=92,
                    up=110, fore=110, armw=32, body=G3, arm=G3, pants=G4, shoe=BLACK, skin=WHITE),
}


def _arm_pts(sx, sy, sgn, a, e, up, fore):
    ex = sx + sgn * math.sin(a) * up
    ey = sy + math.cos(a) * up
    b = a + e
    hx = ex + sgn * math.sin(b) * fore
    hy = ey + math.cos(b) * fore
    return (sx, sy), (ex, ey), (hx, hy)


def _shoe(d, x, y, sgn, col, w=62):
    d.shape([(x - sgn * 14, y - 22), (x + sgn * (w - 10), y - 20), (x + sgn * w, y - 4), (x + sgn * (w - 4), y + 6),
             (x - sgn * 18, y + 6), (x - sgn * 20, y - 10)], fill=col)


def char(d, who, x, y, s=1.0, flip=False, T=0.0, **p):
    """Draw a character. Returns dict with world-ish local info (hand positions)."""
    sp = SPECS[who]
    c = d.c
    c.save()
    c.translate(x, y)
    c.scale(-s if flip else s, s)
    lean = p.get("lean", 0.0)
    bob = p.get("bob", 0.0)
    sit = p.get("sit", False)
    walk = p.get("walk", None)
    sq = p.get("squash", 1.0)  # torso squash
    leg = sp["leg"]
    hipy = -leg + bob
    if sit:
        hipy = -leg * 0.62 + bob

    # ---------------- legs
    lL = p.get("lL", (0.08, 0.0))
    lR = p.get("lR", (0.08, 0.0))
    if walk is not None:
        ph = walk * 2 * math.pi
        sw = p.get("stride", 0.45)
        lL = (0.05 + sw * math.sin(ph), max(0, -0.6 * math.cos(ph)))
        lR = (0.05 - sw * math.sin(ph), max(0, 0.6 * math.cos(ph)))
        hipy += -abs(math.sin(ph)) * 14
    for sgn, (ha, ka) in ((-1, lL), (1, lR)):
        hx = sgn * sp["hip"]
        if sit:
            kx, ky = hx + sgn * 40, hipy + 30
            fx, fy = kx + sgn * 10, 0
            pts = [(hx, hipy), (kx, ky), (fx, fy - 10)]
        else:
            th = leg * 0.5
            kx = hx + sgn * math.sin(ha) * th
            ky = hipy + math.cos(ha) * th
            fx = kx + sgn * math.sin(ha - ka) * th
            fy = ky + math.cos(ha - ka) * th
            pts = [(hx, hipy), (kx, ky), (fx, fy - 10)]
        d.limb(pts, sp["legw"], fill=sp["pants"] if not p.get("zebra") else WHITE)
        if p.get("zebra"):
            for k in (0.25, 0.5, 0.75):
                mx, my = lerp(pts[0][0], pts[1][0], k * 2) if k < 0.5 else lerp(pts[1][0], pts[2][0], k * 2 - 1), lerp(pts[0][1], pts[1][1], k * 2) if k < 0.5 else lerp(pts[1][1], pts[2][1], k * 2 - 1)
                d.line([(mx - sp["legw"] * 0.6, my - 6), (mx + sp["legw"] * 0.6, my + 6)], lw=11)
        if who == "nagano":  # tracksuit stripe
            d.line([(pts[0][0] + sgn * 14, pts[0][1] + 10), (pts[1][0] + sgn * 14, pts[1][1]), (pts[2][0] + sgn * 14, pts[2][1] - 25)], color=WHITE, lw=5)
        _shoe(d, pts[2][0], pts[2][1] + 10, sgn if not p.get("feet_in") else -sgn, sp["shoe"], w=55 if who != "zhora" else 70)

    # ---------------- torso
    c.save()
    c.translate(0, hipy)
    c.rotate(lean)
    th = sp["th"] * sq
    tw, tt = sp["tw"], sp["tw_top"]
    top = -th
    if who == "zhora":
        # big round belly
        d.shape([(-tw / 2, 0), (-tw / 2 - 25, -th * 0.45), (-tt / 2, top + 30), (-tt / 2 + 40, top), (tt / 2 - 40, top),
                 (tt / 2, top + 30), (tw / 2 + 25, -th * 0.45), (tw / 2, 0)], fill=WHITE)
        # tank top straps / neckline
        d.line([(-70, top), (-60, top + 70), (0, top + 95), (60, top + 70), (70, top)], lw=6)
        d.line([(-tw / 2 - 18, -th * 0.55), (-tt / 2 + 25, top + 20)], lw=5)
        d.line([(tw / 2 + 18, -th * 0.55), (tt / 2 - 25, top + 20)], lw=5)
        d.ell(0, -th * 0.33, 7, 6, fill=BLACK, lw=0)  # navel
        d.shape([(-tw / 2 - 5, -15), (tw / 2 + 5, -15), (tw / 2, 10), (-tw / 2, 10)], fill=G4)  # belt
    else:
        body = sp["body"]
        fill = hatch_pattern(WHITE, G3, 22, 7, 0) if body == "stripes" else body
        if p.get("zebra"):
            fill = hatch_pattern(WHITE, BLACK, 34, 13, 1)
        d.shape([(-tw / 2, 0), (-tt / 2, top + 25), (-tt / 2 + 25, top), (tt / 2 - 25, top), (tt / 2, top + 25), (tw / 2, 0)], fill=fill)
        if body == "stripes":
            pass
    if who == "nagano":
        d.line([(0, top + 10), (0, -6)], color=WHITE, lw=5)  # zipper
        d.line([(-tt / 2 + 18, top + 4), (-28, top + 38), (0, top + 10)], color=WHITE, lw=4)
        d.line([(tt / 2 - 18, top + 4), (28, top + 38), (0, top + 10)], color=WHITE, lw=4)
        # chain
        chain = [(math.cos(a) * 62, top + 6 + math.sin(a) * 120) for a in [math.pi * (0.05 + 0.9 * i / 13) for i in range(14)]]
        for cx_, cy_ in chain:
            d.ell(cx_, cy_, 9, 7, fill=WHITE, lw=3, amp=0.6)
        d.ell(0, top + 140, 30, 30, fill=WHITE, lw=5)
        ptext(d, "Н", 0, top + 140, px=4, box=False, size=9)
    if who == "kupe":
        d.shape([(-55, -60), (55, -60), (60, -10), (-60, -10)], fill=G3, lw=5)  # kangaroo pocket
        d.line([(-20, top + 10), (-26, top + 70)], lw=4); d.line([(20, top + 10), (26, top + 70)], lw=4)
    if who == "oper":
        d.shape([(-30, top), (0, top + 40), (30, top)], fill=WHITE, lw=5)
    if who == "builder":
        d.shape([(-tw / 2 + 8, -110), (tw / 2 - 8, -110), (tw / 2 - 6, -85), (-tw / 2 + 6, -85)], fill=WHITE, lw=4)
    if p.get("hole"):
        hp = [(-60 + 120 * (i / 10), 12 + (14 if i % 2 else -4)) for i in range(11)] + [(60, 120), (-60, 120)]
        d.shape([(x_, y_) for x_, y_ in hp], fill=WHITE, lw=5)
        for hx_, hy_ in ((-30, 60), (20, 80), (35, 40)):
            d.shape([(hx_, hy_ + 10), (hx_ - 12, hy_ - 2), (hx_ - 6, hy_ - 10), (hx_, hy_ - 4), (hx_ + 6, hy_ - 10), (hx_ + 12, hy_ - 2)], fill=RED, lw=0)
    if who == "lenya":
        d.line([(0, top + 10), (0, -10)], lw=4)
        d.dots([(12, top + 50), (12, top + 100), (12, top + 150)], r=4)

    # ---------------- arms
    hands = {}
    def _arms():
        aL = p.get("aL", (0.18, 0.1))
        aR = p.get("aR", (0.18, 0.1))
        if walk is not None and "aL" not in p:
            ph = walk * 2 * math.pi
            aL = (0.25 - 0.4 * math.sin(ph), 0.3)
            aR = (0.25 + 0.4 * math.sin(ph), 0.3)
        for name, sgn, (a, e) in (("L", -1, aL), ("R", 1, aR)):
            sx_ = sgn * (tt / 2 - 18)
            sy_ = top + 26
            pts = _arm_pts(sx_, sy_, sgn, a, e, sp["up"], sp["fore"])
            d.limb(pts, sp["armw"], fill=sp["arm"])
            if who == "nagano":
                d.line([(pts[0][0] + sgn * 8, pts[0][1] + 10), pts[1], (pts[2][0], pts[2][1])], color=WHITE, lw=4)
            hx, hy = pts[2]
            hands[name] = (hx, hy, a + e, sgn)
            item = p.get("hold" + name)
            if item:
                c.save(); c.translate(hx, hy)
                item(d)
                c.restore()
            d.ell(hx, hy, 17, 17, fill=WHITE, lw=6)
    if not p.get("arms_front"):
        _arms()
    # ---------------- head
    hr = p.get("hr", 0.0)
    hdy = p.get("hdy", 0.0)
    hcx, hcy = 0, top - sp["neck"] - sp["hry"] + 18 + hdy
    if sp["neck"] > 12:
        d.limb([(0, top + 6), (0, top - sp["neck"] - 10)], 30 if who != "podel" else 24, fill=WHITE)
    c.save()
    c.translate(hcx, hcy)
    c.rotate(hr)
    hs = p.get("hscale", 1.12)
    c.scale(hs, hs)
    head(d, who, sp, T, p)
    c.restore()
    if p.get("arms_front"):
        _arms()
    c.restore()  # torso
    c.restore()
    return hands


def eyes(d, x, y, kind, r=17, look=(0, 0), blink=False, big=1.0):
    lx, ly = look
    if blink or kind == "closed":
        d.line([(x - r, y), (x + r, y)], lw=6)
        return
    if kind == "happy":
        d.line([(x - r, y + 4), (x, y - 8), (x + r, y + 4)], lw=6)
        return
    if kind == "dot":
        d.ell(x + lx * 5, y + ly * 4, 7 * big, 9 * big, fill=BLACK, lw=0)
        return
    rr = r * big
    d.ell(x, y, rr, rr * 1.05, fill=WHITE, lw=5)
    pr = 5.5 if kind != "wide" else 4
    d.ell(x + lx * rr * 0.45, y + ly * rr * 0.4, pr * big, pr * big, fill=BLACK, lw=0, amp=0.4)
    if kind == "half":
        d.shape([(x - rr - 2, y - rr - 2), (x + rr + 2, y - rr - 2), (x + rr + 2, y - 1), (x - rr - 2, y - 1)], fill=WHITE, stroke=None)
        d.line([(x - rr - 3, y - 1), (x + rr + 3, y - 1)], lw=6)
    if kind == "angry":
        d.shape([(x - rr - 4, y - rr - 4), (x + rr + 4, y - rr - 4), (x + rr + 4, y - 2)], fill=WHITE, stroke=None)
        d.line([(x - rr - 4, y - rr * 0.9), (x + rr + 4, y - 2)], lw=6)


def mouth(d, x, y, kind, o=0.0, w=40, flipsmile=False):
    if kind in ("auto", "talk"):
        if o < 0.12:
            d.line([(x - w * 0.45, y), (x + w * 0.45, y + 2)], lw=6)
            return
        h = 6 + o * 34
        d.ell(x, y + h * 0.3, w * (0.45 + 0.1 * (1 - o)), h, fill=BLACK, lw=4)
        d.shape([(x - w * 0.3, y + h * 0.3 - h * 0.85), (x + w * 0.3, y + h * 0.3 - h * 0.85), (x + w * 0.25, y + h * 0.3 - h * 0.55), (x - w * 0.25, y + h * 0.3 - h * 0.55)], fill=WHITE, stroke=None)
        return
    if kind == "smile":
        d.line([(x - w * 0.6, y - 6), (x - w * 0.3, y + 6), (x + w * 0.3, y + 6), (x + w * 0.6, y - 6)], lw=6)
    elif kind == "grin":
        d.shape([(x - w * 0.75, y - 10), (x + w * 0.75, y - 10), (x + w * 0.45, y + 22), (x - w * 0.45, y + 22)], fill=BLACK, lw=5)
        d.shape([(x - w * 0.68, y - 8), (x + w * 0.68, y - 8), (x + w * 0.6, y + 2), (x - w * 0.6, y + 2)], fill=WHITE, stroke=None)
    elif kind == "o":
        d.ell(x, y + 6, 11 + o * 6, 15 + o * 8, fill=BLACK, lw=4)
    elif kind == "frown":
        d.line([(x - w * 0.5, y + 8), (x, y - 2), (x + w * 0.5, y + 8)], lw=6)
    elif kind == "wavy":
        d.line([(x - w * 0.6, y), (x - w * 0.3, y - 6), (x, y + 2), (x + w * 0.3, y - 6), (x + w * 0.6, y)], lw=5)
    elif kind == "smirk":
        d.line([(x - w * 0.5, y + 4), (x + w * 0.2, y + 4), (x + w * 0.55, y - 8)], lw=6)
    else:
        d.line([(x - w * 0.45, y), (x + w * 0.45, y)], lw=6)


def blinking(who, T):
    k = {"nagano": 0.3, "bankok": 1.7, "zhora": 2.9, "kupe": 0.9, "lenya": 2.2, "podel": 3.3, "oper": 1.1, "builder": 0.5}.get(who, 0)
    ph = (T + k * 1.37) % 3.1
    return ph < 0.12


def head(d, who, sp, T, p):
    rx, ry = sp["hrx"], sp["hry"]
    lx, ly = p.get("look", (0.0, 0.0))
    fx = lx * rx * 0.28  # feature shift (head turn)
    ek = p.get("eyes", "n")
    mk = p.get("mouth", "flat")
    mo = p.get("mo", 0.0)
    bl = blinking(who, T) and ek not in ("closed", "happy")
    brow = p.get("brow", 0.0)  # +: raised, -: angry
    if who == "nagano":
        d.ell(0, 0, rx, ry, fill=WHITE)
        # ears
        d.ell(-rx + 4, 10, 16, 24, fill=WHITE, lw=6); d.ell(rx - 4, 10, 16, 24, fill=WHITE, lw=6)
        d.ell(0, 0, rx, ry, fill=WHITE)
        # cap
        d.shape([(-rx - 6, -18), (-rx + 6, -ry * 0.75), (-30, -ry - 20), (30, -ry - 20), (rx - 6, -ry * 0.75), (rx + 6, -18)], fill=BLACK)
        d.shape([(-rx * 0.55 + fx, -55), (rx * 0.55 + fx, -55), (rx * 0.5 + fx, -15), (-rx * 0.5 + fx, -15)], fill=G2, lw=6)
        d.ell(0, -ry - 16, 10, 7, fill=BLACK, lw=0)
        # brows above glasses
        if brow:
            d.line([(-80 + fx, -4 - brow * 8), (-25 + fx, -4 - brow * 8 + (brow < 0) * 10)], lw=8)
            d.line([(80 + fx, -4 - brow * 8), (25 + fx, -4 - brow * 8 + (brow < 0) * 10)], lw=8)
        # sunglasses
        gl = p.get("glasses", "dark")
        for sgn in (-1, 1):
            cx = sgn * 52 + fx
            if gl == "$":
                d.ell(cx, 22, 38, 34, fill=WHITE, lw=7)
                ptext(d, "$", cx, 22, px=5, box=False, size=9)
            elif gl == "lift":
                d.rrect(cx - 42, -52, 84, 50, 16, fill=BLACK, lw=4)
                eyes(d, cx, 25, "n", r=15, look=(lx, ly), blink=bl)
            else:
                d.rrect(cx - 42, 4, 84, 50, 16, fill=BLACK, lw=4)
                d.line([(cx - 25, 16), (cx - 8, 12)], color=WHITE, lw=4)
        d.line([(-12 + fx, 18), (12 + fx, 18)], lw=6)
        # nose
        d.line([(fx + 6, 52), (fx + 12, 66), (fx + 2, 70)], lw=5)
        # stubble
        d.dots([(fx + xx, yy) for xx, yy in ((-60, 80), (-70, 92), (-52, 100), (62, 82), (72, 94), (52, 102), (-40, 112), (40, 114), (-22, 120), (24, 122))], r=3.4)
        mouth(d, fx, 92, mk, mo, w=44)
        # goatee
        d.shape([(fx - 12, 116), (fx + 12, 116), (fx, 146)], fill=BLACK, lw=4)
    elif who == "bankok":
        d.ell(-rx + 2, 12, 14, 24, fill=WHITE, lw=6); d.ell(rx - 2, 12, 14, 24, fill=WHITE, lw=6)
        d.ell(0, 0, rx, ry, fill=WHITE)
        # flat-top haircut
        d.shape([(-rx + 4, -40), (-rx + 2, -ry - 22), (rx - 2, -ry - 22), (rx - 4, -40), (rx * 0.6, -ry * 0.7), (-rx * 0.6, -ry * 0.7)], fill=BLACK)
        e = "half" if ek == "n" else ek
        eyes(d, -32 + fx, -8, e, r=17, look=(lx, ly), blink=bl)
        eyes(d, 32 + fx, -8, e, r=17, look=(lx, ly), blink=bl)
        d.line([(-52 + fx, -38 - brow * 8), (-14 + fx, -38 - brow * 8)], lw=7)
        d.line([(52 + fx, -38 - brow * 8), (14 + fx, -38 - brow * 8)], lw=7)
        d.line([(fx, 0), (fx + 10, 42), (fx - 4, 46)], lw=5)
        mouth(d, fx, 72, mk, mo, w=36)
        if p.get("smoke"):
            d.rect(fx + 18, 66, 62, 11, fill=WHITE, lw=4)
            d.rect(fx + 70, 66, 12, 11, fill=G3, lw=4)
        d.dots([(fx - 30, 96), (fx + 30, 96)], r=3)
    elif who == "zhora":
        d.ell(-rx + 2, 14, 14, 20, fill=WHITE, lw=6); d.ell(rx - 2, 14, 14, 20, fill=WHITE, lw=6)
        d.ell(0, 0, rx, ry, fill=WHITE)
        # hard hat
        d.shape([(-rx - 26, -18), (rx + 26, -18), (rx + 20, -2), (-rx - 20, -2)], fill=WHITE)
        d.ell(0, -22, rx - 4, ry * 0.95, fill=WHITE, a0=math.pi, a1=2 * math.pi, closed=True)
        d.line([(0, -ry - 10), (0, -24)], lw=6)
        d.line([(-40, -ry + 6), (-50, -24)], lw=5); d.line([(40, -ry + 6), (50, -24)], lw=5)
        e = "dot" if ek == "n" else ek
        eyes(d, -32 + fx, 24, e, look=(lx, ly), blink=bl, r=14, big=p.get("ebig", 1.0))
        eyes(d, 32 + fx, 24, e, look=(lx, ly), blink=bl, r=14, big=p.get("ebig", 1.0))
        d.line([(-50 + fx, 2 - brow * 6), (-18 + fx, 0 - brow * 6)], lw=5)
        d.line([(50 + fx, 2 - brow * 6), (18 + fx, 0 - brow * 6)], lw=5)
        d.ell(fx, 44, 9, 7, fill=WHITE, lw=5)
        mouth(d, fx, 66, mk, mo, w=50)
        if p.get("blush", True):
            for sgn in (-1, 1):
                for k in range(3):
                    xx = sgn * 66 + fx + k * 8 - 8
                    d.line([(xx, 44), (xx - 5, 54)], lw=3)
    elif who == "kupe":
        d.ell(-rx - 6, 18, 34, 44, fill=WHITE, lw=6); d.ell(rx + 6, 18, 34, 44, fill=WHITE, lw=6)
        d.ell(0, 0, rx, ry, fill=WHITE)
        # beanie with pompon
        d.ell(0, -ry * 0.98 - 34, 30, 26, fill=G1, lw=6)
        d.shape([(-rx + 8, -50), (-rx * 0.8, -ry * 0.85), (-50, -ry - 8), (50, -ry - 8), (rx * 0.8, -ry * 0.85), (rx - 8, -50)], fill=G4)
        d.rect(-rx + 2, -66, 2 * rx - 4, 32, fill=G3, lw=6)
        for k in range(-5, 6):
            d.line([(k * 22, -62), (k * 22, -38)], lw=3, color=BLACK)
        # mismatched eyes
        eyes(d, -46 + fx, 8, "n" if ek == "n" else ek, r=28, look=(lx, ly), blink=bl)
        eyes(d, 40 + fx, 14, "n" if ek == "n" else ek, r=14, look=(lx, ly), blink=bl)
        # unibrow
        d.line([(-80 + fx, -22 - brow * 8), (-40 + fx, -30 - brow * 8), (0 + fx, -20 - brow * 4), (40 + fx, -26 - brow * 8), (66 + fx, -18 - brow * 8)], lw=9)
        d.ell(fx - 2, 50, 18, 13, fill=WHITE, lw=5)
        if mk in ("auto", "talk") and mo > 0.12:
            mouth(d, fx, 82, mk, mo, w=60)
        else:
            d.line([(fx - 40, 82), (fx + 40, 84)], lw=6)
        # buck teeth
        d.rect(fx - 18, 84, 16, 18, fill=WHITE, lw=4); d.rect(fx + 2, 84, 16, 20, fill=WHITE, lw=4)
        d.dots([(fx - 70, 60), (fx + 76, 70), (fx + 66, 52)], r=4)
    elif who == "lenya":
        d.ell(0, 0, rx, ry, fill=WHITE)
        # newsboy cap with segments
        d.ell(0, -30, rx + 14, ry * 0.75, fill=BLACK, a0=math.pi, a1=2 * math.pi)
        for a in (-0.6, -0.2, 0.2, 0.6):
            d.line([(0, -ry * 0.78 - 30 + 10), (math.sin(a) * rx, -30)], color=G3, lw=3)
        d.ell(0, -ry * 0.78 - 26, 9, 7, fill=G3, lw=3)
        d.line([(-rx - 14, -30), (rx + 14, -30)], lw=8)
        eyes(d, -30 + fx, 14, ek if ek != "n" else "n", r=15, look=(lx, ly), blink=bl)
        eyes(d, 30 + fx, 14, ek if ek != "n" else "n", r=15, look=(lx, ly), blink=bl)
        d.line([(fx + 2, 30), (fx + 10, 50), (fx - 2, 54)], lw=5)
        mouth(d, fx, 72, mk, mo, w=34)
        # scar
        for k in (-1, 1):
            d.line([(fx - 70 + k * 6, 30), (fx - 64 + k * 6, 66)], lw=4)
            d.line([(fx - 82, 42 + k * 9), (fx - 52, 42 + k * 9)], lw=4)
    elif who == "podel":
        d.ell(0, 0, rx, ry, fill=WHITE)
        d.shape([(-rx + 2, -30), (-rx * 0.8, -ry * 0.75), (0, -ry - 4), (rx * 0.8, -ry * 0.75), (rx - 2, -30), (0, -ry * 0.6)], fill=BLACK)
        for sgn in (-1, 1):
            d.ell(sgn * 32 + fx, 4, 24, 24, fill=WHITE, lw=6)
            d.ell(sgn * 32 + fx + lx * 8, 4 + ly * 6, 6, 6, fill=BLACK, lw=0)
            if bl:
                d.line([(sgn * 32 + fx - 18, 4), (sgn * 32 + fx + 18, 4)], lw=5)
        d.line([(-8 + fx, 4), (8 + fx, 4)], lw=5)
        d.line([(fx, 30), (fx + 8, 46)], lw=5)
        mouth(d, fx, 66, mk, mo, w=30)
    elif who == "oper":
        # bun
        d.ell(0, -ry - 20, 38, 32, fill=BLACK)
        d.ell(0, 0, rx, ry, fill=WHITE)
        d.shape([(-rx - 4, 20), (-rx + 2, -ry * 0.7), (0, -ry - 6), (rx - 2, -ry * 0.7), (rx + 4, 20), (rx - 14, -30), (0, -50), (-rx + 14, -30)], fill=BLACK)
        for sgn in (-1, 1):
            d.rrect(sgn * 34 + fx - 26, -6, 52, 38, 10, fill=WHITE, lw=5)
            if bl:
                d.line([(sgn * 34 + fx - 12, 13), (sgn * 34 + fx + 12, 13)], lw=5)
            else:
                d.ell(sgn * 34 + fx + lx * 8, 13, 6, 7, fill=BLACK, lw=0)
            d.line([(sgn * 34 + fx - 16, -20 - brow * 6), (sgn * 34 + fx + 16, -24 - brow * 6)], lw=5)
        d.line([(fx - 8, 6), (fx + 8, 6)], lw=5)
        mouth(d, fx, 66, mk, mo, w=30)
        # headset
        d.ell(rx - 2, 14, 16, 22, fill=G4, lw=5)
        d.line([(rx - 4, 30), (rx - 30, 70), (fx + 26, 74)], lw=5)
        d.ell(fx + 26, 74, 7, 6, fill=BLACK, lw=0)
    elif who == "hool":
        d.ell(-rx + 2, 10, 14, 20, fill=WHITE, lw=6); d.ell(rx - 2, 10, 14, 20, fill=WHITE, lw=6)
        d.ell(0, 0, rx, ry, fill=WHITE)
        d.dots([(xx * 14, -ry + 22 + abs(xx) * 4) for xx in range(-5, 6)] + [(xx * 14 + 7, -ry + 40 + abs(xx) * 4) for xx in range(-5, 5)], r=3)
        eyes(d, -30 + fx, 10, "angry", r=15, look=(lx, ly), blink=bl)
        eyes(d, 30 + fx, 10, "angry", r=15, look=(lx, ly), blink=bl)
        d.line([(fx, 24), (fx + 8, 44), (fx - 2, 48)], lw=5)
        mouth(d, fx, 68, mk, mo, w=36)
        d.line([(fx + 40, -40), (fx + 64, -10)], lw=4)
    elif who == "builder":
        d.ell(0, 0, rx, ry, fill=WHITE)
        d.shape([(-rx - 22, -14), (rx + 22, -14), (rx + 16, 2), (-rx - 16, 2)], fill=G2)
        d.ell(0, -18, rx - 4, ry * 0.9, fill=G2, a0=math.pi, a1=2 * math.pi)
        eyes(d, -28 + fx, 24, "dot", look=(lx, ly), blink=bl)
        eyes(d, 28 + fx, 24, "dot", look=(lx, ly), blink=bl)
        d.shape([(fx - 46, 46), (fx + 46, 46), (fx + 30, 62), (fx - 30, 62)], fill=BLACK, lw=3)  # mustache
        mouth(d, fx, 74, mk, mo, w=26)
