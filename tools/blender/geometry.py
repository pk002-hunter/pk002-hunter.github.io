"""Modular Blender geometry builders for the exploded AI motherboard."""

import math
import bpy
import bmesh
from mathutils import Euler, Matrix, Vector


COLLECTION_NAMES = (
    "Chassis",
    "Main_PCB",
    "Processor_Assembly",
    "Six_Die_Core",
    "Retention_Frame",
    "Top_Cover",
    "Microcomponents",
    "Navigation_Modules",
    "Circuit_Traces",
    "Fasteners",
    "Lighting",
    "Cameras",
)


def ensure_collections() -> dict[str, bpy.types.Collection]:
    root = bpy.context.scene.collection
    cols = {}
    for name in COLLECTION_NAMES:
        col = bpy.data.collections.new(name)
        root.children.link(col)
        cols[name] = col
    return cols


def _add_bevel(obj, width=0.015, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(32)
    mod.harden_normals = False
    return mod


def _box(bm, size, center=(0, 0, 0)):
    sx, sy, sz = size
    mat = Matrix.Translation(center) @ Matrix.Diagonal((sx, sy, sz, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=mat)


def _cyl(bm, r1, r2, depth, segs=14, center=(0, 0, 0), rot=(0, 0, 0)):
    mat = Matrix.Translation(center) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=depth,
        matrix=mat,
    )


def _mesh_obj(name, bm, mat, col, bevel_w=0.0, bevel_segs=2):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    if bevel_w > 0:
        _add_bevel(obj, bevel_w, bevel_segs)
    return obj


def _bool_cut(target_obj, cutter_bm, name="Cut"):
    bpy.context.view_layer.objects.active = target_obj
    for mod in list(target_obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    mesh = bpy.data.meshes.new(name + "_cut")
    cutter_bm.normal_update()
    cutter_bm.to_mesh(mesh)
    cutter_bm.free()
    cutter = bpy.data.objects.new(name + "_cut", mesh)
    bpy.context.scene.collection.objects.link(cutter)
    mod = target_obj.modifiers.new(name=name, type="BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.solver = "EXACT"
    mod.object = cutter
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    # Ensure consistent outward CCW winding so WebGL backface culling never hides faces
    bm = bmesh.new()
    bm.from_mesh(target_obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(target_obj.data)
    bm.free()


def _tube(name, points, width, height, mat, col, bevel_w=0.002):
    bm = bmesh.new()
    for i in range(len(points) - 1):
        p0, p1 = Vector(points[i]), Vector(points[i + 1])
        delta = p1 - p0
        length = delta.length
        if length < 1e-5:
            continue
        mid = (p0 + p1) * 0.5 + Vector((0, 0, height * 0.5))
        ang = math.atan2(delta.y, delta.x)
        rot = Euler((0, 0, ang), "XYZ").to_matrix().to_4x4()
        scale = Matrix.Diagonal((length + width * 0.65, width, height, 1.0))
        bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(mid) @ rot @ scale)
    return _mesh_obj(name, bm, mat, col, bevel_w=bevel_w, bevel_segs=1)


def _pipe(name, points, radius, mat, col):
    curve_data = bpy.data.curves.new(name=name, type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 2
    curve_data.resolution_u = 6
    spline = curve_data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for idx, pt in enumerate(points):
        spline.points[idx].co = (pt[0], pt[1], pt[2], 1.0)
    obj = bpy.data.objects.new(name, curve_data)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def _text_mesh(name, text_str, size, depth, loc, mat, col):
    curve = bpy.data.curves.new(name=name, type="FONT")
    curve.body = text_str
    curve.size = size
    curve.extrude = depth
    curve.bevel_depth = 0.0
    curve.resolution_u = 3
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    obj = bpy.data.objects.new(name, curve)
    obj.location = loc
    obj.data.materials.append(mat)
    col.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj.select_set(False)
    return obj


def _assign_quadrant_uv(obj, uv_region="metal"):
    """Map vertices into the 2K/1K PBR atlas quadrant and guarantee outward CCW normals."""
    while len(obj.data.uv_layers) > 1:
        obj.data.uv_layers.remove(obj.data.uv_layers[-1])
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        for loop in f.loops:
            co = loop.vert.co
            if abs(n.z) >= abs(n.x) and abs(n.z) >= abs(n.y):
                u0, v0 = co.x * 0.22 + 0.5, co.y * 0.22 + 0.5
            elif abs(n.x) >= abs(n.y):
                u0, v0 = co.y * 0.22 + 0.5, co.z * 0.22 + 0.5
            else:
                u0, v0 = co.x * 0.22 + 0.5, co.z * 0.22 + 0.5
            u0 = u0 % 1.0
            v0 = v0 % 1.0
            if uv_region == "metal":
                # OpenGL flips Y relative to PNG top-half; keep in [0.55, 0.95]
                loop[uv_layer].uv = (0.05 + u0 * 0.90, 0.55 + v0 * 0.40)
            elif uv_region == "pcb":
                loop[uv_layer].uv = (0.04 + u0 * 0.42, 0.04 + v0 * 0.42)
            else:  # silicon
                loop[uv_layer].uv = (0.54 + u0 * 0.42, 0.04 + v0 * 0.42)
    bm.to_mesh(obj.data)
    bm.free()


def _finalize_group(objs, group_name, uv_regions, cols):
    """Apply modifiers, triangulate with quadrant UVs, and join under an empty transform group."""
    root = bpy.context.scene.collection
    empty = bpy.data.objects.new(group_name, None)
    root.objects.link(empty)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        if o.type == "CURVE":
            bpy.context.view_layer.objects.active = o
            o.select_set(True)
            bpy.ops.object.convert(target="MESH")
            o.select_set(False)
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for mod in list(o.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception:
                pass
        region = uv_regions.get(o.name, "metal")
        _assign_quadrant_uv(o, region)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = f"{group_name}_mesh"
    joined.parent = empty
    return empty


def _build_nameplate(name, label, loc, mats, col, width=0.66, height=0.20):
    """Create a brushed metal nameplate with 2 corner screws and raised silver lettering."""
    objs = []
    bm = bmesh.new()
    _box(bm, (width, height, 0.024), loc)
    plate = _mesh_obj(f"plate_{name}", bm, mats["plaque_metal"], col, bevel_w=0.006, bevel_segs=1)
    objs.append(plate)

    bm = bmesh.new()
    for sx in (-width * 0.41, width * 0.41):
        _cyl(bm, 0.014, 0.014, 0.012, segs=8, center=(loc[0] + sx, loc[1], loc[2] + 0.015))
    objs.append(_mesh_obj(f"plate_screws_{name}", bm, mats["retention_silver"], col))

    txt = _text_mesh(f"plate_txt_{name}", label, 0.095, 0.008, (loc[0], loc[1], loc[2] + 0.014), mats["plaque_text"], col)
    objs.append(txt)
    return objs


def build_motherboard_scene(mats: dict) -> dict[str, bpy.types.Object]:
    cols = ensure_collections()
    uv_regions = {}
    groups = {}

    # 1. CHASSIS (Lower brushed titanium tray, structural ribs, rear I/O bracket, brass standoffs)
    c_objs = []
    bm = bmesh.new()
    _box(bm, (3.62, 2.66, 0.085), (0, 0, 0))
    for rx in (-1.42, -0.72, 0.72, 1.42):
        _box(bm, (0.11, 2.42, 0.032), (rx, 0, 0.055))
    o = _mesh_obj("ch_tray", bm, mats["chassis_titanium"], cols["Chassis"], bevel_w=0.022, bevel_segs=2)
    uv_regions[o.name] = "metal"
    c_objs.append(o)

    bm = bmesh.new()
    for sx in (-1.54, 0.0, 1.54):
        for sy in (-1.06, 1.06):
            if sx == 0.0 and sy == -1.06:
                continue
            _cyl(bm, 0.056, 0.056, 0.20, segs=6, center=(sx, sy, 0.14))
    o = _mesh_obj("ch_standoffs", bm, mats["gold_contact"], cols["Chassis"], bevel_w=0.005, bevel_segs=1)
    uv_regions[o.name] = "metal"
    c_objs.append(o)

    bm = bmesh.new()
    _box(bm, (0.10, 1.38, 0.36), (-1.78, 0.32, 0.20))
    o = _mesh_obj("ch_io", bm, mats["retention_silver"], cols["Chassis"], bevel_w=0.012, bevel_segs=1)
    uv_regions[o.name] = "metal"
    c_objs.append(o)
    groups["chassis"] = _finalize_group(c_objs, "chassis", uv_regions, cols)

    # 2. MAIN PCB + TRACES + MICROCOMPONENTS + NAMEPLATES (mounted on PCB zones)
    p_objs = []
    bm = bmesh.new()
    _box(bm, (3.48, 2.54, 0.075), (0, 0, 0))
    pcb = _mesh_obj("pcb_base", bm, mats["pcb_mask"], cols["Main_PCB"], bevel_w=0.020, bevel_segs=2)
    cut = bmesh.new()
    for sx in (-1.54, 1.54):
        for sy in (-1.06, 1.06):
            _cyl(cut, 0.038, 0.038, 0.16, segs=12, center=(sx, sy, 0))
    _bool_cut(pcb, cut, "PCB_Mounting_Holes")
    uv_regions[pcb.name] = "pcb"
    p_objs.append(pcb)

    # Gold pins, solder joints, vias, ATX/EPS headers, PCIe contacts
    bm = bmesh.new()
    for sx in (-1.54, 1.54):
        for sy in (-1.06, 1.06):
            _cyl(bm, 0.082, 0.082, 0.016, segs=12, center=(sx, sy, 0.042))
    for i in range(-6, 7):
        _box(bm, (0.10, 0.045, 0.014), (i * 0.22, -1.22, 0.042))
    for p in range(10):
        _cyl(bm, 0.010, 0.010, 0.048, segs=6, center=(1.50, -0.28 + p * 0.056, 0.135))
        _cyl(bm, 0.010, 0.010, 0.048, segs=6, center=(1.55, -0.28 + p * 0.056, 0.135))
    for p in range(4):
        _cyl(bm, 0.010, 0.010, 0.044, segs=6, center=(-1.24 + p * 0.06, 1.14, 0.13))
        _cyl(bm, 0.010, 0.010, 0.044, segs=6, center=(-1.24 + p * 0.06, 1.08, 0.13))
    _box(bm, (1.52, 0.048, 0.032), (0.04, -0.88, 0.145))
    # Floating pinned ICs at outer edges per spec
    for fx, fy in ((-1.88, -0.68), (-1.84, -0.96), (1.84, -0.68), (1.86, 0.72)):
        for px in (-0.06, -0.02, 0.02, 0.06):
            _box(bm, (0.016, 0.028, 0.014), (fx + px, fy + 0.085, 0.02))
            _box(bm, (0.016, 0.028, 0.014), (fx + px, fy - 0.085, 0.02))
    o = _mesh_obj("pcb_gold", bm, mats["gold_contact"], cols["Microcomponents"])
    uv_regions[o.name] = "metal"
    p_objs.append(o)

    # Dark gunmetal armor blocks: VRM chokes, heatsink, 4 low-profile DDR5 DIMMs, M.2 NVMe shields, floating edge ICs
    bm = bmesh.new()
    for i in range(6):
        _box(bm, (0.16, 0.15, 0.12), (-1.08, -0.52 + i * 0.21, 0.095))
    _box(bm, (0.22, 1.36, 0.21), (-1.38, -0.02, 0.14))
    for i in range(-5, 6):
        _box(bm, (0.26, 0.036, 0.11), (-1.38, -0.02 + i * 0.11, 0.26))
    for i in range(4):
        _box(bm, (0.062, 1.02, 0.28), (0.86 + i * 0.135, -0.04, 0.18))
    _box(bm, (0.76, 0.25, 0.075), (0.06, 0.72, 0.076))
    _box(bm, (0.58, 0.42, 0.15), (1.14, 0.84, 0.11))
    _box(bm, (0.62, 0.32, 0.12), (1.10, -0.88, 0.10))
    for fx, fy in ((-1.88, -0.68), (-1.84, -0.96), (1.84, -0.68), (1.86, 0.72)):
        _box(bm, (0.16, 0.14, 0.044), (fx, fy, 0.032))
    o = _mesh_obj("pcb_dark_blocks", bm, mats["lid_gunmetal"], cols["Microcomponents"], bevel_w=0.010, bevel_segs=2)
    uv_regions[o.name] = "metal"
    p_objs.append(o)

    # Steel caps, PCIe slot, I/O port cage, varied IC packages & grouped SMDs
    bm = bmesh.new()
    make_io = _box(bm, (0.44, 0.54, 0.30), (-1.32, 0.78, 0.18))
    for i in range(6):
        _cyl(bm, 0.044, 0.044, 0.16, segs=10, center=(-0.86, -0.52 + i * 0.21, 0.115))
    _box(bm, (1.62, 0.13, 0.11), (0.04, -0.88, 0.095))
    _box(bm, (0.13, 0.64, 0.09), (1.52, -0.02, 0.08))
    _box(bm, (0.28, 0.13, 0.085), (-1.15, 1.11, 0.08))
    for i in range(14):
        _box(bm, (0.044, 0.026, 0.022), (-0.70 + i * 0.11, -0.62, 0.048))
        _box(bm, (0.038, 0.026, 0.022), (0.52, -0.48 + i * 0.085, 0.048))
        _box(bm, (0.034, 0.024, 0.020), (-0.68, -0.46 + i * 0.085, 0.046))
    _box(bm, (0.22, 0.22, 0.036), (-0.64, -0.86, 0.055))
    _box(bm, (0.16, 0.16, 0.034), (-0.98, -0.88, 0.054))
    o = _mesh_obj("pcb_micro_steel", bm, mats["fastener_steel"], cols["Microcomponents"], bevel_w=0.005, bevel_segs=1)
    uv_regions[o.name] = "metal"
    p_objs.append(o)

    # Twin curved copper heatpipes
    hp1 = _pipe("hp1", [(-1.38, 0.48, 0.19), (-1.38, -0.56, 0.19), (-1.18, -0.68, 0.14), (-0.68, -0.68, 0.11)], 0.024, mats["copper_pipe"], cols["Microcomponents"])
    hp2 = _pipe("hp2", [(-1.30, 0.42, 0.15), (-1.30, -0.50, 0.15), (-1.12, -0.60, 0.12)], 0.019, mats["copper_pipe"], cols["Microcomponents"])
    uv_regions[hp1.name] = "metal"
    uv_regions[hp2.name] = "metal"
    p_objs.extend([hp1, hp2])

    # Narrow #0065ff electric-blue circuit traces (no oversized cyan blocks)
    y_tr = 0.039
    trace_paths = [
        [(0.46, 0.22, y_tr), (0.72, 0.22, y_tr), (0.82, 0.32, y_tr), (1.02, 0.32, y_tr)],
        [(0.46, 0.13, y_tr), (0.75, 0.13, y_tr), (0.84, 0.20, y_tr), (1.02, 0.20, y_tr)],
        [(0.46, 0.04, y_tr), (0.78, 0.04, y_tr), (0.86, 0.07, y_tr), (1.02, 0.07, y_tr)],
        [(0.46, -0.04, y_tr), (0.78, -0.04, y_tr), (0.86, -0.07, y_tr), (1.02, -0.07, y_tr)],
        [(0.46, -0.13, y_tr), (0.75, -0.13, y_tr), (0.84, -0.20, y_tr), (1.02, -0.20, y_tr)],
        [(0.46, -0.22, y_tr), (0.72, -0.22, y_tr), (0.82, -0.32, y_tr), (1.02, -0.32, y_tr)],
        [(-0.46, 0.22, y_tr), (-0.74, 0.22, y_tr), (-0.86, 0.34, y_tr), (-1.10, 0.34, y_tr)],
        [(-0.46, 0.10, y_tr), (-0.78, 0.10, y_tr), (-0.94, 0.16, y_tr), (-1.10, 0.16, y_tr)],
        [(-0.46, 0.0, y_tr), (-0.84, 0.0, y_tr), (-1.10, 0.0, y_tr)],
        [(-0.46, -0.10, y_tr), (-0.78, -0.10, y_tr), (-0.94, -0.16, y_tr), (-1.10, -0.16, y_tr)],
        [(-0.46, -0.22, y_tr), (-0.74, -0.22, y_tr), (-0.86, -0.34, y_tr), (-1.10, -0.34, y_tr)],
        [(-0.22, -0.46, y_tr), (-0.22, -0.72, y_tr), (-0.42, -0.84, y_tr)],
        [(-0.08, -0.46, y_tr), (-0.08, -0.84, y_tr)],
        [(0.08, -0.46, y_tr), (0.08, -0.84, y_tr)],
        [(0.22, -0.46, y_tr), (0.22, -0.72, y_tr), (0.42, -0.84, y_tr)],
        [(0.20, 0.46, y_tr), (0.20, 0.72, y_tr), (0.62, 0.86, y_tr), (1.08, 0.86, y_tr)],
        [(0.34, 0.46, y_tr), (0.34, 0.62, y_tr), (0.76, 0.76, y_tr), (1.08, 0.76, y_tr)],
        [(-0.20, 0.46, y_tr), (-0.20, 0.68, y_tr), (-0.68, 0.78, y_tr), (-1.18, 0.78, y_tr)],
        [(-0.34, 0.46, y_tr), (-0.34, 0.60, y_tr), (-0.80, 0.66, y_tr), (-1.18, 0.66, y_tr)],
    ]
    for idx, tp in enumerate(trace_paths):
        t = _tube(f"tr_{idx}", tp, 0.012, 0.009, mats["trace_blue"], cols["Circuit_Traces"], bevel_w=0.0)
        uv_regions[t.name] = "metal"
        p_objs.append(t)

    # Physical 3D Brushed Metal Nameplates mounted on PCB zones (with screws + silver lettering)
    # Approximate viewport centers at default reversed-yaw camera:
    # ABOUT (~25%,47%), SKILLS (~30%,67%), PROJECTS (~55%,67%), LAB (~67%,40%), GITHUB (~75%,58%)
    plate_specs = [
        ("about", "ABOUT", (-1.24, -0.12, 0.32)),
        ("skills", "SKILLS", (-0.86, -0.78, 0.19)),
        ("projects", "PROJECTS", (0.34, -0.90, 0.21)),
        ("lab", "LAB", (1.12, 0.68, 0.28)),
        ("github", "GITHUB", (1.18, -0.26, 0.37)),
    ]
    for pname, label, ploc in plate_specs:
        for po in _build_nameplate(pname, label, ploc, mats, cols["Navigation_Modules"]):
            uv_regions[po.name] = "metal"
            p_objs.append(po)

    groups["pcb"] = _finalize_group(p_objs, "pcb", uv_regions, cols)

    # 3. PROCESSOR ASSEMBLY & 3x2 SIX-DIE CORE (lowered onto PCB, thin blue perimeter, '+' on top-right die)
    pr_objs = []
    bm = bmesh.new()
    for gx in range(-4, 5):
        for gy in range(-4, 5):
            _cyl(bm, 0.012, 0.012, 0.055, segs=6, center=(gx * 0.09, gy * 0.09, -0.042))
    for i in range(-4, 5):
        _box(bm, (0.048, 0.022, 0.010), (i * 0.11, 0.50, 0.028))
        _box(bm, (0.048, 0.022, 0.010), (i * 0.11, -0.50, 0.028))
    o = _mesh_obj("proc_gold", bm, mats["gold_contact"], cols["Processor_Assembly"])
    uv_regions[o.name] = "metal"
    pr_objs.append(o)

    bm = bmesh.new()
    _box(bm, (1.14, 1.14, 0.05), (0, 0, 0))
    o = _mesh_obj("proc_socket", bm, mats["pcb_mask"], cols["Processor_Assembly"], bevel_w=0.016, bevel_segs=2)
    uv_regions[o.name] = "pcb"
    pr_objs.append(o)

    # Thin electric-blue socket perimeter frame
    bm = bmesh.new()
    _box(bm, (1.06, 0.016, 0.014), (0, 0.52, 0.032))
    _box(bm, (1.06, 0.016, 0.014), (0, -0.52, 0.032))
    _box(bm, (0.016, 1.02, 0.014), (-0.52, 0, 0.032))
    _box(bm, (0.016, 1.02, 0.014), (0.52, 0, 0.032))
    # Small '+' on the top-right die (dx=+0.28, dy=+0.24)
    _box(bm, (0.075, 0.016, 0.008), (0.28, 0.24, 0.094))
    _box(bm, (0.016, 0.075, 0.008), (0.28, 0.24, 0.094))
    o = _mesh_obj("proc_perimeter_blue", bm, mats["trace_blue"], cols["Six_Die_Core"])
    uv_regions[o.name] = "metal"
    pr_objs.append(o)

    # 3x2 grid of dark reflective silicon dies
    bm = bmesh.new()
    for dx in (-0.28, 0.0, 0.28):
        for dy in (-0.22, 0.22):
            _box(bm, (0.23, 0.34, 0.060), (dx, dy, 0.056))
    o = _mesh_obj("proc_six_dies", bm, mats["silicon_die"], cols["Six_Die_Core"], bevel_w=0.010, bevel_segs=2)
    uv_regions[o.name] = "silicon"
    pr_objs.append(o)
    groups["processor"] = _finalize_group(pr_objs, "processor", uv_regions, cols)

    # 4. RETENTION FRAME (Detached machined silver open ILM bracket at upper-right)
    r_objs = []
    bm = bmesh.new()
    _box(bm, (1.38, 1.38, 0.072), (0, 0, 0))
    rf = _mesh_obj("ret_frame", bm, mats["retention_silver"], cols["Retention_Frame"], bevel_w=0.016, bevel_segs=2)
    cut = bmesh.new()
    _box(cut, (1.00, 1.00, 0.20), (0, 0, 0))
    for bx in (-0.58, 0.58):
        for by in (-0.58, 0.58):
            _cyl(cut, 0.055, 0.055, 0.05, segs=12, center=(bx, by, 0.032))
    _bool_cut(rf, cut, "Ret_Cutout")
    uv_regions[rf.name] = "metal"
    r_objs.append(rf)

    bm = bmesh.new()
    for bx in (-0.58, 0.58):
        for by in (-0.58, 0.58):
            _cyl(bm, 0.038, 0.038, 0.048, segs=6, center=(bx, by, 0.035))
    rb = _mesh_obj("ret_bolts", bm, mats["fastener_steel"], cols["Retention_Frame"], bevel_w=0.004, bevel_segs=1)
    uv_regions[rb.name] = "metal"
    r_objs.append(rb)

    rl = _pipe("ret_lever", [(0.74, 0.52, 0.025), (0.74, -0.64, 0.025), (0.54, -0.64, 0.025)], 0.020, mats["retention_silver"], cols["Retention_Frame"])
    uv_regions[rl.name] = "metal"
    r_objs.append(rl)
    groups["retention"] = _finalize_group(r_objs, "retention", uv_regions, cols)

    # 5. TOP COVER (Solid thin stepped gunmetal lid, chamfered corners, 4 countersunk screws, PK engraving, side fins)
    cov_objs = []
    bm = bmesh.new()
    _box(bm, (2.86, 2.02, 0.068), (0, 0, 0))
    lid = _mesh_obj("lid_body", bm, mats["lid_gunmetal"], cols["Top_Cover"], bevel_w=0.018, bevel_segs=2)
    cut = bmesh.new()
    for sx in (-1.26, 1.26):
        for sy in (-0.84, 0.84):
            _cyl(cut, 0.076, 0.076, 0.060, segs=14, center=(sx, sy, 0.032))
            _cyl(cut, 0.034, 0.034, 0.16, segs=10, center=(sx, sy, 0.0))
    _bool_cut(lid, cut, "Lid_Screw_Pockets")
    uv_regions[lid.name] = "metal"
    cov_objs.append(lid)

    bm = bmesh.new()
    _box(bm, (2.14, 1.48, 0.030), (0.12, 0.0, 0.050))
    lid_step = _mesh_obj("lid_step", bm, mats["lid_gunmetal"], cols["Top_Cover"], bevel_w=0.012, bevel_segs=2)
    uv_regions[lid_step.name] = "metal"
    cov_objs.append(lid_step)

    # Side vent fins on cover
    bm = bmesh.new()
    for i in range(-4, 5):
        _box(bm, (0.44, 0.042, 0.034), (-1.12, i * 0.13, 0.048))
    fins = _mesh_obj("lid_side_fins", bm, mats["chassis_titanium"], cols["Top_Cover"], bevel_w=0.008, bevel_segs=1)
    uv_regions[fins.name] = "metal"
    cov_objs.append(fins)

    # Polished PK engraving/monogram on the solid upper lid
    pk_txt = _text_mesh("lid_pk_monogram", "PK", 0.50, 0.012, (0.10, -0.02, 0.068), mats["plaque_text"], cols["Top_Cover"])
    uv_regions[pk_txt.name] = "metal"
    cov_objs.append(pk_txt)
    groups["cover"] = _finalize_group(cov_objs, "cover", uv_regions, cols)

    # 6. FASTENERS (Floating M3 countersunk socket-head screws above cover corners)
    f_objs = []
    bm = bmesh.new()
    for sx in (-1.26, 1.26):
        for sy in (-0.84, 0.84):
            _cyl(bm, 0.048, 0.048, 0.048, segs=12, center=(sx, sy, 0.21))
            _cyl(bm, 0.021, 0.021, 0.13, segs=8, center=(sx, sy, 0.10))
    scr = _mesh_obj("fasteners_m3", bm, mats["fastener_steel"], cols["Fasteners"], bevel_w=0.005, bevel_segs=1)
    cut = bmesh.new()
    for sx in (-1.26, 1.26):
        for sy in (-0.84, 0.84):
            _cyl(cut, 0.024, 0.024, 0.032, segs=6, center=(sx, sy, 0.23))
    _bool_cut(scr, cut, "Hex_Socket")
    uv_regions[scr.name] = "metal"
    f_objs.append(scr)
    groups["fasteners"] = _finalize_group(f_objs, "fasteners", uv_regions, cols)

    return groups
