"""Проверка PPTX: слайды 16:9, редактируемый текст, фото — отдельные объекты, переходы, анимации и корректность ссылок."""
import sys, re, collections
from pptx import Presentation
from lxml import etree
P = "http://schemas.openxmlformats.org/presentationml/2006/main"
prs = Presentation(sys.argv[1] if len(sys.argv) > 1 else "Red_Bull_Racing_Presentation.pptx")
print(f"Слайдов: {len(prs.slides)}; формат: {prs.slide_width / prs.slide_height:.4f} (16:9 = {16/9:.4f})")
ok = True
for i, s in enumerate(prs.slides, 1):
    el = s._element
    ids = {int(x) for x in etree.ElementBase.xpath(el, ".//p:cNvPr/@id", namespaces={"p": P})}
    tg = [int(x) for x in etree.ElementBase.xpath(el, ".//p:spTgt/@spid", namespaces={"p": P})]
    ctn = etree.ElementBase.xpath(el, ".//p:cTn/@id", namespaces={"p": P})
    eff = collections.Counter(etree.ElementBase.xpath(el, ".//p:cTn[@presetClass]/@presetClass", namespaces={"p": P}))
    clicks = len(etree.ElementBase.xpath(el, ".//p:cTn[@nodeType='clickEffect']", namespaces={"p": P}))
    tr = re.findall(r"<(p14:\w+|p:(?:fade|push|wipe|split|cover|zoom))\b", etree.tostring(el).decode())
    snd = bool(etree.ElementBase.xpath(el, ".//p:snd", namespaces={"p": P}))
    def walk(shapes):
        for sh in shapes:
            yield sh
            if sh.shape_type == 6: yield from walk(sh.shapes)
    allsh = list(walk(s.shapes))
    pics = sum(1 for sh in allsh if sh.shape_type == 13)
    texts = sum(1 for sh in allsh if sh.has_text_frame and sh.text_frame.text.strip())
    bad = [t for t in tg if t not in ids]
    dup = len(ctn) != len(set(ctn))
    ok &= not bad and not dup
    print(f"{i:2d}. объектов {len(allsh):3d} | фото {pics:2d} | текстов {texts:3d} | эффекты {dict(eff)} | по щелчку {clicks} | "
          f"переход {tr[0] if tr else '—'}{' + звук' if snd else ''} | битых ссылок {len(bad)} | дубли id {dup}")
print("ИТОГ:", "OK" if ok else "ОШИБКИ")
