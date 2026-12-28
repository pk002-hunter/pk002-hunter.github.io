"""Modular Blender geometry builders matching docs/reference/motherboard-concept.png."""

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
    mod.angle_limit = math.radians(30)
    mod.harden_normals = False
    return mod


def _box(bm, size, center=(0, 0, 0), rot=(0, 0, 0)):
    sx, sy, sz = size
    r_mat = Euler(rot, "XYZ").to_matrix().to_4x4() if any(rot) else Matrix.Identity(4)
    mat = Matrix.Translation(center) @ r_mat @ Matrix.Diagonal((sx, sy, sz, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=mat)


def _octa_slab(bm, sx, sy, sz, corner_cut, center=(0, 0, 0)):
    """Create a chamfered-corner octagonal slab cleanly extruded along Z."""
    hx, hy, c = sx * 0.5, sy * 0.5, corner_cut
    pts = [
        (-hx + c, -hy), (hx - c, -hy),
        (hx, -hy + c), (hx, hy - c),
        (hx - c, hy), (-hx + c, hy),
        (-hx, hy - c), (-hx, -hy + c),
    ]
    cx, cy, cz = center
    v_bot = [bm.verts.new((cx + x, cy + y, cz - sz * 0.5)) for x, y in pts]
    v_top = [bm.verts.new((cx + x, cy + y, cz + sz * 0.5)) for x, y in pts]
    bm.faces.new(list(reversed(v_bot)))
    bm.faces.new(v_top)
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([v_bot[i], v_bot[j], v_top[j], v_top[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])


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
    bm = bmesh.new()
    bm.from_mesh(target_obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(target_obj.data)
    bm.free()


def _tube(name, points, width, height, mat, col, bevel_w=0.0015):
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


def _trace_bundle(bm, pts, width, height):
    """Append continuous flat trace segments into a single bmesh to minimize object count."""
    for i in range(len(pts) - 1):
        p0, p1 = Vector(pts[i]), Vector(pts[i + 1])
        delta = p1 - p0
        length = delta.length
        if length < 1e-5:
            continue
        mid = (p0 + p1) * 0.5 + Vector((0, 0, height * 0.5))
        ang = math.atan2(delta.y, delta.x)
        rot = Euler((0, 0, ang), "XYZ").to_matrix().to_4x4()
        scale = Matrix.Diagonal((length + width * 0.55, width, height, 1.0))
        bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(mid) @ rot @ scale)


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


def _pk_monogram_mesh(name, loc, mat, col):
    """Build the sleek sharp angular PK monogram matching header and reference lid."""
    bm = bmesh.new()
    z = loc[2]
    x0, y0 = loc[0], loc[1]
    h = 0.012
    w = 0.040
    strokes = [
        [(-0.34, -0.17, z), (-0.34, 0.19, z), (-0.07, 0.19, z), (-0.03, 0.06, z), (-0.10, -0.01, z), (-0.34, -0.01, z)],
        [(0.06, -0.17, z), (0.06, 0.19, z)],
        [(0.38, 0.19, z), (0.09, 0.01, z), (0.40, -0.17, z)],
    ]
    for pts in strokes:
        shifted = [(px + x0, py + y0, pz) for (px, py, pz) in pts]
        _trace_bundle(bm, shifted, w, h)
    return _mesh_obj(name, bm, mat, col, bevel_w=0.003, bevel_segs=1)


def _qfp_chip(bm_body, bm_pins, center, body_w=0.22, pins_per_side=6, rot=(0, 0, 0)):
    """Build a detailed leaded QFP integrated circuit package."""
    cx, cy, cz = center
    _box(bm_body, (body_w, body_w, 0.042), center, rot=rot)
    r_mat = Euler(rot, "XYZ").to_matrix()
    span = body_w * 0.72
    half_b = body_w * 0.5
    for i in range(pins_per_side):
        t = -span * 0.5 + span * (i / max(1, pins_per_side - 1))
        for sign_s in (-1, 1):
            p_local_x = Vector((t, sign_s * (half_b + 0.024), -0.006))
            p_local_y = Vector((sign_s * (half_b + 0.024), t, -0.006))
            px = Vector(center) + r_mat @ p_local_x
            py = Vector(center) + r_mat @ p_local_y
            _box(bm_pins, (0.014, 0.044, 0.012), px, rot=rot)
            _box(bm_pins, (0.044, 0.014, 0.012), py, rot=rot)


def _assign_quadrant_uv(obj, uv_region="metal"):
    """Map vertices into the PBR atlas quadrant and guarantee outward CCW winding."""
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
                u0, v0 = co.x * 0.24 + 0.5, co.y * 0.24 + 0.5
            elif abs(n.x) >= abs(n.y):
                u0, v0 = co.y * 0.24 + 0.5, co.z * 0.24 + 0.5
            else:
                u0, v0 = co.x * 0.24 + 0.5, co.z * 0.24 + 0.5
            u0 = u0 % 1.0
            v0 = v0 % 1.0
            if uv_region == "metal":
                loop[uv_layer].uv = (0.04 + u0 * 0.92, 0.55 + v0 * 0.41)
            elif uv_region == "pcb":
                loop[uv_layer].uv = (0.03 + u0 * 0.44, 0.03 + v0 * 0.44)
            else:
                loop[uv_layer].uv = (0.53 + u0 * 0.44, 0.03 + v0 * 0.44)
    bm.to_mesh(obj.data)
    bm.free()


def _finalize_group(objs, group_name, uv_regions):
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


def _build_nameplate(name, label, loc, mats, col, width=0.66, height=0.23, bright=False, corners=2):
    """Build a CNC nameplate matching the reference (dark anodized or bright silver PROJECTS bridge)."""
    objs = []
    bm = bmesh.new()
    _octa_slab(bm, width, height, 0.044, 0.020, loc)
    pmat = mats["retention_silver"] if bright else mats["plaque_metal"]
    tmat = mats["plaque_text_dark"] if bright else mats["plaque_text"]
    plate = _mesh_obj(f"plate_{name}", bm, pmat, col, bevel_w=0.007, bevel_segs=1)
    objs.append(plate)

    bm = bmesh.new()
    if corners == 4:
        for sx in (-width * 0.42, width * 0.42):
            for sy in (-height * 0.34, height * 0.34):
                _cyl(bm, 0.015, 0.015, 0.014, segs=8, center=(loc[0] + sx, loc[1] + sy, loc[2] + 0.024))
    else:
        for sx in (-width * 0.43, width * 0.43):
            _cyl(bm, 0.016, 0.016, 0.014, segs=8, center=(loc[0] + sx, loc[1], loc[2] + 0.024))
    objs.append(_mesh_obj(f"plate_screws_{name}", bm, mats["fastener_steel"], col))

    txt = _text_mesh(f"plate_txt_{name}", label, 0.115, 0.006, (loc[0], loc[1], loc[2] + 0.024), tmat, col)
    objs.append(txt)
    return objs


def build_motherboard_scene(mats: dict) -> dict[str, bpy.types.Object]:
    cols = ensure_collections()
    uv_regions = {}
    groups = {}

    # 1. CHASSIS (Machined chamfered base tray, side pockets, two wide dense gold pin fields, slender corner standoffs)
    c_objs = []
    bm = bmesh.new()
    _octa_slab(bm, 3.44, 2.40, 0.125, 0.10, (0, 0, 0))
    ch = _mesh_obj("ch_tray", bm, mats["chassis_titanium"], cols["Chassis"], bevel_w=0.018, bevel_segs=2)
    cut = bmesh.new()
    _box(cut, (2.30, 1.46, 0.06), (0.0, 0.0, 0.045))
    for sx in (-1.52, 1.52):
        for sy in (-1.02, 1.02):
            _cyl(cut, 0.075, 0.075, 0.08, segs=12, center=(sx, sy, 0.045))
    _bool_cut(ch, cut, "Chassis_Recess")
    uv_regions[ch.name] = "metal"
    c_objs.append(ch)

    # Side rail ribs & rear latch lips cleanly separate from Boolean slab
    bm = bmesh.new()
    for sx in (-1.38, 1.38):
        _box(bm, (0.09, 1.72, 0.030), (sx, 0, 0.075))
    _box(bm, (2.86, 0.08, 0.030), (0, -1.08, 0.075))
    _box(bm, (2.86, 0.08, 0.030), (0, 1.08, 0.075))
    o = _mesh_obj("ch_rails", bm, mats["lid_gunmetal"], cols["Chassis"], bevel_w=0.008, bevel_segs=1)
    uv_regions[o.name] = "metal"
    c_objs.append(o)

    # Two dense rectangular arrays of gold pins glinting on the lower tray + slender corner standoffs
    bm = bmesh.new()
    for bed_x in (-0.64, 0.64):
        for ix in range(-4, 5):
            for iy in range(-2, 3):
                _cyl(bm, 0.013, 0.010, 0.095, segs=6, center=(bed_x + ix * 0.088, iy * 0.11 - 0.12, 0.068))
    o = _mesh_obj("ch_gold_pins", bm, mats["gold_contact"], cols["Chassis"])
    uv_regions[o.name] = "metal"
    c_objs.append(o)

    bm = bmesh.new()
    for sx in (-1.52, 1.52):
        for sy in (-1.02, 1.02):
            _cyl(bm, 0.036, 0.036, 0.34, segs=10, center=(sx, sy, 0.19))
            _cyl(bm, 0.056, 0.056, 0.04, segs=10, center=(sx, sy, 0.04))
    o = _mesh_obj("ch_standoffs", bm, mats["retention_silver"], cols["Chassis"])
    uv_regions[o.name] = "metal"
    c_objs.append(o)
    groups["chassis"] = _finalize_group(c_objs, "chassis", uv_regions)

    # 2. MAIN PCB + CLUSTERED TRACES + HIGH-DENSITY MICROCOMPONENTS + FLOATING QFP CHIPS + 5 NAMEPLATES
    p_objs = []
    bm = bmesh.new()
    _octa_slab(bm, 3.52, 2.46, 0.086, 0.09, (0, 0, 0))
    pcb = _mesh_obj("pcb_base", bm, mats["pcb_mask"], cols["Main_PCB"], bevel_w=0.016, bevel_segs=2)
    cut = bmesh.new()
    for sx in (-1.52, 1.52):
        for sy in (-1.02, 1.02):
            _cyl(cut, 0.036, 0.036, 0.16, segs=12, center=(sx, sy, 0))
    _bool_cut(pcb, cut, "PCB_Mounting_Holes")
    uv_regions[pcb.name] = "pcb"
    p_objs.append(pcb)

    # Gold pads, corner collars, ATX/EPS headers, dense SMD capacitor contacts, floating QFP pins
    bm = bmesh.new()
    for sx in (-1.52, 1.52):
        for sy in (-1.02, 1.02):
            _cyl(bm, 0.080, 0.080, 0.018, segs=14, center=(sx, sy, 0.045))
    for i in range(-8, 9):
        _box(bm, (0.082, 0.044, 0.012), (i * 0.18, -1.16, 0.045))
    # Dense golden/tan MLCC capacitors grouped around VRM, RAM, PCIe
    for gx, gy in (
        *[(-0.98 + k * 0.075, -0.64) for k in range(12)],
        *[(-0.98 + k * 0.075, 0.64) for k in range(12)],
        *[(0.82, -0.58 + k * 0.082) for k in range(13)],
        *[(-0.78, -0.52 + k * 0.082) for k in range(12)],
        *[(-0.56 + k * 0.072, -0.72) for k in range(16)],
        *[(-0.56 + k * 0.072, 0.72) for k in range(16)],
    ):
        _box(bm, (0.042, 0.024, 0.024), (gx, gy, 0.052))
    # Gold side connector pins near LAB
    for p in range(10):
        _cyl(bm, 0.010, 0.010, 0.046, segs=6, center=(1.50, 0.30 + p * 0.054, 0.135))
        _cyl(bm, 0.010, 0.010, 0.046, segs=6, center=(1.56, 0.30 + p * 0.054, 0.135))
    # Copper accents
    o = _mesh_obj("pcb_gold_micro", bm, mats["gold_contact"], cols["Microcomponents"])
    uv_regions[o.name] = "metal"
    p_objs.append(o)

    # Dark square VRM inductors, I/O blocks, DIMM heatsinks, QFN chips + floating perimeter QFP bodies
    bm = bmesh.new()
    for i in range(6):
        _box(bm, (0.16, 0.145, 0.085), (-1.12, -0.52 + i * 0.21, 0.082))
    for i in range(4):
        _box(bm, (0.15, 0.14, 0.085), (1.30, -0.56 + i * 0.18, 0.085))
    _box(bm, (0.18, 1.24, 0.11), (-1.44, -0.04, 0.095))
    for i in range(4):
        _box(bm, (0.062, 0.56, 0.14), (0.86 + i * 0.125, 0.26, 0.115))
    # Upper strip VRM phases & QFN IC field
    for k in range(8):
        _box(bm, (0.14, 0.13, 0.085), (-0.72 + k * 0.20, 0.92, 0.085))
    # Scattered low-profile black IC packages
    for ix, iy in ((-1.38, -0.88), (-1.34, 0.86), (1.36, 0.86), (1.36, -0.88), (-0.42, -0.94)):
        _box(bm, (0.22, 0.18, 0.045), (ix, iy, 0.064))

    bm_qfp_pins = bmesh.new()
    # Floating leaded QFP microchips around perimeter (matches reference floating chips!)
    floating_qfps = [
        ((-2.02, -0.34, -0.06), 0.24, (0.18, -0.22, 0.36)),
        ((0.46, 1.48, 0.20), 0.19, (-0.12, 0.18, -0.24)),
        ((2.06, -0.18, -0.02), 0.24, (-0.14, 0.20, -0.30)),
        ((2.02, -0.82, -0.09), 0.20, (0.16, -0.18, 0.25)),
    ]
    for pos, bw, rvec in floating_qfps:
        _qfp_chip(bm, bm_qfp_pins, pos, body_w=bw, pins_per_side=7, rot=rvec)
    # Two tiny floating ceramic caps in far corners
    for cx, cy, cz in ((-1.96, -0.96, -0.16), (1.98, 0.84, 0.22)):
        _box(bm, (0.09, 0.07, 0.05), (cx, cy, cz), rot=(0.2, 0.3, 0.4))

    o = _mesh_obj("pcb_dark_blocks", bm, mats["lid_gunmetal"], cols["Microcomponents"], bevel_w=0.008, bevel_segs=1)
    uv_regions[o.name] = "metal"
    p_objs.append(o)

    # Brushed steel screw heads, PCIe rail trim, crystal cans, and floating QFP silver leads
    bm = bm_qfp_pins
    for sx in (-1.52, 1.52):
        for sy in (-1.02, 1.02):
            _cyl(bm, 0.044, 0.044, 0.030, segs=8, center=(sx, sy, 0.058))
    for i in range(6):
        _cyl(bm, 0.042, 0.042, 0.14, segs=10, center=(-0.90, -0.52 + i * 0.21, 0.110))
    _box(bm, (0.42, 0.48, 0.24), (-1.42, 0.78, 0.16))
    _box(bm, (1.54, 0.12, 0.09), (0.04, -0.90, 0.088))
    for cx, cy in ((-0.72, -0.92), (-0.86, 0.86), (0.76, 0.86), (0.98, -0.68)):
        _box(bm, (0.14, 0.10, 0.040), (cx, cy, 0.062))
    o = _mesh_obj("pcb_steel_micro", bm, mats["fastener_steel"], cols["Microcomponents"], bevel_w=0.003, bevel_segs=1)
    uv_regions[o.name] = "metal"
    p_objs.append(o)

    # Twin curved copper heatpipes
    hp1 = _pipe("hp1", [(-1.38, 0.44, 0.16), (-1.38, -0.54, 0.16), (-1.18, -0.66, 0.12), (-0.70, -0.66, 0.10)], 0.022, mats["copper_pipe"], cols["Microcomponents"])
    hp2 = _pipe("hp2", [(-1.30, 0.38, 0.13), (-1.30, -0.48, 0.13), (-1.12, -0.58, 0.10)], 0.017, mats["copper_pipe"], cols["Microcomponents"])
    uv_regions[hp1.name] = "metal"
    uv_regions[hp2.name] = "metal"
    p_objs.extend([hp1, hp2])

    # Clustered ultra-fine glowing electric-blue circuit buses radiating from the central socket collar
    bm_tr = bmesh.new()
    y_tr = 0.044
    # Right bus bundle (fanning to LAB & GITHUB)
    for k in range(-4, 5):
        yk = k * 0.055
        _trace_bundle(bm_tr, [(0.62, yk, y_tr), (0.78, yk, y_tr), (0.90, yk * 1.45, y_tr), (1.10, yk * 1.45, y_tr)], 0.0085, 0.006)
    # Left bus bundle (fanning to ABOUT & VRM)
    for k in range(-4, 5):
        yk = k * 0.055
        _trace_bundle(bm_tr, [(-0.62, yk, y_tr), (-0.78, yk, y_tr), (-0.90, yk * 1.40, y_tr), (-1.12, yk * 1.40, y_tr)], 0.0085, 0.006)
    # Front bus bundle (fanning straight to SKILLS & bright silver PROJECTS bridge)
    for k in range(-6, 7):
        xk = k * 0.068
        _trace_bundle(bm_tr, [(xk, -0.62, y_tr), (xk, -0.76, y_tr), (xk * 1.28, -0.88, y_tr)], 0.0085, 0.006)
    # Rear bus bundle
    for k in range(-5, 6):
        xk = k * 0.072
        _trace_bundle(bm_tr, [(xk, 0.62, y_tr), (xk, 0.76, y_tr), (xk * 1.22, 0.88, y_tr)], 0.0080, 0.006)
    tr_obj = _mesh_obj("pcb_trace_bus", bm_tr, mats["trace_blue"], cols["Circuit_Traces"])
    uv_regions[tr_obj.name] = "metal"
    p_objs.append(tr_obj)

    # 5 Navigation Modules matching exact reference geometry & hierarchy
    # ABOUT (upper-left), SKILLS (lower-left), PROJECTS (bright wide silver bridge front-center), LAB (upper-right), GITHUB (lower-right)
    plate_specs = [
        ("about", "ABOUT", (-1.14, 0.24, 0.21), 0.64, 0.23, False, 2),
        ("skills", "SKILLS", (-0.96, -0.84, 0.16), 0.64, 0.23, False, 4),
        ("projects", "PROJECTS", (0.06, -0.90, 0.17), 1.12, 0.23, True, 2),
        ("lab", "LAB", (1.04, 0.72, 0.19), 0.60, 0.23, False, 2),
        ("github", "GITHUB", (1.16, -0.34, 0.19), 0.68, 0.23, False, 2),
    ]
    for pname, label, ploc, pw, ph, bright, crn in plate_specs:
        for po in _build_nameplate(pname, label, ploc, mats, cols["Navigation_Modules"], width=pw, height=ph, bright=bright, corners=crn):
            uv_regions[po.name] = "metal"
            p_objs.append(po)

    groups["pcb"] = _finalize_group(p_objs, "pcb", uv_regions)

    # 3. PROCESSOR ASSEMBLY & 3x2 SIX-DIE CORE (Gleaming machined silver ILM collar around 6 dies + glowing top-right '+' die + rising micro-sparks)
    pr_objs = []
    bm = bmesh.new()
    for gx in range(-4, 5):
        for gy in range(-4, 5):
            _cyl(bm, 0.012, 0.012, 0.055, segs=6, center=(gx * 0.095, gy * 0.095, -0.042))
    for i in range(-5, 6):
        _box(bm, (0.044, 0.020, 0.010), (i * 0.105, 0.60, 0.028))
        _box(bm, (0.044, 0.020, 0.010), (i * 0.105, -0.60, 0.028))
    o = _mesh_obj("proc_gold", bm, mats["gold_contact"], cols["Processor_Assembly"])
    uv_regions[o.name] = "metal"
    pr_objs.append(o)

    bm = bmesh.new()
    _box(bm, (1.26, 1.26, 0.050), (0, 0, 0))
    o = _mesh_obj("proc_socket", bm, mats["pcb_mask"], cols["Processor_Assembly"], bevel_w=0.014, bevel_segs=2)
    uv_regions[o.name] = "pcb"
    pr_objs.append(o)

    # Bright silver machined square ILM bezel mounted around the 6 dies on the processor socket
    bm = bmesh.new()
    _octa_slab(bm, 1.38, 1.22, 0.078, 0.08, (0, 0, 0.050))
    collar = _mesh_obj("proc_ilm_collar", bm, mats["retention_silver"], cols["Processor_Assembly"], bevel_w=0.014, bevel_segs=2)
    cut = bmesh.new()
    _box(cut, (1.08, 0.90, 0.18), (0, 0, 0.050))
    _bool_cut(collar, cut, "Collar_Window")
    uv_regions[collar.name] = "metal"
    pr_objs.append(collar)

    # Corner hex screws on the silver ILM collar
    bm = bmesh.new()
    for sx in (-0.59, 0.59):
        for sy in (-0.51, 0.51):
            _cyl(bm, 0.032, 0.032, 0.024, segs=6, center=(sx, sy, 0.095))
    o = _mesh_obj("proc_collar_screws", bm, mats["fastener_steel"], cols["Processor_Assembly"])
    uv_regions[o.name] = "metal"
    pr_objs.append(o)

    # All 6 dark iridescent silicon dies (preserving contrast so glowing rim + '+' pop cleanly!)
    bm = bmesh.new()
    for dx in (-0.31, 0.0, 0.31):
        for dy in (-0.20, 0.20):
            _box(bm, (0.27, 0.34, 0.056), (dx, dy, 0.056))
    o = _mesh_obj("proc_six_dies", bm, mats["silicon_die"], cols["Six_Die_Core"], bevel_w=0.008, bevel_segs=2)
    uv_regions[o.name] = "silicon"
    pr_objs.append(o)

    # Bright electric-blue rim halo around ONLY the top-right die (dx=+0.31, dy=+0.20) + rising sparks
    bm = bmesh.new()
    for sy_off in (-0.17, 0.17):
        _box(bm, (0.29, 0.018, 0.020), (0.31, 0.20 + sy_off, 0.082))
    for sx_off in (-0.135, 0.135):
        _box(bm, (0.018, 0.35, 0.020), (0.31 + sx_off, 0.20, 0.082))
    spark_coords = [
        (0.24, 0.26, 0.18), (0.36, 0.22, 0.22), (0.32, 0.32, 0.26), (0.20, 0.16, 0.15),
        (0.42, 0.28, 0.19), (0.29, 0.40, 0.31), (0.38, 0.38, 0.28), (0.22, 0.34, 0.24),
        (0.46, 0.18, 0.16), (0.34, 0.10, 0.14), (0.27, 0.24, 0.36), (0.41, 0.33, 0.34),
    ]
    for sx, sy, sz in spark_coords:
        _box(bm, (0.016, 0.016, 0.016), (sx, sy, sz), rot=(0.6, 0.5, 0.7))
    o = _mesh_obj("proc_hot_rim_sparks", bm, mats["trace_blue"], cols["Six_Die_Core"])
    uv_regions[o.name] = "metal"
    pr_objs.append(o)

    # Crisp luminous '+' symbol centered on top of the top-right die
    bm = bmesh.new()
    _box(bm, (0.135, 0.018, 0.008), (0.31, 0.20, 0.090))
    _box(bm, (0.018, 0.135, 0.008), (0.31, 0.20, 0.090))
    o = _mesh_obj("proc_hot_plus", bm, mats["hot_plus"], cols["Six_Die_Core"])
    uv_regions[o.name] = "metal"
    pr_objs.append(o)
    groups["processor"] = _finalize_group(pr_objs, "processor", uv_regions)

    # 4. RETENTION FRAME (Elongated slotted stadium titanium collar floating upper-right)
    # Build two separate non-intersecting Boolean cuts so EXACT Boolean leaves a clean open slot!
    r_objs = []
    bm = bmesh.new()
    _octa_slab(bm, 1.72, 0.74, 0.115, 0.12, (0, 0, 0))
    rf = _mesh_obj("ret_frame", bm, mats["retention_silver"], cols["Retention_Frame"], bevel_w=0.018, bevel_segs=2)
    cut_slot = bmesh.new()
    _octa_slab(cut_slot, 1.18, 0.34, 0.24, 0.11, (0, 0, 0))
    _bool_cut(rf, cut_slot, "Ret_Slot")
    cut_bores = bmesh.new()
    for bx in (-0.70, 0.70):
        for by in (-0.24, 0.24):
            _cyl(cut_bores, 0.058, 0.058, 0.05, segs=12, center=(bx, by, 0.048))
            _cyl(cut_bores, 0.028, 0.028, 0.20, segs=10, center=(bx, by, 0.0))
    _bool_cut(rf, cut_bores, "Ret_Bores")
    uv_regions[rf.name] = "metal"
    r_objs.append(rf)

    bm = bmesh.new()
    for bx in (-0.70, 0.70):
        for by in (-0.24, 0.24):
            _cyl(bm, 0.038, 0.038, 0.034, segs=8, center=(bx, by, 0.034))
    rb = _mesh_obj("ret_bolts", bm, mats["fastener_steel"], cols["Retention_Frame"])
    uv_regions[rb.name] = "metal"
    r_objs.append(rb)
    groups["retention"] = _finalize_group(r_objs, "retention", uv_regions)

    # 5. TOP COVER (Chamfered CNC brushed dark gunmetal heatsink lid, front underside louver ribs, 4 pockets, angular PK)
    cov_objs = []
    bm = bmesh.new()
    _octa_slab(bm, 2.74, 1.72, 0.115, 0.14, (0, 0, 0))
    lid = _mesh_obj("lid_body", bm, mats["lid_gunmetal"], cols["Top_Cover"], bevel_w=0.022, bevel_segs=2)
    cut = bmesh.new()
    for sx in (-1.18, 1.18):
        for sy in (-0.68, 0.68):
            _cyl(cut, 0.088, 0.088, 0.064, segs=16, center=(sx, sy, 0.042))
            _cyl(cut, 0.036, 0.036, 0.20, segs=10, center=(sx, sy, 0.0))
    _bool_cut(lid, cut, "Lid_Screw_Pockets")
    uv_regions[lid.name] = "metal"
    cov_objs.append(lid)

    # Front stepped cooling louver skirt along lower front-right rim
    bm = bmesh.new()
    _box(bm, (1.28, 0.10, 0.068), (0.36, -0.84, -0.022))
    for i in range(14):
        _box(bm, (0.042, 0.13, 0.072), (-0.22 + i * 0.088, -0.85, -0.024))
    fins = _mesh_obj("lid_front_louvers", bm, mats["chassis_titanium"], cols["Top_Cover"], bevel_w=0.005, bevel_segs=1)
    uv_regions[fins.name] = "metal"
    cov_objs.append(fins)

    pk_txt = _pk_monogram_mesh("lid_pk_monogram", (0.04, 0.02, 0.058), mats["plaque_text"], cols["Top_Cover"])
    uv_regions[pk_txt.name] = "metal"
    cov_objs.append(pk_txt)
    groups["cover"] = _finalize_group(cov_objs, "cover", uv_regions)

    # 6. FASTENERS (Captive M3 socket-head screws nested above cover corner pockets)
    f_objs = []
    bm = bmesh.new()
    for sx in (-1.18, 1.18):
        for sy in (-0.68, 0.68):
            _cyl(bm, 0.048, 0.048, 0.042, segs=12, center=(sx, sy, 0.075))
            _cyl(bm, 0.022, 0.022, 0.10, segs=8, center=(sx, sy, 0.015))
    scr = _mesh_obj("fasteners_m3", bm, mats["fastener_steel"], cols["Fasteners"], bevel_w=0.004, bevel_segs=1)
    cut = bmesh.new()
    for sx in (-1.18, 1.18):
        for sy in (-0.68, 0.68):
            _cyl(cut, 0.025, 0.025, 0.032, segs=6, center=(sx, sy, 0.090))
    _bool_cut(scr, cut, "Hex_Socket")
    uv_regions[scr.name] = "metal"
    f_objs.append(scr)
    groups["fasteners"] = _finalize_group(f_objs, "fasteners", uv_regions)

    return groups
