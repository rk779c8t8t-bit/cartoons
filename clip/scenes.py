"""Scene timeline. All times are SONG times (seconds in the original mp3)."""
import os
import math
import numpy as np
from chars import *
from props import *

_HERE = os.path.dirname(os.path.abspath(__file__))
VENV = np.load(os.path.join(_HERE, "venv.npy")) if os.path.exists(os.path.join(_HERE, "venv.npy")) else np.zeros(5000)


def V(T):
    """vocal envelope, sampled at 15 fps (mouth shapes on twos)."""
    tq = math.floor(T * 15) / 15
    f = int(round((tq - CLIP_START) * FPS))
    return float(VENV[f]) if 0 <= f < len(VENV) else 0.0


OPER = [(69.35, 71.75), (74.25, 74.98), (76.7, 92.0)]


def oper_on(T):
    return any(a <= T < b for a, b in OPER)


def nag_mo(T):
    return 0.0 if oper_on(T) else V(T)


def oper_mo(T):
    return V(T) if oper_on(T) else 0.0


def bb(T, amp=8.0, off=0.0, div=2):
    return -amp * beat_bump(T + off, div, 7)


def cam(d, z=1.0, cx=540, cy=960, rot=0.0):
    c = d.c
    c.translate(W / 2, H / 2)
    c.scale(z, z)
    if rot:
        c.rotate(rot)
    c.translate(-cx, -cy)


def fill_bg(d, pat, ext=2400):
    c = d.c
    c.save()
    if isinstance(pat, cairo.Pattern):
        c.set_source(pat)
    else:
        c.set_source_rgb(*pat)
    c.rectangle(-ext, -ext, W + 2 * ext, H + 2 * ext)
    c.fill()
    c.restore()


def label(d, T, t0, text, x, y, px=9, rot=-0.04, t1=None, color=BLACK, boxcol=WHITE):
    if T < t0 or (t1 is not None and T > t1):
        return
    ptext(d, text, x, y, px=px, rot=rot + 0.02 * math.sin(T * 7), scale=pop(T, t0, 0.22), color=color, boxcol=boxcol)


# ======================================================================== ROOM
SEAT_Y = 1265
RS = 0.58
RX = {"kupe": 170, "nagano": 410, "zhora": 670, "bankok": 910}


def seat_feet(who, s=RS):
    return SEAT_Y + 0.62 * SPECS[who]["leg"] * s


def head_y(who, s=RS, sit=True):
    sp = SPECS[who]
    hip = SEAT_Y if sit else 0
    return hip - s * (sp["th"] + sp["neck"] + sp["hry"] - 18)


def carpet(d, x, y, w, h):
    d.rect(x, y, w, h, fill=G3, lw=8)
    d.rect(x + 18, y + 18, w - 36, h - 36, fill=hatch_pattern(G2, G3, 14, 3, -1), lw=6)
    cx, cy = x + w / 2, y + h / 2
    for k, col in ((0.46, G4), (0.34, G2), (0.22, G4), (0.1, WHITE)):
        d.shape([(cx, cy - h * k), (cx + w * k * 0.75, cy), (cx, cy + h * k), (cx - w * k * 0.75, cy)], fill=col, lw=7)
    for i in range(4):
        d.ell(x + 60, y + 90 + i * (h - 180) / 3, 22, 22, fill=G1, lw=5)
        d.ell(x + w - 60, y + 90 + i * (h - 180) / 3, 22, 22, fill=G1, lw=5)


def poster_rock(d, x, y, s=1.0, flash=0.0):
    d.push(x, y, s, -0.04)
    d.rect(-95, -140, 190, 280, fill=BLACK if flash > 0.5 else WHITE, lw=7)
    col = WHITE if flash > 0.5 else BLACK
    d.shape([(10, -110), (-50, 10), (-5, 10), (-30, 110), (55, -25), (5, -25), (35, -110)], fill=col if flash < 0.5 else WHITE, lw=5)
    ptext(d, "РОК", 0, -75 + 190, px=4, box=False, color=col, size=9)
    d.pop()


def poster_champ(d, x, y, s=1.0, hole=0.0, T=0.0):
    d.push(x, y, s, 0.05)
    d.rect(-95, -140, 190, 280, fill=WHITE, lw=7)
    # crown
    d.shape([(-50, -100), (-30, -60), (0, -110), (30, -60), (50, -100), (45, -40), (-45, -40)], fill=G2, lw=5)
    # head & mustache
    d.ell(0, 10, 50, 56, fill=WHITE, lw=6)
    d.shape([(-40, 25), (40, 25), (30, 42), (0, 36), (-30, 42)], fill=BLACK, lw=3)
    d.dots([(-18, 0), (18, 0)], r=5)
    d.line([(-30, -38), (0, -50), (30, -38)], lw=6)
    ptext(d, "ЧЕМПИОН", 0, 110, px=2.8, box=False, size=9)
    if hole > 0:
        r = 26 * hole
        pts = [(math.cos(a) * r * (1 + 0.35 * (i % 2)), math.sin(a) * r * (1 + 0.35 * (i % 2))) for i, a in enumerate(np.linspace(0, 2 * math.pi, 14, endpoint=False))]
        d.push(14, 8)
        d.shape(pts, fill=G4, lw=5)
        d.pop()
        if hole >= 1:
            d.push(14, 8, 1, -0.6)
            d.line([(0, 0), (-60, 0)], lw=6)
            d.shape([(-60, 0), (-90, -14), (-80, 0), (-90, 14)], fill=G1, lw=4)
            d.pop()
    d.pop()


def room_bg(d, T, posters=True, rock_flash=0.0, champ_hole=0.0, lampx=960):
    fill_bg(d, diamond_pattern())
    carpet(d, 240, 380, 600, 500)
    if posters:
        poster_rock(d, 115, 640, 1.0, rock_flash)
        poster_champ(d, 970, 620, 1.0, champ_hole, T)
    lamp(d, lampx, -60, T, 1.0, 330)
    # floor
    d.c.save()
    d.c.set_source(hatch_pattern(G2, G3, 26, 4, 1))
    d.c.rectangle(-2400, 1330, W + 4800, 3000)
    d.c.fill()
    d.c.restore()
    d.line([(-400, 1330), (1500, 1330)], lw=8)


def sofa_back(d):
    d.rrect(-10, 960, 1100, 320, 40, fill=WHITE, lw=9)
    d.line([(540, 975), (540, 1265)], lw=5, color=G3)
    d.rrect(-60, 1030, 80, 330, 30, fill=G1, lw=8)
    d.rrect(1060, 1030, 80, 330, 30, fill=G1, lw=8)


def sofa_front(d):
    d.rect(10, 1270, 1060, 70, fill=G1, lw=8)
    d.c.save()
    d.c.set_source(hatch_pattern(G1, G2, 20, 3))
    d.c.rectangle(14, 1300, 1052, 36)
    d.c.fill()
    d.c.restore()


def table_boombox(d, T, disc=0.0, y=1600):
    d.rect(250, y, 580, 34, fill=G3, lw=8)
    d.line([(290, y + 34), (280, y + 250)], lw=12); d.line([(790, y + 34), (800, y + 250)], lw=12)
    boombox(d, 540, y, 0.85, T, disc)
    # notes
    for i in range(3):
        u = ((T * 0.5) + i / 3) % 1
        note(d, 540 + (i - 1) * 180 + math.sin(u * 8 + i) * 40, y - 280 - u * 360, 0.9 * (1 - u * 0.3))


def default_pose(who, T, **over):
    p = dict(sit=True, T=T, bob=bb(T, 7, {"kupe": 0, "nagano": 0.05, "zhora": 0.1, "bankok": 0.0}[who]))
    if who == "nagano":
        p.update(mouth="talk", mo=nag_mo(T))
    elif who == "bankok":
        p.update(mouth="flat", smoke=False)
    elif who == "zhora":
        p.update(mouth="smile")
    elif who == "kupe":
        p.update(mouth="flat")
    p.update(over)
    return p


def room(d, T, poses=None, show=("kupe", "nagano", "zhora", "bankok"), boom=True, disc=0.0, front=None, behind=None, bgkw=None):
    poses = poses or {}
    room_bg(d, T, **(bgkw or {}))
    sofa_back(d)
    if behind:
        behind(d)
    hands = {}
    for who in show:
        p = default_pose(who, T, **poses.get(who, {}))
        x = RX[who] + p.pop("dx", 0)
        flip = p.pop("flip", False)
        s = p.pop("s", RS)
        hands[who] = char(d, who, x, seat_feet(who, s), s, flip, **p)
    sofa_front(d)
    if boom:
        table_boombox(d, T, disc)
    if front:
        front(d)
    return hands


# ------------------------------------------------------------- scene 1 / 2
def sc_intro(d, T):
    """30.70 - 51.44: friends, CD, posters, mood, smoking, magazines"""
    c = d.c
    poses = {k: {} for k in RX}
    disc = 0.0
    # camera
    if T < 33.45:
        z = kf(T, [(30.70, 1.7), (32.5, 1.22)])
        cz = (z, 540, kf(T, [(30.70, 1150), (32.5, 1110)]), 0)
    elif T < 36.55:
        names = [(33.45, "nagano"), (34.05, "bankok"), (34.6, "zhora"), (35.05, "kupe")]
        who = [n for t, n in names if T >= t][-1]
        t0 = [t for t, n in names if n == who][0]
        z = 2.3 + 0.25 * prog(T, t0, 0.6)
        cz = (z, RX[who], head_y(who) + 60, 0.03 * math.sin(T * 3))
    elif T < 41.2:
        z = kf(T, [(36.55, 1.22), (39.6, 1.3), (40.0, 1.5)])
        cz = (z, 540, kf(T, [(36.55, 1110), (39.6, 1130), (40.0, 1300)]), 0)
    elif T < 42.5:
        cz = (1.55, kf(T, [(41.2, 260), (42.5, 300)]), 900, -0.02)
    elif T < 43.85:
        cz = (1.55, kf(T, [(42.5, 760), (42.7, 800)]), 880, 0.02)
    elif T < 48.55:
        cz = (kf(T, [(43.85, 1.3), (48.5, 1.2)]), 540, 1080, 0)
    else:
        cz = (kf(T, [(48.55, 1.25), (51.44, 1.5)]), kf(T, [(48.55, 540), (51.44, 470)]), kf(T, [(48.55, 1100), (51.44, 1080)]), 0)

    # ---- poses
    if 36.55 <= T < 39.7:
        poses["bankok"] = dict(eyes="half", look=(-0.6, 0.3))
        poses["zhora"] = dict(look=(-0.4, 0.6), mouth="smile")
        if 37.3 <= T < 39.0:
            poses["kupe"] = dict(aR=(0.9, -1.0), lean=0.15, look=(1, 1))
            disc = kf(T, [(37.5, 0.0), (37.8, 1.0), (38.4, 1.0), (38.7, 0.0)])
        if T > 38.5:
            poses["bankok"].update(mouth="frown", brow=-0.5)
            poses["kupe"].update(mouth="frown")
    if 33.45 <= T < 36.55:
        poses["nagano"].update(brow=0.6)
        poses["bankok"].update(smoke=True, eyes="half")
        poses["zhora"].update(mouth="grin", eyes="happy")
        if T > 35.4:
            poses["kupe"] = dict(aR=(0.5, -2.6), mouth="grin", look=(0.6, -0.5), hr=0.1 * math.sin(T * 12))
    rock = 0.0
    hole = 0.0
    if 41.2 <= T < 42.5:  # AC/DC
        rock = 1.0 if int((T - BEAT0) / HALF) % 2 == 0 else 0.0
        for w in ("kupe", "nagano"):
            poses[w].update(hr=0.25 * math.sin((T - BEAT0) / HALF * math.pi), hdy=8 * math.sin((T - BEAT0) / HALF * math.pi * 2))
        poses["kupe"].update(aR=(2.6, 0.4), aL=(2.6, 0.4), mouth="grin")
        poses["nagano"].update(aR=(2.4, 0.5))
    if T >= 42.9:
        hole = clamp((T - 42.9) / 0.15) if T < 43.05 else 1.0
    if 42.5 <= T < 43.85:
        poses["bankok"].update(aR=kf(T, [(42.5, (0.2, 0.1)), (42.8, (2.4, 1.2)), (42.92, (1.6, -0.2))]), eyes="half", smoke=True)
        poses["zhora"].update(look=(1, -0.6), mouth="o")
    if 43.85 <= T < 45.15:  # we are the champions
        poses["zhora"].update(aL=(2.7, 0.2), aR=(2.7, 0.2), eyes="happy", mouth="grin", bob=bb(T, 16))
        poses["nagano"].update(look=(1, 0), brow=0.5)
        poses["kupe"].update(look=(1, -0.3), mouth="o")
        poses["bankok"].update(look=(-1, -0.2), eyes="half")
    if 45.15 <= T < 46.25:  # radio gaga clap overhead
        clap = beat_phase(T, 2) < 0.35
        for w in ("kupe", "zhora", "nagano"):
            a = (2.75, 0.55 if clap else 0.15)
            poses[w].update(aL=a, aR=a, bob=bb(T, 12))
        poses["kupe"].update(mouth="grin")
        poses["bankok"].update(eyes="half", look=(-1, 0))
    if 46.25 <= T < 48.55:  # shnyaga / mood
        for w in RX:
            poses[w].update(lean=0.05 * (1 if w in ("kupe", "zhora") else -1), eyes="half" if w != "zhora" else "n", hdy=10, bob=0)
        poses["bankok"].update(mouth="o", mo=0.9, aL=(0.4, -2.6)) if T < 47.2 else poses["bankok"].update(mouth="frown")
        poses["kupe"].update(mouth="frown")
        poses["zhora"].update(mouth="flat")
    if T >= 48.55:  # smoking & magazines
        poses["bankok"].update(smoke=True, eyes="half", mouth="flat")
        poses["kupe"].update(aR=(0.6, -2.4), mouth="smirk", eyes="half")
        page = (T - 49.9) / (HALF * 2) % 1 if T > 49.9 else 0
        poses["nagano"].update(aL=(0.35, -1.95), aR=(0.35, -1.95), look=(0, 1),
                               holdR=lambda d, pg=page: magazine(d, -50, -60, 0.9, pg))
        poses["zhora"].update(look=(-1, 0.5))

    c.save()
    cam(d, *cz)
    hands = room(d, T, poses, disc=disc, bgkw=dict(rock_flash=rock, champ_hole=hole))
    # smoke
    if T >= 48.55 or (33.45 <= T < 36.55) or (42.5 <= T < 43.85):
        smoke(d, RX["bankok"] + 70, head_y("bankok") - 10, T, 0, 4, 0.8)
    if T >= 48.55:
        smoke(d, RX["kupe"] + 60, head_y("kupe") + 40, T, 0.3, 3, 0.7)
    if 39.68 <= T < 41.2:  # uncle's retro CDs
        s = pop(T, 39.68)
        d.push(540, 1350, s, -0.1)
        d.rect(-170, -150, 340, 300, fill=WHITE, lw=8)
        d.ell(0, -20, 100, 100, fill=G2, lw=6); d.ell(0, -20, 24, 24, fill=WHITE, lw=5)
        ptext(d, "РЕТРО\nДЯДИ ВИТИ", 0, 100, px=3.6, box=False, size=9)
        d.pop()
    if 41.2 <= T < 42.5:
        for i in range(5):
            a = i * 1.3 + T * 4
            d.line([(115 + math.cos(a) * 160, 640 + math.sin(a) * 200), (115 + math.cos(a) * 230, 640 + math.sin(a) * 270)], lw=7)
    if 43.85 <= T < 45.15:  # confetti + crown
        s = pop(T, 43.95)
        hy = head_y("zhora") - 150
        d.push(RX["zhora"], hy + bb(T, 9), s * 0.7)
        d.shape([(-80, 0), (-60, -80), (-25, -20), (0, -100), (25, -20), (60, -80), (80, 0)], fill=G1, lw=7)
        d.pop()
        for i in range(30):
            u = (T - 43.85) * 0.9 + hsh(i, 3)
            x = hsh(i, 1) * 1080
            y = (u % 1) * 1500 + 300
            d.rect(x + math.sin(T * 5 + i) * 30, y, 22, 12, fill=[G1, G3, WHITE][i % 3], lw=3)
    if 46.85 <= T < 48.55:  # mood below the fairway: water
        lvl = kf(T, [(46.85, 2100), (47.7, 900)], ease_out)
        pts = [(-400 + i * 40, lvl + 18 * math.sin(i * 0.7 + T * 5)) for i in range(50)]
        d.c.save()
        d.path(pts + [(1600, 3000), (-400, 3000)], closed=True, sub=False)
        d.c.set_source_rgba(*G4, 0.55)
        d.c.fill()
        d.c.restore()
        d.line(pts, lw=7)
        # little boat
        bx = kf(T, [(46.85, -100), (48.55, 1150)], lambda u: u)
        d.push(bx, lvl - 10 + 10 * math.sin(T * 5), 1, 0.1 * math.sin(T * 4))
        d.shape([(-70, 0), (70, 0), (50, 34), (-50, 34)], fill=WHITE, lw=6)
        d.line([(0, 0), (0, -100)], lw=5)
        d.shape([(4, -96), (60, -30), (4, -30)], fill=G1, lw=5)
        d.pop()
        for i in range(6):
            u = (T * 0.8 + i / 6) % 1
            d.ell(150 + i * 160, lvl + 400 - u * 380, 10 + i % 3 * 4, 10 + i % 3 * 4, fill=None, lw=4)
    c.restore()

    # ---- overlays
    if 31.6 <= T < 33.45:
        label(d, T, 32.56, "ЧЕТЫРЕ ДРУГА", 540, 300, px=11)
    names = {"nagano": (33.45, 34.05, "НАГАНО"), "bankok": (34.05, 34.6, "БАНКОК"), "zhora": (34.6, 35.05, "ЖОРА"), "kupe": (35.05, 36.55, "КУПЕ-УБЛЮДОК")}
    for k, (a, b, t) in names.items():
        if a <= T < b:
            label(d, T, a, t, 540, 1600, px=13 if len(t) < 8 else 9, rot=0.05 * (1 if k in ("bankok", "kupe") else -1))
    if 37.24 <= T < 39.6:
        label(d, T, 37.24, "CD", 860, 420, px=12, rot=0.12)
    if 41.2 <= T < 42.5:
        label(d, T, 41.28, "ДЖЖЖ!", 640, 420, px=12, rot=0.1)
    if 42.9 <= T < 43.85:
        label(d, T, 42.96, "ДЫРК!", 420, 430, px=12, rot=-0.12)
    if 45.15 <= T < 46.25:
        label(d, T, 45.2, "ХЛОП-ХЛОП", 540, 330, px=10, rot=0.05 * math.sin(T * 20))
    if 46.25 <= T < 46.9:
        label(d, T, 46.28, "ШНЯГА...", 540, 330, px=11)
    if 46.85 <= T < 48.55:
        label(d, T, 46.9, "НАСТРОЕНИЕ", 540, 280, px=9)
        if T > 47.3:
            d.push(540, 420 + 40 * math.sin(T * 6), pop(T, 47.3))
            d.shape([(-50, -60), (50, -60), (50, 10), (90, 10), (0, 90), (-90, 10), (-50, 10)], fill=WHITE, lw=8)
            d.pop()


# ------------------------------------------------------------- ad
def ad_page(d, T):
    fill_bg(d, G4)
    stretch = 1.0
    if T >= 59.72:
        stretch = 1 + 0.45 * ease_out(prog(T, 59.72, 0.4)) + 0.08 * math.sin(T * 18) * (T < 61.0)
    c = d.c
    c.save()
    c.translate(540, 960)
    c.rotate(-0.03 + 0.01 * math.sin(T * 1.5))
    c.scale(stretch, 1)
    c.translate(-540, -960)
    d.rect(40, 90, 1000, 1740, fill=WHITE, lw=10)
    d.rect(40, 90, 1000, 150, fill=BLACK, lw=10)
    if T >= 53.76:
        ptext(d, "ФИРМА", 540, 165, px=10, box=False, color=WHITE, scale=pop(T, 53.76))
    # sunburst behind logo
    c.save()
    c.rectangle(60, 250, 960, 600)
    c.clip()
    sunburst(d, 540, 560, T, 18, 900, G1, WHITE, 0.6)
    c.restore()
    d.rect(60, 250, 960, 600, fill=None, lw=6)
    if T >= 54.1:
        s = pop(T, 54.1, 0.3)
        albatross_logo(d, 540, 470, 1.5 * s, flap=math.sin(T * 10))
        if T >= 54.3:
            btext(d, "АЛЬБАТРОС", 540, 680, size=150 * pop(T, 54.3), font="Inter", outline=(WHITE, 14))
    # mascot bird
    if T >= 54.6:
        s = pop(T, 54.6)
        d.push(890, 820, 0.7 * s, 0.1 * math.sin(T * 6))
        d.ell(0, 0, 90, 110, fill=WHITE, lw=8)
        d.shape([(40, -30), (190, -10), (40, 10)], fill=G2, lw=7)
        d.ell(-10, -50, 22, 26, fill=WHITE, lw=6); d.ell(-4, -48, 9, 10, fill=BLACK, lw=0)
        d.shape([(-20, 60), (20, 60), (10, 120), (0, 130), (-10, 120)], fill=BLACK, lw=4)  # tie
        d.line([(-80, 30), (-150, -40)], lw=12)
        d.ell(-155, -50, 24, 22, fill=WHITE, lw=6)
        d.line([(-155, -72), (-155, -110)], lw=10)
        d.pop()
    if T >= 55.08:
        ptext(d, "ЛЮБОЕ СТРАХОВАНИЕ", 540, 935, px=7, rot=-0.05, scale=pop(T, 55.08), boxcol=G1)
    icons = [(56.6, "НЕДВИЖИМОСТЬ", house_icon, 300, 1180), (57.6, "АВТО", None, 780, 1180), (58.2, "КАТАСТРОФЫ", None, 300, 1490), (59.08, "ЗДОРОВЬЕ", None, 780, 1490)]
    for t0, name, fn, x, y in icons:
        if T < t0:
            continue
        s = pop(T, t0)
        d.push(x, y, s)
        d.rrect(-200, -140, 400, 280, 30, fill=G1, lw=7)
        if name == "НЕДВИЖИМОСТЬ":
            house_icon(d, 0, -10, 0.8)
        elif name == "АВТО":
            car(d, 0, 50, 0.55, wheel=T * 6)
        elif name == "КАТАСТРОФЫ":
            meteor(d, 40 - 50 * clamp(T - t0), -10 + 30 * clamp(T - t0), 0.7, T)
        else:
            cross_icon(d, 0, -10, 0.7 + 0.08 * beat_bump(T))
        ptext(d, name, 0, 110, px=4, box=False, size=9)
        d.pop()
    ptext(d, "ЗВОНИ: 223-45-62", 540, 1740, px=6, box=False)
    if T >= 55.5:
        d.push(880, 1620, pop(T, 55.5), T * 0.8)
        pts = [(math.cos(a) * (95 if i % 2 == 0 else 70), math.sin(a) * (95 if i % 2 == 0 else 70)) for i, a in enumerate(np.linspace(0, 2 * math.pi, 24, endpoint=False))]
        d.shape(pts, fill=BLACK, lw=6, sub=False)
        ptext(d, "ВЫГОДНО", 0, 0, px=2.6, box=False, color=WHITE, size=9)
        d.pop()
    c.restore()
    if T >= 59.72:
        sx = kf(T, [(59.72, 0.4), (60.2, 1.0), (60.9, 1.35)], ease_out)
        btext(d, "РАСШИРЕННЫЙ", 540, 1640, size=120, sx=sx, outline=(WHITE, 18))
        btext(d, "ПРОФИЛЬ", 540, 1780, size=120, sx=sx * 1.2, outline=(WHITE, 18))


def nagano_closeup_bg(d, T, dark=False):
    fill_bg(d, diamond_pattern() if not dark else diamond_pattern(G3, G4))
    carpet(d, 100, 200, 880, 900)


def sc_ad(d, T):
    """51.44 - 61.40"""
    c = d.c
    if T < 53.7:
        z = kf(T, [(51.44, 1.9), (52.85, 2.05), (53.7, 7.0)], ease_in if T > 52.85 else ease)
        cx = kf(T, [(51.44, 420), (52.85, 410), (53.7, 390)])
        cy = kf(T, [(51.44, 1040), (52.85, 1080), (53.7, 1215)])
        c.save()
        cam(d, z, cx, cy)
        poses = {k: {} for k in RX}
        poses["nagano"] = dict(aL=(0.35, -1.95), aR=(0.35, -1.95), look=(0, 1),
                               glasses="lift" if T >= 51.9 else "dark", brow=0.8 if T >= 51.9 else 0,
                               holdR=lambda d: magazine(d, -50, -60, 0.9, 0))
        poses["bankok"].update(smoke=True, eyes="half")
        room(d, T, poses)
        c.restore()
        if T >= 51.9:
            label(d, T, 51.92, "!", 640, 420, px=16)
    else:
        z = 1.0 + 0.03 * math.sin(T * 2) + 0.05 * beat_bump(T, 2, 10) * (T > 56.5)
        c.save()
        cam(d, z, 540, 960, 0.01 * math.sin(T * 1.3))
        ad_page(d, T)
        c.restore()


# ------------------------------------------------------------- idea & phone
def big_nagano(d, T, x=540, y=2250, s=1.65, **p):
    base = dict(T=T, mouth="talk", mo=nag_mo(T), bob=bb(T, 6))
    base.update(p)
    return char(d, "nagano", x, y, s, False, **base)


def sc_idea(d, T):
    """61.40 - 63.92"""
    c = d.c
    c.save()
    z = kf(T, [(61.4, 1.0), (63.2, 1.08), (63.92, 1.25)])
    cam(d, z, 540, 1000)
    nagano_closeup_bg(d, T)
    jolt = kf(T, [(61.4, -0.25), (61.6, 0.05), (61.75, 0.0)], ease_out)
    big_nagano(d, T, hr=jolt, glasses="dark", brow=1.0 if T < 63.28 else -0.3,
               mouth="talk" if T < 63.28 else "grin", aR=(0.25, 0.1), aL=(0.25, 0.1))
    if T >= 62.2:
        lightbulb(d, 540, 330, 1.1 * pop(T, 62.2, 0.3), 1, T)
    if T >= 63.28:
        # glint on glasses
        s = pop(T, 63.28)
        d.push(420, 960, s, T * 3)
        d.shape([(0, -60), (14, -14), (60, 0), (14, 14), (0, 60), (-14, 14), (-60, 0), (-14, -14)], fill=WHITE, lw=5)
        d.pop()
    c.restore()
    if 62.0 <= T < 63.2:
        label(d, T, 62.08, "ЩЁЛК!", 300, 640, px=12, rot=-0.15)
    if T >= 63.28:
        label(d, T, 63.3, "ВОТ ОНО!", 540, 1700, px=12)


DIGITS = [(66.42, "2"), (66.72, "2"), (66.92, "3"), (67.16, "4"), (67.46, "5"), (67.78, "6"), (68.06, "2")]
KEYPOS = {k: (-95 + (i % 3) * 95, -20 + (i // 3) * 82) for i, k in enumerate("123456789*0#")}


def sc_phone(d, T):
    """63.92 - 68.38"""
    c = d.c
    c.save()
    cam(d, kf(T, [(63.92, 1.0), (68.38, 1.18)]), 540, 980, 0.02 * math.sin(T * 2))
    fill_bg(d, hatch_pattern(G3, G4, 30, 6))
    sunburst_alpha = 0
    shake = 10 + 6 * (T > 66.3)
    px_, py_ = 540 + nz(T * 13, 1) * shake, 960 + nz(T * 11, 2) * shake
    typed = "".join(k for t, k in DIGITS if T >= t)
    pressed = None
    target = KEYPOS["5"]
    for i, (t, k) in enumerate(DIGITS):
        if T >= t - 0.12:
            target = KEYPOS[k]
            if t <= T < t + 0.1:
                pressed = k
    # hover/press depth
    near = any(t - 0.04 <= T < t + 0.1 for t, k in DIGITS)
    S = 1.6
    phone_mobile(d, px_, py_, S, typed, pressed, 0.05)
    # finger/thumb
    tx = px_ + target[0] * S + nz(T * 17, 4) * 14
    ty = py_ + target[1] * S + (0 if near else -40) + nz(T * 19, 5) * 14
    d.limb([(1300, 2400), (tx + 220, ty + 300), (tx + 20, ty + 30)], 120, fill=WHITE, lw=9)
    d.ell(tx + 18, ty + 26, 56, 64, fill=WHITE, lw=8, rot=-0.6)
    d.shape([(tx - 10, ty - 10), (tx + 30, ty - 20), (tx + 40, ty + 10), (tx, ty + 18)], fill=G1, lw=5)  # nail
    # tremble lines
    for k in range(3):
        d.line([(tx + 110 + k * 20, ty - 40 + k * 10), (tx + 140 + k * 20, ty - 70 + k * 10)], lw=5)
    for i in range(2):
        u = (T * 0.9 + i / 2) % 1
        sweat(d, 230 + i * 600, 400 + u * 500, 1.6)
    c.restore()
    if T >= 63.92 and T < 66.3:
        label(d, T, 64.0, "ДРОЖЬ...", 540, 260, px=10, rot=0.05 * math.sin(T * 30))
    if T >= 66.3:
        ptext(d, typed, 540, 1750, px=14, rot=-0.03, scale=1 + 0.15 * beat_bump(T, 1, 10))


def office_bg(d, T, sign=True):
    fill_bg(d, tile_pattern(G1, G2, 120, 3))
    if sign:
        d.rect(-300, 260, 1700, 260, fill=BLACK, lw=8)
        albatross_logo(d, 540, 350, 0.55, WHITE, math.sin(T * 3) * 0.3)
        btext(d, "АЛЬБАТРОС", 540, 455, size=72, color=WHITE)
    # plant
    d.rect(920, 1020, 110, 230, fill=G3, lw=7)
    for i in range(5):
        a = -2.6 + i * 0.4 + 0.08 * math.sin(T * 2 + i)
        d.ell(975 + math.cos(a) * 110, 1010 + math.sin(a) * 120, 34, 70, fill=G2, lw=6, rot=a + math.pi / 2)


def desk(d, T, logo=True, y=1250):
    d.rect(80, y, 920, 40, fill=G3, lw=8)
    d.rect(110, y + 40, 860, 600, fill=WHITE, lw=8)
    if logo:
        albatross_logo(d, 540, y + 250, 0.6)
        btext(d, "АЛЬБАТРОС", 540, y + 380, size=44)


def oper_pose(T, phone=True, **over):
    p = dict(T=T, mouth="talk", mo=oper_mo(T), bob=bb(T, 4))
    if phone:
        p.update(aR=(2.2, 1.6), holdR=lambda d: handset(d))
    p.update(over)
    return p


def sc_office_ring(d, T):
    """68.38 - 71.75"""
    c = d.c
    c.save()
    cam(d, kf(T, [(68.38, 1.15), (71.75, 1.3)]), 540, kf(T, [(68.38, 1100), (71.75, 1060)]))
    office_bg(d, T)
    picked = T >= 69.0
    p = oper_pose(T, phone=picked, look=(1, 0) if not picked else (0, 0))
    if not picked:
        p.update(aR=(0.3, -1.6), mouth="flat")
    char(d, "oper", 540, 1900, 1.6, **p)
    desk(d, T)
    # monitor
    d.rect(140, 1020, 260, 200, fill=G4, lw=8); d.rect(160, 1040, 220, 160, fill=G1, lw=5)
    d.rect(240, 1220, 60, 30, fill=G3, lw=6)
    # desk phone
    ring = (T < 69.0) and int(T * 16) % 2
    d.push(820, 1250, 1, 0.08 if ring else -0.02 if T < 69 else 0)
    d.rrect(-90, -90, 180, 90, 20, fill=G3, lw=7)
    if not picked:
        d.rrect(-110, -130, 220, 50, 22, fill=G4, lw=7)
    d.pop()
    if T < 69.0:
        for k in range(3):
            d.line([(920 + k * 25, 1100 - k * 30), (960 + k * 25, 1070 - k * 30)], lw=6)
    c.restore()
    if T < 69.0:
        label(d, T, 68.42, "ДЗЫНЬ!", 780, 1380, px=12, rot=0.12)
    if T >= 69.44:
        label(d, T, 69.44, "ДОБРЫЙ ДЕНЬ!", 540, 1780, px=9)


def nag_phone_pose(T, **over):
    p = dict(aR=(2.2, 1.6), holdR=lambda d: mobile_small(d), mouth="talk", mo=nag_mo(T))
    p.update(over)
    return p


def sc_nag_call(d, T):
    """71.75 - 74.25, 74.98 - 76.70"""
    c = d.c
    c.save()
    z = 1.9 + 0.12 * prog(T, 71.75 if T < 74.3 else 75.0, 2.5)
    cam(d, z, 430, 1080, 0.02)
    poses = {k: {} for k in RX}
    poses["nagano"] = nag_phone_pose(T, brow=0.7, look=(0.3, -0.3))
    if T >= 75.0:
        poses["nagano"].update(aL=(0.35, -2.1), brow=0.3)
    poses["zhora"] = dict(look=(-1, 0), mouth="smile")
    poses["kupe"] = dict(look=(1, 0), mouth="o")
    room(d, T, poses, boom=False)
    if 72.4 <= T < 74.25:
        s = pop(T, 72.52)
        d.push(560, 900 - (T - 72.5) * 60, s * (1 + 0.15 * beat_bump(T)))
        d.shape([(0, 30), (-40, -5), (-40, -25), (-20, -40), (0, -25), (20, -40), (40, -25), (40, -5)], fill=RED, lw=5)
        d.pop()
    if T >= 75.8:
        d.push(250, 880, pop(T, 75.9) * 0.6)
        cross_icon(d, 0, 0, 1.0)
        d.pop()
    c.restore()
    if T < 74.25:
        label(d, T, 71.8, "АЛЛО, МИЛАЯ?", 540, 330, px=9, rot=0.03)
    else:
        label(d, T, 75.6, "НАСЧЁТ ЗДОРОВЬЯ", 540, 330, px=8, rot=-0.03)


def sc_oper_close(d, T):
    """74.25 - 74.98"""
    c = d.c
    c.save()
    cam(d, 1.9 + 0.2 * prog(T, 74.25, 0.7), 560, 960)
    office_bg(d, T)
    char(d, "oper", 540, 1900, 1.6, **oper_pose(T, brow=1.0, look=(0.6, 0)))
    desk(d, T)
    c.restore()
    label(d, T, 74.3, "КОНКРЕТНЕЙ?", 540, 1650, px=10)


def sc_split(d, T):
    """76.70 - 81.95 split screen operator / nagano"""
    c = d.c
    # top: operator
    c.save()
    c.rectangle(0, 0, W, H / 2)
    c.clip()
    c.translate(0, -480)
    cam(d, 1.25, 560, kf(T, [(76.7, 1060), (81.95, 1000)]))
    office_bg(d, T)
    char(d, "oper", 540, 1900, 1.6, **oper_pose(T, look=(0.2, 0)))
    desk(d, T)
    c.restore()
    # bottom: nagano listening
    c.save()
    c.rectangle(0, H / 2, W, H / 2)
    c.clip()
    c.translate(0, 480)
    cam(d, 1.6, 430, 1120)
    poses = {k: {} for k in RX}
    nod = 0.08 * math.sin((T - BEAT0) / HALF * math.pi)
    poses["nagano"] = nag_phone_pose(T, mouth="smirk", hr=nod, brow=0.4)
    poses["zhora"] = dict(look=(-1, 0))
    room(d, T, poses, boom=False)
    if T >= 79.76:
        ptext(d, "КЛИЕНТ", 430, 870, px=8, rot=-0.2, scale=1 + 2 * (1 - clamp((T - 79.76) * 6)), color=RED, boxcol=WHITE)
    c.restore()
    # divider
    d.shape([(-20, H / 2 - 10), (W + 20, H / 2 - 30), (W + 20, H / 2 + 10), (-20, H / 2 + 30)], fill=BLACK, lw=4)
    # coin drop at "взнос"
    if 78.4 <= T < 79.6:
        u = prog(T, 78.4, 1.0)
        coin(d, 540, lerp(500, 1500, ease_in(u)), 1.6, T * 12)
    if 78.56 <= T < 79.7:
        label(d, T, 78.56, "ВЗНОС", 820, 700, px=9, rot=0.1)
    if T >= 81.0:
        s = pop(T, 81.05)
        d.push(540, H / 2, s * 1.2)
        d.rrect(-330, -110, 660, 220, 30, fill=WHITE, lw=9)
        albatross_logo(d, 0, -30, 0.7, flap=math.sin(T * 12))
        btext(d, "АЛЬБАТРОС", 0, 60, size=60)
        d.pop()


def sc_package(d, T):
    """81.95 - 87.15"""
    c = d.c
    c.save()
    cam(d, kf(T, [(81.95, 1.05), (87.15, 1.15)]), 540, 1000)
    office_bg(d, T)
    char(d, "oper", 540, 1900, 1.6, **oper_pose(T, look=(0.5, 0.3), brow=0.3))
    desk(d, T)
    # package / box on desk
    if T >= 83.08:
        s = pop(T, 83.08)
        d.push(840, 1250, s)
        d.rect(-150, -160, 300, 160, fill=G2, lw=8)
        d.line([(0, -160), (0, 0)], lw=10, color=WHITE)
        lid = kf(T, [(84.35, 0.0), (84.6, 1.0)], back_out)
        d.push(150 * lid, -160 - 140 * lid, 1, 0.7 * lid)
        d.rect(-160, -40, 320, 40, fill=G3, lw=8)
        d.pop()
        d.pop()
        items = [(84.64, "ТРАВМЫ"), (85.24, "БОЛЕЗНИ"), (86.06, "СМЕРТЬ")]
        cur = [it for it in items if T >= it[0]]
        if cur:
            t0, name = cur[-1]
            u = back_out(prog(T, t0, 0.3))
            d.push(840, 1090 - 300 * u, 0.85 * u)
            if name == "ТРАВМЫ":
                car(d, 0, 120, 0.6, crashed=1.0, wheel=0.3)
                boom(d, 120, -80, 0.4, T, "БАЦ")
            elif name == "БОЛЕЗНИ":
                bed(d, 0, 80, 0.75)
                thermometer(d, 120, -80, 0.7, 0.4 + 0.1 * math.sin(T * 8))
            else:
                tombstone(d, 0, 140, 0.9)
            d.pop()
            label(d, T, t0, name, 540, 1560, px=11, rot=0.06)
    c.restore()
    if T >= 81.96:
        label(d, T, 81.96, "20 000 / ГОД", 540, 1760, px=10, rot=-0.05)
    if 83.08 <= T < 84.6:
        label(d, T, 83.1, "ПОЛНЫЙ КОМПЛЕКТ", 540, 1590, px=8)


def sc_gauge(d, T):
    """87.15 - 89.55"""
    c = d.c
    c.save()
    cam(d, 1.0 + 0.05 * prog(T, 87.15, 2.4), 540, 960, 0.01 * math.sin(T * 3))
    fill_bg(d, hatch_pattern(G1, G2, 30, 4))
    v = kf(T, [(87.15, 0.02), (88.3, 0.45), (89.0, 0.95), (89.55, 1.0)]) + 0.03 * math.sin(T * 30) * (T > 88.9)
    gauge(d, 540, 860, 1.6, v)
    ptext(d, "ТЯЖЕСТЬ ТРАВМ", 540, 970, px=7, rot=0)
    ptext(d, "СИНЯК", 230, 1040, px=5, box=False)
    ptext(d, "ВСЁ", 850, 1040, px=6, box=False)
    n = int(1 + v * 6)
    money_stack(d, 300, 1820, 2.0, n)
    # bandaged dummy: more bandages as needle rises
    d.push(790, 1820, 1.0)
    d.limb([(-40, -10), (-40, -200)], 40, fill=WHITE); d.limb([(40, -10), (40, -200)], 40, fill=WHITE)
    d.rrect(-90, -420, 180, 240, 40, fill=WHITE)
    d.ell(0, -520, 90, 95, fill=WHITE)
    nb = int(v * 6)
    for k in range(nb):
        yy = [-540, -480, -380, -300, -150, -60][k]
        d.line([(-95, yy), (95, yy + 14)], lw=9, color=G3)
    d.dots([(-30, -530), (30, -530)], r=7)
    mouth(d, 0, -470, "wavy" if v > 0.5 else "flat", 0, w=40)
    if v > 0.6:
        d.limb([(90, -380), (190, -300), (190, -200)], 40, fill=G1)
    d.pop()
    c.restore()
    label(d, T, 87.2, "ВЫПЛАТА", 540, 260, px=12)


def sc_lyam(d, T):
    """89.55 - 92.35"""
    c = d.c
    c.save()
    z = kf(T, [(89.55, 1.0), (90.9, 1.1), (91.0, 0.95), (92.35, 1.0)])
    cam(d, z, 540, 1000)
    fill_bg(d, G1)
    sunburst(d, 540, 900, T, 20, 2600, G2, G1, 0.7)
    big_nagano(d, T, glasses="$" if T >= 89.9 else "dark", mouth="o" if T >= 89.9 else "flat", mo=0.8,
               brow=1.0, hdy=-20 * (T >= 89.9), aL=(2.4, 0.6) if T >= 91.0 else (0.25, 0.1), aR=(2.4, 0.6) if T >= 91.0 else (0.25, 0.1))
    if T >= 90.85:
        u = prog(T, 90.85, 0.2)
        y = lerp(-400, 1900, ease_in(u))
        money_stack(d, 820, y, 2.2, 9)
        money_stack(d, 250, lerp(-600, 1950, ease_in(prog(T, 90.95, 0.2))), 2.0, 7)
    if T >= 91.0:
        for i in range(14):
            u = (T - 91.0) * 0.7 + hsh(i, 2)
            bill(d, hsh(i, 7) * 1080, (u % 1) * 2200 - 200, 1.2, T * (1 + hsh(i, 3)) * 2)
    c.restore()
    if T >= 91.0:
        ptext(d, "ЛЯМ!", 540, 330, px=26, rot=-0.06 + 0.03 * math.sin(T * 20), scale=pop(T, 91.0, 0.2), color=BLACK)


# ------------------------------------------------------------- scene 4: the plan
def sc_hangup(d, T):
    """92.35 - 97.30"""
    c = d.c
    c.save()
    if T < 94.8:
        cam(d, kf(T, [(92.35, 1.35), (94.8, 1.45)]), 460, 1060)
        poses = {k: {} for k in RX}
        up = T < 92.75
        poses["nagano"] = dict(aR=(2.2, 1.6) if up else kf(T, [(92.75, (2.2, 1.6)), (93.0, (0.25, 0.1))]),
                               holdR=(lambda d: mobile_small(d)) if T < 93.0 else None,
                               look=(0.4, -1), mouth="o", mo=0.3 + 0.5 * V(T), hr=0.1 * math.sin(T * 3))
        poses["kupe"] = dict(look=(1, 0), eyes="angry" if T > 93.4 else "n")
        poses["zhora"] = dict(look=(-1, 0), mouth="smile")
        poses["bankok"] = dict(look=(-1, 0), eyes="half", smoke=True)
        room(d, T, poses, boom=False)
        if T >= 93.2:
            for i in range(3):
                u = ((T - 93.2) * 0.8 + i / 3) % 1
                note(d, 470 + math.sin(u * 7 + i) * 50 + u * 120, 950 - u * 300, 0.9)
        c.restore()
        label(d, T, 93.36, "КАК НИ В ЧЁМ НЕ БЫВАЛО", 540, 1700, px=4.6)
    else:
        cam(d, kf(T, [(94.8, 1.0), (97.3, 1.12)]), 540, 1000)
        nagano_closeup_bg(d, T)
        tap = T < 96.1
        if tap:
            aR = (2.0, 2.0 + 0.15 * math.sin((T - BEAT0) / HALF * math.pi * 2))
        else:
            aR = (-1.0, 4.1)
        big_nagano(d, T, aR=aR, brow=0.5, mouth="talk" if tap else "flat", mo=nag_mo(T) if tap else 0,
                   arms_front=not tap, holdR=None if tap else (lambda d: d.limb([(0, 0), (0, -60)], 14, fill=WHITE)))
        if T >= 95.4 and tap:
            for i, (gx, gy, gr) in enumerate(((330, 300, 70), (470, 230, 50), (590, 320, 60))):
                d.push(gx, gy, pop(T, 95.4 + i * 0.1), T * (2 if i % 2 else -2))
                pts = []
                for k in range(16):
                    a = k / 16 * 2 * math.pi
                    r = gr * (1.25 if k % 2 == 0 else 1.0)
                    pts.append((math.cos(a) * r, math.sin(a) * r))
                d.shape(pts, fill=G2, lw=6, sub=False)
                d.ell(0, 0, gr * 0.35, gr * 0.35, fill=WHITE, lw=5)
                d.pop()
        c.restore()
        if tap:
            label(d, T, 95.44, "УМНЫЙ", 800, 560, px=11, rot=0.1)
        else:
            label(d, T, 96.1, "ТСС!", 540, 330, px=20, rot=-0.05)
            label(d, T, 96.5, "ШИФР", 540, 1700, px=12)


# standing group positions
GS = 0.8
GY = 1830


def standing_room_bg(d, T):
    fill_bg(d, diamond_pattern())
    carpet(d, 240, 300, 600, 500)
    lamp(d, 900, -60, T, 1.0, 300)
    d.c.save()
    d.c.set_source(hatch_pattern(G2, G3, 26, 4, 1))
    d.c.rectangle(-2400, 1300, W + 4800, 3000)
    d.c.fill()
    d.c.restore()
    d.line([(-400, 1300), (1500, 1300)], lw=8)


def group(d, T, poses, xs=None):
    xs = xs or {"nagano": 190, "kupe": 500, "zhora": 740, "bankok": 960}
    hands = {}
    order = sorted(xs.keys(), key=lambda k: {"bankok": 0, "zhora": 1, "kupe": 2, "nagano": 3}[k])
    for who in order:
        p = dict(T=T, bob=bb(T, 6, hsh(len(who)) * 0.2))
        if who == "nagano":
            p.update(mouth="talk", mo=nag_mo(T))
        elif who == "zhora":
            p.update(mouth="smile")
        p.update(poses.get(who, {}))
        x = xs[who] + p.pop("dx", 0)
        y = GY + p.pop("dy", 0)
        s = p.pop("s", GS)
        flip = p.pop("flip", False)
        hands[who] = char(d, who, x, y, s, flip, **p)
    return hands


def sc_plan(d, T):
    """97.30 - 110.00"""
    c = d.c
    c.save()
    if T < 99.8:
        z = kf(T, [(97.3, 1.25), (99.8, 1.05)])
    elif T < 104.9:
        z = kf(T, [(99.8, 1.0), (104.9, 1.0)])
    else:
        z = 1.0 + 0.04 * beat_bump(T, 2, 9)
    cam(d, z, 540, 1000 + (80 if T < 99.8 else 0), 0.015 * math.sin(T * 1.7))
    standing_room_bg(d, T)
    poses = {}
    gest = (T - BEAT0) / HALF
    poses["nagano"] = dict(aR=(1.3 + 0.35 * math.sin(gest * math.pi / 2), -0.5), aL=(0.6, -1.4), look=(1, 0))
    walk_in = kf(T, [(97.3, 1.0), (98.3, 0.0)])
    xs = {"nagano": 190, "kupe": 500 + 600 * walk_in, "zhora": 740 + 600 * walk_in, "bankok": 960 + 600 * walk_in}
    for w in ("kupe", "zhora", "bankok"):
        poses[w] = dict(look=(-1, 0), flip=False)
        if walk_in > 0:
            poses[w].update(walk=T * 2.2)
    poses["bankok"].update(smoke=True, eyes="half")
    in_cloud = 99.8 <= T < 104.96
    if in_cloud:
        for w in ("kupe", "zhora", "bankok"):
            poses[w].update(look=(-0.4, -1), mouth="o" if w != "bankok" else "flat")
        poses["nagano"].update(aR=(2.6, 0.3), look=(0.5, -1))
    if 104.96 <= T < 107.64:
        catch = T >= 106.3
        poses["nagano"].update(aL=(1.2, -1.2) if catch else (0.6, -1.4), aR=(1.2, -1.2) if catch else (2.6, 0.3), look=(0, -1))
        for w in ("kupe", "zhora", "bankok"):
            poses[w].update(eyes="wide" if T > 106.6 else "n", mouth="o", look=(-0.6, -0.5))
        if T > 106.64:
            poses["kupe"].update(dy=-80 * abs(math.sin((T - 106.64) * 8)), aL=(2.7, 0.2), aR=(2.7, 0.2))
            poses["zhora"].update(aL=(2.5, 0.3), aR=(2.5, 0.3), eyes="happy", mouth="grin")
    if T >= 107.64:  # polemics
        ph = (T - BEAT0) / HALF
        for i, w in enumerate(("nagano", "kupe", "zhora", "bankok")):
            q = math.sin(ph * math.pi / 2 + i)
            poses.setdefault(w, {}).update(aL=(1.0 + 0.8 * q, -0.4), aR=(1.4 - 0.8 * q, 0.6), lean=0.06 * q,
                                           mouth="talk", mo=0.3 + 0.6 * abs(math.sin(ph * 1.7 + i)), look=(1 if w == "nagano" else -1, 0))
        poses["bankok"].update(eyes="angry", smoke=False)
        poses["kupe"].update(eyes="angry")
    hands = group(d, T, poses, xs)
    if in_cloud:
        s = pop(T, 99.84, 0.3)
        d.push(560, 520, s)
        cloud(d, 0, 0, 980, 700, tail=(-330, 430))
        if T < 100.64:  # hooligans
            for k, x in ((0, -150), (1, 150)):
                char(d, "hool", x, 290, 0.6, k == 1, T=T, mouth="grin", walk=T * 1.5 + k * 0.5,
                     aR=(2.6, 0.3 * math.sin(T * 10)), holdR=lambda d: d.line([(0, 0), (0, -200)], lw=22, color=G3))
            label(d, T, 99.84, "ХУЛИГАНЫ", 0, -260, px=6)
        elif T < 101.44:  # crash
            u = prog(T, 100.64, 0.35)
            car(d, lerp(-560, -150, u), 160, 0.55, crashed=float(u >= 1), wheel=T * 8)
            car(d, lerp(560, 150, u), 160, 0.55, crashed=float(u >= 1), flip=True, wheel=-T * 8)
            if u >= 1:
                boom(d, 0, 0, 0.9, T, "БАМ!")
            label(d, T, 100.64, "КАТАСТРОФЫ", 0, -260, px=6)
        elif T < 102.64:  # troubled times: spinning clock
            d.ell(0, 20, 190, 190, fill=WHITE, lw=10)
            for k in range(12):
                a = k / 12 * 2 * math.pi
                d.line([(math.cos(a) * 160, 20 + math.sin(a) * 160), (math.cos(a) * 180, 20 + math.sin(a) * 180)], lw=6)
            d.line([(0, 20), (math.cos(T * 9) * 140, 20 + math.sin(T * 9) * 140)], lw=9)
            d.line([(0, 20), (math.cos(T * 2) * 90, 20 + math.sin(T * 2) * 90)], lw=12)
            for i in range(10):
                d.ell(math.cos(i * 0.7 + T) * 320, math.sin(i * 1.3) * 180, 40, 30, fill=G1, lw=4, alpha=0.7)
            label(d, T, 101.44, "СМУТНОЕ ВРЕМЯ", 0, -260, px=6)
        else:  # insurance shield
            d.push(0, 10, 1 + 0.06 * beat_bump(T))
            d.shape([(-170, -170), (170, -170), (170, 20), (0, 200), (-170, 20)], fill=WHITE, lw=12)
            albatross_logo(d, 0, -20, 0.85, flap=math.sin(T * 8))
            d.pop()
            label(d, T, 102.64, "СТРАХОВКА", 0, -260, px=7)
        d.pop()
    if 104.96 <= T < 105.25:
        boom(d, 560, 560, 2.2 * prog(T, 104.96, 0.2), T, "ПУФ")
    if T >= 106.2 and T < 107.64:
        u = prog(T, 106.2, 0.25)
        nh = hands.get("nagano")
        money_stack(d, 220, lerp(-300, 1180, ease_in(u)), 1.2, 5)
    if T >= 106.64 and T < 107.64:
        for i in range(18):
            u = (T - 106.64) * 0.8 + hsh(i, 9)
            bill(d, hsh(i, 4) * 1080, (u % 1) * 2100 - 150, 0.9, T * 3 * (hsh(i, 1) - 0.5))
    c.restore()
    if T < 99.8:
        label(d, T, 98.44, "БРАТВА, ТЕМА!", 540, 300, px=10)
    if 106.64 <= T < 107.64:
        label(d, T, 106.64, "КОМПЕНСАЦИЯ", 540, 330, px=9, color=BLACK)
    if T >= 107.64:
        bubs = [(107.8, "НУ?!", 620, 900), (108.3, "#@!", 960, 830), (108.8, "А ЧЁ?", 780, 980), (109.3, "ДА!", 280, 880)]
        for t0, txt, x, y in bubs:
            if T >= t0:
                bubble(d, x, y + 30 * math.sin(T * 4 + x), 230, 140, txt, tail=(0, 110), px=7, s=pop(T, t0))


# ------------------------------------------------------------- scene 5: Lenya
def sc_monday(d, T):
    """110.00 - 112.72"""
    c = d.c
    c.save()
    cam(d, kf(T, [(110.0, 0.9), (111.9, 1.2), (112.0, 1.35), (112.72, 1.4)]), 540, 960, 0.25 * math.sin(T * 2) * (T < 111.9))
    fill_bg(d, G2)
    sunburst(d, 540, 960, -T * 1.5, 24, 2600, G3, G2, 1.0)
    for k in range(5):
        r = ((T * 300 + k * 260) % 1300)
        d.ell(540, 960, r, r, fill=None, lw=6, alpha=0.6)
    days = ["СБ", "ПТ", "ЧТ", "СР", "ВТ", "ПН"]
    if T < 111.92:
        i = int((T - 110.0) / (1.92 / 6)) % 6
        flip = max(0.0, (((T - 110.0) / (1.92 / 6)) % 1 - 0.65) / 0.35)
        calendar(d, 540, 960, 1.6, days[i], flip)
    else:
        calendar(d, 540, 960, 1.6 * (1 + 0.15 * (1 - prog(T, 111.92, 0.25))), "ПН", 0)
    c.restore()
    label(d, T, 110.0, "КСТАТИ...", 540, 300, px=11)
    if T >= 111.92:
        label(d, T, 111.92, "ПРОШЛЫЙ ПОНЕДЕЛЬНИК", 540, 1700, px=6)


def stair_bg(d, T, dark=0.0):
    fill_bg(d, G1)
    d.c.save()
    d.c.set_source(hatch_pattern(G2, G3, 22, 4, -1))
    d.c.rectangle(-2000, -2000, 5000, 2900)
    d.c.fill()
    d.c.restore()
    d.line([(-2000, 900), (3000, 900)], lw=8)
    d.rect(-2000, 1500, 5000, 2000, fill=G2, lw=8)
    lamp(d, 300, 0, T * 1.5, 0.9, 260)
    # mailboxes
    d.rect(-40, 1000, 200, 260, fill=G3, lw=7)
    for i in range(2):
        for j in range(3):
            d.rect(-30 + i * 95, 1010 + j * 83, 85, 70, fill=G2, lw=4)
    ptext(d, "14", 60, 960, px=4)


def sc_break_in(d, T):
    """112.72 - 116.60"""
    c = d.c
    c.save()
    if T < 115.4:
        cam(d, kf(T, [(112.72, 1.0), (114.0, 1.08), (114.1, 1.2), (115.4, 1.3)]), kf(T, [(112.72, 540), (115.4, 640)]), 1000)
        stair_bg(d, T)
        op = kf(T, [(114.0, 0.0), (114.25, 1.0)], back_out)
        eyes_on = kf(T, [(114.95, 0.0), (115.15, 1.0)])
        door(d, 820, 1500, 1.4, op, "13", eyes_on, T)
        sneak = T < 113.96
        xL = kf(T, [(112.72, -100), (113.9, 330)]) if sneak else 330
        xP = kf(T, [(112.72, -320), (113.9, 130)]) if sneak else 130
        tip = dict(walk=T * 1.4 if sneak else None, stride=0.3)
        scared = T >= 114.95
        pl = dict(T=T, mouth="o" if scared else "smirk", eyes="wide" if scared else "n", look=(1, 0), aL=(1.3, 1.2), aR=(1.0, 1.6), **tip)
        pp = dict(T=T, mouth="o" if scared else "flat", look=(1, 0), aL=(1.4, 1.0), aR=(1.4, 1.2), **tip)
        if not sneak and T < 114.3:
            pl.update(aR=(1.6, kf(T, [(113.96, 0.0), (114.1, -0.8)])), holdR=lambda d: crowbar(d))
        if scared:
            pl.update(hdy=-20, aL=(2.6, 0.4), aR=(2.6, 0.4))
            pp.update(hdy=-20, aL=(2.6, 0.2), aR=(2.6, 0.2))
        sh = 6 * scared * math.sin(T * 60)
        char(d, "podel", xP + sh, 1640, 0.88, **pp)
        char(d, "lenya", xL - sh, 1680, 0.88, **pl)
        c.restore()
        if 114.0 <= T < 114.9:
            label(d, T, 114.02, "КРРАК!", 760, 420, px=12)
        if T < 114.0:
            label(d, T, 112.72, "ЛЁНЯ", 560, 620, px=8, rot=0.05)
            label(d, T, 113.28, "+ ПОДЕЛЬНИК", 420, 480, px=6, rot=-0.05)
    else:
        # dog bursts out
        z = kf(T, [(115.4, 1.4), (115.6, 1.0)], ease_out)
        cam(d, z, 540, 1000, 0.03 * math.sin(T * 40) * (T < 116.0))
        fill_bg(d, BLACK)
        sunburst(d, 540, 900, T, 20, 2600, G4, BLACK, 1.2)
        dog(d, 150, 1450, 2.2, False, T, jaw=0.5 + 0.5 * math.sin(T * 25), angry=1)
        for k in range(4):
            sweat(d, 760 + k * 40, 1320 + ((T * 3 + k * 0.3) % 1) * 200, 1.0)
        c.restore()
        label(d, T, 115.45, "РРР-ГАВ!", 540, 300, px=14, color=RED)


def sc_ultimatum(d, T):
    """116.60 - 117.96"""
    c = d.c
    c.save()
    cam(d, 1.0 + 0.04 * beat_bump(T, 1, 8), 540, 960, 0.02 * math.sin(T * 30))
    stair_bg(d, T)
    sh = 8 * math.sin(T * 70)
    char(d, "podel", 180 + sh, 1650, 0.72, T=T, mouth="o", eyes="wide", aL=(2.7, 0.2), aR=(2.7, 0.2), hdy=-20, look=(1, 0))
    char(d, "lenya", 390 - sh, 1680, 0.72, T=T, mouth="o", eyes="wide", aL=(2.6, 0.3), aR=(2.6, 0.3), hdy=-20, look=(1, 0))
    jaw = 0.2 + 0.8 * beat_bump(T, 1, 5)
    dog(d, 720, 1700, 1.25, True, T, jaw=jaw, angry=1)
    for k in range(3):
        u = (T * 2.5 + k / 3) % 1
        d.ell(560 - u * 80, 1260 + u * 300, 10, 14, fill=WHITE, lw=4)  # drool
    c.restore()
    label(d, T, 116.6, "ЖЁСТКИЙ УЛЬТИМАТУМ", 540, 330, px=5.5)


def street_bg(d, T, speed=900, dark=False):
    fill_bg(d, G1 if not dark else G2)
    off = -(T * speed) % 1600
    for k in range(-1, 3):
        x = off + k * 1600 - 800
        panel_house(d, x, 1300, 760, 1200, T, G3, seed=k % 3)
        panel_house(d, x + 800, 1300, 700, 1000, T, G2, seed=(k + 1) % 3)
    d.rect(-2000, 1300, 5000, 160, fill=G2, lw=8)
    for k in range(12):
        xx = (off * 1.0 + k * 300) % 3600 - 1200
        d.line([(xx, 1300), (xx - 60, 1460)], lw=4, color=G3)
    d.rect(-2000, 1460, 5000, 1000, fill=G4, lw=8)
    for k in range(10):
        xx = (off * 1.3 + k * 400) % 4000 - 1200
        d.rect(xx, 1640, 180, 24, fill=G1, lw=0)


def stairs_bg(d, T, sc=0.0):
    fill_bg(d, hatch_pattern(G2, G3, 22, 4, -1))
    # diagonal stairs going down-right; scroll with sc
    for k in range(-12, 14):
        x = k * 120 - (sc % 120) * 1.0
        y = 700 + k * 90 - (sc % 120) * 0.75
        d.shape([(x, y), (x + 120, y), (x + 120, y + 90), (x, y + 90)], fill=G1, lw=6)
        d.c.save()
        d.c.set_source_rgb(*G1)
        d.c.rectangle(x, y + 90, 120, 3000)
        d.c.fill()
        d.c.restore()
    # handrail
    d.line([(-400, 240 - 150), (1600, 240 + 1350)], lw=14)
    for k in range(-6, 12):
        x = k * 160 - (sc % 160)
        d.line([(x, 90 + (x + 400) * 0.75), (x, 90 + (x + 400) * 0.75 + 300)], lw=6)


def sc_chase(d, T):
    """117.96 - 123.00"""
    c = d.c
    c.save()
    if T < 119.2:  # down the stairs
        cam(d, 1.0, 540, 960, 0.03 * math.sin(T * 10))
        stairs_bg(d, T, T * 600)
        run = T * 3.2
        for who, x, y, ph in (("podel", 640, 1290, 0.5), ("lenya", 400, 1110, 0.0)):
            char(d, who, x, y + 30 * abs(math.sin((run + ph) * math.pi)), 0.62, True, T=T, walk=run + ph, stride=0.7,
                 aL=(2.2 + 0.8 * math.sin(T * 20 + ph * 5), 0.6), aR=(2.2 - 0.8 * math.sin(T * 20 + ph * 5), 0.6), mouth="o", eyes="wide", lean=-0.2)
        speed_lines(d, T, 10, True, G4, seed=3)
        c.restore()
        label(d, T, 117.96, "ВАЛИМ!", 540, 300, px=13)
    else:
        cam(d, 1.0, 540, 960, 0.02 * math.sin(T * 13))
        street_bg(d, T, 1100)
        gallop = 119.24 <= T
        run = T * 3.4
        bounce = 70 if gallop else 30
        dogx = kf(T, [(120.3, -500), (121.0, 120), (122.1, 260), (123.0, 330)])
        for who, x, ph in (("podel", 880, 0.4), ("lenya", 620, 0.0)):
            yb = bounce * abs(math.sin((run + ph) * math.pi))
            if who == "lenya" and 121.6 <= T < 121.9:
                x += 40
            char(d, who, x, 1700 - yb, 0.8, True, T=T, walk=run + ph, stride=0.8, zebra=gallop,
                 aL=(2.3 + 0.8 * math.sin(T * 22 + ph * 5), 0.5), aR=(2.3 - 0.8 * math.sin(T * 22 + ph * 5), 0.5),
                 mouth="o", eyes="wide", lean=-0.15, look=(-1, 0))
        if T >= 120.3:
            dog(d, dogx - 80, 1760 - 30 * abs(math.sin(T * 12)), 1.15, False, T, jaw=0.3 + 0.7 * beat_bump(T, 1, 6), run=T * 3.0, angry=1)
        speed_lines(d, T, 12, True, BLACK, seed=7)
        c.restore()
        if gallop and T < 120.4:
            label(d, T, 119.24, "ЗЕБРЫ ГАЛОПОМ", 540, 300, px=8)
        if T >= 121.6:
            label(d, T, 121.6, "КЛАЦ!", 420, 360, px=13, color=RED, rot=-0.1)


def sc_cops(d, T):
    """123.00 - 125.44"""
    c = d.c
    c.save()
    cam(d, kf(T, [(123.0, 1.0), (125.44, 1.06)]), 540, 1000)
    street_bg(d, T * 0.05, 300)
    # runners in background
    if 123.5 < T < 124.9:
        u = prog(T, 123.5, 1.4)
        for k, who in enumerate(("lenya", "podel")):
            char(d, who, lerp(-200, 1300, u) - k * 140, 1440, 0.3, False, T=T, walk=T * 3.5 + k * 0.4, stride=0.8, mouth="o", eyes="wide", aL=(2.6, 0.3), aR=(2.6, 0.3))
        dog(d, lerp(-200, 1300, u) - 380, 1450, 0.32, False, T, jaw=0.6, run=T * 3)
    carx = kf(T, [(123.0, 300), (125.44, 700)], lambda u: u)
    car(d, carx, 1720, 1.35, police=True, T=T, wheel=T * 1.5)
    # sleepy cop in window
    d.push(carx + 70 * 1.35 - 10, 1720 - 175 * 1.35, 0.9)
    d.ell(0, 0, 50, 46, fill=WHITE, lw=6)
    d.shape([(-60, -20), (60, -20), (50, -50), (-50, -50)], fill=G4, lw=6)
    d.line([(-26, 6), (-8, 6)], lw=5); d.line([(8, 6), (26, 6)], lw=5)
    d.ell(0, 28, 6, 8 + 4 * math.sin(T * 4), fill=BLACK, lw=0)
    d.pop()
    for i in range(3):
        u = ((T * 0.7) + i / 3) % 1
        ptext(d, "Z", carx + 200 + u * 140, 1300 - u * 300, px=5 + i, box=False, alpha=1 - u)
    c.restore()
    label(d, T, 123.0, "СЛАВА БОГУ...", 540, 330, px=10)
    label(d, T, 124.16, "НЕ ХЛОПНУЛИ!", 540, 470, px=9, rot=0.05)


def sc_hole(d, T):
    """125.44 - 128.00"""
    c = d.c
    c.save()
    if T < 126.85:
        cam(d, 1.0, 540, 960)
        street_bg(d, T, 300)
        x = kf(T, [(125.44, 150), (126.85, 900)], lambda u: u)
        char(d, "lenya", x, 1700 - 30 * abs(math.sin(T * 9)), 0.95, True, T=T, walk=T * 3, stride=0.6, hole=True,
             aL=(0.6, -2.0), aR=(0.6, -2.0), mouth="o", eyes="wide", look=(-1, 0), lean=0.1)
        c.restore()
        label(d, T, 125.8, "ЛЁХА", 540, 330, px=11)
    elif T < 127.28:
        cam(d, 1.25, 600, 1250)
        street_bg(d, 126.8, 300)
        dog(d, 440, 1650, 1.2, False, T, jaw=0.15, cloth=True, wag=1.0, sit=True, angry=0)
        for i in range(3):
            u = ((T * 1.1) + i / 3) % 1
            d.push(700 + i * 50, 1100 - u * 200, 0.8)
            d.shape([(0, 30), (-40, -5), (-40, -25), (-20, -40), (0, -25), (20, -40), (40, -25), (40, -5)], fill=RED, lw=5, alpha=1 - u)
            d.pop()
        c.restore()
        label(d, T, 126.9, "КУСОК", 540, 330, px=11)
    else:
        z = kf(T, [(127.28, 1.0), (127.5, 1.6)], ease_out)
        cam(d, z, 540, 1500)
        street_bg(d, 126.8, 300)
        char(d, "lenya", 540, 1900, 0.95, True, T=T, hole=True, aL=(0.6, -2.0), aR=(0.4, -2.2), mouth="wavy", eyes="wide",
             look=(-1, 0), lean=0.05 * math.sin(T * 30), bob=-10 * abs(math.sin(T * 20)))
        c.restore()
        label(d, T, 127.28, "ДЫРА!", 540, 330, px=16, color=RED)


# ------------------------------------------------------------- scene 6: idea zhora
def sc_awkward(d, T):
    """128.00 - 135.64"""
    c = d.c
    c.save()
    if T < 133.16:
        cam(d, kf(T, [(128.0, 1.42), (133.16, 1.28)]), 540, kf(T, [(128.0, 1080), (130.2, 1080), (130.6, 1000)]))
    else:
        cam(d, kf(T, [(133.16, 1.28), (135.0, 2.1)]), kf(T, [(133.16, 540), (135.0, 430)]), kf(T, [(133.16, 1080), (135.0, 1070)]))
    poses = {k: {} for k in RX}
    if T < 130.24:
        poses["kupe"] = dict(aR=(2.6, 1.3), look=(-1, -0.5), mouth="wavy")
        poses["bankok"] = dict(look=(1, -0.6), eyes="half", smoke=True)
        poses["zhora"] = dict(look=(0, 1), mouth="wavy")
        poses["nagano"].update(brow=-0.3, look=(0.4, 0.4))
    elif T < 133.16:
        poses["nagano"].update(aR=(1.9, 1.4), brow=0.6)
        poses["kupe"] = dict(look=(1, -0.6), mouth="o")
        poses["zhora"] = dict(look=(-0.5, -1))
        poses["bankok"] = dict(look=(-1, -0.6), eyes="half", smoke=True)
    else:
        sweep = kf(T, [(134.0, -1.0), (134.7, 1.0), (135.3, -0.2)])
        poses["nagano"].update(glasses="lift" if T >= 133.9 else "dark", look=(sweep, 0), mouth="talk", brow=0.2)
        for w in ("kupe", "zhora", "bankok"):
            poses[w] = dict(mouth="flat", eyes="n" if w != "bankok" else "half", look=(0, 0))
    room(d, T, poses, boom=False)
    if T < 130.24:
        for i, w in enumerate(("kupe", "zhora", "bankok")):
            u = ((T * 0.8) + i * 0.33) % 1
            sweat(d, RX[w] + 90, head_y(w) - 60 + u * 120, 0.9)
    if 130.24 <= T < 133.16:
        s = pop(T, 130.4, 0.3)
        d.push(410, 560, s)
        cloud(d, 0, 0, 720, 480, tail=(-20, 360))
        money_stack(d, -110, 110, 0.95, 2 + int(4 * prog(T, 131.0, 1.6)))
        albatross_logo(d, 150, -20, 0.6, flap=math.sin(T * 8))
        d.pop()
    c.restore()
    if T < 130.24:
        label(d, T, 128.36, "СТРЁМНО...", 540, 300, px=11)
    if T >= 133.16 and T < 133.9:
        ptext(d, ". . .", 540, 330, px=14, box=False)
    if 133.16 <= T < 134.0:
        label(d, T, 133.36, "ТИШИНА", 540, 1700, px=9)


def sc_point(d, T):
    """135.64 - 138.04"""
    c = d.c
    c.save()
    if T < 136.78:
        cam(d, kf(T, [(135.64, 2.6), (136.78, 2.9)]), 410, 1050)
        poses = {k: {} for k in RX}
        poses["nagano"].update(brow=-0.8, glasses="dark")
        room(d, T, poses, boom=False)
        c.restore()
    else:
        z = kf(T, [(136.78, 1.6), (136.95, 1.3)], ease_out)
        cam(d, z, 540, 1050)
        poses = {k: {} for k in RX}
        turn = T >= 136.95
        poses["nagano"].update(aR=(1.55, -0.05), brow=-0.5, look=(1, 0))
        poses["kupe"] = dict(look=(1, 0) if turn else (0, 0), hr=0.12 if turn else 0, mouth="o")
        poses["bankok"] = dict(look=(-1, 0) if turn else (0, 0), hr=-0.1 if turn else 0, eyes="half", smoke=True)
        happy = T >= 137.6
        poses["zhora"] = dict(look=(0, 0), mouth="grin" if happy else "o", eyes="happy" if happy else "n",
                              ebig=1.0, brow=1.0 if not happy else 0, hr=0.1 * math.sin(T * 6) if happy else 0)
        room(d, T, poses, boom=False)
        if 137.1 <= T < 137.6:
            bubble(d, 760, 720, 160, 140, "?", tail=(-40, 110), px=10, s=pop(T, 137.1))
        if happy:
            for i in range(3):
                u = ((T * 1.2) + i / 3) % 1
                d.push(600 + i * 70, 820 - u * 200, 0.7)
                d.shape([(0, 30), (-40, -5), (-40, -25), (-20, -40), (0, -25), (20, -40), (40, -25), (40, -5)], fill=RED, lw=5, alpha=1 - u)
                d.pop()
        c.restore()
        label(d, T, 136.8, "ЗАСТРАХУЕМ ЖОРУ!", 540, 300, px=8)


# ------------------------------------------------------------- scene 7: construction
def site_bg(d, T):
    fill_bg(d, WHITE)
    # sun
    d.ell(900, 220, 70, 70, fill=WHITE, lw=7)
    for k in range(10):
        a = k / 10 * 2 * math.pi + T * 0.5
        d.line([(900 + math.cos(a) * 95, 220 + math.sin(a) * 95), (900 + math.cos(a) * 135, 220 + math.sin(a) * 135)], lw=6)
    crane(d, 140, 1450, 0.95, T, 0.25 * math.sin(T * 1.6))
    # building frame
    d.rect(560, 600, 500, 850, fill=G1, lw=8)
    for i in range(4):
        for j in range(5):
            d.rect(590 + i * 115, 640 + j * 160, 80, 110, fill=G2 if (i + j) % 3 else G4, lw=5)
    scaffold(d, 520, 1450, 580, 850, 170)
    d.c.save()
    d.c.set_source(hatch_pattern(G2, G3, 28, 4, -1))
    d.c.rectangle(-2000, 1450, 5000, 2000)
    d.c.fill()
    d.c.restore()
    d.line([(-2000, 1450), (3000, 1450)], lw=8)
    # brick piles
    for k in range(3):
        for j in range(3 - k):
            brick(d, 120 + j * 120 + k * 60, 1780 - k * 52, 1.0)


def sc_site(d, T):
    """138.04 - 143.24"""
    c = d.c
    c.save()
    if T < 140.68:
        cam(d, kf(T, [(138.04, 1.15), (140.68, 1.22)]), 540, 1180, 0.01 * math.sin(T))
        site_bg(d, T)
        # builder on scaffold hammering
        ham = math.sin((T - BEAT0) / HALF * math.pi)
        char(d, "builder", 830, 1110, 0.45, T=T, aR=(2.0 + 0.7 * ham, 0.8), holdR=lambda d: hammer(d, 0, 0, 0.7, 2.5), mouth="flat", look=(-1, 0))
        # builder 2 walking with plank, gets bonked
        bonk = T >= 139.84
        bx = kf(T, [(138.04, 1200), (139.84, 760)], lambda u: u) if not bonk else 760
        p2 = dict(T=T, walk=T * 1.8 if not bonk else None, aL=(1.4, -0.4), aR=(1.4, -0.4), look=(-1, 0), mouth="flat")
        if bonk:
            p2.update(eyes="closed", mouth="wavy", hr=0.2 * math.sin(T * 14), lean=0.15 * math.sin(T * 7), aL=(0.4, 0), aR=(0.4, 0))
        char(d, "builder", bx, 1800, 0.62, True, **p2)
        if not bonk:
            d.rect(bx - 220, 1340, 340, 30, fill=G1, lw=6)
        else:
            for i in range(4):
                a = T * 6 + i * 1.57
                ptext(d, "*", bx + math.cos(a) * 90, 1360 + math.sin(a) * 26, px=5, box=False)
        # falling brick onto builder 2
        if 139.2 <= T < 140.2:
            u = prog(T, 139.2, 0.64)
            by = lerp(400, 1350, ease_in(u)) if u < 1 else 1350 - 260 * math.sin(prog(T, 139.84, 0.35) * math.pi)
            brick(d, 760 + (0 if u < 1 else 160 * prog(T, 139.84, 0.4)), by, 0.9, T * 6)
        # zhora carrying bricks, calm
        zx = kf(T, [(138.04, 140), (140.68, 430)], lambda u: u)
        char(d, "zhora", zx, 1780, 0.62, T=T, walk=T * 1.6, stride=0.25, aL=(0.6, -1.9), aR=(0.6, -1.9), mouth="smile",
             holdR=lambda d: [brick(d, -60, -40 - k * 52, 1.0) for k in range(4)])
        # falling hammer near zhora
        if 138.6 <= T < 139.4:
            u = prog(T, 138.6, 0.5)
            hammer(d, zx + 160, lerp(300, 1720, ease_in(u)), 0.9, T * 9)
        if 139.1 <= T < 139.6:
            label(d, T, 139.1, "ДЗЫНЬ", zx + 200, 1500, px=6)
        c.restore()
        label(d, T, 138.24, "СТРОЙКА", 540, 260, px=12)
        if T >= 139.84:
            label(d, T, 139.84, "БОНК!", 760, 1150, px=12, rot=0.1)
    else:
        z = kf(T, [(140.68, 2.0), (143.24, 2.2)])
        cam(d, z, 540, 1430)
        site_bg(d, T)
        hit = 140.68 <= T < 141.3
        p = dict(T=T, mouth="grin", eyes="happy", look=(0, 0), bob=bb(T, 8))
        if T >= 141.6:
            p.update(aR=(2.5, 0.4 + 0.4 * math.sin(T * 9)), hr=0.06 * math.sin(T * 5))
        char(d, "zhora", 540, 1780, 0.62, **p)
        if hit:
            u = prog(T, 140.68, 0.6)
            bx = 540 + 220 * u
            by = lerp(700, 1080, ease_in(min(u * 2, 1))) if u < 0.5 else 1080 - 300 * math.sin((u - 0.5) * 2 * math.pi / 2)
            brick(d, bx, by, 0.5, T * 9)
        for i in range(3):
            u = ((T * 1.0) + i / 3) % 1
            d.push(400 + i * 120, 1000 - u * 160, 0.5)
            d.shape([(0, 30), (-40, -5), (-40, -25), (-20, -40), (0, -25), (20, -40), (40, -25), (40, -5)], fill=RED, lw=5, alpha=1 - u)
            d.pop()
        c.restore()
        if hit:
            label(d, T, 140.68, "БЕНЦ!", 760, 520, px=13, rot=0.15)
        if T >= 141.1:
            label(d, T, 141.1, "ПОХУЙ", 540, 300, px=13)


# ------------------------------------------------------------- scene 8: paperwork
def sc_vote(d, T):
    """143.24 - 145.76"""
    c = d.c
    c.save()
    if T < 144.25:
        cam(d, 1.3 + 0.06 * beat_bump(T, 2, 8), 540, 1060)
        poses = {k: {} for k in RX}
        up = T >= 143.35
        for i, w in enumerate(RX):
            if up:
                poses[w].update(aR=(2.85, 0.1), bob=bb(T, 12))
        poses["zhora"].update(aL=(2.85, 0.1), eyes="happy", mouth="grin")
        poses["bankok"].update(eyes="half", smoke=True)
        room(d, T, poses, boom=False)
        c.restore()
        label(d, T, 143.3, "ЕДИНОГЛАСНО", 540, 300, px=9)
    else:
        cam(d, kf(T, [(144.25, 1.0), (145.76, 1.1)]), 540, 1000)
        nagano_closeup_bg(d, T)
        out = T >= 144.56
        big_nagano(d, T, s=1.4, y=2200, aL=(0.5, -1.7), holdL=lambda d: jar(d, -30, 150, 0.75, fill_=0.4 if out else 0.9),
                   aR=(2.3, 0.6) if out else (0.6, -1.7), holdR=(lambda d: money_stack(d, 0, 0, 0.7, 3)) if out else None,
                   mouth="grin" if out else "talk", brow=0.6)
        if out:
            d.push(820, 780, pop(T, 144.6), T * 3)
            d.shape([(0, -50), (12, -12), (50, 0), (12, 12), (0, 50), (-12, 12), (-50, 0), (-12, -12)], fill=WHITE, lw=5)
            d.pop()
        c.restore()
        label(d, T, 144.3, "ОТЛОЖЕННЫЕ БАБКИ", 540, 300, px=7)


def sc_walk(d, T):
    """145.76 - 148.52"""
    c = d.c
    c.save()
    cam(d, 1.3, 540, 1330)
    street_bg(d, T, 380)
    # office front sliding in
    if T >= 147.3:
        ox = kf(T, [(147.3, 1500), (148.52, 1000)], lambda u: u)
        d.rect(ox - 300, 500, 760, 960, fill=G1, lw=9)
        d.rect(ox - 300, 500, 760, 170, fill=BLACK, lw=9)
        albatross_logo(d, ox + 80, 560, 0.4, WHITE)
        btext(d, "АЛЬБАТРОС", ox + 80, 630, size=56, color=WHITE)
        d.rect(ox - 60, 1060, 220, 400, fill=G3, lw=8)
    w = T * 2.0
    holdF = (lambda d: folder(d, 0, -40, 0.55)) if T >= 147.36 else None
    char(d, "bankok", 120, 1720, 0.56, True, T=T, walk=w + 0.3, smoke=True, eyes="half", look=(-1, 0))
    char(d, "kupe", 290, 1760, 0.56, True, T=T, walk=w + 0.6, mouth="grin", look=(-1, 0))
    char(d, "zhora", 520, 1760, 0.56, True, T=T, walk=w + 0.1, mouth="smile", eyes="happy", aL=(1.2, -0.3), look=(-1, 0))
    char(d, "nagano", 780, 1740, 0.56, True, T=T, walk=w, mouth="talk", mo=nag_mo(T), aR=(1.25, -0.2), aL=(0.5, -1.7), holdL=holdF, look=(-1, 0))
    if 146.88 <= T < 147.5:
        for i in range(4):
            u = prog(T, 146.88 + i * 0.1, 0.4)
            document(d, lerp(200 + i * 200, 800, u), lerp(600, 1340, u), 0.35 * (1 - 0.5 * u), T * 4 + i, title="", name="")
    c.restore()
    label(d, T, 145.88, "В ОХАПКУ ЖОРУ", 540, 300, px=9)
    if T >= 147.36:
        label(d, T, 147.36, "ДОКУМЕНТЫ", 540, 440, px=8, rot=0.06)


def sc_sign(d, T):
    """148.52 - 150.96"""
    c = d.c
    c.save()
    cam(d, kf(T, [(148.52, 1.0), (150.96, 1.08)]) + 0.05 * beat_bump(T, 2, 9), 540, 1000)
    office_bg(d, T)
    stamping = 149.9 <= T < 150.4
    st = kf(T, [(149.9, 0.0), (150.15, 1.0), (150.4, 0.0)])
    char(d, "oper", 540, 1650, 1.1, T=T, mouth="smile", eyes="n", aR=(1.1 + 0.6 * st, -0.2 - 0.9 * st), look=(0, 1))
    desk(d, T, logo=False, y=1200)
    document(d, 540, 1480, 1.25, -0.04, stamp=prog(T, 150.18, 0.6) if T >= 150.18 else 0, sign=prog(T, 149.1, 0.7))
    if T < 150.6:
        stamp_tool(d, 700 + 40 * st, lerp(1100, 1600, st), 1.0)
    # money handover
    mx = kf(T, [(148.52, -300), (148.9, 230)], ease_out)
    money_stack(d, mx, 1820, 1.1, 3)
    # nagano and zhora at the bottom corners
    char(d, "nagano", 40, 2350, 0.95, T=T, look=(1, -0.6), mouth="talk", mo=nag_mo(T), aR=(1.2, -0.4))
    char(d, "zhora", 1040, 2350, 0.9, True, T=T, look=(-1, -0.5), mouth="grin", eyes="happy", aR=(1.1, -0.9), holdR=lambda d: d.line([(0, 0), (0, -110)], lw=12))
    c.restore()
    label(d, T, 148.6, "ПОЛИС: ЖОРА", 540, 280, px=9)
    if T >= 150.18:
        label(d, T, 150.18, "ШЛЁП!", 820, 1100, px=12, rot=0.15)


def sc_serious(d, T):
    """150.96 - 153.40"""
    c = d.c
    c.save()
    z = kf(T, [(150.96, 1.0), (152.3, 1.12), (152.35, 1.3), (153.4, 1.35)])
    cam(d, z, 540, 1100)
    fill_bg(d, G4)
    # spotlight cone
    d.c.save()
    d.c.move_to(440, -200); d.c.line_to(640, -200); d.c.line_to(1000, 1900); d.c.line_to(80, 1900); d.c.close_path()
    d.c.set_source_rgba(*G1, 0.55)
    d.c.fill()
    d.c.restore()
    d.ell(540, 1800, 440, 70, fill=G2, lw=6)
    pose2 = T >= 152.32
    char(d, "bankok", 920, 1760, 0.58, True, T=T, eyes="half", smoke=True, look=(-1, 0), aL=(0.4, -2.0) if pose2 else (0.2, 0.1), aR=(0.4, -2.0) if pose2 else (0.2, 0.1))
    char(d, "kupe", 190, 1800, 0.6, T=T, mouth="flat", look=(1, -0.3), aR=(2.4, 1.9) if pose2 else (0.2, 0.1))
    char(d, "zhora", 540, 1830, 0.72, T=T, mouth="grin", eyes="happy", aR=(1.1, -1.2), holdR=lambda d: document(d, 0, -120, 0.4, 0.1), bob=bb(T, 4))
    char(d, "nagano", 330, 1830, 0.62, T=T, mouth="talk", mo=nag_mo(T), look=(1, 0), aR=(1.3, -0.2) if not pose2 else (2.7, 0.2), brow=-0.4)
    for i in range(8):
        a = i / 8 * 2 * math.pi + T
        r = 330 + 30 * math.sin(T * 3 + i)
        d.push(540 + math.cos(a) * r, 1150 + math.sin(a) * r * 0.5, 0.4 + 0.2 * abs(math.sin(T * 5 + i)))
        d.shape([(0, -40), (10, -10), (40, 0), (10, 10), (0, 40), (-10, 10), (-40, 0), (-10, -10)], fill=WHITE, lw=4)
        d.pop()
    c.restore()
    label(d, T, 150.96, "СЕРЬЁЗНОЕ ДВИЖЕНИЕ", 540, 300, px=7)
    if T >= 152.32:
        label(d, T, 152.32, "НАСОС!", 540, 1720, px=14, rot=0.08)


# ------------------------------------------------------------- scene 9: chorus
HUI = [160.94, 161.62, 162.22, 162.82]
CHORUS_WORDS = [(153.62, "ЗАСТРАХУЙ"), (154.44, "БРАТУХУ"), (155.24, "ЗАСТРАХУЙ"), (157.94, "ЗАСТРАХУЙ"), (159.52, "БРАТУХУ"), (160.32, "ЗАСТРАХУЙ")]
DANCE = [((2.7, 0.2), (2.7, 0.2)), ((1.6, 0.0), (0.3, 0.0)), ((0.3, 0.0), (1.6, 0.0)), ((2.3, 1.2), (2.3, 1.2))]


def sc_chorus(d, T):
    """153.40 - end"""
    c = d.c
    c.save()
    nb = int((T - BEAT0) / (HALF * 2))
    tilt = 0.03 * (1 if nb % 2 else -1) * (T < 160.9)
    z = 1.0 + 0.07 * beat_bump(T, 2, 7)
    cx, cy = 540, 1000
    if T >= HUI[0] and T < HUI[1]:
        z = kf(T, [(HUI[0], 1.0), (HUI[0] + 0.08, 2.3)], ease_out)
        cx, cy = 540, 1170
    elif T >= HUI[1] and T < HUI[2]:
        z = kf(T, [(HUI[1], 1.5), (HUI[1] + 0.1, 1.05)], ease_out)
    elif T >= HUI[2] and T < HUI[3]:
        z = 1.0 + 0.12 * (1 - prog(T, HUI[2], 0.25))
        tilt = 0.08 * (1 - prog(T, HUI[2], 0.25))
    elif T >= HUI[3]:
        z = kf(T, [(HUI[3], 1.25), (HUI[3] + 0.15, 0.95), (164.2, 1.0)], ease_out)
    cam(d, z * 1.12, cx, cy + 170, tilt)
    fill_bg(d, WHITE)
    sunburst(d, 540, 900, T, 18, 2600, G1, WHITE, 0.6 + 0.8 * (T > 160.9))
    # big logo behind
    albatross_logo(d, 540, 600, 2.4 + 0.25 * beat_bump(T, 2, 6), G2, math.sin(T * 6))
    # orbiting money & docs
    for i in range(10):
        a = i / 10 * 2 * math.pi + T * 0.9
        r = 470 + 40 * math.sin(T * 2 + i)
        x, y = 540 + math.cos(a) * r, 1150 + math.sin(a) * r * 0.75
        if i % 3 == 0:
            document(d, x, y, 0.3, a, title="ПОЛИС", name="ЖОРА")
        else:
            bill(d, x, y, 0.8, a * 2)
    # characters dance
    k = nb % 4
    poses = {}
    for i, w in enumerate(("nagano", "kupe", "bankok")):
        aL, aR = DANCE[(k + i) % 4]
        poses[w] = dict(aL=aL, aR=aR, bob=bb(T, 22, 0.05 * i), look=(0, 0))
    poses["nagano"].update(mouth="talk", mo=V(T))
    poses["kupe"].update(mouth="grin")
    poses["bankok"].update(eyes="half", smoke=True)
    zp = dict(aL=DANCE[(k + 1) % 4][0], aR=DANCE[(k + 1) % 4][1], mouth="grin", eyes="happy", bob=bb(T, 18))
    if T < 160.9:
        zp.update(holdR=lambda d: document(d, 0, -120, 0.45, 0.1)) if k in (1, 3) else None
    # accents
    if T >= HUI[1]:
        for w in poses:
            poses[w]["look"] = (0, 0.2)
        if T < HUI[2]:
            poses["kupe"]["hr"] = 2 * math.pi * ease_out(prog(T, HUI[1], 0.35))
            poses["bankok"]["hr"] = -0.25
            poses["nagano"]["hr"] = 0.2
            zp["hr"] = -0.15
    if HUI[2] <= T < HUI[3]:
        for w in poses:
            poses[w].update(aL=(2.8, 0.1), aR=(2.8, 0.1), dy=-120 * math.sin(prog(T, HUI[2], 0.5) * math.pi))
        zp.update(aL=(2.8, 0.1), aR=(2.8, 0.1))
    if T >= HUI[3]:
        poses["nagano"].update(aR=(1.3, -0.3), aL=(0.4, -1.9), mouth="smirk", bob=0)
        poses["kupe"].update(aL=(2.7, 0.2), aR=(1.2, 1.5), mouth="grin", bob=0)
        poses["bankok"].update(aL=(0.4, -1.9), aR=(0.4, -1.9), bob=0)
        zp.update(aL=(2.6, 0.4), aR=(2.6, 0.4), bob=bb(T, 6))
    xs = {"bankok": 900, "nagano": 200, "kupe": 760}
    char(d, "bankok", xs["bankok"], 1690 + poses["bankok"].pop("dy", 0), 0.6, True, T=T, **poses["bankok"])
    char(d, "zhora", 500, 1800, 0.82, T=T, **zp)
    char(d, "nagano", xs["nagano"], 1830 + poses["nagano"].pop("dy", 0), 0.66, T=T, **poses["nagano"])
    char(d, "kupe", xs["kupe"], 1860 + poses["kupe"].pop("dy", 0), 0.66, True, T=T, **poses["kupe"])
    c.restore()
    # text slams
    if T < HUI[0]:
        cur = [cw for cw in CHORUS_WORDS if T >= cw[0]]
        if cur:
            t0, wd = cur[-1]
            if T < t0 + 1.4:
                sc = 1 + 1.2 * (1 - ease_out(prog(T, t0, 0.15)))
                ptext(d, wd, 540, 330, px=13 if len(wd) > 7 else 16, rot=-0.05 if wd == "ЗАСТРАХУЙ" else 0.05, scale=sc)
    if HUI[0] <= T < HUI[1]:
        ptext(d, "ХУЙ!", 540, 330, px=22, scale=1 + 1.5 * (1 - ease_out(prog(T, HUI[0], 0.12))), rot=-0.1)
    if HUI[1] <= T < HUI[2]:
        ptext(d, "ХУЙ!", 300, 400, px=18, scale=1 + 1.5 * (1 - ease_out(prog(T, HUI[1], 0.12))), rot=0.15)
    if HUI[2] <= T < HUI[3]:
        ptext(d, "ХУЙ!", 780, 380, px=18, scale=1 + 1.5 * (1 - ease_out(prog(T, HUI[2], 0.12))), rot=-0.2, color=RED)
    if T >= HUI[3]:
        s = 1 + 1.6 * (1 - ease_out(prog(T, HUI[3], 0.14)))
        ptext(d, "ЗАСТРАХУЙ", 540, 260, px=11.5, scale=s, rot=-0.04 + 0.01 * math.sin(T * 9))
        ptext(d, "БРАТУХУ", 540, 470, px=14, scale=1 + 1.6 * (1 - ease_out(prog(T, HUI[3] + 0.08, 0.14))) if T >= HUI[3] + 0.08 else 0, rot=0.04 - 0.01 * math.sin(T * 9))


# ======================================================================== timeline
SCENES = [
    (30.70, 51.44, sc_intro),
    (51.44, 61.40, sc_ad),
    (61.40, 63.92, sc_idea),
    (63.92, 68.38, sc_phone),
    (68.38, 71.75, sc_office_ring),
    (71.75, 74.25, sc_nag_call),
    (74.25, 74.98, sc_oper_close),
    (74.98, 76.70, sc_nag_call),
    (76.70, 81.95, sc_split),
    (81.95, 87.15, sc_package),
    (87.15, 89.55, sc_gauge),
    (89.55, 92.35, sc_lyam),
    (92.35, 97.30, sc_hangup),
    (97.30, 110.00, sc_plan),
    (110.00, 112.72, sc_monday),
    (112.72, 116.60, sc_break_in),
    (116.60, 117.96, sc_ultimatum),
    (117.96, 123.00, sc_chase),
    (123.00, 125.44, sc_cops),
    (125.44, 128.00, sc_hole),
    (128.00, 135.64, sc_awkward),
    (135.64, 138.04, sc_point),
    (138.04, 143.24, sc_site),
    (143.24, 145.76, sc_vote),
    (145.76, 148.52, sc_walk),
    (148.52, 150.96, sc_sign),
    (150.96, 153.40, sc_serious),
    (153.40, 999.0, sc_chorus),
]

# cut points that get a quick white flash / shake
FLASH = [51.44, 53.7, 61.40, 89.9, 104.96, 110.0, 112.72, 115.4, 117.96, 127.28, 138.04, 153.40, 160.94, 162.22, 162.82]
SHAKE = [(62.08, 0.3, 10), (90.95, 0.5, 26), (100.95, 0.35, 16), (106.3, 0.3, 14), (114.02, 0.35, 18), (115.4, 0.8, 24),
         (121.6, 0.3, 18), (139.84, 0.3, 14), (140.9, 0.3, 12), (150.18, 0.35, 20), (152.32, 0.3, 14),
         (153.62, 0.25, 14), (155.24, 0.25, 14), (157.94, 0.25, 14), (160.32, 0.25, 14),
         (160.94, 0.25, 22), (161.62, 0.25, 22), (162.22, 0.25, 22), (162.82, 0.4, 28)]


def scene_at(T):
    for a, b, fn in SCENES:
        if a <= T < b:
            return fn
    return SCENES[-1][2]
