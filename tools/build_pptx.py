"""Сборка редактируемой презентации Red_Bull_Racing_Presentation.pptx (16:9).

Каждый элемент — отдельный объект PowerPoint: фото, текстовые поля, фигуры, векторная схема болида,
нативная диаграмма. Анимации и переходы — стандартные средства PowerPoint (см. pptx_anim.py).
Координаты задаются в «пикселях» сцены 1920×1080, как в веб-версии (1 px = 6350 EMU).

Запуск: python3 tools/build_pptx.py"""
import json, os, re, subprocess, sys, math
from PIL import Image
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
from pptx.opc.package import Part
from pptx.opc.packuri import PackURI
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from lxml import etree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pptx_anim import Timeline, set_transition, NS_A

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
WEB = os.path.join(ROOT, "Red_Bull_Racing_Web")
IMG = os.path.join(WEB, "assets", "img")
OUT = os.path.join(ROOT, "Red_Bull_Racing_Presentation.pptx")
CREDITS = {c["file"]: c for c in json.load(open(os.path.join(ROOT, "tools", "credits.json")))}

# фирменная палитра (как в веб-версии)
INK, NAVY, NAVY2, BLUE, BLUE2 = "05091A", "0B1638", "121F4D", "1E41FF", "3671C6"
RED, YELLOW, WHITE, MUTED = "E8002D", "FFC906", "FFFFFF", "A9B4D6"
DISPLAY, BODY, HEAVY, NUM = "Impact", "Arial", "Arial Black", "Impact"

def E(px): return Emu(int(round(px * 6350)))
def rgb(h): return RGBColor.from_string(h)
def qn(tag):
    pre, t = tag.split(":")
    return "{%s}%s" % ({"a": NS_A, "p": "http://schemas.openxmlformats.org/presentationml/2006/main"}[pre], t)


# ------------------------------------------------------------------ helpers
def name(shape, n):
    shape.name = n
    return shape

def no_line(sh):
    sh.line.fill.background()
    return sh

def solid(sh, hexc, alpha=None):
    sh.fill.solid(); sh.fill.fore_color.rgb = rgb(hexc)
    if alpha is not None:
        clr = sh.fill._xPr.find(qn("a:solidFill")).find(qn("a:srgbClr"))
        a = etree.SubElement(clr, qn("a:alpha")); a.set("val", str(int(alpha * 100000)))
    return sh

def gradient(sh, stops, angle=90, radial=False):
    """stops: [(pos 0..1, hex, alpha 0..1)]; angle — направление линейного градиента в градусах."""
    spPr = sh.fill._xPr
    for tag in ("a:solidFill", "a:gradFill", "a:noFill", "a:blipFill", "a:pattFill"):
        for el in spPr.findall(qn(tag)): spPr.remove(el)
    g = etree.Element(qn("a:gradFill")); g.set("rotWithShape", "1")
    gl = etree.SubElement(g, qn("a:gsLst"))
    for pos, hexc, al in stops:
        gs = etree.SubElement(gl, qn("a:gs")); gs.set("pos", str(int(pos * 100000)))
        c = etree.SubElement(gs, qn("a:srgbClr")); c.set("val", hexc)
        if al < 1:
            a = etree.SubElement(c, qn("a:alpha")); a.set("val", str(int(al * 100000)))
    if radial:
        p = etree.SubElement(g, qn("a:path")); p.set("path", "circle")
        f = etree.SubElement(p, qn("a:fillToRect"))
        for k in "ltrb": f.set(k, "50000")
    else:
        l = etree.SubElement(g, qn("a:lin")); l.set("ang", str(int(angle * 60000))); l.set("scaled", "0")
    # gradFill должен стоять сразу после геометрии
    geom = spPr.find(qn("a:prstGeom"))
    if geom is None: geom = spPr.find(qn("a:custGeom"))
    geom.addnext(g)
    return sh

def rect(sl, x, y, w, h, fill=None, alpha=None, shape=MSO_SHAPE.RECTANGLE, nm=None, line=None, lw=1):
    sh = sl.shapes.add_shape(shape, E(x), E(y), E(w), E(h))
    if fill: solid(sh, fill, alpha)
    else: sh.fill.background()
    if line:
        sh.line.color.rgb = rgb(line); sh.line.width = E(lw)
    else:
        no_line(sh)
    sh.shadow.inherit = False
    if sh.has_text_frame: sh.text_frame.text = ""
    if nm: sh.name = nm
    return sh

def text(sl, x, y, w, h, runs, align="l", anchor="t", spacing=None, line=None, nm=None, wrap=True):
    """runs: список абзацев; абзац — список кортежей (текст, px, цвет, шрифт, bold[, outline])"""
    tb = sl.shapes.add_textbox(E(x), E(y), E(w), E(h))
    tf = tb.text_frame; tf.word_wrap = wrap
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = {"t": MSO_ANCHOR.TOP, "m": MSO_ANCHOR.MIDDLE, "b": MSO_ANCHOR.BOTTOM}[anchor]
    tf.auto_size = None
    if isinstance(runs[0], tuple): runs = [runs]
    for i, para in enumerate(runs):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = {"l": PP_ALIGN.LEFT, "c": PP_ALIGN.CENTER, "r": PP_ALIGN.RIGHT}[align]
        if line: p.line_spacing = line
        for r in para:
            t, px, col, font, bold = r[:5]
            outline = r[5] if len(r) > 5 else None
            run = p.add_run(); run.text = t
            f = run.font; f.size = Pt(px / 2); f.name = font; f.bold = bold
            rPr = run._r.get_or_add_rPr()
            if spacing is not None: rPr.set("spc", str(int(spacing * 100)))
            if outline:
                # контурный текст: обводка без заливки
                ln = etree.Element(qn("a:ln")); ln.set("w", str(int(outline[1] * 6350)))
                sf = etree.SubElement(ln, qn("a:solidFill")); c = etree.SubElement(sf, qn("a:srgbClr")); c.set("val", outline[0])
                # по схеме DrawingML: сначала a:ln, затем заливка (a:noFill), затем шрифты
                rPr.insert(0, ln); rPr.insert(1, etree.Element(qn("a:noFill")))
            else:
                f.color.rgb = rgb(col)
            # латиница/кириллица одним шрифтом
            for tag in ("a:latin", "a:cs"):
                el = rPr.find(qn(tag))
                if el is None: el = etree.SubElement(rPr, qn(tag))
                el.set("typeface", font)
    if nm: tb.name = nm
    return tb

def pic(sl, fname, x, y, w, h, nm=None, focus=(0.5, 0.5)):
    """Фото с обрезкой «cover» — остаётся отдельным объектом, обрезку можно менять в PowerPoint."""
    path = os.path.join(IMG, fname)
    iw, ih = Image.open(path).size
    p = sl.shapes.add_picture(path, E(x), E(y), E(w), E(h))
    ar_img, ar_box = iw / ih, w / h
    if ar_img > ar_box:   # лишнее по ширине
        keep = ar_box / ar_img; extra = 1 - keep
        l = extra * focus[0]; p.crop_left, p.crop_right = l, extra - l
    elif ar_img < ar_box:
        keep = ar_img / ar_box; extra = 1 - keep
        t = extra * focus[1]; p.crop_top, p.crop_bottom = t, extra - t
    p.name = nm or ("Фото — " + fname)
    return p

def glow(sl, x, y, d, hexc, a=0.45, nm="Свечение"):
    sh = rect(sl, x, y, d, d, shape=MSO_SHAPE.OVAL, nm=nm)
    return gradient(sh, [(0, hexc, a), (0.65, hexc, 0)], radial=True)

def slash(sl, x, y, w, h=6, nm="Акцентная полоса"):
    sh = rect(sl, x, y, w, h, shape=MSO_SHAPE.PARALLELOGRAM, nm=nm)
    return gradient(sh, [(0, RED, 1), (1, YELLOW, 1)], angle=0)

def kicker(sl, x, y, t, nm="Надзаголовок"):
    s = slash(sl, x, y + 13, 56, 6)
    tb = text(sl, x + 74, y, 900, 34, [(t.upper(), 22, YELLOW, HEAVY, False)], spacing=6, nm=nm)
    return s, tb

def emblem(sl, cx, cy, size, nm="Эмблема RBR"):
    """Оригинальная эмблема проекта из редактируемых фигур, сгруппированная."""
    k = size / 200
    grp = sl.shapes.add_group_shape()
    sun = grp.shapes.add_shape(MSO_SHAPE.OVAL, E(cx + (42 - 100) * k), E(cy + (28 - 100) * k), E(116 * k), E(116 * k))
    solid(sun, YELLOW); no_line(sun); sun.name = "Эмблема — солнце"
    b1 = grp.shapes.add_shape(MSO_SHAPE.PARALLELOGRAM, E(cx + (2 - 100) * k), E(cy + (126 - 100) * k), E(184 * k), E(24 * k))
    solid(b1, RED); no_line(b1); b1.name = "Эмблема — красная полоса"
    b2 = grp.shapes.add_shape(MSO_SHAPE.PARALLELOGRAM, E(cx + (36 - 100) * k), E(cy + (160 - 100) * k), E(162 * k), E(14 * k))
    solid(b2, BLUE); no_line(b2); b2.name = "Эмблема — синяя полоса"
    t = grp.shapes.add_textbox(E(cx + (40 - 100) * k), E(cy + (58 - 100) * k), E(120 * k), E(60 * k))
    tf = t.text_frame; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; r = p.add_run(); r.text = "RBR"
    r.font.size = Pt(50 * k / 2 * 1.0); r.font.name = NUM; r.font.color.rgb = rgb(NAVY)
    t.name = "Эмблема — RBR"
    for s in (sun, b1, b2): s.shadow.inherit = False
    grp.name = nm
    return grp

def hud(sl, n, title):
    """Верхняя «панель» как в веб-версии: бренд, название раздела, номер и прогресс."""
    rect(sl, 0, 0, 1920, 5, fill="FFFFFF", alpha=0.08, nm="Прогресс — фон")
    bar = rect(sl, 0, 0, 1920 * n / 10, 5, nm="Прогресс")
    gradient(bar, [(0, BLUE, 1), (0.7, RED, 1), (1, YELLOW, 1)], angle=0)
    emblem(sl, 46, 40, 34, nm="Эмблема (мини)")
    text(sl, 74, 30, 520, 24, [("ORACLE RED BULL RACING", 13, WHITE, HEAVY, False)], spacing=3, nm="Бренд")
    text(sl, 660, 30, 600, 24, [(title.upper(), 13, MUTED, BODY, False)], align="c", spacing=4, nm="Раздел")
    text(sl, 1700, 24, 190, 32, [(f"{n:02d}", 20, YELLOW, NUM, False), (" / 10", 20, WHITE, NUM, False)], align="r", nm="Номер слайда")

def title(sl, x, y, parts, px=118, nm="Заголовок"):
    """parts: [(текст, цвет | ('outline', цвет))]"""
    runs = []
    for t, c in parts:
        if isinstance(c, tuple): runs.append((t.upper(), px, WHITE, DISPLAY, False, (c[1], 2)))
        else: runs.append((t.upper(), px, c, DISPLAY, False))
    return text(sl, x, y, 1700, px * 1.15, runs, nm=nm, wrap=False)

def notes(sl, body, files):
    cr = []
    for f in files:
        c = CREDITS.get(f)
        if c: cr.append(f"• {c['title']} — {c['author'] or 'см. страницу файла'}, {c['license']}, {c['url']}")
    sl.notes_slide.notes_text_frame.text = body + ("\n\nФото (Wikimedia Commons):\n" + "\n".join(cr) if cr else "")

def bg(sl, hexc=INK):
    f = sl.background.fill; f.solid(); f.fore_color.rgb = rgb(hexc)

def shade(sl, stops, angle, nm, x=0, y=0, w=1920, h=1080):
    return gradient(rect(sl, x, y, w, h, nm=nm), stops, angle)


# ------------------------------------------------------------------ векторный болид (вид сверху)
def sample_path(d, n=10):
    """Минимальный разбор SVG-пути (M L H V Q C Z, абсолютные координаты) → (точки, замкнут?)."""
    toks = re.findall(r"[MLHVQCZ]|-?\d+\.?\d*", d)
    pts, i, cmd, cur, closed = [], 0, None, (0, 0), False
    while i < len(toks):
        if re.match(r"[MLHVQCZ]", toks[i]): cmd = toks[i]; i += 1
        if cmd == "Z": closed = True; continue
        if cmd in "ML":
            cur = (float(toks[i]), float(toks[i + 1])); i += 2; pts.append(cur)
        elif cmd == "H": cur = (float(toks[i]), cur[1]); i += 1; pts.append(cur)
        elif cmd == "V": cur = (cur[0], float(toks[i])); i += 1; pts.append(cur)
        elif cmd == "Q":
            c, e = (float(toks[i]), float(toks[i + 1])), (float(toks[i + 2]), float(toks[i + 3])); i += 4
            for k in range(1, n + 1):
                t = k / n
                pts.append(((1 - t) ** 2 * cur[0] + 2 * (1 - t) * t * c[0] + t * t * e[0], (1 - t) ** 2 * cur[1] + 2 * (1 - t) * t * c[1] + t * t * e[1]))
            cur = e
        elif cmd == "C":
            c1, c2, e = (float(toks[i]), float(toks[i + 1])), (float(toks[i + 2]), float(toks[i + 3])), (float(toks[i + 4]), float(toks[i + 5])); i += 6
            for k in range(1, n + 1):
                t = k / n; u = 1 - t
                pts.append((u ** 3 * cur[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * e[0],
                            u ** 3 * cur[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * e[1]))
            cur = e
    return pts, closed

class Car:
    """Рисует схему болида фигурами PowerPoint. ox, oy — точка (0,0) машины в px слайда; k — масштаб."""
    NV, ST = "1B2A6B", "5F8BFF"

    def __init__(self, shapes, ox, oy, k):
        self.s, self.ox, self.oy, self.k, self.parts = shapes, ox, oy, k, {}

    def X(self, x): return self.ox + x * self.k
    def Y(self, y): return self.oy + y * self.k

    def _reg(self, part, sh):
        self.parts.setdefault(part, []).append(sh); return sh

    def poly(self, d, fill, line=None, lw=2, alpha=None, part="body", nm="Корпус"):
        pts, closed = sample_path(d)
        fb = self.s.build_freeform(E(self.X(pts[0][0])), E(self.Y(pts[0][1])), scale=1.0)
        fb.add_line_segments([(E(self.X(x)), E(self.Y(y))) for x, y in pts[1:]], close=closed)
        sh = fb.convert_to_shape()
        if fill: solid(sh, fill, alpha)
        else: sh.fill.background()
        if line: sh.line.color.rgb = rgb(line); sh.line.width = E(lw * self.k * 2)
        else: no_line(sh)
        sh.shadow.inherit = False; sh.name = nm
        return self._reg(part, sh)

    def rrect(self, x, y, w, h, r, fill, line=None, lw=2, part="body", nm="Элемент", shape=None):
        sh = self.s.add_shape(shape or (MSO_SHAPE.ROUNDED_RECTANGLE if r else MSO_SHAPE.RECTANGLE), E(self.X(x)), E(self.Y(y)), E(w * self.k), E(h * self.k))
        if r and not shape: sh.adjustments[0] = min(0.5, r / min(w, h))
        solid(sh, fill)
        if line: sh.line.color.rgb = rgb(line); sh.line.width = E(lw * self.k * 2)
        else: no_line(sh)
        sh.shadow.inherit = False; sh.name = nm
        return self._reg(part, sh)

    def line(self, x1, y1, x2, y2, col, w, part, nm):
        c = self.s.add_connector(MSO_CONNECTOR.STRAIGHT, E(self.X(x1)), E(self.Y(y1)), E(self.X(x2)), E(self.Y(y2)))
        c.line.color.rgb = rgb(col); c.line.width = E(w * self.k * 2); c.name = nm
        return self._reg(part, c)

    def wheel(self, x, y, w, h, new=False, shapes=None, nm="Колесо"):
        s0 = self.s
        if shapes is not None: self.s = shapes
        a = self.rrect(x, y, w, h, 18, "111111", "555555", 3, part="tyre", nm=nm)
        b = self.rrect(x + 10, y + h / 2 - 3, w - 20, 6, 0, YELLOW if new else "777777", part="tyre", nm=nm + " — маркировка")
        self.s = s0
        return a, b

    WHEELS = [(95, 128, 140, 94), (95, -222, 140, 94), (840, 125, 115, 80), (840, -205, 115, 80)]

    def draw(self, wheels=True):
        P = self.poly
        P("M200,-170 L700,-170 L790,-120 L790,120 L700,170 L200,170 L165,120 L165,-120Z", BLUE, "3671C6", 2, 0.16, "aero", "Днище")
        P("M60,-60 L165,-110 L165,110 L60,60Z", BLUE, "3671C6", 2, 0.25, "aero", "Диффузор")
        P("M420,-74 C470,-165 640,-165 705,-74Z", "22357E", self.ST, 2, None, "aero", "Боковой понтон (лев.)")
        P("M420,74 C470,165 640,165 705,74Z", "22357E", self.ST, 2, None, "aero", "Боковой понтон (прав.)")
        for (x1, y1, x2, y2) in [(170, 58, 160, 130), (215, 60, 178, 130), (870, 40, 890, 126), (935, 34, 905, 126)]:
            self.line(x1, y1, x2, y2, "8AA0E0", 7, "sus", "Рычаг подвески")
            self.line(x1, -y1, x2, -y2, "8AA0E0", 7, "sus", "Рычаг подвески")
        if wheels:
            for i, (x, y, w, h) in enumerate(self.WHEELS): self.wheel(x, y, w, h, nm=f"Шина {i + 1}")
        for (x, y, w, h) in [(148, 113, 34, 14), (148, -127, 34, 14), (882, 110, 30, 14), (882, -124, 30, 14)]:
            self.rrect(x, y, w, h, 3, "666666", part="brk", nm="Тормоз")
        P("M60,-40 L200,-58 L380,-72 L700,-72 L770,-58 L860,-40 L1060,-16 Q1080,0 1060,16 L860,40 L770,58 L700,72 L380,72 L200,58 L60,40Z", self.NV, self.ST, 3, None, "body", "Монокок")
        P("M380,-18 L1010,-7 L1010,7 L380,18Z", RED, None, 0, None, "body", "Ливрея — красная полоса")
        self.rrect(1018, -11, 46, 22, 10, YELLOW, part="body", nm="Жёлтый нос")
        self.rrect(250, -46, 230, 92, 12, "2B3F95", self.ST, 2, part="pu", nm="Силовая установка")
        self.rrect(280, -20, 40, 40, 0, "2B3F95", "9FB3FF", 4, part="pu", nm="Турбина", shape=MSO_SHAPE.OVAL)
        self.s.add_shape  # noqa
        cp = self.rrect(660, -34, 124, 68, 0, INK, "8AA0E0", 2, part="body", nm="Кокпит", shape=MSO_SHAPE.OVAL)
        self.rrect(678, -22, 44, 44, 0, "E9ECFF", part="body", nm="Шлем", shape=MSO_SHAPE.OVAL)
        P("M655,-32 Q725,-52 795,0 Q725,52 655,32", None, "C7D2F7", 7, None, "body", "Ореол (Halo)")
        self.rrect(748, -24, 16, 48, 5, "CFD6F2", part="sw", nm="Рулевое колесо")
        for i, x in enumerate([1040, 1060, 1080]):
            self.rrect(x, -198 + i * 10, 12, 396 - i * 20, 6, self.NV, self.ST, 2, part="fw", nm="Переднее антикрыло — элемент")
        self.rrect(1010, -210, 92, 12, 4, RED, part="fw", nm="Переднее антикрыло — законцовка")
        self.rrect(1010, 198, 92, 12, 4, RED, part="fw", nm="Переднее антикрыло — законцовка")
        self.rrect(0, -150, 56, 300, 6, self.NV, self.ST, 2, part="rw", nm="Заднее антикрыло")
        self.rrect(10, -140, 18, 280, 4, "2C44A8", part="rw", nm="Заднее антикрыло — закрылок")
        self.rrect(-6, -162, 72, 12, 3, RED, part="rw", nm="Заднее антикрыло — законцовка")
        self.rrect(-6, 150, 72, 12, 3, RED, part="rw", nm="Заднее антикрыло — законцовка")
        return self


# ------------------------------------------------------------------ звук для перехода
def add_audio(prs, slide, mp3, wavname):
    wav = os.path.join(ROOT, "tools", "_tmp_" + wavname)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", "22050", wav], check=True)
    blob = open(wav, "rb").read(); os.remove(wav)
    part = Part(PackURI("/ppt/media/" + wavname), "audio/wav", prs.part.package, blob)
    return slide.part.relate_to(part, RT.AUDIO)


# =================================================================== СЛАЙДЫ
prs = Presentation()
prs.slide_width, prs.slide_height = E(1920), E(1080)
BLANK = prs.slide_layouts[6]
slides = []

def new_slide():
    s = prs.slides.add_slide(BLANK); bg(s); slides.append(s); return s

# ---------- 1. ИНТРО ----------
s = new_slide(); T = Timeline()
photo = pic(s, "intro_car.jpg", 0, 0, 1920, 1080, nm="Фото — болид RB22 (фон)")
sh1 = shade(s, [(0, INK, 0.2), (0.45, INK, 0.35), (1, INK, 0.93)], 90, "Затемнение снизу")
vig = gradient(rect(s, -200, -200, 2320, 1480, shape=MSO_SHAPE.OVAL, nm="Виньетка"), [(0, INK, 0), (0.6, INK, 0), (1, "02040E", 0.85)], radial=True)
beam1 = gradient(rect(s, 250, -300, 240, 1700, nm="Световой луч (синий)"), [(0, "5F8BFF", 0), (0.5, "5F8BFF", 0.16), (1, "5F8BFF", 0)], angle=0); beam1.rotation = 18
beam2 = gradient(rect(s, 1350, -300, 240, 1700, nm="Световой луч (красный)"), [(0, RED, 0), (0.5, RED, 0.14), (1, RED, 0)], angle=0); beam2.rotation = 18
lines = []
for i, (y, w, c) in enumerate([(300, 520, "FFFFFF"), (380, 380, RED), (610, 640, "5F8BFF"), (720, 300, YELLOW), (180, 420, "5F8BFF")]):
    ln = gradient(rect(s, 1920 - w - 60 * i, y, w, 3, nm="Скоростная линия"), [(0, c, 0), (0.5, c, 0.9), (1, c, 0)], angle=0); lines.append(ln)
flare = gradient(rect(s, 160, 470, 1600, 10, shape=MSO_SHAPE.OVAL, nm="Вспышка"), [(0, "FFFFFF", 0.7), (0.25, "7FA0FF", 0.45), (1, "7FA0FF", 0)], radial=True)
emb = emblem(s, 960, 560, 150, nm="Эмблема RBR")
oracle = text(s, 0, 650, 1920, 40, [("ORACLE", 30, "E9ECFF", HEAVY, False)], align="c", spacing=16, nm="ORACLE")
mega = text(s, 0, 690, 1920, 200, [("RED BULL ", 200, WHITE, DISPLAY, False), ("RACING", 200, RED, DISPLAY, False)], align="c", nm="RED BULL RACING")
tag = text(s, 0, 912, 1920, 40, [("ФОРМУЛА 1 · С ", 24, "CFD8FF", BODY, False), ("2005", 24, YELLOW, HEAVY, False), (" ГОДА · МИЛТОН-КИНС, ВЕЛИКОБРИТАНИЯ", 24, "CFD8FF", BODY, False)], align="c", spacing=6, nm="Подзаголовок")
hud(s, 1, "Вступление")
# анимация: тьма → болид проявляется, «камера» приближается, вспышка, эмблема, надпись
bg(s, "000000")
T.add("zoom_out", photo, 300, 3200, k=1.3)
T.add("fade", sh1, 0, 1); T.add("fade", vig, 0, 1)
T.add("grow", photo, 3000, 6000, pct=108)
T.add("slide_in", beam1, 1200, 2200, dir="l", off=0.3); T.add("slide_in", beam2, 1800, 2200, dir="l", off=0.3)
for i, ln in enumerate(lines): T.add("fly", ln, 1400 + i * 180, 700, dir="r")
T.add("zoom", flare, 2400, 400); T.add("fade_out", flare, 2900, 700)
T.add("zoom", emb, 2500, 1000)
T.add("grow", emb, 3500, 400, pct=95)
T.add("fade", oracle, 2800, 1200)
T.add("ascend", mega, 3000, 450, letters=0.12, off=0.06)
T.add("ascend", tag, 4300, 800)
T.apply(s)
rid = add_audio(prs, s, os.path.join(WEB, "assets", "audio", "engine_start.mp3"), "engine_start.wav")
set_transition(s, "fade", 1500, sound_rid=rid, sound_name="engine_start.wav", black=True)
notes(s, "Вступление. Из темноты появляется болид Red Bull Racing, затем эмблема и надпись ORACLE RED BULL RACING. "
         "При переходе на слайд звучит запуск двигателя (звук синтезирован для проекта).", ["intro_car.jpg"])

# ---------- 2. ИСТОРИЯ ----------
s = new_slide(); T = Timeline()
g1 = glow(s, -300, -300, 1100, BLUE, 0.45)
p_r6 = pic(s, "car_rb6.jpg", 1000, 110, 920, 520, nm="Фото — RB6 (2010)")
p_r1 = pic(s, "car_rb1.jpg", 1060, 560, 420, 236, nm="Фото — RB1 (2005)")
p_r22 = pic(s, "car_rb22.jpg", 1500, 560, 420, 236, nm="Фото — RB22 (2026)")
for p_, lab, x in [(p_r1, "RB1 · 2005", 1060), (p_r22, "RB22 · 2026", 1500)]:
    p_.line.color.rgb = rgb(INK); p_.line.width = E(6)
lab6 = text(s, 1180, 128, 700, 40, [("RB6 · 2010 — ПЕРВЫЕ ТИТУЛЫ", 20, WHITE, HEAVY, False)], spacing=2, nm="Подпись RB6")
lab1 = text(s, 1080, 760, 380, 30, [("RB1 · 2005", 18, YELLOW, HEAVY, False)], spacing=2, nm="Подпись RB1")
lab22 = text(s, 1520, 760, 380, 30, [("RB22 · 2026", 18, YELLOW, HEAVY, False)], spacing=2, nm="Подпись RB22")
cut = rect(s, 980, 100, 160, 540, fill=INK, shape=MSO_SHAPE.RIGHT_TRIANGLE, nm="Косой срез фото")
cut.rotation = 180
k1 = kicker(s, 110, 92, "2004 — 2026")
t1 = title(s, 110, 140, [("История ", WHITE), ("команды", ("outline", WHITE))], 104)
facts = [("2005", "Дебют в Формуле 1 — на смену Jaguar Racing, купленной Red Bull в ноябре 2004 года."),
         ("2009", "Первая победа: Феттель выигрывает Гран-при Китая, Уэббер — второй."),
         ("2010", "Первые титулы — Кубок конструкторов и чемпионство Феттеля."),
         ("2010–13", "Четыре сезона подряд двойные титулы: команда — лидер чемпионата."),
         ("2021–24", "Эра Ферстаппена: четыре титула подряд, рекордный 2023-й (21 победа из 22).")]
fact_shapes = []
for i, (y_, t_) in enumerate(facts):
    yy = 310 + i * 92
    a = text(s, 110, yy, 170, 60, [(y_, 38, YELLOW, NUM, False)], nm=f"Факт {i + 1} — год")
    b = text(s, 290, yy + 4, 640, 80, [(t_, 22, "DBE2FF", BODY, False)], line=1.15, nm=f"Факт {i + 1} — текст")
    fact_shapes.append((a, b))
# временная шкала
axis = rect(s, 110, 902, 1700, 4, fill="FFFFFF", alpha=0.14, nm="Шкала — ось")
axis_fill = gradient(rect(s, 110, 902, 1700, 4, nm="Шкала — заполнение"), [(0, BLUE, 1), (0.5, RED, 1), (1, YELLOW, 1)], angle=0)
nodes = [("2004", "Покупка"), ("2005", "Дебют"), ("2009", "1-я победа"), ("2010", "Титулы"), ("2013", "Династия"), ("2016", "Ферстаппен"), ("2021", "Возвращение"), ("2023", "Рекорд"), ("2026", "Новая эпоха")]
node_shapes = []
for i, (yy, sub) in enumerate(nodes):
    cx = 110 + i * 1700 / 8
    big = yy in ("2010", "2021", "2023")
    d = rect(s, cx - 12, 892, 24, 24, fill=YELLOW if big else INK, shape=MSO_SHAPE.OVAL, line=YELLOW if big else RED, lw=3, nm=f"Шкала — точка {yy}")
    l1 = text(s, cx - 80, 930, 160, 34, [(yy, 26, YELLOW if big else WHITE, NUM, False)], align="c", nm=f"Шкала — год {yy}")
    l2 = text(s, cx - 80, 966, 160, 26, [(sub.upper(), 13, "A9B4D6", BODY, False)], align="c", spacing=2, nm=f"Шкала — подпись {yy}")
    node_shapes.append((d, l1, l2))
hud(s, 2, "История команды")
T.add("fade", g1, 0, 1200)
T.add("slide_in", k1[0], 0, 600, dir="l"); T.add("slide_in", k1[1], 0, 700, dir="l")
T.add("wipe", t1, 150, 800, dir="l")
T.add("wipe", p_r6, 300, 1000, dir="r"); T.add("fade", lab6, 1100, 500)
T.add("zoom", p_r1, 900, 600); T.add("fade", lab1, 1300, 400)
T.add("zoom", p_r22, 1100, 600); T.add("fade", lab22, 1500, 400)
T.add("appear", cut, 300, 1)
for i, (a, b) in enumerate(fact_shapes):
    T.add("slide_in", a, 700 + i * 350, 500, dir="l"); T.add("fade", b, 800 + i * 350, 600)
T.add("fade", axis, 2400, 300); T.add("wipe", axis_fill, 2500, 2000, dir="l")
for i, (d, l1, l2) in enumerate(node_shapes):
    t0 = 2500 + i * 220
    T.add("zoom", d, t0, 350); T.add("ascend", l1, t0 + 50, 400, off=0.03); T.add("fade", l2, t0 + 150, 400)
T.apply(s); set_transition(s, "push", 900, dir="l")
notes(s, "История: Red Bull выкупила Jaguar Racing в 2004 г., дебют в 2005-м, первая победа — Китай 2009, первые титулы — 2010. "
         "На слайде болиды трёх поколений: RB1 (2005), RB6 (2010) и RB22 (2026).", ["car_rb6.jpg", "car_rb1.jpg", "car_rb22.jpg"])

# ---------- 3. ЛЕГЕНДЫ ----------
s = new_slide(); T = Timeline()
WD = json.load(open(os.path.join(ROOT, "tools", "_data.json")))
glow(s, 1300, -400, 900, RED, 0.38)
k3 = kicker(s, 110, 92, "Пилоты, создавшие историю")
t3 = title(s, 110, 140, [("Легендарные ", WHITE), ("гонщики", RED)], 104)
cards = []
cw, gap, x0, top = (1700 - 5 * 22) / 6, 22, 110, 320
for i, d in enumerate(WD["legends"]):
    x = x0 + i * (cw + gap)
    c = gradient(rect(s, x, top, cw, 620, shape=MSO_SHAPE.RECTANGLE, nm=f"Карточка — {d['last']}"), [(0, "13214F", 1), (1, "0A1230", 1)], 90)
    c.line.color.rgb = rgb("26346A"); c.line.width = E(1.5)
    ph = pic(s, d["img"], x, top, cw, 390, nm=f"Фото — {d['first']} {d['last']}", focus=(0.5, 0.3))
    fadebar = shade(s, [(0, "0B1438", 0), (1, "0B1438", 1)], 90, "Затемнение фото", x, top + 230, cw, 160)
    num = text(s, x + cw - 120, top + 6, 108, 90, [(d["num"], 84, WHITE, NUM, False, ("FFFFFF", 1.5))], align="r", nm=f"Номер — {d['last']}")
    nm1 = text(s, x + 20, top + 330, cw - 30, 28, [(d["first"].upper(), 22, "CBD3F5", DISPLAY, False)], spacing=1, nm="Имя")
    nm2 = text(s, x + 20, top + 358, cw - 20, 50, [(d["last"].upper(), 40, WHITE, DISPLAY, False)], nm="Фамилия", wrap=False)
    meta = text(s, x + 20, top + 414, cw - 30, 24, [(f"{d['nat']} · {d['years']}", 16, YELLOW, BODY, True)], nm="Национальность и годы")
    ach = text(s, x + 20, top + 450, cw - 34, 160, [[("■ ", 12, RED, BODY, False), (a, 16, "D6DDFB", BODY, False)] for a in d["ach"]], line=1.1, nm="Достижения")
    bar = gradient(rect(s, x, top + 614, cw, 6, nm="Полоса карточки"), [(0, BLUE, 1), (0.5, RED, 1), (1, YELLOW, 1)], angle=0)
    cards.append((c, ph, fadebar, num, nm1, nm2, meta, ach, bar))
also = text(s, 110, 990, 1700, 50, [("Также за команду выступали: ", 19, MUTED, BODY, False),
            ("Кристиан Клин, Витантонио Льюцци, Роберт Дорнбос, Даниил Квят, Пьер Гасли, Александр Албон, Лиам Лоусон, Юки Цунода.", 19, WHITE, BODY, True)], nm="Другие пилоты")
hud(s, 3, "Легендарные гонщики")
T.add("slide_in", k3[0], 0, 600); T.add("slide_in", k3[1], 0, 700); T.add("wipe", t3, 150, 800)
for i, (c, ph, fb, num, n1, n2, meta, ach, bar) in enumerate(cards):
    t0 = 400 + i * 180
    T.add("fly", c, t0, 900, dir="b")
    T.add("wipe", ph, t0 + 300, 900, dir="b"); T.add("fade", fb, t0 + 300, 900)
    T.add("slide_in", num, t0 + 800, 600, dir="r")
    T.add("fade", n1, t0 + 700, 500); T.add("ascend", n2, t0 + 750, 500, off=0.03); T.add("fade", meta, t0 + 900, 500)
    T.add("fade", ach, t0 + 1100, 600); T.add("wipe", bar, t0 + 1000, 600, dir="l")
T.add("fade", also, 2600, 800)
T.apply(s); set_transition(s, "split", 900)
notes(s, "Легенды команды: Култхард, Уэббер, Феттель, Риккардо, Ферстаппен и Перес. Фото появляются со шторкой снизу, карточки вылетают по очереди.",
      [d["img"] for d in WD["legends"]])

# ---------- 4. СОСТАВ 2026 ----------
s = new_slide(); T = Timeline()
p4 = pic(s, "s4_bg.jpg", 0, 0, 1920, 1080, nm="Фото — RB22 (фон)")
dim = rect(s, 0, 0, 1920, 1080, fill=INK, alpha=0.62, nm="Затемнение фона")
k4 = kicker(s, 110, 92, "Сезон 2026")
t4 = title(s, 110, 140, [("Современные ", WHITE), ("пилоты", ("outline", WHITE))], 104)
rc = []
for i, d in enumerate(WD["current"]):
    x = 110 + i * (828 + 44); y = 300
    card = gradient(rect(s, x, y, 828, 640, nm=f"Карточка — {d['last']}"), [(0, "121F4D", 0.95), (1, INK, 0.95)], 30)
    card.line.color.rgb = rgb("2A3870"); card.line.width = E(1.5)
    ph = pic(s, d["img"], x + 380, y, 448, 640, nm=f"Фото — {d['first']} {d['last']}", focus=(0.5, 0.3))
    edge = gradient(rect(s, x + 380, y, 200, 640, nm="Переход фото"), [(0, "0E1A44", 1), (1, "0E1A44", 0)], 0)
    stripe = gradient(rect(s, x, y, 8, 640, nm="Полоса"), [(0, RED, 1), (1, YELLOW, 1)], 90)
    no = text(s, x + 48, y + 40, 330, 110, [("#" + d["no"], 96, YELLOW, NUM, False)], nm="Номер")
    fn = text(s, x + 48, y + 160, 330, 40, [(d["first"].upper(), 30, "CFD7FA", DISPLAY, False)], spacing=2, nm="Имя")
    ln = text(s, x + 48, y + 198, 420, 90, [(d["last"].upper(), 72, WHITE, DISPLAY, False)], nm="Фамилия", wrap=False)
    nat = text(s, x + 48, y + 290, 330, 30, [(d["nat"].upper(), 20, RED, BODY, True)], spacing=1, nm="Национальность")
    dl = text(s, x + 48, y + 345, 318, 280, [[(k.upper(), 14, MUTED, BODY, False)] if j % 2 == 0 else [(k, 21, WHITE, BODY, True)] for j, k in enumerate(sum([[a, b] for a, b in d["facts"]], []))],
              line=1.1, nm="Факты")
    rc.append((card, ph, edge, stripe, no, fn, ln, nat, dl))
foot = text(s, 110, 975, 1700, 30, [("Руководитель команды: ", 18, MUTED, BODY, False), ("Лоран Мекис", 18, WHITE, BODY, True),
            ("     Резервный пилот: ", 18, MUTED, BODY, False), ("Юки Цунода", 18, WHITE, BODY, True),
            ("     Болид: ", 18, MUTED, BODY, False), ("RB22", 18, WHITE, BODY, True), (" · силовая установка ", 18, MUTED, BODY, False), ("Red Bull Ford", 18, WHITE, BODY, True)], nm="Команда 2026")
src4 = text(s, 1010, 1030, 800, 24, [("Состав подтверждён Red Bull Racing и Formula1.com (2 декабря 2025)", 15, "8A93B8", BODY, False)], align="r", nm="Источник")
hud(s, 4, "Состав 2026")
T.add("zoom_out", p4, 0, 2500, k=1.2); T.add("fade", dim, 0, 800)
T.add("slide_in", k4[0], 0, 600); T.add("slide_in", k4[1], 0, 700); T.add("wipe", t4, 150, 800)
for i, parts in enumerate(rc):
    t0 = 400 + i * 250; d = "l" if i == 0 else "r"
    card, ph, edge, stripe, no, fn, ln, nat, dl = parts
    T.add("fly", card, t0, 900, dir=d)
    T.add("wipe", ph, t0 + 600, 900, dir="r" if i == 0 else "l"); T.add("fade", edge, t0 + 600, 900)
    T.add("wipe", stripe, t0 + 600, 600, dir="b")
    for j, sh in enumerate([no, fn, ln, nat, dl]): T.add("ascend", sh, t0 + 800 + j * 120, 600, off=0.04)
T.add("fade", foot, 2400, 700); T.add("fade", src4, 2600, 700)
T.apply(s); set_transition(s, "wipe", 900, dir="l")
notes(s, "Состав на сезон 2026 (проверено по Formula1.com и сайту Red Bull Racing): Макс Ферстаппен (№3) и Исак Хаджар (№6). "
         "Руководитель команды — Лоран Мекис, резервный пилот — Юки Цунода.", ["s4_bg.jpg", "drv_verstappen_2026.jpg", "drv_hadjar_2026.jpg"])

# ---------- 5. БОЛИДЫ (галерея по щелчку) ----------
s = new_slide(); T = Timeline()
glow(s, 500, -500, 1100, BLUE, 0.45)
k5 = kicker(s, 110, 70, "Эволюция · 2005 — 2026")
t5 = title(s, 110, 118, [("Болиды ", WHITE), ("Red Bull", RED)], 96)
hint5 = text(s, 1300, 150, 510, 40, [("Щелчок — следующий болид  →", 18, MUTED, BODY, False)], align="r", nm="Подсказка")
CX, CY, CW, CH = 430, 270, 1060, 596
chips, marks, card_sets = [], [], []
for i, c in enumerate(WD["cars"]):
    cx = 110 + i * (1700 / 9)
    ch = rect(s, cx + 6, 900, 1700 / 9 - 12, 64, shape=MSO_SHAPE.ROUNDED_RECTANGLE, line="5A6390", lw=1.5, nm=f"Миниатюра {c['m']}")
    ch.adjustments[0] = 0.5
    tf = ch.text_frame; tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = c["m"]; r.font.size = Pt(10); r.font.name = NUM; r.font.color.rgb = rgb(WHITE)
    p2 = tf.add_paragraph(); p2.alignment = PP_ALIGN.CENTER
    r = p2.add_run(); r.text = c["y"]; r.font.size = Pt(6.5); r.font.name = BODY; r.font.color.rgb = rgb(MUTED)
    mk = rect(s, cx + 6, 970, 1700 / 9 - 12, 6, fill=YELLOW, nm=f"Индикатор {c['m']}")
    chips.append(ch); marks.append(mk)
for i, c in enumerate(WD["cars"]):
    ph = pic(s, c["img"], CX, CY, CW, CH, nm=f"Фото — {c['m']} ({c['y']})")
    sh = shade(s, [(0, INK, 0), (0.45, INK, 0.25), (1, INK, 0.95)], 90, "Затемнение фото", CX, CY + 200, CW, CH - 200)
    md = text(s, CX + 44, CY + CH - 190, 420, 160, [[(f"{c['y']} · {c['eng']}".upper(), 18, YELLOW, HEAVY, False)], [(c["m"], 110, WHITE, NUM, False)]], line=0.95, nm=f"Модель {c['m']}")
    fb = rect(s, CX + 480, CY + CH - 150, 4, 110, fill=RED, nm="Акцент факта")
    fx = text(s, CX + 504, CY + CH - 152, 520, 120, [[("ИНТЕРЕСНЫЙ ФАКТ", 14, MUTED, BODY, True)], [(c["fact"], 21, "E1E6FF", BODY, False)]], line=1.1, nm=f"Факт {c['m']}")
    card_sets.append((ph, sh, md, fb, fx))
hud(s, 5, "Болиды Red Bull")
T.add("slide_in", k5[0], 0, 600); T.add("slide_in", k5[1], 0, 700); T.add("wipe", t5, 150, 800); T.add("fade", hint5, 1500, 800)
for i, ch in enumerate(chips): T.add("ascend", ch, 600 + i * 60, 500, off=0.03)
def show_car(i, t0, first=False):
    ph, sh, md, fb, fx = card_sets[i]
    if first: T.add("slide_in", ph, t0, 1000, dir="r", off=0.4)
    else: T.add("fly", ph, t0, 800, dir="r")
    T.add("fade", sh, t0 + (0 if first else 400), 500)
    T.add("slide_in", md, t0 + 600, 600, dir="l", off=0.05); T.add("wipe", fb, t0 + 800, 400, dir="t"); T.add("fade", fx, t0 + 900, 600)
    T.add("zoom", marks[i], t0 + 300, 400)
    if i > 0: T.add("fade_out", marks[i - 1], t0 + 300, 300)
show_car(0, 300, first=True)
for i in range(1, len(card_sets)):
    T.click(); show_car(i, 0)
T.apply(s); set_transition(s, "gallery", 1200, dir="l", fallback='<p:push dir="l"/>')
notes(s, "Галерея болидов: каждый щелчок показывает следующую машину — RB1, RB5, RB6, RB9, RB16B, RB19, RB20, RB21, RB22. "
         "В режиме редактирования карточки лежат стопкой: верхняя — RB22.", [c["img"] for c in WD["cars"]])

# ---------- 6. ТЕХНОЛОГИИ ----------
s = new_slide(); T = Timeline()
glow(s, 200, 200, 1100, BLUE, 0.35)
gridl = []
for gx in range(0, 1921, 120):
    c_ = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, E(gx), E(250), E(gx), E(1080)); c_.line.color.rgb = rgb("1A2A5E"); c_.line.width = E(1); c_.name = "Сетка чертежа"; gridl.append(c_)
for gy in range(300, 1081, 120):
    c_ = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, E(0), E(gy), E(1920), E(gy)); c_.line.color.rgb = rgb("1A2A5E"); c_.line.width = E(1); c_.name = "Сетка чертежа"; gridl.append(c_)
k6 = kicker(s, 110, 92, "Инженерия скорости")
t6 = title(s, 110, 140, [("Технологии ", WHITE), ("болида", ("outline", WHITE))], 104)
car = Car(s.shapes, 110, 600, 0.88).draw()
# группируем схему по узлам — каждый узел можно выделить и анимировать отдельно
part_groups = {}
order = ["aero", "sus", "tyre", "brk", "body", "pu", "sw", "fw", "rw"]
for part in order:
    shapes = car.parts.get(part, [])
    grp = s.shapes.add_group_shape(shapes)
    grp.name = {"aero": "Схема — аэродинамика (днище, понтоны)", "sus": "Схема — подвеска", "tyre": "Схема — шины", "brk": "Схема — тормоза",
                "body": "Схема — монокок и кокпит", "pu": "Схема — силовая установка", "sw": "Схема — руль", "fw": "Схема — переднее крыло", "rw": "Схема — заднее крыло"}[part]
    part_groups[part] = grp
dim6 = text(s, 110, 845, 940, 26, [("колёсная база ≤ 3400 мм · ширина 1900 мм (регламент 2026)", 15, "7D93D6", BODY, False)], align="c", nm="Размеры")
HOT = {"fw": (1060, -150), "aero": (560, -140), "rw": (28, -105), "pu": (365, 0), "sus": (905, 80), "tyre": (165, 175), "brk": (897, -117), "sw": (810, 0)}
HL = {"fw": (1005, -215, 105, 430), "aero": (160, -175, 640, 350), "rw": (-12, -168, 84, 336), "pu": (240, -56, 250, 112),
      "sus": (850, -140, 110, 280), "tyre": (85, -232, 880, 464), "brk": (140, -135, 780, 270), "sw": (735, -34, 45, 68)}
hots, hls, rows = [], [], []
for i, t in enumerate(WD["tech"]):
    hx, hy = HOT[t["id"]]
    x, y, w, h = HL[t["id"]]
    hl = rect(s, car.X(hx) - 30, car.Y(hy) - 30, 60, 60, shape=MSO_SHAPE.OVAL, line=YELLOW, lw=3, nm=f"Подсветка — {t['name']}")
    hls.append(hl)
    c_ = rect(s, car.X(hx) - 16, car.Y(hy) - 16, 32, 32, fill=RED, shape=MSO_SHAPE.OVAL, line="FFFFFF", lw=2, nm=f"Точка {i + 1}")
    tf = c_.text_frame; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; r = p.add_run(); r.text = str(i + 1); r.font.size = Pt(8); r.font.name = NUM; r.font.color.rgb = rgb(WHITE)
    hots.append(c_)
    # правая колонка: номер, название, ключевая цифра
    ry = 262 + i * 88
    row_bg = rect(s, 1250, ry, 560, 78, fill="121F4D", alpha=0.7, nm=f"Строка {i + 1} — фон")
    num_ = text(s, 1268, ry + 14, 56, 50, [(f"{i + 1:02d}", 30, YELLOW, NUM, False)], nm=f"Строка {i + 1} — номер")
    tt = text(s, 1336, ry + 8, 460, 70, [[(t["name"].upper(), 22, WHITE, DISPLAY, False)], [(t["stat"], 16, "C9D1F2", BODY, False)]], line=1.05, nm=f"Строка {i + 1} — {t['name']}")
    rows.append((row_bg, num_, tt))
photos6 = []
for j, (f, lab) in enumerate([("tech_wheel.jpg", "Руль"), ("tech_pu.jpg", "Силовая установка"), ("tech_front.jpg", "Переднее крыло")]):
    x = 110 + j * 320
    p_ = pic(s, f, x, 895, 300, 150, nm=f"Фото — {lab}")
    lb = text(s, x + 10, 1050 - 32, 280, 26, [(lab.upper(), 14, WHITE, HEAVY, False)], nm=f"Подпись — {lab}")
    photos6.append((p_, lb))
hud(s, 6, "Технологии болида")
T.add("slide_in", k6[0], 0, 600); T.add("slide_in", k6[1], 0, 700); T.add("wipe", t6, 150, 800)
for i, g in enumerate(gridl): pass
for j, part in enumerate(order):
    T.add("slide_in", part_groups[part], 300 + j * 120, 600, dir="l", off=0.03)
T.add("fade", dim6, 1300, 600)
for j, (p_, lb) in enumerate(photos6): T.add("zoom", p_, 1200 + j * 150, 600); T.add("fade", lb, 1500 + j * 150, 400)
for i in range(len(WD["tech"])):
    t0 = 1800 + i * 900; t_id = WD["tech"][i]["id"]
    T.add("zoom", hots[i], t0, 400)
    T.add("slide_in", rows[i][0], t0, 500, dir="r", off=0.05); T.add("fade", rows[i][1], t0 + 150, 400); T.add("fade", rows[i][2], t0 + 200, 500)
    T.add("zoom", hls[i], t0 + 100, 400)
    for pg in ([part_groups[k] for k in ("aero", "fw", "rw")] if t_id == "aero" else [part_groups[t_id]]):
        T.add("grow", pg, t0 + 150, 350, pct=104); T.add("grow", pg, t0 + 500, 350, pct=96.15)
T.apply(s); set_transition(s, "zoom", 900)
notes(s, "Технологии: схема болида нарисована фигурами PowerPoint — каждый узел (крылья, понтоны, силовая установка, подвеска, шины, тормоза, руль) "
         "сгруппирован отдельно. По очереди подсвечиваются 8 элементов.", ["tech_wheel.jpg", "tech_pu.jpg", "tech_front.jpg"])

# ---------- 7. ДОСТИЖЕНИЯ ----------
s = new_slide(); T = Timeline()
p7 = pic(s, "s7_bg.jpg", 0, 0, 1920, 1080, nm="Фото — подиум (фон)")
d7 = rect(s, 0, 0, 1920, 1080, fill=INK, alpha=0.72, nm="Затемнение фона")
k7 = kicker(s, 110, 70, "Цифры команды")
t7 = title(s, 110, 118, [("Главные ", WHITE), ("достижения", RED)], 96)
stats = [("6", "Кубков конструкторов", "2010–2013, 2022, 2023", YELLOW), ("8", "Титулов пилотов", "Феттель ×4, Ферстаппен ×4", YELLOW),
         ("130", "Побед", "первая — Гран-при Китая 2009", "FF3355"), ("111", "Поул-позиций", "последний в 2025 — Абу-Даби", WHITE),
         ("297", "Подиумов", "с 2005 по 2025 год", WHITE), ("418", "Гран-при", "21 сезон: 2005–2025", WHITE)]
stat_sh = []
for i, (n_, l_, s_, col) in enumerate(stats):
    x = 110 + (i % 3) * 340; y = 290 + (i // 3) * 285
    box = gradient(rect(s, x, y, 320, 265, nm=f"Счётчик — {l_}"), [(0, "121F4D", 0.88), (1, INK, 0.88)], 60)
    box.line.color.rgb = rgb("26346A"); box.line.width = E(1.2)
    top_ = gradient(rect(s, x, y, 320, 4, nm="Полоса счётчика"), [(0, BLUE, 1), (0.5, RED, 1), (1, YELLOW, 1)], 0)
    nn = text(s, x + 24, y + 18, 290, 120, [(n_, 104, col, NUM, False)], nm=f"Число {n_}")
    ll = text(s, x + 24, y + 150, 290, 36, [(l_.upper(), 25, WHITE, DISPLAY, False)], nm="Подпись")
    ss = text(s, x + 24, y + 192, 280, 50, [(s_, 15, MUTED, BODY, False)], nm="Пояснение")
    stat_sh.append((box, top_, nn, ll, ss))
chip_rows = []
for r_, (lab, items, col) in enumerate([("КУБОК КОНСТРУКТОРОВ", ["2010", "2011", "2012", "2013", "2022", "2023"], YELLOW),
                                        ("ЧЕМПИОНЫ МИРА", ["Феттель 2010", "2011", "2012", "2013", "Ферстаппен 2021", "2022", "2023", "2024"], "FF6680")]):
    y = 880 + r_ * 50
    lab_ = text(s, 110, y + 8, 220, 24, [(lab, 13, MUTED, BODY, False)], nm="Подпись ряда", wrap=False)
    x = 330; row = [lab_]
    for it in items:
        w = 26 + len(it) * 11
        ch = rect(s, x, y, w, 36, shape=MSO_SHAPE.ROUNDED_RECTANGLE, line=col, lw=1.5, nm=f"Чип {it}"); ch.adjustments[0] = 0.5
        tf = ch.text_frame; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; rr = p.add_run(); rr.text = it; rr.font.size = Pt(7.5); rr.font.name = NUM; rr.font.color.rgb = rgb(col)
        row.append(ch); x += w + 8
    chip_rows.append(row)
# нативная диаграмма PowerPoint — данные редактируются в Excel
panel = rect(s, 1170, 290, 640, 560, fill=INK, alpha=0.75, line="26346A", lw=1.2, nm="Панель диаграммы")
ct = text(s, 1196, 306, 600, 70, [[("ПОБЕДЫ ПО СЕЗОНАМ", 26, WHITE, DISPLAY, False)], [("2005–2025 · всего 130 · жирные годы — титул конструкторов", 14, MUTED, BODY, False)]], nm="Заголовок диаграммы")
cd = CategoryChartData()
cd.categories = [str(y) for y, _ in WD["wins"]]
cd.add_series("Победы", [v for _, v in WD["wins"]])
gf = s.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, E(1180), E(380), E(620), E(460), cd)
gf.name = "Диаграмма — победы по сезонам"
# python-pptx пишет отрицательные id осей — заменяем на корректные положительные (UInt32)
_ids = {}
for el in gf.chart._chartSpace.iter():
    if etree.QName(el).localname in ("axId", "crossAx"):
        v = el.get("val")
        if v.startswith("-"): el.set("val", _ids.setdefault(v, str(500000 + len(_ids))))
ch = gf.chart
ch.has_legend = False; ch.has_title = False
ch.font.size = Pt(7); ch.font.color.rgb = rgb("AAB4D8"); ch.font.name = BODY
plot = ch.plots[0]; plot.gap_width = 40
ser = plot.series[0]; ser.format.fill.solid(); ser.format.fill.fore_color.rgb = rgb(YELLOW)
for idx, (yr, v) in enumerate(WD["wins"]):
    if yr in WD["constructorTitles"]:
        pt = ser.points[idx]; pt.format.fill.solid(); pt.format.fill.fore_color.rgb = rgb(RED)
plot.has_data_labels = True
dl_ = plot.data_labels; dl_.font.size = Pt(7); dl_.font.color.rgb = rgb(WHITE); dl_.position = XL_LABEL_POSITION.OUTSIDE_END
va = ch.value_axis; va.has_major_gridlines = True; va.major_gridlines.format.line.color.rgb = rgb("1E2A55"); va.format.line.fill.background()
va.minimum_scale = 0; va.maximum_scale = 24; va.major_unit = 5; va.tick_labels.font.size = Pt(7)
ca = ch.category_axis; ca.format.line.color.rgb = rgb("6E789E"); ca.tick_labels.font.size = Pt(6.5)
legend7 = text(s, 1196, 812, 600, 26, [("■ ", 14, RED, BODY, False), ("год Кубка конструкторов   ", 13, MUTED, BODY, False), ("■ ", 14, YELLOW, BODY, False), ("другие сезоны", 13, MUTED, BODY, False)], nm="Легенда диаграммы")
stamp = text(s, 110, 1000, 1700, 30, [("● ", 16, YELLOW, BODY, False), ("Статистика по итогам сезона 2025 — на 7 декабря 2025 г. (после Гран-при Абу-Даби). Результаты сезона 2026 не учтены. Источники: Formula1.com, StatsF1.", 16, "CFD6F2", BODY, False)], nm="Дата актуальности")
hud(s, 7, "Главные достижения")
T.add("zoom_out", p7, 0, 2500, k=1.2); T.add("fade", d7, 0, 600)
T.add("slide_in", k7[0], 0, 600); T.add("slide_in", k7[1], 0, 700); T.add("wipe", t7, 150, 800)
for i, (box, top_, nn, ll, ss) in enumerate(stat_sh):
    t0 = 300 + i * 150
    T.add("fly", box, t0, 800, dir="b"); T.add("wipe", top_, t0 + 400, 900, dir="l")
    T.add("zoom", nn, t0 + 500, 700); T.add("grow", nn, t0 + 1200, 300, pct=112); T.add("grow", nn, t0 + 1500, 300, pct=89.3)
    T.add("fade", ll, t0 + 600, 500); T.add("fade", ss, t0 + 750, 500)
T.add("slide_in", panel, 500, 800, dir="r", off=0.1); T.add("fade", ct, 900, 500)
T.add("wipe", gf, 1100, 1800, dir="b"); T.add("fade", legend7, 2600, 500)
for r_, row in enumerate(chip_rows):
    for j, c_ in enumerate(row): T.add("zoom", c_, 1800 + r_ * 300 + j * 70, 350)
T.add("fade", stamp, 2800, 700)
T.apply(s); set_transition(s, "prism", 1200, dir="l")
notes(s, "Все цифры — по итогам сезона 2025 (на 7 декабря 2025 г.): 6 Кубков конструкторов, 8 титулов пилотов, 130 побед, 111 поулов, 297 подиумов, 418 Гран-при. "
         "Диаграмма — нативная диаграмма PowerPoint, данные можно изменить через «Изменить данные».", ["s7_bg.jpg"])

# ---------- 8. МОМЕНТЫ (автопоказ) ----------
s = new_slide(); T = Timeline()
k8 = kicker(s, 90, 84, "Хроника побед")
t8 = title(s, 90, 130, [("Легендарные ", WHITE), ("моменты", ("outline", WHITE))], 92)
mom = []
for i, m in enumerate(WD["moments"]):
    ph = pic(s, m["img"], 0, 0, 1220, 1080, nm=f"Фото — {m['y']} {m['title']}")
    shd = shade(s, [(0, INK, 0.45), (0.45, INK, 0.15), (1, INK, 0.96)], 90, "Затемнение фото", 0, 0, 1220, 1080)
    yr = text(s, 90, 540, 900, 200, [(m["y"], 170, WHITE, NUM, False, ("FFC906", 2))], nm=f"Год {m['y']}")
    pl = text(s, 90, 800, 900, 30, [(m["place"].upper(), 20, RED, HEAVY, False)], spacing=6, nm="Место")
    hh = text(s, 90, 834, 1000, 70, [(m["title"].upper(), 60, WHITE, DISPLAY, False)], nm="Событие")
    pp = text(s, 90, 912, 900, 110, [(m["text"], 24, "DDE3FF", BODY, False)], line=1.15, nm="Описание")
    mom.append((ph, shd, yr, pl, hh, pp))
slant = rect(s, 1050, 0, 175, 1080, fill=INK, shape=MSO_SHAPE.RIGHT_TRIANGLE, nm="Косой срез")
slant.rotation = 180; slant.flip = None
# заголовок поверх фото
for el in (k8[0], k8[1], t8): s.shapes._spTree.remove(el._element); s.shapes._spTree.append(el._element)
items8 = []
for i, m in enumerate(WD["moments"]):
    y = 150 + i * 132
    b = rect(s, 1230, y, 600, 118, fill="121F4D", alpha=0.6, line="26346A", lw=1, nm=f"Пункт {m['y']} — фон")
    on = rect(s, 1230, y, 600, 118, fill="1E41FF", alpha=0.3, line="5F8BFF", lw=2, nm=f"Пункт {m['y']} — активный")
    yy = text(s, 1252, y + 36, 90, 46, [(m["y"], 30, YELLOW, NUM, False)], nm="Год")
    tt = text(s, 1346, y + 22, 470, 80, [[(m["title"].upper(), 26, WHITE, DISPLAY, False)], [(m["place"], 15, MUTED, BODY, False)]], line=1.05, nm="Пункт")
    prog = gradient(rect(s, 1230, y + 115, 600, 3, nm="Прогресс пункта"), [(0, RED, 1), (1, YELLOW, 1)], 0)
    items8.append((b, on, yy, tt, prog))
hud(s, 8, "Легендарные моменты")
T.add("slide_in", k8[0], 0, 600); T.add("slide_in", k8[1], 0, 700); T.add("wipe", t8, 150, 800)
T.add("appear", slant, 0, 1)
for i, (b, on, yy, tt, prog) in enumerate(items8):
    T.add("slide_in", b, 300 + i * 100, 600, dir="r", off=0.06); T.add("fade", yy, 400 + i * 100, 500); T.add("fade", tt, 450 + i * 100, 500)
STEP = 5000
for i, (ph, shd, yr, pl, hh, pp) in enumerate(mom):
    t0 = 200 + i * STEP
    T.add("fade", ph, t0, 1000); T.add("grow", ph, t0, STEP, pct=106); T.add("fade", shd, t0, 600)
    T.add("ascend", yr, t0 + 400, 700, off=0.05); T.add("fade", pl, t0 + 600, 500); T.add("ascend", hh, t0 + 700, 600, off=0.04); T.add("fade", pp, t0 + 900, 700)
    b, on, yy, tt, prog = items8[i]
    T.add("fade", on, t0, 400); T.add("wipe", prog, t0 + 200, STEP - 400, dir="l")
    if i < len(mom) - 1:
        T.add("fade_out", on, t0 + STEP, 300)
        for el in (yr, pl, hh, pp): T.add("fade_out", el, t0 + STEP - 300, 300)
T.apply(s); set_transition(s, "cover", 900, dir="l")
notes(s, "Легендарные моменты сменяют друг друга автоматически (каждые 5 с): Китай 2009, Феттель 2010, сезон 2013, Испания 2016, Абу-Даби 2021, рекордный 2023.",
      [m["img"] for m in WD["moments"]])

# ---------- 9. ПИТ-СТОП ----------
s = new_slide(); T = Timeline()
p9 = pic(s, "s9_bg.jpg", 0, 0, 1920, 1080, nm="Фото — механики Red Bull в боксах (фон)")
d9 = rect(s, 0, 0, 1920, 1080, fill=INK, alpha=0.66, nm="Затемнение фона")
glow(s, -200, 700, 900, RED, 0.38)
k9 = kicker(s, 110, 80, "Две секунды, которые решают гонку")
t9 = title(s, 110, 128, [("Пит-", WHITE), ("стоп", RED)], 104)
facts9 = [("1,82 с", "Мировой рекорд Red Bull: Гран-при Бразилии 2019, болид Ферстаппена. Рекорд продержался до 2023 года."),
          ("≈ 20 механиков", "Каждый отвечает за одну операцию: домкраты, гайковёрты, снятие и установка колёс."),
          ("0,1 с = 8 м", "На скорости 300 км/ч десятая доля секунды — это 8 метров трассы. Медленный пит-стоп отдаёт позицию.")]
f9 = []
for i, (a, b) in enumerate(facts9):
    y = 330 + i * 190
    bgf = gradient(rect(s, 110, y, 640, 170, nm=f"Факт {i + 1} — фон"), [(0, "121F4D", 0.85), (1, "121F4D", 0)], 0)
    acc = rect(s, 110, y, 5, 170, fill=RED, nm="Акцент")
    tx = text(s, 138, y + 18, 590, 150, [[(a, 40, YELLOW, NUM, False)], [(b, 19, "DBE1FB", BODY, False)]], line=1.1, nm=f"Факт {i + 1}")
    f9.append((bgf, acc, tx))
BX, BY = 800, 230
box = rect(s, BX, BY, 1010, 700, fill=INK, alpha=0.8, line="2A3870", lw=1.5, nm="Пит-бокс — фон")
garage = rect(s, BX, BY, 1010, 190, fill="FFFFFF", alpha=0.04, nm="Гараж")
gl = text(s, BX, BY + 142, 1010, 30, [("ГАРАЖ RED BULL RACING", 22, "7D93D6", DISPLAY, False)], align="c", spacing=6, nm="Надпись гаража")
lane = rect(s, BX, BY + 190, 1010, 370, fill="151B33", nm="Пит-лейн")
fast = rect(s, BX, BY + 560, 1010, 140, fill="10152A", nm="Быстрая полоса")
fl = text(s, BX, BY + 620, 1010, 30, [("БЫСТРАЯ ПОЛОСА ПИТ-ЛЕЙН · ЛИМИТ 80 КМ/Ч", 18, "56618A", BODY, False)], align="c", spacing=4, nm="Надпись полосы")
dash = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, E(BX), E(BY + 560), E(BX + 1010), E(BY + 560)); dash.line.color.rgb = rgb(WHITE); dash.line.width = E(4); dash.line.dash_style = 7; dash.name = "Разметка"
SC, STOPX, CYp = 0.46, BX + 250, BY + 375
mark = rect(s, STOPX - 20, BY + 205, 1100 * SC + 40, 340, line=YELLOW, lw=3, nm="Место остановки"); mark.line.dash_style = 4
# машина: корпус группой; колёса — отдельные объекты (меняются)
pc = Car(s.shapes, STOPX, CYp, SC)
pc.draw(wheels=False)
car_grp = s.shapes.add_group_shape(sum(pc.parts.values(), [])); car_grp.name = "Болид (группа)"
old_w, new_w = [], []
for i, (x, y, w, h) in enumerate(Car.WHEELS):
    a, b = pc.wheel(x, y, w, h, new=False, shapes=s.shapes, nm=f"Старое колесо {i + 1}")
    g = s.shapes.add_group_shape([a, b]); g.name = f"Старое колесо {i + 1}"; old_w.append(g)
for i, (x, y, w, h) in enumerate(Car.WHEELS):
    a, b = pc.wheel(x, y, w, h, new=True, shapes=s.shapes, nm=f"Новое колесо {i + 1}")
    g = s.shapes.add_group_shape([a, b]); g.name = f"Новое колесо {i + 1}"; new_w.append(g)
jf = rect(s, pc.X(1110), pc.Y(-40), 160 * SC, 80 * SC, fill=RED, shape=MSO_SHAPE.ROUNDED_RECTANGLE, nm="Передний домкрат")
jr = rect(s, pc.X(-230), pc.Y(-40), 160 * SC, 80 * SC, fill=RED, shape=MSO_SHAPE.ROUNDED_RECTANGLE, nm="Задний домкрат")
crew = []
for (x, y, w, h) in Car.WHEELS:
    cx = x + w / 2; out = y + h + 120 if y > 0 else y - 120
    for k, dx in enumerate([-110, 0, 110]):
        cy = out + (1 if y > 0 else -1) * (20 if k == 1 else 0)
        crew.append(rect(s, pc.X(cx + dx) - 40 * SC, pc.Y(cy) - 40 * SC, 80 * SC, 80 * SC, fill=BLUE, shape=MSO_SHAPE.OVAL, line="9FB3FF", lw=2, nm="Механик"))
tablo = rect(s, BX + 540, BY + 18, 450, 116, fill="0B1638", shape=MSO_SHAPE.ROUNDED_RECTANGLE, nm="Табло таймера")
phase = [text(s, BX + 40, BY + 36, 520, 30, [(t_.upper(), 18, YELLOW, HEAVY, False)], spacing=5, nm=f"Фаза: {t_}") for t_ in ("Въезд в боксы · 80 км/ч", "Замена шин", "Выезд! 1,82 секунды")]
lights_off = [rect(s, BX + 40 + i * 34, BY + 82, 22, 22, fill="2A1A1F", shape=MSO_SHAPE.OVAL, line="444444", lw=2, nm="Сигнал") for i in range(3)]
lights_red = [rect(s, BX + 40 + i * 34, BY + 82, 22, 22, fill=RED, shape=MSO_SHAPE.OVAL, nm="Сигнал — красный") for i in range(3)]
lights_grn = [rect(s, BX + 40 + i * 34, BY + 82, 22, 22, fill="22E06B", shape=MSO_SHAPE.OVAL, nm="Сигнал — зелёный") for i in range(3)]
timers = [text(s, BX + 560, BY + 22, 410, 106, [(t_, 92, WHITE, NUM, False), (" с", 30, MUTED, NUM, False)], align="r", nm=f"Таймер {t_}") for t_ in ("0.00", "0.61", "1.22", "1.82")]
for el in phase + timers: solid(el, "0B1638")
leg9 = text(s, BX + 40, BY + 664, 700, 24, [("● ", 14, BLUE, BODY, False), ("механики    ", 14, MUTED, BODY, False), ("● ", 14, YELLOW, BODY, False), ("новые шины    ", 14, MUTED, BODY, False), ("● ", 14, RED, BODY, False), ("домкраты", 14, MUTED, BODY, False)], nm="Легенда")
slow = text(s, BX + 700, BY + 664, 280, 24, [("замедление ×2", 14, MUTED, BODY, False)], align="r", nm="Пометка")
hud(s, 9, "Пит-стоп")
T.add("zoom_out", p9, 0, 2500, k=1.15); T.add("fade", d9, 0, 600)
T.add("slide_in", k9[0], 0, 600); T.add("slide_in", k9[1], 0, 700); T.add("wipe", t9, 150, 800)
for i, (bgf, acc, tx) in enumerate(f9):
    T.add("slide_in", bgf, 400 + i * 200, 700, dir="l"); T.add("wipe", acc, 400 + i * 200, 500, dir="t"); T.add("fade", tx, 600 + i * 200, 600)
for el in (box, garage, gl, lane, fast, fl, dash, mark, leg9, slow): T.add("fade", el, 300, 700)
for i, c_ in enumerate(crew): T.add("zoom", c_, 700 + i * 30, 350)
for l_ in lights_off: T.add("fade", l_, 700, 300)
A = 1500                       # начало сцены пит-стопа
PATH_IN = "M -0.62 0 L 0 0 E"; PATH_OUT = "M 0 0 L 0.75 0 E"
T.add("appear", phase[0], A, 1); T.add("appear", timers[0], A, 1)
for el in [car_grp] + old_w:
    T.add("appear", el, A, 1); T.add("path", el, A, 1800, path=PATH_IN, decel=0.9)
STOP = A + 1800
for el, dx in ((jf, 0.06), (jr, -0.06)):
    T.add("fly", el, STOP - 100, 450, dir="r" if dx > 0 else "l")
for l_ in lights_red: T.add("appear", l_, STOP, 1)
T.add("fade_out", phase[0], STOP, 200); T.add("appear", phase[1], STOP + 200, 1)
for i, w_ in enumerate(old_w):
    up = "M 0 0 L 0 -0.07 E" if Car.WHEELS[i][1] < 0 else "M 0 0 L 0 0.07 E"
    T.add("path", w_, STOP + 200, 600, path=up, accel=0.6); T.add("fade_out", w_, STOP + 350, 450)
for i, w_ in enumerate(new_w):
    T.add("ascend" if Car.WHEELS[i][1] > 0 else "fly", w_, STOP + 900, 700, off=0.07, dir="t")
for k, tm in enumerate((STOP + 1220, STOP + 2440, STOP + 3640)):
    T.add("fade_out", timers[k], tm, 1); T.add("appear", timers[k + 1], tm, 1)
for el, d in ((jf, "r"), (jr, "l")): T.add("fade_out", el, STOP + 3300, 300)
GO = STOP + 3640
for l_ in lights_red: T.add("fade_out", l_, GO, 1)
for l_ in lights_grn: T.add("appear", l_, GO, 1)
T.add("fade_out", phase[1], GO, 200); T.add("appear", phase[2], GO + 200, 1)
for el in [car_grp] + new_w:
    T.add("path", el, GO + 100, 1400, path=PATH_OUT, accel=0.9)
T.apply(s); set_transition(s, "conveyor", 1200, dir="l", fallback='<p:push dir="l"/>')
notes(s, "Анимация пит-стопа средствами PowerPoint: болид заезжает по траектории движения, домкраты поднимают машину, "
         "старые колёса снимаются, новые устанавливаются, таймер останавливается на 1,82 с, загорается зелёный — болид уезжает. "
         "Анимация показана с замедлением ×2.", ["s9_bg.jpg"])

# ---------- 10. ФИНАЛ ----------
s = new_slide(); T = Timeline()
p10 = pic(s, "final_car.jpg", 0, 0, 1920, 1080, nm="Фото — болид на высокой скорости (фон)")
sh10 = shade(s, [(0, INK, 0.15), (0.5, INK, 0.35), (1, INK, 0.9)], 90, "Затемнение")
lines10 = []
for i, (y, w, c) in enumerate([(220, 600, "FFFFFF"), (330, 420, RED), (520, 700, "5F8BFF"), (760, 360, YELLOW), (880, 520, "FFFFFF"), (140, 300, RED)]):
    ln = gradient(rect(s, 1920 - w - 90 * i, y, w, 3, nm="Скоростная линия"), [(0, c, 0), (0.5, c, 0.9), (1, c, 0)], angle=0); lines10.append(ln)
built = text(s, 0, 320, 1920, 260, [("BUILT TO WIN", 230, WHITE, DISPLAY, False), (".", 230, RED, DISPLAY, False)], align="c", nm="BUILT TO WIN.")
sub10 = text(s, 0, 600, 1920, 60, [("ORACLE RED BULL ", 40, "E9ECFF", HEAVY, False), ("RACING", 40, RED, HEAVY, False)], align="c", spacing=26, nm="ORACLE RED BULL RACING")
fade10 = rect(s, 0, 0, 1920, 1080, fill="000000", nm="Затемнение (финал)")
emb10 = emblem(s, 960, 400, 230, nm="Эмблема RBR (финал)")
wm = text(s, 0, 540, 1920, 90, [("RED BULL ", 64, WHITE, DISPLAY, False), ("RACING", 64, RED, DISPLAY, False)], align="c", spacing=8, nm="Логотип — надпись")
thanks = text(s, 0, 650, 1920, 40, [("СПАСИБО ЗА ВНИМАНИЕ", 22, MUTED, BODY, False)], align="c", spacing=9, nm="Спасибо")
cr10 = text(s, 0, 1010, 1920, 30, [("Фото: Wikimedia Commons (CC BY / CC BY-SA / CC0), авторы — в заметках к слайдам. Эмблема RBR — оригинальная графика проекта.", 14, "6F7AA3", BODY, False)], align="c", nm="Источники")
hud(s, 10, "Финал")
T.add("zoom_out", p10, 0, 3000, k=1.3); T.add("grow", p10, 3000, 3500, pct=107); T.add("fade", sh10, 0, 800)
for i, ln in enumerate(lines10): T.add("fly", ln, 200 + i * 150, 600, dir="r")
T.add("zoom_out", built, 1000, 500, k=2.4, letters=0.18)
T.add("fade", sub10, 2600, 1500)
T.add("fade", fade10, 6200, 2200)
T.add("zoom", emb10, 7800, 1300); T.add("ascend", wm, 8400, 800, off=0.04); T.add("fade", thanks, 8700, 800); T.add("fade", cr10, 9000, 800)
T.apply(s); set_transition(s, "fade", 1500, black=True)
notes(s, "Финал: болид на высокой скорости, надпись BUILT TO WIN. появляется по буквам, затем ORACLE RED BULL RACING; "
         "экран плавно уходит в чёрный, появляется эмблема и «Спасибо за внимание».", ["final_car.jpg"])

prs.core_properties.title = "Oracle Red Bull Racing"
prs.core_properties.subject = "Презентация о команде Формулы 1 Oracle Red Bull Racing"
prs.core_properties.author = "Red Bull Racing Presentation Project"
prs.core_properties.language = "ru-RU"
prs.save(OUT)
print("saved", OUT, os.path.getsize(OUT) // 1024, "KB")
