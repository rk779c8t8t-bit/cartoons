"""Готовит фотографии для веб-версии и PPTX: кадрирование по фокусной точке, ресайз, сжатие.
Источник — исходники с Wikimedia Commons (папка SRC), метаданные авторов — SRC/_meta.json.
Запуск: python3 tools/prepare_images.py <папка_исходников>
Результат: Red_Bull_Racing_Web/assets/img/*.jpg и Red_Bull_Racing_Web/js/credits.js"""
import json, os, sys
from PIL import Image, ImageOps

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "Red_Bull_Racing_Web", "assets", "img")
SRC = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

# имя файла: (исходник, ширина, высота, фокус x, фокус y, зум, где используется)
MAP = {
    # большие фоны 16:9
    "intro_car.jpg":   ("rb22_c", 1920, 1080, .50, .55, 1.0, "Слайд 1 — фон"),
    "final_car.jpg":   ("ver_a", 1920, 1080, .50, .55, 1.0, "Слайд 10 — фон"),
    "s4_bg.jpg":       ("rb22_d", 1920, 1080, .50, .55, 1.0, "Слайд 4 — фон"),
    "s7_bg.jpg":       ("pod_c",  1920, 1080, .50, .40, 1.0, "Слайд 7 — фон (подиум Гран-при Австрии 2018)"),
    "s9_bg.jpg":       ("pit_b",  1920, 1080, .50, .50, 1.0, "Слайд 9 — фон (боксы Red Bull, Корея 2010)"),
    # история
    "hist_jaguar.jpg": ("jag_a",  1600, 1000, .45, .55, 1.0, "Слайд 2 — Jaguar R5 (2004)"),
    "hist_china09.jpg":("chn_a",  1600, 1000, .62, .62, 1.25, "Слайд 2/8 — Гран-при Китая 2009"),
    "hist_2016.jpg":   ("sp16_a", 1600, 1000, .50, .50, 1.0, "Слайд 2 — Гран-при Испании 2016"),
    # болиды (галерея)
    "car_rb1.jpg":   ("rb1_b",  1600, 900, .50, .55, 1.0, "Слайд 5 — RB1"),
    "car_rb5.jpg":   ("rb5_a",  1600, 900, .55, .50, 1.15, "Слайд 5 — RB5"),
    "car_rb6.jpg":   ("rb6_b",  1600, 900, .50, .55, 1.0, "Слайд 5 — RB6"),
    "car_rb9.jpg":   ("rb9_a",  1600, 900, .45, .55, 1.0, "Слайд 5 — RB9"),
    "car_rb16b.jpg": ("rb16_a", 1600, 900, .55, .55, 1.1, "Слайд 5 — RB16B"),
    "car_rb19.jpg":  ("rb19_b", 1600, 900, .50, .55, 1.0, "Слайд 5 — RB19"),
    "car_rb20.jpg":  ("rb20_c", 1600, 900, .50, .52, 1.1, "Слайд 5 — RB20"),
    "car_rb21.jpg":  ("rb21_b", 1600, 900, .48, .55, 1.15, "Слайд 5 — RB21"),
    "car_rb22.jpg":  ("rb22_b", 1600, 900, .50, .58, 1.0, "Слайд 5 — RB22"),
    # пилоты (портреты 3:4)
    "drv_coulthard.jpg":  ("cou_a",  720, 960, .55, .35, 1.0, "Слайд 3 — Дэвид Култхард"),
    "drv_webber.jpg":     ("web_a",  720, 960, .62, .45, 1.0, "Слайд 3 — Марк Уэббер"),
    "drv_vettel.jpg":     ("vet_a",  720, 960, .50, .40, 1.0, "Слайд 3 — Себастьян Феттель"),
    "drv_ricciardo.jpg":  ("ric_a",  720, 960, .50, .35, 1.0, "Слайд 3 — Даниэль Риккардо"),
    "drv_verstappen.jpg": ("ver_p3", 720, 960, .52, .42, 1.1, "Слайд 3 — Макс Ферстаппен"),
    "drv_perez.jpg":      ("per_p2", 720, 960, .74, .42, 1.45, "Слайд 3 — Серхио Перес"),
    "drv_verstappen_2026.jpg": ("ver_p2", 1000, 1250, .50, .40, 1.0, "Слайд 4 — Макс Ферстаппен (2026)"),
    "drv_hadjar_2026.jpg":     ("had_a",  1000, 1250, .45, .55, 1.0, "Слайд 4 — Исак Хаджар (2026)"),
    # технологии
    "tech_front.jpg": ("tec_c",  1120, 630, .45, .75, 1.0, "Слайд 6 — переднее антикрыло (RB16B)"),
    "tech_aero.jpg":  ("tec_b",  1120, 630, .50, .55, 1.0, "Слайд 6 — аэродинамика (RB16B)"),
    "tech_rear.jpg":  ("tec_e",  1120, 630, .62, .40, 1.0, "Слайд 6 — заднее антикрыло (RB20)"),
    "tech_pu.jpg":    ("pu_a",   1120, 630, .50, .50, 1.0, "Слайд 6 — силовая установка Honda RA621H"),
    "tech_sus.jpg":   ("tec_f",  1120, 630, .45, .45, 1.0, "Слайд 6 — подвеска (RB20)"),
    "tech_tyre.jpg":  ("tec_d",  1120, 630, .62, .55, 1.6, "Слайд 6 — шины Pirelli (RB19)"),
    "tech_brake.jpg": ("brk_a",  1120, 630, .50, .50, 1.0, "Слайд 6 — углеродный тормозной диск Ф1"),
    "tech_wheel.jpg": ("whl_a",  1120, 630, .50, .40, 1.0, "Слайд 6 — рулевое колесо (RB7)"),
    # моменты
    "mom_2009.jpg": ("chn_a",   1400, 1240, .62, .62, 1.0, "Слайд 8 — Китай 2009"),
    "mom_2010.jpg": ("rb6_c", 1400, 1240, .50, .50, 1.0, "Слайд 8 — Феттель, 2010"),
    "mom_2013.jpg": ("vet_c",   1400, 1240, .50, .45, 1.0, "Слайд 8 — Феттель, Сузука 2013"),
    "mom_2016.jpg": ("sp16_b",  1400, 1240, .45, .58, 1.5, "Слайд 8 — Испания 2016"),
    "mom_2021.jpg": ("rb16_a",  1400, 1240, .55, .55, 1.0, "Слайд 8 — Ферстаппен, 2021"),
    "mom_2023.jpg": ("rb19_a",  1400, 1240, .50, .55, 1.0, "Слайд 8 — Ферстаппен, RB19, 2023"),
}
OVERRIDE = json.load(open(os.path.join(SRC, "_override.json"))) if os.path.exists(os.path.join(SRC, "_override.json")) else {}

def cover(im, W, H, fx, fy, zoom):
    im = ImageOps.exif_transpose(im).convert("RGB")
    r = max(W / im.width, H / im.height) * zoom
    nw, nh = round(im.width * r), round(im.height * r)
    im = im.resize((nw, nh), Image.LANCZOS)
    x = min(max(round(fx * nw - W / 2), 0), nw - W); y = min(max(round(fy * nh - H / 2), 0), nh - H)
    return im.crop((x, y, x + W, y + H))

meta = json.load(open(os.path.join(SRC, "_meta.json")))
credits, missing = [], []
for name, spec in MAP.items():
    spec = tuple(OVERRIDE.get(name, spec))
    key, W, H, fx, fy, zoom, use = spec
    p = os.path.join(SRC, key + ".jpg")
    if not os.path.exists(p): missing.append((name, key)); continue
    cover(Image.open(p), W, H, fx, fy, zoom).save(os.path.join(OUT, name), quality=84, optimize=True, progressive=True)
    m = meta[key]
    credits.append(dict(file=name, use=use, title=m["title"].replace("File:", ""), author=m.get("artist", ""), license=m.get("lic", ""), url=m["page"]))
with open(os.path.join(ROOT, "Red_Bull_Racing_Web", "js", "credits.js"), "w") as f:
    f.write("/* Авторы фотографий (Wikimedia Commons). Сгенерировано tools/prepare_images.py */\nwindow.CREDITS = ")
    json.dump(credits, f, ensure_ascii=False, indent=1); f.write(";\n")
json.dump(credits, open(os.path.join(ROOT, "tools", "credits.json"), "w"), ensure_ascii=False, indent=1)
print("готово:", len(credits), "отсутствуют:", missing)
