"""Нативные анимации и переходы PowerPoint (OOXML p:timing / p:transition) для python-pptx.

Все эффекты записываются как «С предыдущим» с задержкой — так их удобно видеть и править
в области анимации PowerPoint. Группы по щелчку (click) поддерживаются для галерей."""
from lxml import etree

NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main"
NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_P14 = "http://schemas.microsoft.com/office/powerpoint/2010/main"
NS_MC = "http://schemas.openxmlformats.org/markup-compatibility/2006"
NSDECL = f'xmlns:p="{NS_P}" xmlns:a="{NS_A}" xmlns:r="{NS_R}"'

FLY_SUB = {"t": 1, "r": 2, "b": 4, "l": 8}
WIPE_SUB = {"t": 1, "r": 2, "b": 4, "l": 8}
WIPE_FILTER = {"t": "wipe(up)", "b": "wipe(down)", "l": "wipe(left)", "r": "wipe(right)"}


class Timeline:
    """Собирает эффекты одного слайда. add(...) — эффект в текущей группе со стартом start (мс)."""

    def __init__(self):
        self.groups = [{"trigger": "auto", "items": []}]
        self.text_ids, self.fill_ids, self.graphic_ids = set(), set(), set()

    def click(self):
        self.groups.append({"trigger": "click", "items": []})

    def add(self, kind, shape, start=0, dur=600, **o):
        sp = shape._element
        tag = etree.QName(sp).localname
        if tag == "sp":
            (self.text_ids if shape.has_text_frame and shape.text_frame.text.strip() else self.fill_ids).add(shape.shape_id)
        elif tag == "graphicFrame":
            self.graphic_ids.add(shape.shape_id)
        self.groups[-1]["items"].append((int(start), kind, shape.shape_id, int(dur), o))

    # ------------------------------------------------------------------
    def _xml(self):
        self._id = 2
        def nid():
            self._id += 1
            return self._id

        def tgt(s):
            return f'<p:tgtEl><p:spTgt spid="{s}"/></p:tgtEl>'

        def setvis(s, val="visible", delay=0):
            return (f'<p:set><p:cBhvr><p:cTn id="{nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst></p:cTn>'
                    f'{tgt(s)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="{val}"/></p:to></p:set>')

        def eff(s, dur, flt, tr="in"):
            return f'<p:animEffect transition="{tr}" filter="{flt}"><p:cBhvr><p:cTn id="{nid()}" dur="{dur}"/>{tgt(s)}</p:cBhvr></p:animEffect>'

        def anim(s, dur, attr, a, b):
            return (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="{nid()}" dur="{dur}" fill="hold"/>{tgt(s)}'
                    f'<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst>'
                    f'<p:tav tm="0"><p:val><p:strVal val="{a}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="{b}"/></p:val></p:tav></p:tavLst></p:anim>')

        def scale(s, dur, pct):
            return f'<p:animScale><p:cBhvr><p:cTn id="{nid()}" dur="{dur}" fill="hold"/>{tgt(s)}</p:cBhvr><p:by x="{int(pct * 1000)}" y="{int(pct * 1000)}"/></p:animScale>'

        def motion(s, dur, path):
            pts = path.count(" L ") + path.count(" C ") + 1
            return (f'<p:animMotion origin="layout" path="{path}" pathEditMode="relative" rAng="0" ptsTypes="{"A" * pts}">'
                    f'<p:cBhvr><p:cTn id="{nid()}" dur="{dur}" fill="hold"/>{tgt(s)}<p:attrNameLst><p:attrName>ppt_x</p:attrName>'
                    f'<p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr><p:rCtr x="0" y="0"/></p:animMotion>')

        def effect(item, node):
            start, kind, s, dur, o = item
            extra, iterate = "", ""
            if o.get("decel"): extra += f' decel="{int(o["decel"] * 100000)}"'
            if o.get("accel"): extra += f' accel="{int(o["accel"] * 100000)}"'
            if o.get("letters"):
                iterate = f'<p:iterate type="lt"><p:tmPct val="{int(o["letters"] * 100000)}"/></p:iterate>'
            if kind == "fade":
                pid, cls, sub, body = 10, "entr", 0, setvis(s) + eff(s, dur, "fade")
            elif kind == "appear":
                pid, cls, sub, body = 1, "entr", 0, setvis(s)
            elif kind == "fly":
                d = o.get("dir", "b")
                x0, y0 = {"b": ("#ppt_x", "1+#ppt_h/2"), "t": ("#ppt_x", "0-#ppt_h/2"), "l": ("0-#ppt_w/2", "#ppt_y"), "r": ("1+#ppt_w/2", "#ppt_y")}[d]
                pid, cls, sub = 2, "entr", FLY_SUB[d]
                body = setvis(s) + anim(s, dur, "ppt_x", x0, "#ppt_x") + anim(s, dur, "ppt_y", y0, "#ppt_y")
                if "decel" not in o: extra += ' decel="100000"'
            elif kind == "ascend":   # «Возникновение снизу»: прозрачность + сдвиг вверх
                off = o.get("off", 0.1)
                pid, cls, sub = 42, "entr", 0
                body = setvis(s) + eff(s, dur, "fade") + anim(s, dur, "ppt_x", "#ppt_x", "#ppt_x") + anim(s, dur, "ppt_y", f"#ppt_y+{off}", "#ppt_y")
                if "decel" not in o: extra += ' decel="100000"'
            elif kind == "slide_in":  # «Выдвижение» с небольшим смещением слева/справа
                off = o.get("off", 0.08) * (-1 if o.get("dir", "l") == "l" else 1)
                pid, cls, sub = 2, "entr", FLY_SUB[o.get("dir", "l")]
                body = setvis(s) + eff(s, dur, "fade") + anim(s, dur, "ppt_x", f"#ppt_x{off:+}", "#ppt_x") + anim(s, dur, "ppt_y", "#ppt_y", "#ppt_y")
                if "decel" not in o: extra += ' decel="100000"'
            elif kind == "zoom":
                pid, cls, sub = 53, "entr", 16
                body = setvis(s) + anim(s, dur, "ppt_w", "0", "#ppt_w") + anim(s, dur, "ppt_h", "0", "#ppt_h") + eff(s, dur, "fade")
            elif kind == "zoom_out":  # вход с уменьшением (как «камера отъезжает»)
                k = o.get("k", 1.4)
                pid, cls, sub = 53, "entr", 32
                body = setvis(s) + anim(s, dur, "ppt_w", f"#ppt_w*{k}", "#ppt_w") + anim(s, dur, "ppt_h", f"#ppt_h*{k}", "#ppt_h") + eff(s, dur, "fade")
                if "decel" not in o: extra += ' decel="100000"'
            elif kind == "wipe":
                d = o.get("dir", "l")
                pid, cls, sub, body = 22, "entr", WIPE_SUB[d], setvis(s) + eff(s, dur, WIPE_FILTER[d])
            elif kind == "fade_out":
                pid, cls, sub, body = 10, "exit", 0, eff(s, dur, "fade", "out") + setvis(s, "hidden", max(dur - 1, 0))
            elif kind == "grow":
                pid, cls, sub, body = 6, "emph", 0, scale(s, dur, o.get("pct", 110))
            elif kind == "path":
                pid, cls, sub, body = 0, "path", 0, motion(s, dur, o["path"])
            else:
                raise ValueError(kind)
            return (f'<p:par><p:cTn id="{nid()}" presetID="{pid}" presetClass="{cls}" presetSubtype="{sub}" fill="hold" grpId="0" nodeType="{node}"{extra}>'
                    f'<p:stCondLst><p:cond delay="{start}"/></p:stCondLst>{iterate}<p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>')

        out = []
        for gi, g in enumerate(self.groups):
            if not g["items"]:
                continue
            items = sorted(g["items"], key=lambda t: t[0])
            c1, c2 = nid(), nid()
            if g["trigger"] == "auto":
                cond = '<p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>'
            else:
                cond = '<p:cond delay="indefinite"/>'
            effs = "".join(effect(it, ("clickEffect" if (g["trigger"] == "click" and k == 0) else "withEffect")) for k, it in enumerate(items))
            out.append(f'<p:par><p:cTn id="{c1}" fill="hold"><p:stCondLst>{cond}</p:stCondLst><p:childTnLst>'
                       f'<p:par><p:cTn id="{c2}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{effs}</p:childTnLst></p:cTn></p:par>'
                       f'</p:childTnLst></p:cTn></p:par>')
        bld = "".join(f'<p:bldP spid="{i}" grpId="0"/>' for i in sorted(self.text_ids))
        bld += "".join(f'<p:bldP spid="{i}" grpId="0" animBg="1"/>' for i in sorted(self.fill_ids - self.text_ids))
        bld += "".join(f'<p:bldGraphic spid="{i}" grpId="0"><p:bldAsOne/></p:bldGraphic>' for i in sorted(self.graphic_ids))
        return (f'<p:timing {NSDECL}><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
                f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{"".join(out)}</p:childTnLst></p:cTn>'
                f'<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
                f'<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
                f'</p:childTnLst></p:cTn></p:par></p:tnLst>' + (f'<p:bldLst>{bld}</p:bldLst>' if bld else "") + '</p:timing>')

    def apply(self, slide):
        sld = slide._element
        for old in sld.findall(f"{{{NS_P}}}timing"):
            sld.remove(old)
        el = etree.fromstring(self._xml())
        # p:timing идёт после p:transition / mc:AlternateContent, но до p:extLst
        ext = sld.find(f"{{{NS_P}}}extLst")
        if ext is not None:
            ext.addprevious(el)
        else:
            sld.append(el)


def set_transition(slide, kind, dur=1000, sound_rid=None, sound_name=None, **o):
    """kind: fade | push | wipe | split | cover | zoom | gallery | conveyor | prism | vortex"""
    p14_kinds = {"gallery", "conveyor", "prism", "vortex", "ripple", "flythrough"}
    d = o.get("dir", "l")
    std = {
        "fade": f'<p:fade{" thruBlk=\"1\"" if o.get("black") else ""}/>',
        "push": f'<p:push dir="{d}"/>',
        "wipe": f'<p:wipe dir="{d}"/>',
        "split": '<p:split orient="vert" dir="out"/>',
        "cover": f'<p:cover dir="{d}"/>',
        "zoom": '<p:zoom/>',
    }
    snd = ""
    if sound_rid:
        snd = f'<p:sndAc><p:stSnd><p:snd r:embed="{sound_rid}" name="{sound_name}"/></p:stSnd></p:sndAc>'
    if kind in p14_kinds:
        inner = {"gallery": f'<p14:gallery dir="{d}"/>', "conveyor": f'<p14:conveyor dir="{d}"/>',
                 "prism": f'<p14:prism dir="{d}"/>', "vortex": f'<p14:vortex dir="{d}"/>',
                 "ripple": '<p14:ripple/>', "flythrough": '<p14:flythrough/>'}[kind]
        fallback = o.get("fallback", '<p:fade/>')
    else:
        inner = fallback = std[kind]
    xml = (f'<mc:AlternateContent xmlns:mc="{NS_MC}" {NSDECL}>'
           f'<mc:Choice xmlns:p14="{NS_P14}" Requires="p14"><p:transition spd="slow" p14:dur="{dur}">{inner}{snd}</p:transition></mc:Choice>'
           f'<mc:Fallback><p:transition spd="slow">{fallback}{snd}</p:transition></mc:Fallback></mc:AlternateContent>')
    el = etree.fromstring(xml)
    sld = slide._element
    for old in sld.findall(f"{{{NS_P}}}transition") + sld.findall(f"{{{NS_MC}}}AlternateContent"):
        sld.remove(old)
    # после p:clrMapOvr
    cm = sld.find(f"{{{NS_P}}}clrMapOvr")
    cm.addnext(el)
