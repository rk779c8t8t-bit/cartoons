"""Props and set pieces."""
import math
from engine import *


def albatross_logo(d, x, y, s=1.0, col=BLACK, flap=0.0):
    """simple gull-like 'M' logo"""
    d.push(x, y, s)
    k = 1 + 0.25 * flap
    pts = []
    for i in range(21):
        u = i / 20
        a = u * math.pi
        pts.append((-150 + u * 150, -math.sin(a) * 38 * k + u * 18))
    pts2 = [(-p[0], p[1]) for p in reversed(pts)]
    path = pts + pts2[1:]
    d.line(path, color=col, lw=22)
    d.pop()


def money_stack(d, x, y, s=1.0, n=1):
    d.push(x, y, s)
    for i in range(n):
        yy = -i * 34
        d.rect(-90, yy - 34, 180, 34, fill=G1, lw=5)
        d.rect(-26, yy - 34, 52, 34, fill=WHITE, lw=4)
        d.line([(-80, yy - 17), (-40, yy - 17)], lw=3, color=G3)
        d.line([(40, yy - 17), (80, yy - 17)], lw=3, color=G3)
    d.pop()


def bill(d, x, y, s=1.0, rot=0.0):
    d.push(x, y, s, rot)
    d.rect(-70, -34, 140, 68, fill=G1, lw=5)
    d.ell(0, 0, 22, 22, fill=WHITE, lw=4)
    ptext(d, "$", 0, 0, px=3.5, box=False, size=9)
    d.pop()


def coin(d, x, y, s=1.0, ph=0.0):
    d.push(x, y, s)
    d.ell(0, 0, 30 * abs(math.cos(ph)) + 4, 30, fill=G1, lw=5)
    d.pop()


def lightbulb(d, x, y, s=1.0, on=1.0, T=0.0):
    d.push(x, y, s)
    if on > 0.5:
        for i in range(10):
            a = i / 10 * 2 * math.pi + T * 0.8
            r0, r1 = 120, 160 + 20 * math.sin(T * 20 + i)
            d.line([(math.cos(a) * r0, math.sin(a) * r0 - 20), (math.cos(a) * r1, math.sin(a) * r1 - 20)], lw=9)
    d.ell(0, -20, 85, 90, fill=WHITE if on > 0.5 else G2, lw=8)
    d.line([(-25, 30), (-10, -10), (10, 20), (25, -10)], lw=5)
    d.rect(-40, 60, 80, 55, fill=G3, lw=7)
    d.line([(-40, 78), (40, 78)], lw=4); d.line([(-40, 96), (40, 96)], lw=4)
    d.pop()


def cloud(d, x, y, w, h, fill=WHITE, tail=None):
    """thought cloud; tail=(tx,ty) small bubbles toward."""
    n = 11
    pts = []
    for i in range(n * 6):
        a = i / (n * 6) * 2 * math.pi
        bump = abs(math.sin(a * n / 2)) * 0.12
        pts.append((x + math.cos(a) * w / 2 * (1 + bump), y + math.sin(a) * h / 2 * (1 + bump)))
    if tail:
        tx, ty = tail
        for k, r in ((0.55, 26), (0.78, 18), (0.95, 11)):
            d.ell(lerp(x, tx, k), lerp(y + h * 0.35, ty, k), r, r * 0.8, fill=fill, lw=6)
    d.shape(pts, fill=fill, lw=8, sub=False)


def bubble(d, x, y, w, h, text, tail=(0, 80), px=7, s=1.0, rot=0.0):
    if s <= 0.01:
        return
    d.push(x, y, s, rot)
    tx, ty = tail
    d.shape([(-w * 0.12, h * 0.38), (tx, ty), (w * 0.12, h * 0.36)], fill=WHITE, lw=7)
    d.ell(0, 0, w / 2, h / 2, fill=WHITE, lw=7)
    d.ell(0, 0, w / 2 - 3, h / 2 - 3, fill=WHITE, stroke=None, lw=0)
    ptext(d, text, 0, 0, px=px, box=False)
    d.pop()


def sweat(d, x, y, s=1.0):
    d.push(x, y, s)
    d.shape([(0, -30), (16, 4), (12, 18), (0, 24), (-12, 18), (-16, 4)], fill=WHITE, lw=5)
    d.pop()


def note(d, x, y, s=1.0):
    d.push(x, y, s)
    d.ell(0, 0, 18, 13, fill=BLACK, lw=0, rot=-0.4)
    d.line([(14, -4), (14, -60), (40, -48)], lw=7)
    d.pop()


def smoke(d, x, y, T, t0=0.0, n=4, s=1.0):
    for i in range(n):
        u = ((T - t0) * 0.6 + i / n) % 1.0
        r = (14 + u * 40) * s
        d.ell(x + math.sin(u * 6 + i) * 30 * s, y - u * 260 * s, r, r * 0.8, fill=WHITE, lw=5, alpha=1 - u)


def speed_lines(d, T, n=14, horiz=True, col=BLACK, w=W, h=H, seed=1):
    for i in range(n):
        u = (T * 3 + hsh(i, seed)) % 1.0
        y = hsh(i, seed + 5) * h
        x = w * (1.2 - u * 1.6)
        L = 120 + hsh(i, seed + 9) * 260
        if horiz:
            d.line([(x, y), (x + L, y)], lw=6, color=col, alpha=0.8)
        else:
            d.line([(y * w / h, x * h / w), (y * w / h, x * h / w + L)], lw=6, color=col, alpha=0.8)


def sunburst(d, x, y, T, n=16, r=2200, col=G1, col2=WHITE, speed=0.4):
    d.c.save()
    d.c.translate(x, y)
    d.c.rotate(T * speed)
    d.c.set_source_rgb(*col2)
    d.c.paint()
    d.c.set_source_rgb(*col)
    for i in range(n):
        a0 = i / n * 2 * math.pi
        a1 = a0 + math.pi / n
        d.c.move_to(0, 0)
        d.c.line_to(math.cos(a0) * r, math.sin(a0) * r)
        d.c.line_to(math.cos(a1) * r, math.sin(a1) * r)
        d.c.close_path()
    d.c.fill()
    d.c.restore()


def boombox(d, x, y, s, T, disc_out=0.0):
    d.push(x, y, s)
    pump = 1 + 0.08 * beat_bump(T, 2, 8)
    d.line([(-150, -170), (-120, -230), (120, -230), (150, -170)], lw=12)
    d.line([(150, -175), (190, -300)], lw=5)  # antenna
    d.ell(190, -300, 8, 8, fill=BLACK, lw=0)
    d.rrect(-230, -175, 460, 190, 22, fill=G2)
    d.rect(-230, -175, 460, 40, fill=G3, lw=6)
    for sx in (-140, 140):
        d.ell(sx, -40, 70 * pump, 70 * pump, fill=G4, lw=7)
        d.ell(sx, -40, 42 * pump, 42 * pump, fill=G3, lw=6)
        d.ell(sx, -40, 14, 14, fill=BLACK, lw=0)
    d.rrect(-55, -110, 110, 120, 10, fill=WHITE, lw=6)
    # cd
    cy = -60 - disc_out * 220
    d.ell(0, cy, 42, 42, fill=G1, lw=5)
    d.ell(0, cy, 10, 10, fill=WHITE, lw=4)
    d.line([(-22, cy - 14), (-8, cy - 30)], lw=3, color=WHITE)
    for i in range(4):
        d.rect(-50 + i * 26, -165, 18, 18, fill=WHITE, lw=4)
    d.pop()


def magazine(d, x, y, s=1.0, page=0.0, cover="ЖУРНАЛ"):
    d.push(x, y, s)
    d.rect(-130, -90, 130, 180, fill=WHITE, lw=6)
    d.rect(0, -90, 130, 180, fill=WHITE, lw=6)
    for k in range(5):
        d.line([(-115, -60 + k * 26), (-20, -60 + k * 26)], lw=4, color=G3)
    d.rect(15, -70, 100, 70, fill=G2, lw=4)
    d.line([(15, 20), (110, 20)], lw=4, color=G3); d.line([(15, 44), (90, 44)], lw=4, color=G3)
    if 0 < page < 1:
        w = 130 * math.cos(page * math.pi)
        d.shape([(0, -90), (w, -96), (w, 96), (0, 90)], fill=G1, lw=6)
    d.pop()


def phone_mobile(d, x, y, s=1.0, digits="", pressed=None, rot=0.0):
    d.push(x, y, s, rot)
    d.rrect(-170, -360, 340, 720, 60, fill=G3, lw=10)
    d.rect(-40, -420, 30, 70, fill=G4, lw=7)  # antenna
    d.rrect(-120, -290, 240, 200, 16, fill=G1, lw=8)
    if digits:
        ptext(d, digits, 0, -190, px=6.5 if len(digits) < 7 else 5.5, box=False, size=9)
    keys = "123456789*0#"
    for i, k in enumerate(keys):
        kx = -95 + (i % 3) * 95
        ky = -20 + (i // 3) * 82
        pr = pressed == k
        d.rrect(kx - 36, ky - 28 + (6 if pr else 0), 72, 56, 14, fill=WHITE if not pr else G2, lw=6)
        ptext(d, k, kx, ky + (6 if pr else 0), px=4.2, box=False, size=9)
    d.pop()


def handset(d):
    """landline/handset held at hand (local coords)."""
    d.rrect(-26, -95, 52, 190, 22, fill=G4, lw=6)
    d.ell(0, -80, 32, 22, fill=G4, lw=6)
    d.ell(0, 80, 32, 22, fill=G4, lw=6)


def mobile_small(d):
    d.rrect(-28, -60, 56, 120, 12, fill=G3, lw=6)
    d.rect(-18, -48, 36, 36, fill=G1, lw=4)


def folder(d, x=0, y=0, s=1.0, label="ДОКУМЕНТЫ", rot=0.0):
    d.push(x, y, s, rot)
    d.shape([(-130, -95), (-40, -95), (-25, -110), (40, -110), (50, -95), (130, -95), (130, 95), (-130, 95)], fill=G2, lw=7)
    d.rect(-100, -40, 200, 60, fill=WHITE, lw=5)
    ptext(d, label, 0, -10, px=3.2, box=False, size=9)
    d.pop()


def document(d, x, y, s=1.0, rot=0.0, title="ПОЛИС", name="ЖОРА", stamp=0.0, sign=0.0):
    d.push(x, y, s, rot)
    d.rect(-150, -200, 300, 400, fill=WHITE, lw=7)
    ptext(d, title, 0, -150, px=5, box=False, size=9)
    albatross_logo(d, 0, -90, 0.28)
    ptext(d, name, 0, -30, px=7, box=False, size=9)
    for k in range(4):
        d.line([(-110, 30 + k * 28), (110 - (k % 2) * 40, 30 + k * 28)], lw=4, color=G3)
    if sign > 0:
        n = int(12 * clamp(sign))
        pts = [(-100 + i * 14, 170 + math.sin(i * 1.9) * 16) for i in range(n + 1)]
        if len(pts) > 1:
            d.line(pts, lw=5)
    if stamp > 0:
        sc = 1 + 1.5 * (1 - clamp(stamp * 4))
        d.push(70, 140, sc, -0.3)
        d.c.set_source_rgba(*RED, 0.85)
        d.c.set_line_width(7)
        d.c.arc(0, 0, 55, 0, 2 * math.pi)
        d.c.stroke()
        ptext(d, "ОДОБРЕНО", 0, 0, px=2.6, box=False, color=RED, size=9)
        d.pop()
    d.pop()


def stamp_tool(d, x, y, s=1.0):
    d.push(x, y, s)
    d.ell(0, -150, 40, 40, fill=G3)
    d.rect(-14, -120, 28, 70, fill=G4)
    d.rect(-60, -55, 120, 55, fill=BLACK)
    d.pop()


def calendar(d, x, y, s=1.0, text="ПН", flip=0.0):
    d.push(x, y, s)
    d.rect(-150, -170, 300, 340, fill=WHITE, lw=8)
    d.rect(-150, -170, 300, 70, fill=BLACK, lw=8)
    for i in range(5):
        d.ell(-110 + i * 55, -135, 9, 9, fill=WHITE, lw=0)
    ptext(d, text, 0, 20, px=16, box=False, size=11)
    if 0 < flip < 1:
        h = 270 * math.cos(flip * math.pi)
        d.shape([(-150, -100), (150, -100), (150, -100 + h), (-150, -100 + h)], fill=G1, lw=7)
    d.pop()


def car(d, x, y, s=1.0, crashed=0.0, police=False, flip=False, T=0.0, wheel=0.0):
    d.push(x, y, s, sx=-1 if flip else 1)
    k = crashed
    body = [(-260 + 60 * k, -40), (-250 + 60 * k, -120 + 20 * k), (-120, -130), (-80, -220 + 30 * k), (100, -220), (150, -130),
            (260, -120), (270, -40)]
    d.shape(body, fill=WHITE if police else G2, lw=8)
    d.shape([(-60, -130), (-40, -200 + 30 * k), (20, -200), (20, -130)], fill=G1, lw=6)
    d.shape([(40, -130), (40, -200), (90, -200), (125, -130)], fill=G1, lw=6)
    if police:
        d.rect(-260, -95, 530, 30, fill=G3, lw=5)
        ptext(d, "ПОЛИЦИЯ", 0, -160 + 80, px=3.2, box=False, size=9)
        d.rect(-30, -250, 70, 30, fill=G4 if int(T * 6) % 2 else WHITE, lw=6)
    if k > 0.3:
        d.line([(-200, -110), (-160, -70), (-190, -50)], lw=5)
        d.line([(-120, -200 + 30 * k), (-90, -170)], lw=4)
    for wx in (-160, 170):
        d.push(wx, -30, 1, wheel)
        d.ell(0, 0, 50, 50, fill=BLACK, lw=6)
        d.ell(0, 0, 20, 20, fill=G2, lw=5)
        d.line([(0, -20), (0, 20)], lw=4)
        d.pop()
    d.pop()


def house_icon(d, x, y, s=1.0):
    d.push(x, y, s)
    d.shape([(-110, -20), (0, -120), (110, -20)], fill=G4)
    d.rect(-80, -20, 160, 130, fill=WHITE)
    d.rect(-25, 40, 50, 70, fill=G3, lw=6)
    d.rect(35, 5, 34, 34, fill=G1, lw=5)
    d.pop()


def cross_icon(d, x, y, s=1.0, col=WHITE):
    d.push(x, y, s)
    d.shape([(-35, -100), (35, -100), (35, -35), (100, -35), (100, 35), (35, 35), (35, 100), (-35, 100), (-35, 35), (-100, 35), (-100, -35), (-35, -35)], fill=col, lw=9)
    d.pop()


def meteor(d, x, y, s=1.0, T=0.0):
    d.push(x, y, s)
    for i in range(3):
        d.line([(-40 - i * 20, -40 + i * 26), (-200 - i * 30, -200 + i * 30)], lw=9)
    d.ell(0, 0, 70, 62, fill=G3, lw=8)
    d.ell(-18, -12, 14, 12, fill=G4, lw=4)
    d.ell(22, 18, 10, 9, fill=G4, lw=4)
    d.pop()


def boom(d, x, y, s=1.0, T=0.0, text="БАМ!"):
    d.push(x, y, s, 0.1 * math.sin(T * 30))
    pts = []
    for i in range(24):
        a = i / 24 * 2 * math.pi
        r = 170 if i % 2 == 0 else 105
        pts.append((math.cos(a) * r, math.sin(a) * r * 0.8))
    d.shape(pts, fill=WHITE, lw=9, sub=False)
    ptext(d, text, 0, 0, px=8, box=False)
    d.pop()


def bed(d, x, y, s=1.0):
    d.push(x, y, s)
    d.rect(-200, -60, 400, 60, fill=WHITE)
    d.rect(-210, -170, 30, 230, fill=G3); d.rect(180, -120, 30, 180, fill=G3)
    d.rrect(-180, -110, 110, 50, 20, fill=WHITE)
    d.shape([(-80, -90), (180, -90), (180, -50), (-80, -50)], fill=hatch_pattern(WHITE, G2, 18, 4), lw=6)
    d.line([(-170, 0), (-170, 60)], lw=10); d.line([(170, 0), (170, 60)], lw=10)
    d.pop()


def thermometer(d, x, y, s=1.0, rot=0.3):
    d.push(x, y, s, rot)
    d.rrect(-16, -120, 32, 200, 16, fill=WHITE, lw=6)
    d.ell(0, 90, 28, 28, fill=G4, lw=6)
    d.rect(-6, -40, 12, 120, fill=G4, lw=0)
    d.pop()


def tombstone(d, x, y, s=1.0):
    d.push(x, y, s)
    pts = [(-110, 0), (-110, -170)] + [(math.cos(a) * 110, -170 - math.sin(a) * 100) for a in [math.pi * (1 - i / 12) for i in range(13)]] + [(110, 0)]
    d.shape(pts, fill=G2, lw=9)
    ptext(d, "R.I.P.", 0, -150, px=6, box=False, size=9)
    d.line([(-60, -80), (60, -80)], lw=5, color=G4)
    d.rect(-160, -10, 320, 30, fill=G3)
    d.pop()


def gauge(d, x, y, s=1.0, v=0.0):
    d.push(x, y, s)
    d.ell(0, 0, 220, 220, fill=WHITE, lw=10, a0=math.pi, a1=2 * math.pi)
    d.line([(-220, 0), (220, 0)], lw=10)
    for i in range(7):
        a = math.pi + math.pi * i / 6
        d.line([(math.cos(a) * 180, math.sin(a) * 180), (math.cos(a) * 210, math.sin(a) * 210)], lw=7)
    d.c.save()
    d.c.set_source(hatch_pattern(WHITE, G4, 14, 5))
    d.c.move_to(0, 0)
    d.c.arc(0, 0, 175, -math.pi * 0.25, 0)
    d.c.close_path()
    d.c.fill()
    d.c.restore()
    a = math.pi + math.pi * clamp(v)
    d.line([(0, 0), (math.cos(a) * 170, math.sin(a) * 170)], lw=12)
    d.ell(0, 0, 22, 22, fill=BLACK, lw=0)
    d.pop()


def dog(d, x, y, s=1.0, flip=False, T=0.0, jaw=0.0, run=None, angry=1.0, cloth=False, wag=0.0, sit=False):
    """the stafford. origin at ground center."""
    d.push(x, y, s, sx=-1 if flip else 1)
    ph = run * 2 * math.pi if run is not None else 0
    by = -abs(math.sin(ph)) * 30 if run is not None else 0
    # tail
    ta = 0.6 + 0.5 * math.sin(T * 25) * wag
    d.line([(-170, -190 + by), (-170 - math.cos(ta) * 70, -190 + by - math.sin(ta) * 70)], lw=14)
    # legs
    for lx, off in ((-130, 0), (-90, math.pi), (110, math.pi), (150, 0)):
        a = 0.6 * math.sin(ph + off) if run is not None else 0
        if sit and lx < 0:
            d.limb([(lx, -120 + by), (lx + 40, -40)], 36, fill=WHITE)
            continue
        d.limb([(lx, -130 + by), (lx + math.sin(a) * 90, -10)], 36, fill=WHITE)
    d.rrect(-190, -270 + by + (40 if sit else 0), 360, 160, 70, fill=WHITE, lw=9)
    # muscle lines
    d.line([(-60, -240 + by), (-40, -200 + by)], lw=5); d.line([(40, -245 + by), (70, -205 + by)], lw=5)
    # head
    hx, hy = 210, -300 + by + (20 if sit else 0)
    d.push(hx, hy, 1, -0.08 + 0.05 * math.sin(T * 9) * angry)
    d.shape([(-40, -110), (-10, -170), (20, -100)], fill=WHITE, lw=8)  # ear
    d.shape([(60, -110), (100, -165), (110, -95)], fill=WHITE, lw=8)
    d.rrect(-110, -120, 260, 190, 70, fill=WHITE, lw=9)
    # eye patch
    d.ell(30, -40, 52, 46, fill=BLACK, lw=0)
    d.ell(34, -40, 24, 24, fill=WHITE, lw=4)
    d.ell(42, -38, 9, 10, fill=BLACK, lw=0)
    d.ell(110, -40, 15, 15, fill=WHITE, lw=5)
    d.ell(112, -38, 6, 6, fill=BLACK, lw=0)
    if angry > 0.3:
        d.line([(-10, -100), (80, -60)], lw=10)
        d.line([(90, -70), (140, -78)], lw=8)
    d.ell(150, -10, 18, 14, fill=BLACK, lw=0)  # nose
    # jaw
    jo = clamp(jaw) * 70
    d.shape([(-60, 20), (150, 20), (150, 30 + jo), (-40, 30 + jo)], fill=BLACK, lw=7)
    # teeth zigzag
    top = [(-50 + i * 25, 20 + (22 if i % 2 else 0)) for i in range(9)]
    d.shape(top + [(150, 20)], fill=WHITE, lw=4)
    bot = [(-30 + i * 22, 30 + jo - (20 if i % 2 else 0)) for i in range(9)]
    d.shape(bot + [(150, 30 + jo)], fill=WHITE, lw=4)
    if cloth:
        d.shape([(60, 20 + jo * 0.5), (150, 10), (190, 50), (130, 90), (70, 70)], fill=G3, lw=6)
        d.line([(150, 10), (160, 40), (190, 50)], lw=3)
    d.pop()
    # collar with spikes
    d.rrect(105, -250 + by, 50, 150, 18, fill=BLACK, lw=4)
    for k in range(3):
        d.shape([(155, -230 + by + k * 45), (190, -215 + by + k * 45), (155, -200 + by + k * 45)], fill=WHITE, lw=4)
    d.pop()


def door(d, x, y, s=1.0, open_=0.0, num="13", dark_eyes=0.0, T=0.0):
    """apartment door; origin bottom center; open_ 0..1"""
    d.push(x, y, s)
    d.rect(-150, -520, 300, 520, fill=BLACK, lw=10)
    if dark_eyes > 0:
        for sx in (-50, 30):
            d.ell(sx, -300, 22 * dark_eyes, 12 * dark_eyes, fill=WHITE, lw=0)
            d.ell(sx + 4, -300, 6 * dark_eyes, 8 * dark_eyes, fill=BLACK, lw=0)
    w = 300 * (1 - open_ * 0.82)
    d.shape([(-150, -520), (-150 + w, -540 * (1 - open_ * 0.05) + 20 * open_), (-150 + w, 20 * open_), (-150, 0)], fill=G2, lw=9)
    if open_ < 0.5:
        d.rect(-150 + w * 0.4, -470, w * 0.2, 60, fill=WHITE, lw=5)
        ptext(d, num, -150 + w * 0.5, -440, px=4, box=False, size=9)
        d.ell(-150 + w * 0.85, -260, 12, 12, fill=BLACK, lw=0)
        for k in range(1, 6):
            d.line([(-150 + w * 0.1, -520 + k * 85), (-150 + w * 0.9, -520 + k * 85)], lw=3, color=G3)
    d.pop()


def crowbar(d):
    d.line([(0, 0), (0, -170), (-26, -196)], lw=12, color=G4)


def brick(d, x, y, s=1.0, rot=0.0):
    d.push(x, y, s, rot)
    d.rect(-60, -26, 120, 52, fill=G3, lw=6)
    d.line([(-60, 0), (60, 0)], lw=3, color=G4)
    d.pop()


def hammer(d, x, y, s=1.0, rot=0.0):
    d.push(x, y, s, rot)
    d.rect(-10, -20, 20, 150, fill=G1, lw=6)
    d.rect(-50, -50, 100, 40, fill=G4, lw=6)
    d.pop()


def jar(d, x, y, s=1.0, label="НА ЧЁРНЫЙ\nДЕНЬ", fill_=1.0):
    d.push(x, y, s)
    d.rrect(-110, -260, 220, 260, 40, fill=WHITE, lw=8)
    if fill_ > 0:
        h = 200 * fill_
        d.rect(-95, -15 - h, 190, h, fill=G2, lw=5)
        for k in range(int(fill_ * 5)):
            d.line([(-95, -15 - k * 40), (95, -15 - k * 40)], lw=3, color=G3)
    d.rect(-80, -290, 160, 36, fill=G4, lw=7)
    d.rect(-90, -180, 180, 80, fill=WHITE, lw=5)
    ptext(d, label, 0, -140, px=3.0, box=False, size=9)
    d.pop()


def crane(d, x, y, s, T, swing=0.0):
    d.push(x, y, s)
    # tower
    for k in range(9):
        yy = -k * 130
        d.line([(-40, yy), (40, yy - 130)], lw=5); d.line([(40, yy), (-40, yy - 130)], lw=5)
    d.line([(-40, 0), (-40, -1170)], lw=8); d.line([(40, 0), (40, -1170)], lw=8)
    # jib
    d.line([(-300, -1170), (900, -1170)], lw=10)
    d.line([(-300, -1230), (900, -1230)], lw=6)
    for k in range(13):
        xx = -300 + k * 100
        d.line([(xx, -1170), (xx + 50, -1230), (xx + 100, -1170)], lw=4)
    d.rect(-300, -1200, 120, 120, fill=G4, lw=7)
    # hook cable
    hx = 640
    cx = hx + math.sin(swing) * 520
    cy = -1170 + math.cos(swing) * 520
    d.line([(hx, -1170), (cx, cy)], lw=4)
    d.push(cx, cy, 1, swing * 0.5)
    d.line([(-80, 60), (0, 0), (80, 60)], lw=4)
    for i in range(3):
        for j in range(2):
            d.rect(-80 + i * 54, 60 + j * 40, 54, 40, fill=G3, lw=5)
    d.pop()
    d.pop()


def scaffold(d, x0, y0, w, h, step=180):
    for xx in range(int(x0), int(x0 + w) + 1, step):
        d.line([(xx, y0), (xx, y0 - h)], lw=6, color=G4)
    for yy in range(int(y0), int(y0 - h) - 1, -step):
        d.line([(x0, yy), (x0 + w, yy)], lw=6, color=G4)
        d.rect(x0, yy - 18, w, 18, fill=G2, lw=4)


def panel_house(d, x, y, w, h, T=0.0, col=G3, seed=1):
    d.rect(x, y - h, w, h, fill=col, lw=8)
    cols = int(w // 110)
    rows = int(h // 130)
    for i in range(cols):
        for j in range(rows):
            wx = x + 25 + i * 110
            wy = y - h + 30 + j * 130
            lit = hsh(i, j, seed) > 0.7
            d.rect(wx, wy, 60, 80, fill=G1 if lit else G4, lw=5)
            if hsh(i, j, seed + 3) > 0.75:
                d.rect(wx - 10, wy + 80, 80, 26, fill=G2, lw=4)


def lamp(d, x, y, T, s=1.0, L=260):
    a = 0.12 * math.sin(T * 2.1)
    ex, ey = x + math.sin(a) * L, y + math.cos(a) * L
    d.line([(x, y), (ex, ey)], lw=4)
    d.ell(ex, ey + 30 * s, 34 * s, 38 * s, fill=WHITE, lw=6)
    d.rect(ex - 14 * s, ey - 6, 28 * s, 22 * s, fill=G3, lw=5)
