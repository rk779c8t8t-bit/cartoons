"""Внедряет анимации и переходы в PPTX, собранный build.js.

python animate.py deck.pptx  (читает deck.pptx.anim.json, перезаписывает deck.pptx)
"""
import json
import re
import sys
import zipfile
import shutil
from xml.sax.saxutils import quoteattr

SW, SH = 13.333, 7.5  # размер слайда, дюймы

src = sys.argv[1]
spec = json.load(open(src + ".anim.json", encoding="utf-8"))


class Ids:
    def __init__(self):
        self.n = 2

    def next(self):
        self.n += 1
        return self.n


def tgt(spid):
    return f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'


def set_vis(ids, spid, val="visible", delay=0):
    return (f'<p:set><p:cBhvr><p:cTn id="{ids.next()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst></p:cTn>'
            f'{tgt(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>'
            f'<p:to><p:strVal val="{val}"/></p:to></p:set>')


def anim_effect(ids, spid, dur, flt, trans="in"):
    return (f'<p:animEffect transition="{trans}" filter="{flt}"><p:cBhvr><p:cTn id="{ids.next()}" dur="{dur}"/>'
            f'{tgt(spid)}</p:cBhvr></p:animEffect>')


def anim_prop(ids, spid, dur, attr, frm, to):
    return (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="{ids.next()}" dur="{dur}" fill="hold"/>'
            f'{tgt(spid)}<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr>'
            f'<p:tavLst><p:tav tm="0"><p:val><p:strVal val="{frm}"/></p:val></p:tav>'
            f'<p:tav tm="100000"><p:val><p:strVal val="{to}"/></p:val></p:tav></p:tavLst></p:anim>')


def effect(ids, e, spid, grp, node_type):
    kind, at, dur = e["effect"], int(e["at"]), int(e["dur"])
    extra = ""
    if e.get("decel"):
        extra += f' decel="{int(e["decel"]) * 1000}"'
    cls, preset, sub = "entr", 10, 0
    body = ""
    if kind == "fade":
        body = set_vis(ids, spid) + anim_effect(ids, spid, dur, "fade")
    elif kind == "float":
        preset = 42
        body = (set_vis(ids, spid) + anim_effect(ids, spid, dur, "fade")
                + anim_prop(ids, spid, dur, "ppt_x", "#ppt_x", "#ppt_x")
                + anim_prop(ids, spid, dur, "ppt_y", "#ppt_y+.1", "#ppt_y"))
        extra += ' decel="100000"' if "decel" not in extra else ""
    elif kind == "zoom":
        preset, sub = 53, 16
        body = (set_vis(ids, spid)
                + anim_prop(ids, spid, dur, "ppt_w", "0", "#ppt_w")
                + anim_prop(ids, spid, dur, "ppt_h", "0", "#ppt_h")
                + anim_effect(ids, spid, dur, "fade"))
    elif kind in ("flyL", "flyR", "flyB"):
        preset = 2
        sub = {"flyL": 8, "flyR": 2, "flyB": 4}[kind]
        fx_, fy_ = "#ppt_x", "#ppt_y"
        if kind == "flyL":
            fx_ = "0-#ppt_w/2"
        elif kind == "flyR":
            fx_ = "1+#ppt_w/2"
        else:
            fy_ = "1+#ppt_h/2"
        body = (set_vis(ids, spid)
                + anim_prop(ids, spid, dur, "ppt_x", fx_, "#ppt_x")
                + anim_prop(ids, spid, dur, "ppt_y", fy_, "#ppt_y"))
    elif kind in ("wipeUp", "wipeL", "wipeDown"):
        preset = 22
        sub, flt = {"wipeUp": (4, "wipe(up)"), "wipeL": (8, "wipe(left)"), "wipeDown": (1, "wipe(down)")}[kind]
        body = set_vis(ids, spid) + anim_effect(ids, spid, dur, flt)
    elif kind == "exitWipeDown":
        cls, preset, sub = "exit", 22, 1
        body = anim_effect(ids, spid, dur, "wipe(down)", "out") + set_vis(ids, spid, "hidden", dur - 1)
    elif kind == "exitFade":
        cls, preset = "exit", 10
        body = anim_effect(ids, spid, dur, "fade", "out") + set_vis(ids, spid, "hidden", dur - 1)
    elif kind == "pulse":
        cls, preset = "emph", 6
        sc = int(e.get("scale", 110)) * 1000
        rep = int(e.get("repeat", 1)) * 1000
        extra += f' autoRev="1" repeatCount="{rep}"'
        body = (f'<p:animScale><p:cBhvr><p:cTn id="{ids.next()}" dur="{dur}" fill="hold"/>{tgt(spid)}</p:cBhvr>'
                f'<p:by x="{sc}" y="{sc}"/></p:animScale>')
    elif kind == "path":
        cls, preset = "path", 0
        if "points" in e:
            pts = e["points"]
        else:
            pts = [[0, 0], [e["dx"], e["dy"]]]
        segs = " ".join(f"L {p[0] / SW:.4f} {p[1] / SH:.4f}" for p in pts[1:])
        p = f"M 0 0 {segs} E"
        if e.get("loop"):
            extra += ' repeatCount="indefinite"'
        if e.get("autoRev"):
            extra += ' autoRev="1"'
        if not e.get("linear") and "decel" not in extra:
            extra += ' accel="50000" decel="50000"'
        body = (f'<p:animMotion origin="layout" path="{p}" pathEditMode="relative" ptsTypes="">'
                f'<p:cBhvr><p:cTn id="{ids.next()}" dur="{dur}" fill="hold"/>{tgt(spid)}'
                f'<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr>'
                f'<p:rCtr x="0" y="0"/></p:animMotion>')
    else:
        raise ValueError(kind)
    cid = ids.next()
    return (f'<p:par><p:cTn id="{cid}" presetID="{preset}" presetClass="{cls}" presetSubtype="{sub}" fill="hold" grpId="{grp}" nodeType="{node_type}"{extra}>'
            f'<p:stCondLst><p:cond delay="{at}"/></p:stCondLst><p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>')


TRANS = {
    "fade": '<p:transition spd="slow"><p:fade/></p:transition>',
    "ripple": ('<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
               '<mc:Choice xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" Requires="p14">'
               '<p:transition spd="slow" p14:dur="1600"><p14:ripple/></p:transition></mc:Choice>'
               '<mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>'),
}


def process(xml, sl):
    # карта имён -> id
    shapes = {}
    kinds = {}
    for m in re.finditer(r'<p:(sp|pic)>.*?</p:\1>', xml, re.S):
        blk = m.group(0)
        cm = re.search(r'<p:cNvPr id="(\d+)" name="([^"]*)"', blk)
        if not cm:
            continue
        sid, name = cm.group(1), cm.group(2)
        if re.search(r'<p:ph[^>]*type="title"', blk, re.S):
            name = "@title"
        shapes[name] = sid
        kinds[sid] = m.group(1)
    ids = Ids()
    grp_count = {}
    bld = []
    effs = []
    for e in sl["effects"]:
        for n in e["names"]:
            if n not in shapes:
                raise KeyError(f"shape {n!r} not found")
            effs.append((e, shapes[n]))
    effs.sort(key=lambda t: t[0]["at"])
    pars = []
    for i, (e, sid) in enumerate(effs):
        g = grp_count.get(sid, -1) + 1
        grp_count[sid] = g
        if kinds[sid] == "sp":
            bld.append(f'<p:bldP spid="{sid}" grpId="{g}" animBg="1"/>')
        pars.append(effect(ids, e, sid, g, "afterEffect" if i == 0 else "withEffect"))
    timing = ""
    if pars:
        outer = ids.next()
        inner = ids.next()
        timing = ('<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
                  '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
                  f'<p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/>'
                  '<p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
                  f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                  + "".join(pars) +
                  '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
                  '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
                  '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
                  '</p:childTnLst></p:cTn></p:par></p:tnLst>'
                  + (f'<p:bldLst>{"".join(bld)}</p:bldLst>' if bld else "") + '</p:timing>')
    trans = TRANS[sl["transition"]["type"]]
    xml = re.sub(r'<p:transition.*?</p:transition>|<p:timing>.*?</p:timing>', "", xml, flags=re.S)
    if "</p:clrMapOvr>" in xml:
        xml = xml.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + trans + timing, 1)
    else:
        xml = xml.replace("</p:cSld>", "</p:cSld>" + trans + timing, 1)
    return xml


tmp = src + ".tmp"
with zipfile.ZipFile(src) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        m = re.fullmatch(r"ppt/slides/slide(\d+)\.xml", item.filename)
        if m and m.group(1) in spec:
            data = process(data.decode("utf-8"), spec[m.group(1)]).encode("utf-8")
        if item.filename.startswith("ppt/slides") or item.filename.startswith("ppt/notesSlides"):
            data = data.replace(b'lang="en-US"', b'lang="ru-RU"')
        zout.writestr(item, data)
shutil.move(tmp, src)
print("animated", src)
