"""Builds the whole courtyard scene procedurally in Blender (bpy).

World units: metres. Z up. Courtyard layout (top view):
  Building A (main, 6 entrances) : x -60..60, front face y=+23.5, facing -Y
  Building B (to be moved)        : x -50..50, front face y=-18.9, facing +Y
  Building C (east, closes yard)  : x = 72, y -30..50, facing -X
  Boeing 737-800                  : nose x=-14 (pointing -X), tail x=+25.5, centreline y=-1
"""
import math, random
from pathlib import Path
import bpy, bmesh
from mathutils import Matrix, Vector, Euler

TEX = None  # set by build()
PLANE = dict(xn=-14.0, L=39.5, yc=-1.0, zc=3.3, R=1.88)
A_FRONT_Y, B_FRONT_Y0 = 23.5, -18.9
FLOOR_H, PLINTH, FLOORS = 2.8, 0.9, 9
BLD_H = PLINTH + FLOORS * FLOOR_H + 1.0

# ----------------------------------------------------------------------------- materials
_mats = {}


def _nodes(m):
    try:
        m.use_nodes = True
    except Exception:
        pass
    return m.node_tree.nodes, m.node_tree.links


def img(path, non_color=False):
    im = bpy.data.images.load(str(path), check_existing=True)
    if non_color:
        im.colorspace_settings.name = "Non-Color"
    return im


def mat(name, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, emit=None, estr=0.0, coat=0.0,
        transmission=0.0, alpha=1.0, noise_var=0.0, noise_scale=2.0, bump=0.0, sss=0.0):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    nodes, links = _nodes(m)
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if coat:
        bsdf.inputs["Coat Weight"].default_value = coat
    if transmission:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if sss:
        bsdf.inputs["Subsurface Weight"].default_value = sss
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1)
        bsdf.inputs["Emission Strength"].default_value = estr
    if alpha < 1:
        bsdf.inputs["Alpha"].default_value = alpha
    if noise_var or bump:
        tc = nodes.new("ShaderNodeTexCoord")
        nz = nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = noise_scale
        nz.inputs["Detail"].default_value = 8
        links.new(tc.outputs["Object"], nz.inputs["Vector"])
        if noise_var:
            mix = nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = noise_var
            mix.inputs["A"].default_value = (*color, 1)
            links.new(nz.outputs["Color"], mix.inputs["B"])
            links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
        if bump:
            b = nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump
            links.new(nz.outputs["Fac"], b.inputs["Height"]); links.new(b.outputs["Normal"], bsdf.inputs["Normal"])
    _mats[name] = m
    return m


def mat_tex(name, albedo, rough_map=None, emis_map=None, estr=4.0, rough=0.5, coat=0.0, metal=0.0,
            alpha_map=None):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    nodes, links = _nodes(m)
    bsdf = nodes.get("Principled BSDF")
    t = nodes.new("ShaderNodeTexImage"); t.image = img(albedo); t.interpolation = "Cubic"
    links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if coat:
        bsdf.inputs["Coat Weight"].default_value = coat
    if rough_map:
        r = nodes.new("ShaderNodeTexImage"); r.image = img(rough_map, True)
        links.new(r.outputs["Color"], bsdf.inputs["Roughness"])
    if emis_map:
        e = nodes.new("ShaderNodeTexImage"); e.image = img(emis_map)
        links.new(e.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = estr
    if alpha_map:
        links.new(t.outputs["Alpha"], bsdf.inputs["Alpha"])
    _mats[name] = m
    return m


def mat_ground():
    """Wet asphalt with puddles (UV in metres / 12)."""
    m = bpy.data.materials.new("asphalt"); nodes, links = _nodes(m)
    bsdf = nodes.get("Principled BSDF")
    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / 14, 1 / 14, 1)
    links.new(tc.outputs["Object"], mp.inputs["Vector"])
    t = nodes.new("ShaderNodeTexImage"); t.image = img(TEX["asphalt"])
    pd = nodes.new("ShaderNodeTexImage"); pd.image = img(TEX["asphalt"].replace(".png", "_puddle.png"), True)
    links.new(mp.outputs["Vector"], t.inputs["Vector"]); links.new(mp.outputs["Vector"], pd.inputs["Vector"])
    dark = nodes.new("ShaderNodeMix"); dark.data_type = "RGBA"; dark.blend_type = "MULTIPLY"
    dark.inputs["B"].default_value = (0.55, 0.55, 0.58, 1)
    links.new(pd.outputs["Color"], dark.inputs["Factor"]); links.new(t.outputs["Color"], dark.inputs["A"])
    # overall darken (wet)
    g = nodes.new("ShaderNodeMix"); g.data_type = "RGBA"; g.blend_type = "MULTIPLY"
    g.inputs["Factor"].default_value = 1.0; g.inputs["B"].default_value = (0.62, 0.62, 0.64, 1)
    links.new(dark.outputs["Result"], g.inputs["A"]); links.new(g.outputs["Result"], bsdf.inputs["Base Color"])
    mr = nodes.new("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = 0.62; mr.inputs["To Max"].default_value = 0.03
    links.new(pd.outputs["Color"], mr.inputs["Value"]); links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])
    bump = nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.25
    links.new(t.outputs["Color"], bump.inputs["Height"]); links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    _mats["asphalt"] = m
    return m


def mat_snowgrass(name="snowgrass", snow=0.55):
    """Patchy first snow over dead grass / mud."""
    m = bpy.data.materials.new(name); nodes, links = _nodes(m)
    bsdf = nodes.get("Principled BSDF")
    tc = nodes.new("ShaderNodeTexCoord")
    nz = nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.45; nz.inputs["Detail"].default_value = 10
    nz2 = nodes.new("ShaderNodeTexNoise"); nz2.inputs["Scale"].default_value = 6; nz2.inputs["Detail"].default_value = 6
    links.new(tc.outputs["Object"], nz.inputs["Vector"]); links.new(tc.outputs["Object"], nz2.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 1 - snow - 0.03; ramp.color_ramp.elements[1].position = 1 - snow + 0.05
    links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    grass = nodes.new("ShaderNodeMix"); grass.data_type = "RGBA"
    grass.inputs["A"].default_value = (0.13, 0.11, 0.07, 1); grass.inputs["B"].default_value = (0.24, 0.22, 0.12, 1)
    links.new(nz2.outputs["Fac"], grass.inputs["Factor"])
    mix = nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
    mix.inputs["B"].default_value = (0.82, 0.84, 0.88, 1)
    links.new(ramp.outputs["Color"], mix.inputs["Factor"]); links.new(grass.outputs["Result"], mix.inputs["A"])
    links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    rr = nodes.new("ShaderNodeMix"); rr.inputs["A"].default_value = 0.85; rr.inputs["B"].default_value = 0.55
    links.new(ramp.outputs["Color"], rr.inputs["Factor"]); links.new(rr.outputs["Result"], bsdf.inputs["Roughness"])
    b = nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = 0.4
    links.new(nz2.outputs["Fac"], b.inputs["Height"]); links.new(b.outputs["Normal"], bsdf.inputs["Normal"])
    _mats[name] = m
    return m


# ----------------------------------------------------------------------------- mesh builder
class MB:
    """Accumulates geometry into one bmesh with per-part material slots."""

    def __init__(self, name):
        self.name, self.bm, self.mats = name, bmesh.new(), []

    def _mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def _finish(self, verts, m, smooth):
        mi = self._mi(m)
        faces = {f for v in verts for f in v.link_faces}
        for f in faces:
            f.material_index = mi; f.smooth = smooth
        return faces

    def box(self, size, loc, m, rot=(0, 0, 0), smooth=False):
        mat_ = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1))
        r = bmesh.ops.create_cube(self.bm, size=1.0, matrix=mat_)
        return self._finish(r["verts"], m, smooth)

    def cyl(self, r1, r2, depth, loc, m, rot=(0, 0, 0), seg=12, smooth=True, caps=True):
        mat_ = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
        res = bmesh.ops.create_cone(self.bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r1,
                                    radius2=r2, depth=depth, matrix=mat_)
        return self._finish(res["verts"], m, smooth)

    def tube(self, p0, p1, r0, r1, m, seg=8):
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        if d.length < 1e-4:
            return
        q = d.to_track_quat("Z", "Y")
        mat_ = Matrix.Translation((p0 + p1) / 2) @ q.to_matrix().to_4x4()
        res = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r0,
                                    radius2=r1, depth=d.length, matrix=mat_)
        return self._finish(res["verts"], m, True)

    def sphere(self, r, loc, m, scale=(1, 1, 1), seg=16, rings=10):
        mat_ = Matrix.Translation(loc) @ Matrix.Diagonal((*scale, 1))
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=rings, radius=r, matrix=mat_)
        return self._finish(res["verts"], m, True)

    def quad(self, pts, m, uvs=None, smooth=False):
        vs = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(vs)
        f.material_index = self._mi(m); f.smooth = smooth
        if uvs:
            uvl = self.bm.loops.layers.uv.verify()
            for loop, uv in zip(f.loops, uvs):
                loop[uvl].uv = uv
        return f

    def build(self, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, coll=None):
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me); self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(self.name, me)
        ob.location = loc; ob.rotation_euler = rot
        (coll or bpy.context.scene.collection).objects.link(ob)
        if parent:
            ob.parent = parent
        return ob


def empty(name, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None); e.location = loc; e.rotation_euler = rot
    bpy.context.scene.collection.objects.link(e)
    return e


# ----------------------------------------------------------------------------- buildings
def panel_building(name, length, sections, tex_front, tex_back, loc, rot_z, entrances=True,
                   balconies=True, hole=None, sign_section=None, depth=13.0):
    """Local frame: x along length 0..L, front face at y=0 facing -y, back at y=depth."""
    root = empty(name + "_root", loc, (0, 0, rot_z))
    H = BLD_H
    mf = mat_tex(name + "_front", tex_front["albedo"], tex_front["rough"], tex_front["emission"], estr=5.0)
    mb = mat_tex(name + "_back", tex_back["albedo"], tex_back["rough"], tex_back["emission"], estr=5.0)
    me = mat_tex("end_panels", TEX["end"], rough=0.85)
    mroof = mat("roof", (0.16, 0.16, 0.17), 0.8)
    msnow = mat("snow", (0.85, 0.87, 0.9), 0.55, sss=0.05)
    mconc = mat("concrete", (0.48, 0.47, 0.45), 0.85, noise_var=0.35, noise_scale=3, bump=0.2)
    mb_ = MB(name + "_shell")
    # front face (with optional hole: (x0, x1, z0, z1))
    if hole:
        hx0, hx1, hz0, hz1 = hole
        rects = [(0, hx0, 0, H), (hx1, length, 0, H), (hx0, hx1, 0, hz0), (hx0, hx1, hz1, H)]
    else:
        rects = [(0, length, 0, H)]
    for x0, x1, z0, z1 in rects:
        mb_.quad([(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)], mf,
                 [(x0 / length, z0 / H), (x1 / length, z0 / H), (x1 / length, z1 / H), (x0 / length, z1 / H)])
    mb_.quad([(length, depth, 0), (0, depth, 0), (0, depth, H), (length, depth, H)], mb,
             [(0, 0), (1, 0), (1, 1), (0, 1)])
    for x, flip in ((0, True), (length, False)):
        pts = [(x, depth, 0), (x, 0, 0), (x, 0, H), (x, depth, H)]
        if not flip:
            pts = [(x, 0, 0), (x, depth, 0), (x, depth, H), (x, 0, H)]
        mb_.quad(pts, me, [(0, 0), (1, 0), (1, 1), (0, 1)])
    mb_.quad([(0, 0, H), (length, 0, H), (length, depth, H), (0, depth, H)], mroof)
    # snow on roof inside parapet
    mb_.box((length - 0.6, depth - 0.6, 0.06), (length / 2, depth / 2, H - 0.55), msnow)
    sec_w = length / sections; mod_w = sec_w / 7
    rng = random.Random(hash(name) & 0xffff)
    for s in range(sections):
        cx = (s + 0.5) * sec_w
        mb_.box((4.0, 3.0, 2.2), (cx, depth / 2, H + 0.6), mconc)  # machine room
        mb_.box((3.9, 2.9, 0.05), (cx, depth / 2, H + 1.72), msnow)
        if rng.random() < 0.6:
            mb_.cyl(0.03, 0.03, 3.0, (cx + 3, depth / 2 + 2, H + 1.0), mat("metal", (0.4, 0.4, 0.42), 0.4, 0.8), seg=6)
    shell = mb_.build(parent=root)
    if entrances:
        ent = MB(name + "_entr")
        mcan = mconc
        for s in range(sections):
            cx = (s + 3.5 / 7) * sec_w
            ent.box((3.2, 1.8, 0.16), (cx, -0.9, 2.65), mcan)
            ent.box((3.1, 1.7, 0.05), (cx, -0.9, 2.76), msnow)
            ent.box((2.6, 1.4, 0.16), (cx, -0.7, 0.08), mcan)
            ent.box((2.2, 0.4, 0.16), (cx, -1.6, 0.0), mcan)
            ent.box((0.12, 1.6, 2.6), (cx - 1.5, -0.8, 1.3), mcan)
            ent.box((0.12, 1.6, 2.6), (cx + 1.5, -0.8, 1.3), mcan)
            ent.sphere(0.12, (cx, -0.12, 2.45), mat("lamp_warm", (1, 0.8, 0.5), 0.3, emit=(1, 0.72, 0.4), estr=25))
            if sign_section is not None and s == sign_section:
                ent.quad([(cx - 1.15, -0.03, 2.86), (cx - 0.25, -0.03, 2.86), (cx - 0.25, -0.03, 3.31), (cx - 1.15, -0.03, 3.31)],
                         mat_tex("sign5", TEX["sign5"], rough=0.4), [(0, 0), (1, 0), (1, 1), (0, 1)])
        ent.build(parent=root)
    if balconies:
        bal = MB(name + "_balc")
        mglass = mat("bal_glass", (0.08, 0.09, 0.1), 0.05)
        mframe = mat("pvc", (0.9, 0.9, 0.88), 0.4)
        mpar = mat("bal_parapet", (0.62, 0.6, 0.56), 0.8, noise_var=0.3, noise_scale=4)
        for s in range(sections):
            for c in (1, 5):
                cx = (s + (c + 0.5) / 7) * sec_w
                for f in range(1, FLOORS):
                    z = PLINTH + f * FLOOR_H
                    w = mod_w * 0.92
                    bal.box((w, 1.15, 0.14), (cx, -0.575, z - 0.07), mconc)
                    bal.box((w, 0.08, 1.0), (cx, -1.12, z + 0.5), mpar)
                    if rng.random() < 0.55:  # glazed loggia
                        bal.box((w, 0.06, 1.35), (cx, -1.12, z + 1.0 + 0.68), mglass)
                        for k in range(4):
                            bal.box((0.06, 0.08, 1.35), (cx - w / 2 + 0.03 + k * (w - 0.06) / 3, -1.12, z + 1.68), mframe)
                        bal.box((w, 0.1, 0.08), (cx, -1.12, z + 2.38), mframe)
                        bal.box((w, 1.15, 0.1), (cx, -0.575, z + 2.45), mpar)
        bal.build(parent=root)
    return root


# ----------------------------------------------------------------------------- aircraft
def fuselage_profile(s, L, R):
    """Returns (ry, rz_top, rz_bottom) relative to centreline for station s (m from nose)."""
    if s < 6.5:
        t = s / 6.5
        k = math.sqrt(max(0.0, 1 - (1 - t) ** 2.0))
        k = k ** 0.9
        droop = -0.32 * (1 - t) ** 2
        return R * k, R * k + droop * 0.6, -R * k + droop
    if s > L - 12.5:
        t = (s - (L - 12.5)) / 12.5
        top = R * (1 - 0.22 * t ** 2)
        bot = -R + 1.5 * R * t ** 1.35
        ry = R * (1 - 0.86 * t ** 1.25)
        return max(ry, 0.12), top, bot
    return R, R * 1.02, -R


def build_fuselage(mlivery):
    xn, L, yc, zc, R = PLANE["xn"], PLANE["L"], PLANE["yc"], PLANE["zc"], PLANE["R"]
    bm = bmesh.new(); uvl = bm.loops.layers.uv.verify()
    N = 64
    stations = [0.0]
    s = 0.02
    while s < L:
        stations.append(s)
        s += 0.12 if s < 3 else (0.35 if s < 7 else (0.8 if s < L - 13 else 0.35))
    stations.append(L)
    rings = []
    for s in stations:
        ry, top, bot = fuselage_profile(s, L, R)
        rz = (top - bot) / 2; zo = (top + bot) / 2
        if s == 0.0:
            ry, rz = 0.0005, 0.0005
        ring = []
        for i in range(N + 1):
            a = 2 * math.pi * i / N
            y = yc + ry * math.sin(a); z = zc + zo - rz * math.cos(a)
            ring.append(bm.verts.new((xn + s, y, z)))
        rings.append(ring)
    for j in range(len(rings) - 1):
        for i in range(N):
            f = bm.faces.new((rings[j][i], rings[j][i + 1], rings[j + 1][i + 1], rings[j + 1][i]))
            f.smooth = True
            for loop, (jj, ii) in zip(f.loops, ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))):
                loop[uvl].uv = (stations[jj] / L, ii / N)
    bmesh.ops.remove_doubles(bm, verts=[v for r in rings for v in r], dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("fuselage"); bm.to_mesh(me); bm.free()
    me.materials.append(mlivery)
    ob = bpy.data.objects.new("fuselage", me); bpy.context.scene.collection.objects.link(ob)
    return ob


def airfoil(n=24):
    """Cambered NACA-like airfoil, unit chord. Returns (x, camber, half_thickness_at_t=1) loop TE->upper->LE->lower."""
    pts_u, pts_l = [], []
    for i in range(n + 1):
        x = (1 - math.cos(math.pi * i / n)) / 2
        t = 5 * (0.2969 * math.sqrt(x) - 0.126 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1036 * x ** 4)
        c = 0.02 * (2 * 0.4 * x - x ** 2) / 0.16 if x < 0.4 else 0.02 * (1 - 0.8 + 2 * 0.4 * x - x ** 2) / 0.36
        pts_u.append((x, c, t)); pts_l.append((x, c, -t))
    return list(reversed(pts_u)) + pts_l[1:-1]


def loft(name, sections, m, cap=True):
    """sections: list of (le_point, chord, thickness_ratio, chord_dir, thick_dir)."""
    af = airfoil()
    bm = bmesh.new(); loops = []
    for le, c, th, cd, td in sections:
        le, cd, td = Vector(le), Vector(cd).normalized(), Vector(td).normalized()
        loop = [bm.verts.new(le + cd * (x * c) + td * ((cam * 0.6 + t * th) * c)) for x, cam, t in af]
        loops.append(loop)
    n = len(af)
    for j in range(len(loops) - 1):
        for i in range(n):
            f = bm.faces.new((loops[j][i], loops[j][(i + 1) % n], loops[j + 1][(i + 1) % n], loops[j + 1][i]))
            f.smooth = True
    if cap:
        bm.faces.new(loops[0][::-1]); bm.faces.new(loops[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob


def build_wing(side, mwing):
    """side=+1 (+y, towards building A) or -1."""
    xn, yc, zc = PLANE["xn"], PLANE["yc"], PLANE["zc"]
    x_root = xn + 13.6; z_root = zc - 0.95
    sweep, dih = math.tan(math.radians(27)), math.tan(math.radians(6))
    spec = [(0.0, 7.9, 0.13), (1.6, 7.6, 0.13), (5.0, 5.3, 0.115), (17.0, 1.3, 0.095)]
    secs = []
    for yr, c, th in spec:
        yy = max(yr - 1.6, 0)
        le = (x_root + yy * sweep, yc + side * yr, z_root + yy * dih)
        secs.append((le, c, th, (1, 0, 0), (0, 0, 1)))
    # blended winglet
    tip_le = Vector(secs[-1][0])
    for k, (dy, dz, c, dx) in enumerate(((0.3, 0.22, 1.15, 0.25), (0.5, 0.75, 0.95, 0.55), (0.58, 1.6, 0.75, 1.0), (0.6, 2.45, 0.55, 1.45))):
        ang = math.radians(15 + 25 * k)
        secs.append(((tip_le.x + dx, tip_le.y + side * dy, tip_le.z + dz), c, 0.09, (1, 0, 0),
                     (0, -side * math.sin(ang) * 0 + side * math.sin(math.radians(min(85, 20 + 25 * k))), math.cos(math.radians(min(85, 20 + 25 * k))))))
    return loft(f"wing_{'R' if side > 0 else 'L'}", secs, mwing)


def build_tail(mwing, mtail):
    xn, L, yc, zc, R = PLANE["xn"], PLANE["L"], PLANE["yc"], PLANE["zc"], PLANE["R"]
    objs = []
    for side in (1, -1):
        x0 = xn + L - 7.3; z0 = zc + 0.55
        sw, dh = math.tan(math.radians(31)), math.tan(math.radians(7))
        secs = [((x0, yc, z0), 3.9, 0.1, (1, 0, 0), (0, 0, 1)),
                ((x0 + 0.6 * sw, yc + side * 0.6, z0 + 0.6 * dh), 3.7, 0.1, (1, 0, 0), (0, 0, 1)),
                ((x0 + 7.0 * sw, yc + side * 7.2, z0 + 7.2 * dh), 1.2, 0.09, (1, 0, 0), (0, 0, 1))]
        objs.append(loft(f"hstab_{side}", secs, mwing))
    x0 = xn + L - 10.6; zb = zc + 1.2
    secs = [((x0 + 0.6, yc, zb), 6.3, 0.11, (1, 0, 0), (0, 1, 0)),
            ((x0 + 0.6 + 0.7 * 0.7, yc, zb + 0.7), 6.0, 0.11, (1, 0, 0), (0, 1, 0)),
            ((x0 + 0.6 + 6.3 * math.tan(math.radians(36)), yc, zb + 6.3), 2.0, 0.1, (1, 0, 0), (0, 1, 0))]
    fin = loft("fin", secs, mtail)
    # UV for fin texture: planar projection x/z
    me = fin.data; uvl = me.uv_layers.new()
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uvl.data[li].uv = ((v.x - x0) / 9.0, (v.z - zb) / 6.6)
    # dorsal fin
    secs = [((x0 - 3.0, yc, zc + 1.75), 4.2, 0.08, (1, 0, 0), (0, 1, 0)), ((x0 + 0.3, yc, zb + 0.5), 1.5, 0.08, (1, 0, 0), (0, 1, 0))]
    objs += [fin, loft("dorsal", secs, mtail)]
    return objs


def lathe(name, profile, m, seg=40, flatten_bottom=1.0, axis_loc=(0, 0, 0), materials=None):
    """profile: list of (x, r) revolved around X axis."""
    bm = bmesh.new(); rings = []
    for x, r in profile:
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            y, z = r * math.cos(a), r * math.sin(a)
            if z < 0:
                z *= flatten_bottom
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)
    for j in range(len(rings) - 1):
        for i in range(seg):
            f = bm.faces.new((rings[j][i], rings[j][(i + 1) % seg], rings[j + 1][(i + 1) % seg], rings[j + 1][i]))
            f.smooth = True
            if materials:
                f.material_index = materials[j]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for mm in (m if isinstance(m, list) else [m]):
        me.materials.append(mm)
    ob = bpy.data.objects.new(name, me); ob.location = axis_loc
    bpy.context.scene.collection.objects.link(ob)
    return ob


def build_engine(side, mpaint, mmetal, mdark):
    xn, yc, zc = PLANE["xn"], PLANE["yc"], PLANE["zc"]
    y = yc + side * 4.9
    x_le = xn + 13.6 + 3.3 * math.tan(math.radians(27))
    z_w = zc - 0.95 + 3.3 * math.tan(math.radians(6))
    x0 = x_le - 2.5; zc_e = z_w - 1.0
    prof = [(0.25, 0.70), (0.0, 0.80), (0.06, 0.93), (0.35, 0.99), (1.2, 1.0), (2.6, 0.93), (3.4, 0.78),
            (3.45, 0.62), (4.2, 0.55), (4.25, 0.42), (5.0, 0.12), (5.05, 0.0)]
    mats_idx = [0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2]
    # 0: inlet inner (dark), 1: nacelle paint, 2: exhaust metal
    nac = lathe(f"engine_{side}", prof, [mdark, mpaint, mmetal], flatten_bottom=0.86,
                axis_loc=(x0, y, zc_e), materials=mats_idx)
    # fan face + spinner
    fan = MB(f"fan_{side}")
    fan.cyl(0.72, 0.72, 0.04, (0.32, 0, 0), mdark, rot=(0, math.pi / 2, 0), seg=40)
    for k in range(24):
        a = 2 * math.pi * k / 24
        fan.box((0.03, 0.08, 0.6), (0.33, 0.42 * math.cos(a), 0.42 * math.sin(a)), mmetal, rot=(a - math.pi / 2 + 0.4, 0, 0))
    fan.cyl(0.24, 0.0, 0.5, (0.12, 0, 0), mat("spinner", (0.85, 0.86, 0.88), 0.25, 0.9), rot=(0, -math.pi / 2, 0), seg=24)
    fan.build(loc=(x0, y, zc_e))
    # pylon
    py = MB(f"pylon_{side}")
    py.box((3.6, 0.32, 0.9), (x0 + 2.6, y, zc_e + 1.05), mpaint, rot=(0, math.radians(-4), 0))
    py.build()
    return nac


def build_gear(mstrut, mtire, mhub):
    xn, yc, zc, R = PLANE["xn"], PLANE["yc"], PLANE["zc"], PLANE["R"]
    g = MB("gear")
    # nose gear
    x = xn + 4.9; rw = 0.35
    g.tube((x, yc, rw), (x, yc, zc - R + 0.3), 0.07, 0.07, mstrut)
    g.tube((x - 0.1, yc, 1.0), (x - 0.7, yc, zc - R + 0.2), 0.04, 0.04, mstrut)
    for dy in (-0.27, 0.27):
        g.cyl(rw, rw, 0.2, (x, yc + dy, rw), mtire, rot=(math.pi / 2, 0, 0), seg=28)
        g.cyl(0.18, 0.18, 0.22, (x, yc + dy * 1.02, rw), mhub, rot=(math.pi / 2, 0, 0), seg=16)
    # main gear
    xm = xn + 13.6 + 5.6; rw = 0.56
    for side in (1, -1):
        y = yc + side * 2.86
        g.tube((xm, y, rw), (xm, y, zc - 0.7), 0.11, 0.11, mstrut)
        g.tube((xm, y, 1.3), (xm - 0.2, y - side * 1.4, zc - 1.2), 0.05, 0.05, mstrut)
        for dy in (-0.45, 0.45):
            g.cyl(rw, rw, 0.36, (xm, y + dy, rw), mtire, rot=(math.pi / 2, 0, 0), seg=32)
            g.cyl(0.3, 0.3, 0.38, (xm, y + dy * 1.01, rw), mhub, rot=(math.pi / 2, 0, 0), seg=16)
        # gear doors / wheel well shadow
    g.build()
    # beacon / nav lights
    L = MB("plane_lights")
    L.sphere(0.12, (xn + 17, yc, zc + PLANE["R"] + 0.05), mat("beacon", (1, 0.1, 0.05), 0.2, emit=(1, 0.05, 0.02), estr=40))
    L.sphere(0.12, (xn + 16, yc, zc - PLANE["R"] - 0.05), mat("beacon", (1, 0.1, 0.05)))
    tipx = xn + 13.6 + 15.4 * math.tan(math.radians(27)) + 0.5
    tipz = zc - 0.95 + 15.4 * math.tan(math.radians(6))
    L.sphere(0.08, (tipx, yc + 17.1, tipz), mat("nav_g", (0.1, 1, 0.3), 0.2, emit=(0.1, 1, 0.3), estr=30))
    L.sphere(0.08, (tipx, yc - 17.1, tipz), mat("nav_r", (1, 0.1, 0.1), 0.2, emit=(1, 0.05, 0.05), estr=30))
    L.build()


def build_plane():
    mliv = mat_tex("livery", TEX["livery"], TEX["livery"].replace(".png", "_rough.png"), rough=0.3, coat=0.25)
    mwing = mat("wing", (0.62, 0.64, 0.67), 0.35, 0.35, noise_var=0.12, noise_scale=1.5)
    mtail = mat_tex("tail", TEX["tail"], rough=0.3, coat=0.25)
    mpaint = mat("nacelle", (0.82, 0.83, 0.85), 0.3, coat=0.2)
    mmetal = mat("engine_metal", (0.55, 0.55, 0.57), 0.3, 0.9)
    mdark = mat("engine_dark", (0.04, 0.04, 0.045), 0.4, 0.6)
    build_fuselage(mliv)
    for side in (1, -1):
        build_wing(side, mwing); build_engine(side, mpaint, mmetal, mdark)
    build_tail(mwing, mtail)
    build_gear(mat("strut", (0.6, 0.6, 0.62), 0.3, 0.8), mat("tire", (0.03, 0.03, 0.03), 0.75),
               mat("hub", (0.5, 0.5, 0.52), 0.35, 0.8))


# ----------------------------------------------------------------------------- props
CAR_COLORS = {
    "white": (0.75, 0.76, 0.75), "cherry": (0.25, 0.02, 0.04), "beige": (0.55, 0.45, 0.3),
    "blue": (0.06, 0.12, 0.3), "silver": (0.5, 0.52, 0.54), "green": (0.08, 0.2, 0.12),
    "black": (0.02, 0.02, 0.025), "red": (0.45, 0.05, 0.03), "graphite": (0.12, 0.13, 0.14),
}


def car(name, loc, heading, color, kind="lada", snow=False):
    c = CAR_COLORS[color]
    mbody = mat(f"car_{color}", c, 0.28, 0.4 if color in ("silver", "graphite", "blue") else 0.0, coat=0.6)
    mglass = mat("car_glass", (0.03, 0.035, 0.04), 0.04)
    mtire = mat("tire", (0.03, 0.03, 0.03), 0.75)
    mchrome = mat("chrome", (0.8, 0.8, 0.82), 0.15, 1.0)
    mblack = mat("plastic_black", (0.03, 0.03, 0.03), 0.6)
    mhead = mat("headlight", (0.9, 0.9, 0.85), 0.1, emit=(1, 0.95, 0.8), estr=0.0)
    mtail = mat("taillight", (0.5, 0.02, 0.02), 0.2)
    mplate = mat("plate", (0.85, 0.85, 0.85), 0.4)
    msnow = mat("snow", (0.85, 0.87, 0.9), 0.55)
    b = MB(name)
    if kind == "lada":
        Lc, Wc = 4.12, 1.62
        b.box((Lc, Wc, 0.62), (0, 0, 0.58), mbody)
        b.box((1.85, 1.46, 0.5), (-0.12, 0, 1.13), mglass)
        b.box((1.7, 1.38, 0.06), (-0.14, 0, 1.40), mbody)
        for x in (-0.98, 0.72):  # pillars
            for y in (-0.72, 0.72):
                b.box((0.07, 0.05, 0.5), (x, y, 1.13), mbody)
        b.box((0.2, Wc + 0.04, 0.14), (Lc / 2 + 0.04, 0, 0.42), mchrome)
        b.box((0.2, Wc + 0.04, 0.14), (-Lc / 2 - 0.04, 0, 0.42), mchrome)
        for y in (-0.55, 0.55):
            b.box((0.04, 0.36, 0.17), (Lc / 2 + 0.01, y, 0.7), mhead)
            b.box((0.04, 0.34, 0.15), (-Lc / 2 - 0.01, y, 0.7), mtail)
        b.box((0.03, 0.52, 0.12), (Lc / 2 + 0.15, 0, 0.42), mplate)
        b.box((0.03, 0.52, 0.12), (-Lc / 2 - 0.15, 0, 0.5), mplate)
        wx, wy, wr = 1.22, 0.7, 0.3
        roof = (1.7, 1.38, 1.44)
    else:  # generic hatch / crossover
        Lc, Wc = 4.3, 1.78
        b.box((Lc, Wc, 0.72), (0, 0, 0.66), mbody)
        b.box((2.3, 1.62, 0.56), (-0.25, 0, 1.28), mglass)
        b.box((2.1, 1.56, 0.06), (-0.3, 0, 1.57), mbody)
        b.box((0.08, Wc, 0.25), (Lc / 2, 0, 0.42), mblack); b.box((0.08, Wc, 0.25), (-Lc / 2, 0, 0.42), mblack)
        for y in (-0.62, 0.62):
            b.box((0.05, 0.42, 0.14), (Lc / 2 + 0.01, y, 0.82), mhead)
            b.box((0.05, 0.36, 0.16), (-Lc / 2 - 0.01, y, 0.88), mtail)
        wx, wy, wr = 1.35, 0.78, 0.33
        roof = (2.1, 1.56, 1.61)
    for x in (-wx, wx):
        for y in (-wy, wy):
            b.cyl(wr, wr, 0.2, (x, y, wr), mtire, rot=(math.pi / 2, 0, 0), seg=20)
            b.cyl(wr * 0.55, wr * 0.55, 0.21, (x, y, wr), mchrome if kind == "lada" else mat("hub", (0.5, 0.5, 0.52)), rot=(math.pi / 2, 0, 0), seg=12)
    if snow:
        b.box((roof[0] - 0.1, roof[1] - 0.1, 0.05), (-0.14, 0, roof[2] + 0.01), msnow)
        b.box((0.9, Wc - 0.15, 0.03), (Lc / 2 - 0.55, 0, 0.9), msnow)
    ob = b.build(loc=loc, rot=(0, 0, heading))
    bev = ob.modifiers.new("bev", "BEVEL"); bev.width = 0.05; bev.segments = 2; bev.limit_method = "ANGLE"
    return ob


def person(name, loc, heading, coat=(0.1, 0.1, 0.12), kind="walk", hat=(0.08, 0.08, 0.1), height=1.72,
           stride=0.0, scarf=False):
    """Simple clothed figure. kind: walk | sit | stand. stride: leg swing (rad)."""
    s = height / 1.72
    mcoat = mat(f"cloth_{name}", coat, 0.9, noise_var=0.2, noise_scale=30)
    mpants = mat("pants", (0.04, 0.04, 0.05), 0.85)
    mskin = mat("skin", (0.62, 0.45, 0.36), 0.55, sss=0.15)
    mhat = mat(f"hat_{name}", hat, 0.95)
    mshoe = mat("shoe", (0.02, 0.02, 0.02), 0.5)
    b = MB(name)
    hip = 0.86 * s
    if kind == "sit":
        hip = 0.5 * s
        for y in (-0.1, 0.1):
            b.tube((0, y * s, hip), (0.42 * s, y * s, hip), 0.08 * s, 0.07 * s, mpants)
            b.tube((0.42 * s, y * s, hip), (0.45 * s, y * s, 0.05), 0.065 * s, 0.05 * s, mpants)
            b.box((0.24 * s, 0.1 * s, 0.08 * s), (0.5 * s, y * s, 0.04), mshoe)
    else:
        for y, sw in ((-0.1, stride), (0.1, -stride)):
            fx = math.sin(sw) * hip
            b.tube((0, y * s, hip), (fx, y * s, 0.06), 0.08 * s, 0.055 * s, mpants)
            b.box((0.26 * s, 0.1 * s, 0.08 * s), (fx + 0.06, y * s, 0.04), mshoe)
    torso_top = hip + 0.58 * s
    lean = 0.06 if kind == "sit" else 0.0
    b.cyl(0.25 * s if kind != "sit" else 0.22 * s, 0.19 * s, torso_top - hip + 0.18 * s,
          (lean, 0, (hip - 0.18 * s + torso_top) / 2), mcoat, seg=16)  # coat
    b.sphere(0.13 * s, (lean, 0, torso_top), mcoat, scale=(1, 1.45, 0.7))  # shoulders
    for y, sw in ((-0.25, -stride), (0.25, stride)):
        hand = (math.sin(sw) * 0.5 * s + (0.25 * s if kind == "sit" else 0), y * s * 1.05,
                torso_top - 0.6 * s + (0.12 * s if kind == "sit" else 0))
        b.tube((lean, y * s, torso_top - 0.02), hand, 0.06 * s, 0.05 * s, mcoat)
        b.sphere(0.045 * s, hand, mskin)
    b.cyl(0.055 * s, 0.055 * s, 0.1 * s, (lean, 0, torso_top + 0.1 * s), mskin, seg=10)
    hz = torso_top + 0.22 * s
    b.sphere(0.105 * s, (lean + 0.01, 0, hz), mskin, scale=(1.05, 0.92, 1.18))
    if scarf:  # headscarf (babushka)
        b.sphere(0.125 * s, (lean - 0.02, 0, hz + 0.025 * s), mhat, scale=(1.08, 1.06, 1.15))
        b.sphere(0.05 * s, (lean - 0.12 * s, 0, hz - 0.06 * s), mhat)
        b.cyl(0.09 * s, 0.07 * s, 0.1 * s, (lean - 0.02, 0, hz - 0.12 * s), mhat, seg=12)
    else:
        b.cyl(0.11 * s, 0.1 * s, 0.13 * s, (lean - 0.01, 0, hz + 0.08 * s), mhat, seg=14)
    return b.build(loc=loc, rot=(0, 0, heading))


def tree(name, loc, seed, height=11.0, birch=False):
    rng = random.Random(seed)
    mbark = mat("birch" if birch else "bark", (0.72, 0.7, 0.66) if birch else (0.18, 0.15, 0.13), 0.85,
                noise_var=0.7 if birch else 0.3, noise_scale=6)
    b = MB(name)

    def branch(p, d, length, r, depth):
        e = p + d * length
        b.tube(p, e, r, r * 0.62, mbark, seg=6 if depth > 1 else 4)
        if depth >= 4 or r < 0.012:
            return
        n = rng.randint(2, 4)
        for i in range(n):
            nd = (d + Vector((rng.uniform(-0.9, 0.9), rng.uniform(-0.9, 0.9), rng.uniform(-0.05, 0.6)))).normalized()
            if birch and depth >= 2:
                nd.z -= 0.35; nd.normalize()
            t = rng.uniform(0.55, 1.0)
            branch(p + d * length * t, nd, length * rng.uniform(0.55, 0.75), r * 0.55, depth + 1)
        if depth < 3:
            branch(e, (d + Vector((rng.uniform(-.2, .2), rng.uniform(-.2, .2), 0.3))).normalized(), length * 0.7, r * 0.62, depth + 1)

    branch(Vector((0, 0, 0)), Vector((0, 0, 1)), height * 0.45, 0.16 if birch else 0.22, 0)
    return b.build(loc=loc)


def playground(origin):
    ox, oy = origin
    p = MB("playground")
    mred = mat("paint_red", (0.5, 0.05, 0.04), 0.5, noise_var=0.3, noise_scale=8)
    myel = mat("paint_yel", (0.7, 0.5, 0.05), 0.5, noise_var=0.3, noise_scale=8)
    mblue = mat("paint_blue", (0.05, 0.2, 0.45), 0.5, noise_var=0.3, noise_scale=8)
    mgreen = mat("paint_green", (0.08, 0.3, 0.12), 0.5, noise_var=0.3, noise_scale=8)
    mwood = mat("wood", (0.3, 0.2, 0.12), 0.8, noise_var=0.4, noise_scale=12)
    msnow = mat("snow", (0.85, 0.87, 0.9), 0.55)
    # swing set
    for x in (0, 3.0):
        p.tube((ox + x, oy - 1.0, 0), (ox + x, oy, 2.4), 0.05, 0.05, mblue)
        p.tube((ox + x, oy + 1.0, 0), (ox + x, oy, 2.4), 0.05, 0.05, mblue)
    p.tube((ox - 0.1, oy, 2.4), (ox + 3.1, oy, 2.4), 0.05, 0.05, mblue)
    for x in (1.0, 2.0):
        p.tube((ox + x - 0.2, oy, 2.4), (ox + x - 0.2, oy, 0.55), 0.01, 0.01, mat("metal", (0.4, 0.4, 0.42)))
        p.tube((ox + x + 0.2, oy, 2.4), (ox + x + 0.2, oy, 0.55), 0.01, 0.01, mat("metal", (0.4, 0.4, 0.42)))
        p.box((0.5, 0.3, 0.05), (ox + x, oy, 0.55), mwood)
    # rainbow climbing arch
    cx, cy = ox + 8, oy + 2
    for k in range(6):
        y = cy + k * 0.35; m = (mred, myel, mblue, mgreen)[k % 4]
        prev = None
        for i in range(13):
            a = math.pi * i / 12
            pt = (cx + 1.8 * math.cos(a), y, 1.8 * math.sin(a))
            if prev:
                p.tube(prev, pt, 0.03, 0.03, m)
            prev = pt
    for i in range(1, 12):
        a = math.pi * i / 12
        p.tube((cx + 1.8 * math.cos(a), cy, 1.8 * math.sin(a)), (cx + 1.8 * math.cos(a), cy + 1.75, 1.8 * math.sin(a)), 0.02, 0.02, myel)
    # slide
    sx, sy = ox + 14, oy - 1
    p.box((1.2, 1.2, 0.08), (sx, sy, 1.5), mwood)
    for dx in (-0.55, 0.55):
        for dy in (-0.55, 0.55):
            p.tube((sx + dx, sy + dy, 0), (sx + dx, sy + dy, 2.4), 0.04, 0.04, mred)
    p.box((0.4, 0.04, 1.0), (sx, sy + 0.6, 2.0), mred)
    p.box((3.2, 0.7, 0.06), (sx + 2.1, sy, 0.78), mat("steel_slide", (0.7, 0.7, 0.72), 0.2, 1.0), rot=(0, math.radians(26), 0))
    for k in range(6):
        p.box((0.6, 0.06, 0.05), (sx - 0.95, sy, 0.25 * k + 0.2), mwood)
    # sandbox with snow
    p.box((2.4, 2.4, 0.3), (ox + 4, oy - 4, 0.15), mwood)
    p.box((2.2, 2.2, 0.31), (ox + 4, oy - 4, 0.16), msnow)
    # carousel
    p.cyl(1.0, 1.0, 0.08, (ox + 10, oy - 4.5, 0.4), mred, seg=24)
    p.tube((ox + 10, oy - 4.5, 0), (ox + 10, oy - 4.5, 1.1), 0.05, 0.05, myel)
    for k in range(4):
        a = k * math.pi / 2
        p.tube((ox + 10, oy - 4.5, 1.1), (ox + 10 + 0.9 * math.cos(a), oy - 4.5 + 0.9 * math.sin(a), 0.45), 0.025, 0.025, myel)
    p.build()


def bench(name, loc, heading, mw=None):
    b = MB(name)
    mwood = mat("bench_wood", (0.25, 0.14, 0.08), 0.7, noise_var=0.3, noise_scale=10)
    mc = mat("concrete", (0.48, 0.47, 0.45), 0.85)
    for x in (-0.8, 0.8):
        b.box((0.12, 0.45, 0.42), (x, 0, 0.21), mc)
    for k in range(3):
        b.box((2.0, 0.11, 0.04), (0, -0.16 + k * 0.15, 0.44), mwood)
    for k in range(2):
        b.box((2.0, 0.04, 0.11), (0, 0.24, 0.62 + k * 0.16), mwood)
    return b.build(loc=loc, rot=(0, 0, heading))


def dumpsters(loc):
    b = MB("dumpsters")
    mg = mat("dumpster", (0.08, 0.22, 0.12), 0.55, 0.3, noise_var=0.4, noise_scale=3)
    mfence = mat("profsheet", (0.32, 0.34, 0.34), 0.5, 0.6, noise_var=0.3)
    x0, y0 = loc
    for k in range(3):
        b.box((1.3, 1.0, 1.1), (x0 + k * 1.5, y0, 0.6), mg)
        b.box((1.36, 1.06, 0.06), (x0 + k * 1.5, y0, 1.18), mg, rot=(math.radians(-6), 0, 0))
    b.box((4.8, 0.05, 1.8), (x0 + 1.5, y0 + 0.75, 0.9), mfence)
    b.box((0.05, 1.6, 1.8), (x0 - 0.9, y0, 0.9), mfence)
    b.box((0.05, 1.6, 1.8), (x0 + 3.9, y0, 0.9), mfence)
    b.box((1.2, 0.8, 0.6), (x0 + 5.0, y0 - 0.2, 0.3), mat("trashbag", (0.03, 0.03, 0.035), 0.3))
    b.build()


def lamp_post(loc):
    b = MB("lamp")
    mc = mat("concrete", (0.48, 0.47, 0.45), 0.85)
    b.cyl(0.14, 0.09, 8.0, (loc[0], loc[1], 4.0), mc, seg=10)
    b.tube((loc[0], loc[1], 7.9), (loc[0], loc[1] - 1.2, 8.1), 0.05, 0.05, mat("metal", (0.4, 0.4, 0.42)))
    b.box((0.6, 0.3, 0.15), (loc[0], loc[1] - 1.35, 8.05), mat("metal", (0.4, 0.4, 0.42)))
    b.box((0.5, 0.25, 0.03), (loc[0], loc[1] - 1.35, 7.97), mat("sodium", (1, 0.6, 0.25), 0.3, emit=(1, 0.55, 0.2), estr=60))
    b.build()
    l = bpy.data.lights.new("lampL", "POINT"); l.energy = 900; l.color = (1, 0.62, 0.3); l.shadow_soft_size = 0.3
    o = bpy.data.objects.new("lampL", l); o.location = (loc[0], loc[1] - 1.35, 7.7)
    bpy.context.scene.collection.objects.link(o)


def fence_line(p0, p1, name="fence"):
    b = MB(name)
    m = mat("fence_green", (0.06, 0.18, 0.1), 0.6, noise_var=0.3)
    p0, p1 = Vector(p0), Vector(p1)
    n = int((p1 - p0).length / 1.5)
    b.tube((p0.x, p0.y, 0.5), (p1.x, p1.y, 0.5), 0.02, 0.02, m)
    for k in range(n + 1):
        q = p0.lerp(p1, k / max(n, 1))
        b.tube((q.x, q.y, 0), (q.x, q.y, 0.55), 0.02, 0.02, m)
    b.build()


# ----------------------------------------------------------------------------- window close-up set (scene 7)
WIN = dict(x=-60 + 3 * 20 + 2.5 * (20 / 7), z0=PLINTH + FLOOR_H + 0.85, w=(20 / 7) * 0.52, h=1.45)


def window_set():
    """Real hole + room interior + grandma at the window on building A (floor 2)."""
    x, z0, w, h = WIN["x"], WIN["z0"], WIN["w"], WIN["h"]
    yf = A_FRONT_Y
    r = MB("room")
    mwall = mat_tex("room_wall", TEX["room"], rough=0.8)
    mframe = mat("pvc", (0.9, 0.9, 0.88), 0.4)
    # room box behind the hole (3.2 deep)
    X0, X1, Z0, Z1, D = x - 1.6, x + 1.6, z0 - 0.85, z0 - 0.85 + 2.65, 3.4
    r.quad([(X0, yf + D, Z0), (X1, yf + D, Z0), (X1, yf + D, Z1), (X0, yf + D, Z1)], mwall, [(0, 0), (3, 0), (3, 2.5), (0, 2.5)])
    r.quad([(X0, yf, Z0), (X0, yf + D, Z0), (X0, yf + D, Z1), (X0, yf, Z1)], mwall, [(0, 0), (3, 0), (3, 2.5), (0, 2.5)])
    r.quad([(X1, yf + D, Z0), (X1, yf, Z0), (X1, yf, Z1), (X1, yf + D, Z1)], mwall, [(0, 0), (3, 0), (3, 2.5), (0, 2.5)])
    r.quad([(X0, yf, Z1), (X0, yf + D, Z1), (X1, yf + D, Z1), (X1, yf, Z1)], mat("ceiling", (0.85, 0.83, 0.8), 0.9))
    r.quad([(X0, yf + D, Z0), (X0, yf, Z0), (X1, yf, Z0), (X1, yf + D, Z0)], mat("floor_wood", (0.3, 0.18, 0.1), 0.6))
    # window reveal and frame
    hx0, hx1 = x - w / 2, x + w / 2
    for (a, b_) in (((hx0, yf, z0), (hx0, yf + 0.35, z0 + h)), ((hx1, yf, z0), (hx1, yf + 0.35, z0 + h))):
        pass
    r.box((w, 0.35, 0.04), (x, yf + 0.175, z0), mat("sill", (0.85, 0.85, 0.84), 0.5))
    r.box((w + 0.3, 0.2, 0.05), (x, yf - 0.08, z0 - 0.03), mat("sill_out", (0.6, 0.6, 0.6), 0.4, 0.8))
    r.box((w, 0.07, 0.07), (x, yf + 0.3, z0 + h - 0.035), mframe)
    r.box((0.07, 0.07, h), (hx0 + 0.035, yf + 0.3, z0 + h / 2), mframe)
    r.box((0.07, 0.07, h), (hx1 - 0.035, yf + 0.3, z0 + h / 2), mframe)
    r.box((0.07, 0.07, h), (x, yf + 0.3, z0 + h / 2), mframe)
    # left sash closed with glass, right sash open inward
    r.box((w / 2 - 0.08, 0.02, h - 0.1), (x - w / 4, yf + 0.3, z0 + h / 2), mat("win_glass", (0.2, 0.22, 0.24), 0.02, transmission=0.9))
    r.box((w / 2, 0.07, h - 0.05), (hx1 + 0.05, yf + 0.3 + w / 4, z0 + h / 2), mframe, rot=(0, 0, math.radians(-70)))
    # tulle + curtain
    r.box((1.0, 0.02, 2.2), (x - 0.75, yf + 0.55, Z0 + 1.3), mat("curtain", (0.55, 0.32, 0.2), 0.9))
    r.box((0.6, 0.02, 2.2), (x + 0.95, yf + 0.55, Z0 + 1.3), mat("curtain", (0.55, 0.32, 0.2)))
    # flower pot on sill
    r.cyl(0.08, 0.06, 0.15, (x - 0.45, yf + 0.25, z0 + 0.1), mat("pot", (0.45, 0.2, 0.1), 0.7), seg=12)
    r.sphere(0.12, (x - 0.45, yf + 0.25, z0 + 0.25), mat("plant", (0.08, 0.2, 0.06), 0.8))
    r.build()
    # room light (warm)
    l = bpy.data.lights.new("roomL", "POINT"); l.energy = 140; l.color = (1, 0.72, 0.45); l.shadow_soft_size = 0.4
    o = bpy.data.objects.new("roomL", l); o.location = (x + 0.3, yf + 2.2, Z1 - 0.4)
    bpy.context.scene.collection.objects.link(o)
    # grandma leaning to the window (facing -y)
    g = MB("grandma_window")
    mcard = mat("cardigan", (0.32, 0.12, 0.14), 0.9, noise_var=0.3, noise_scale=40)
    mscarf = mat("scarf", (0.42, 0.36, 0.5), 0.9, noise_var=0.3, noise_scale=30)
    mskin = mat("skin", (0.62, 0.45, 0.36), 0.55, sss=0.15)
    gy = yf + 0.55
    g.cyl(0.2, 0.17, 0.75, (x + 0.12, gy + 0.05, z0 + 0.05), mcard, seg=16)
    g.sphere(0.12, (x + 0.12, gy, z0 + 0.45), mcard, scale=(1.5, 1.0, 0.7))
    g.tube((x - 0.08, gy - 0.02, z0 + 0.42), (x - 0.12, yf + 0.15, z0 + 0.08), 0.05, 0.045, mcard)
    g.tube((x + 0.32, gy - 0.02, z0 + 0.42), (x + 0.42, gy - 0.55, z0 + 0.72), 0.05, 0.045, mcard)  # pointing out
    g.sphere(0.04, (x + 0.44, gy - 0.6, z0 + 0.74), mskin)
    g.sphere(0.04, (x - 0.12, yf + 0.13, z0 + 0.07), mskin)
    g.cyl(0.05, 0.05, 0.1, (x + 0.12, gy - 0.03, z0 + 0.55), mskin, seg=10)
    hz = z0 + 0.72
    g.sphere(0.1, (x + 0.12, gy - 0.05, hz), mskin, scale=(0.92, 1.0, 1.18))
    g.sphere(0.115, (x + 0.12, gy - 0.02, hz + 0.02), mscarf, scale=(1.05, 1.05, 1.12))
    g.cyl(0.08, 0.06, 0.12, (x + 0.12, gy - 0.07, hz - 0.13), mscarf, seg=12)
    # glasses
    g.cyl(0.025, 0.025, 0.01, (x + 0.08, gy - 0.145, hz + 0.01), mat("glasses", (0.05, 0.05, 0.05), 0.2, 0.8), rot=(math.pi / 2, 0, 0), seg=12)
    g.cyl(0.025, 0.025, 0.01, (x + 0.16, gy - 0.145, hz + 0.01), mat("glasses"), rot=(math.pi / 2, 0, 0), seg=12)
    g.build()


# ----------------------------------------------------------------------------- world, lights, render
def world_overcast():
    w = bpy.data.worlds.new("overcast"); bpy.context.scene.world = w
    nodes, links = _nodes(w)
    bg = nodes.get("Background")
    tc = nodes.new("ShaderNodeTexCoord"); sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (0.42, 0.42, 0.44, 1)
    cr.elements[1].position = 0.55; cr.elements[1].color = (0.30, 0.33, 0.39, 1)
    e = cr.elements.new(0.08); e.color = (0.62, 0.58, 0.55, 1)  # warm haze at horizon
    links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    # cloud texture (stratus) stretched horizontally
    mp = nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.2, 1.2, 4.0)
    links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nz = nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 2.5; nz.inputs["Detail"].default_value = 12
    nz.inputs["Roughness"].default_value = 0.62
    links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    cr2 = nodes.new("ShaderNodeValToRGB")
    cr2.color_ramp.elements[0].position = 0.35; cr2.color_ramp.elements[0].color = (0.78, 0.8, 0.85, 1)
    cr2.color_ramp.elements[1].position = 0.75; cr2.color_ramp.elements[1].color = (1.12, 1.1, 1.08, 1)
    links.new(nz.outputs["Fac"], cr2.inputs["Fac"])
    mul = nodes.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs["Factor"].default_value = 1
    links.new(ramp.outputs["Color"], mul.inputs["A"]); links.new(cr2.outputs["Color"], mul.inputs["B"])
    links.new(mul.outputs["Result"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.6
    # dim warm sun behind clouds (low, from south-west)
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 0.9; sun.color = (1.0, 0.82, 0.66)
    sun.angle = math.radians(25)
    so = bpy.data.objects.new("sun", sun); so.rotation_euler = (math.radians(78), 0, math.radians(-60))
    bpy.context.scene.collection.objects.link(so)


def render_settings(samples=32, w=1080, h=1920):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"; sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2
    sc.cycles.transmission_bounces = 4; sc.cycles.transparent_max_bounces = 6
    sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 4.0
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    sc.render.fps = 30
    sc.render.use_persistent_data = True
    try:
        sc.view_settings.view_transform = "AgX"
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    sc.view_settings.exposure = 0.0
    sc.render.image_settings.file_format = "PNG"


# ----------------------------------------------------------------------------- layout
def build(tex):
    global TEX
    TEX = tex
    bpy.ops.wm.read_factory_settings(use_empty=True)
    world_overcast()
    # ground
    g = MB("ground")
    g.quad([(-400, -400, 0), (400, -400, 0), (400, 400, 0), (-400, 400, 0)], mat_ground())
    g.build()
    msg = mat_snowgrass()
    mcurb = mat("curb", (0.55, 0.55, 0.53), 0.8, noise_var=0.3, noise_scale=5)
    lawns = MB("lawns")

    def lawn(x0, x1, y0, y1):
        lawns.box((x1 - x0, y1 - y0, 0.12), ((x0 + x1) / 2, (y0 + y1) / 2, 0.06), msg)
        for (a, b_) in (((x0, y0), (x1, y0)), ((x0, y1), (x1, y1))):
            lawns.box((x1 - x0, 0.15, 0.18), ((x0 + x1) / 2, a[1], 0.09), mcurb)

    # A front lawn segments between entrances
    ents = [-50, -30, -10, 10, 30, 50]
    xs = [-60] + [e for x in ents for e in (x - 2, x + 2)] + [60]
    for i in range(0, len(xs), 2):
        lawn(xs[i], xs[i + 1], 21.3, A_FRONT_Y)
    lawn(-50, 50, B_FRONT_Y0 - 9, -14.6)   # B lawn (extends under building -> revealed when B moves)
    lawn(-75, -61, -20, 23)                # west lawn
    lawn(56, 71, -20, 20)                  # east lawn
    lawn(26, 52, -14.5, -3.5)              # playground ground
    lawns.build()
    # buildings
    panel_building("A", 120, 6, tex["A_front"], tex["A_back"], (-60, A_FRONT_Y, 0), 0.0,
                   hole=(WIN["x"] + 60 - WIN["w"] / 2, WIN["x"] + 60 + WIN["w"] / 2, WIN["z0"], WIN["z0"] + WIN["h"]),
                   sign_section=4)
    panel_building("B", 100, 5, tex["B_front"], tex["B_back"], (50, B_FRONT_Y0, 0), math.pi)
    panel_building("C", 80, 4, tex["C_front"], tex["A_back"], (72, 50, 0), -math.pi / 2, balconies=False)
    panel_building("D", 80, 4, tex["B_back"], tex["A_back"], (-88, -30, 0), math.pi / 2, entrances=False, balconies=False)
    panel_building("E", 120, 6, tex["A_back"], tex["B_back"], (60, -80, 0), math.pi, entrances=False, balconies=False)
    panel_building("F", 120, 6, tex["B_back"], tex["A_back"], (-60, 75, 0), 0.0, entrances=False, balconies=False)
    window_set()
    build_plane()
    playground((28, -9))
    dumpsters((-56, 9))
    for x in (-45, -20, 30, 50):
        lamp_post((x, 12.5))
    for x, y in ((-40, -16.5), (-26, -16.8), (36, -16.6), (47, -16.2), (-66, -8), (-64, 4), (-68, 14), (60, -12),
                 (63, -2), (64, 9), (-33, 22.4), (17, 22.4), (43, 22.3), (-55, -16)):
        tree(f"tree_{x}_{y}", (x, y, 0.1), seed=int(x * 7 + y * 13), height=random.Random(x).uniform(9, 14),
             birch=(int(x) % 2 == 0))
    for x in (-50, -30, -10, 10, 30, 50):
        bench(f"bench_{x}", (x - 3.6, 22.3, 0.12), 0.0)
        bench(f"bench2_{x}", (x + 3.6, 22.3, 0.12), 0.0)
    fence_line((-50, -14.4), (-5, -14.4)); fence_line((12, -14.4), (50, -14.4))
    # cars: parking row along A (perpendicular, facing the building)
    rng = random.Random(4)
    cols = list(CAR_COLORS)
    for i, x in enumerate([-55.5, -46.5, -43.9, -36, -24.5, -21.9, -16.5, -4.5, -1.9, 3.5, 13.8, 16.4, 24.5, 36.5, 39.1, 44.5, 54]):
        car(f"carA_{i}", (x, 18.7, 0), math.pi / 2 + rng.uniform(-0.04, 0.04), rng.choice(cols),
            "lada" if rng.random() < 0.55 else "hatch", snow=rng.random() < 0.6)
    for i, x in enumerate([-45, -39.5, -34, -27, 17, 22.5]):
        car(f"carB_{i}", (x, -12.4, 0), rng.uniform(-0.03, 0.03), rng.choice(cols), "lada" if i % 2 else "hatch",
            snow=rng.random() < 0.6)
    car("car_engine", (7.2, 8.6, 0), math.pi + 0.05, "silver", "hatch", snow=True)
    car("lada_leave", (-8.0, 8.4, 0), math.pi, "cherry", "lada", snow=True)
    # people
    person("babushka1", (-13.6, 22.35, 0.12), -math.pi / 2, coat=(0.16, 0.09, 0.08), kind="sit", hat=(0.38, 0.06, 0.05), height=1.58, scarf=True)
    person("babushka2", (-6.4, 22.35, 0.12), -math.pi / 2, coat=(0.1, 0.11, 0.14), kind="sit", hat=(0.32, 0.3, 0.42), height=1.6, scarf=True)
    person("walker1", (-22, 11.5, 0), 0.0, coat=(0.12, 0.13, 0.15), stride=0.3)
    person("walker2", (-30, -4, 0), math.pi * 0.9, coat=(0.25, 0.18, 0.1), stride=-0.25, height=1.68)
    person("walker_mom", (40, -1.5, 0), math.pi, coat=(0.45, 0.12, 0.15), stride=0.2, height=1.66)
    person("kid", (40.6, -1.1, 0), math.pi, coat=(0.1, 0.25, 0.5), stride=-0.3, height=1.15)
    person("to_entrance", (10.6, 19.6, 0), math.pi / 2, coat=(0.08, 0.09, 0.1), stride=0.28, height=1.8)
    person("pilot", (-16.5, 4.0, 0), math.pi / 2 + 0.3, coat=(0.03, 0.05, 0.12), hat=(0.03, 0.04, 0.1), height=1.8)
    return bpy.context.scene
