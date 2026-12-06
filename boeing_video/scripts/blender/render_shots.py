"""Renders shots from config/shots.json with Blender (bpy as a module).

usage: python3 render_shots.py --mode still|anim|preview [--only id1,id2] [--force]
 still  : stills (high-res, for 2D camera moves in edit)
 anim   : frame sequences for 'anim' shots
 preview: quick low-res composition check of every shot
Existing outputs are skipped unless --force (resumable)."""
import argparse, json, math, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts/blender"))
import bpy  # noqa
from mathutils import Vector  # noqa
import scene  # noqa
import textures  # noqa

T = ROOT / "assets/images/textures"


def tex_paths():
    if not (T / "A_front_albedo.png").exists():
        textures.build_all(T)
    tex = {k: {n: str(T / f"{k}_{n}.png") for n in ("albedo", "rough", "emission")}
           for k in ("A_front", "A_back", "B_front", "B_back", "C_front")}
    for k, f in dict(end="end_panels", livery="livery", tail="tail", asphalt="asphalt", sign5="sign5",
                     room="room", tulle="tulle").items():
        tex[k] = str(T / f"{f}.png")
    return tex


def ease(t, kind):
    t = min(max(t, 0.0), 1.0)
    if kind == "in":
        return t * t
    if kind == "inout":
        return t * t * (3 - 2 * t)
    return t


def interp(keys, t):
    """keys: [[t, vec, (vec2)]...] piecewise-linear in already-eased time."""
    for i in range(len(keys) - 1):
        t0, t1 = keys[i][0], keys[i + 1][0]
        if t <= t1:
            u = 0 if t1 == t0 else (t - t0) / (t1 - t0)
            u = u * u * (3 - 2 * u) if len(keys) > 2 else u
            return [[a + (b - a) * u for a, b in zip(keys[i][j], keys[i + 1][j])] for j in range(1, len(keys[i]))]
    return [keys[-1][j] for j in range(1, len(keys[-1]))]


def setup_camera(sc):
    cam = bpy.data.cameras.new("cam"); co = bpy.data.objects.new("cam", cam)
    sc.collection.objects.link(co); sc.camera = co
    cam.sensor_fit = "AUTO"; cam.sensor_width = 36
    return co


def aim(co, loc, target, lens, focus=None, fstop=None):
    co.location = loc
    co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    co.data.lens = lens
    if focus:
        co.data.dof.use_dof = True; co.data.dof.focus_distance = focus; co.data.dof.aperture_fstop = fstop or 4
    else:
        co.data.dof.use_dof = False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", default="preview"); ap.add_argument("--only", default="")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    prov = json.loads((ROOT / "config/providers.json").read_text())["visuals"]
    shots = json.loads((ROOT / "config/shots.json").read_text())["shots"]
    if a.only:
        ids = a.only.split(","); shots = [s for s in shots if s["id"] in ids]
    sc = scene.build(tex_paths())
    co = setup_camera(sc)
    B = bpy.data.objects["B_root"]; B0 = tuple(B.location)
    out_still = ROOT / "assets/images/scenes"; out_anim = ROOT / "assets/videos/frames"
    out_prev = ROOT / "assets/images/preview"
    for d in (out_still, out_anim, out_prev):
        d.mkdir(parents=True, exist_ok=True)
    for s in shots:
        B.location = (B0[0], -25.6, 0) if s.get("B_moved") else B0
        lada = bpy.data.objects["lada_leave"]; lada.location = (-8.0, 8.4, 0)
        if s["id"] in ("s6a_final_wide", "s6b_entrance", "s7a_window", "s7b_pilot", "s3a_orbit", "s3b_parallel",
                       "s4a_wing_windows", "s4b_engine_car", "s4c_tail_entrance", "s5a_wingtip_B", "s5b_moveB"):
            lada.location = (-200, 0, 0)  # the Lada has left the yard after scene 2
        for ob in bpy.data.objects:
            ob.hide_render = ob.name in s.get("hide", [])
        aim(co, s["loc"], s["target"], s["lens"], s.get("focus"), s.get("fstop"))
        if a.mode == "preview":
            scene.render_settings(8, 432, 768)
            sc.render.filepath = str(out_prev / f"{s['id']}.png")
            t = time.time(); bpy.ops.render.render(write_still=True)
            print(f"[preview] {s['id']} {time.time() - t:.1f}s", flush=True)
        elif a.mode == "still" and "anim" not in s:
            p = out_still / f"{s['id']}.png"
            if p.exists() and not a.force:
                print("skip", p.name); continue
            scene.render_settings(prov["still_samples"], *prov["still_size"])
            sc.render.filepath = str(p)
            t = time.time(); bpy.ops.render.render(write_still=True)
            print(f"[still] {s['id']} {time.time() - t:.1f}s", flush=True)
        elif a.mode == "anim" and "anim" in s:
            an = s["anim"]; fps = prov["anim_fps"]
            n = int(round(an["seconds"] * fps))
            d = out_anim / s["id"]; d.mkdir(exist_ok=True)
            scene.render_settings(prov["anim_samples"], *prov["anim_size"])
            import random
            rng = random.Random(1)
            for f in range(n):
                p = d / f"{f:04d}.png"
                if p.exists() and not a.force:
                    continue
                t = ease(f / max(n - 1, 1), an.get("ease", "linear"))
                for name, keys in an.get("objects", {}).items():
                    bpy.data.objects[name].location = interp(keys, t)[0]
                if "orbit" in an:
                    o = an["orbit"]; ang = math.radians(o["a0"] + (o["a1"] - o["a0"]) * t)
                    c = o["center"]
                    aim(co, (c[0] + o["radius"] * math.cos(ang), c[1] + o["radius"] * math.sin(ang), o["z"]), c, s["lens"])
                elif "camera" in an:
                    loc, tgt = interp(an["camera"], t)
                    sh = an.get("shake", 0)
                    if sh and 0.18 < t < 0.92:
                        tgt = [tgt[0] + rng.uniform(-sh, sh) * 8, tgt[1], tgt[2] + rng.uniform(-sh, sh) * 8]
                    aim(co, loc, tgt, s["lens"], s.get("focus"), s.get("fstop"))
                sc.render.filepath = str(p)
                t0 = time.time(); bpy.ops.render.render(write_still=True)
                print(f"[anim] {s['id']} {f + 1}/{n} {time.time() - t0:.1f}s", flush=True)


if __name__ == "__main__":
    main()
