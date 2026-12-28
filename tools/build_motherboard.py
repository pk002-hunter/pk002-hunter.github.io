"""Headless Blender 5.3 script to model the exploded AI motherboard and export GLB.

Run:
  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b -P tools/build_motherboard.py

Outputs:
  - design/motherboard.glb (standard binary glTF 2.0 with named transformable groups)
  - prototype/src/motherboard-glb.js (zero-dependency ES module wrapping the GLB bytes
    so both static GitHub Pages and untouched backend/server.mjs serve it identically)
"""

import base64
import math
from pathlib import Path
import sys

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector


ROOT = Path(__file__).resolve().parents[1]
GLB_PATH = ROOT / "design" / "motherboard.glb"
JS_PATH = ROOT / "prototype" / "src" / "motherboard-glb.js"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, metallic=0.0, roughness=0.5, emissive=(0.0, 0.0, 0.0), emissive_strength=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emissive, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emissive_strength if any(emissive) else 0.0
    return mat


def add_bevel(obj, width=0.015, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(32)
    mod.harden_normals = False
    return mod


def make_box(bm, size, center=(0, 0, 0)):
    sx, sy, sz = size
    mat = Matrix.Translation(center) @ Matrix.Diagonal((sx, sy, sz, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=mat)


def make_cyl(bm, r1, r2, depth, segs=16, center=(0, 0, 0), rot=(0, 0, 0)):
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


def create_mesh_obj(name, bm, mat, collection, bevel_w=0.0, bevel_segs=2):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    collection.objects.link(obj)
    if bevel_w > 0:
        add_bevel(obj, bevel_w, bevel_segs)
    return obj


def make_tube_mesh(name, points, width, height, mat, collection, bevel_w=0.003):
    bm = bmesh.new()
    for i in range(len(points) - 1):
        p0 = Vector(points[i])
        p1 = Vector(points[i + 1])
        delta = p1 - p0
        length = delta.length
        if length < 1e-5:
            continue
        mid = (p0 + p1) * 0.5 + Vector((0, 0, height * 0.5))
        ang = math.atan2(delta.y, delta.x)
        rot = Euler((0, 0, ang), "XYZ").to_matrix().to_4x4()
        scale = Matrix.Diagonal((length + width * 0.65, width, height, 1.0))
        bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(mid) @ rot @ scale)
    return create_mesh_obj(name, bm, mat, collection, bevel_w=bevel_w, bevel_segs=1)


def make_pipe_curve(name, points, radius, mat, collection):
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
    collection.objects.link(obj)
    return obj


def apply_boolean_cut(target_obj, cutter_bm, name="Cut"):
    # Apply existing modifiers first so Boolean operates cleanly without modifier-order warnings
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


def apply_all_modifiers_and_join(objs, name, parent_empty, collection):
    if not objs:
        return None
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
    # Triangulate and ensure a single clean UV layer per object
    for o in objs:
        while len(o.data.uv_layers) > 1:
            o.data.uv_layers.remove(o.data.uv_layers[-1])
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        uv_layer = bm.loops.layers.uv.verify()
        for f in bm.faces:
            n = f.normal
            for loop in f.loops:
                co = loop.vert.co
                if abs(n.z) >= abs(n.x) and abs(n.z) >= abs(n.y):
                    loop[uv_layer].uv = (co.x * 0.25 + 0.5, co.y * 0.25 + 0.5)
                elif abs(n.x) >= abs(n.y):
                    loop[uv_layer].uv = (co.y * 0.25 + 0.5, co.z * 0.25 + 0.5)
                else:
                    loop[uv_layer].uv = (co.x * 0.25 + 0.5, co.z * 0.25 + 0.5)
        bm.to_mesh(o.data)
        bm.free()

    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = name
    joined.parent = parent_empty
    return joined


def build_scene():
    clear_scene()
    col = bpy.context.scene.collection

    # Materials mapped cleanly to PBR properties + shader material classes
    # Note: Blender coordinate system is Z-up; glTF exporter automatically converts Z-up -> Y-up!
    # So in Blender: X = left/right, Y = front/back (depth -> -Z in glTF), Z = up/down (Y in glTF).
    mat_titanium = make_mat("mat_titanium", (0.145, 0.165, 0.200), metallic=0.88, roughness=0.34)
    mat_titanium_dark = make_mat("mat_titanium_dark", (0.090, 0.105, 0.130), metallic=0.84, roughness=0.40)
    mat_pcb = make_mat("mat_pcb", (0.036, 0.044, 0.060), metallic=0.14, roughness=0.62)
    mat_steel = make_mat("mat_steel", (0.62, 0.68, 0.78), metallic=0.95, roughness=0.22)
    mat_silicon = make_mat("mat_silicon", (0.055, 0.14, 0.34), metallic=0.86, roughness=0.16)
    mat_gold = make_mat("mat_gold", (0.90, 0.70, 0.30), metallic=0.96, roughness=0.26)
    mat_copper = make_mat("mat_copper", (0.82, 0.45, 0.24), metallic=0.94, roughness=0.26)
    mat_trace = make_mat("mat_trace", (0.18, 0.56, 1.0), metallic=0.20, roughness=0.25, emissive=(0.24, 0.66, 1.0), emissive_strength=2.2)

    groups = {}
    for g in ("chassis", "pcb", "processor", "retention", "cover", "fasteners"):
        empty = bpy.data.objects.new(g, None)
        col.objects.link(empty)
        groups[g] = empty

    # =========================================================================
    # LAYER 0: CHASSIS (Lower brushed titanium tray, ribs, I/O bracket, brass standoffs)
    # =========================================================================
    chassis_parts = []
    bm = bmesh.new()
    make_box(bm, (4.02, 3.02, 0.10), (0, 0, 0))
    for rx in (-1.55, -0.80, 0.80, 1.55):
        make_box(bm, (0.12, 2.74, 0.035), (rx, 0, 0.062))
    chassis_parts.append(create_mesh_obj("chassis_tray", bm, mat_titanium_dark, col, bevel_w=0.025, bevel_segs=2))

    bm = bmesh.new()
    make_box(bm, (3.58, 2.58, 0.045), (0, 0, 0.065))
    chassis_parts.append(create_mesh_obj("chassis_inner", bm, mat_titanium, col, bevel_w=0.015, bevel_segs=2))

    bm = bmesh.new()
    for sx in (-1.70, 0.0, 1.70):
        for sy in (-1.20, 1.20):
            if sx == 0.0 and sy == -1.20:
                continue
            make_cyl(bm, 0.068, 0.068, 0.24, segs=6, center=(sx, sy, 0.16))
    chassis_parts.append(create_mesh_obj("chassis_standoffs", bm, mat_gold, col, bevel_w=0.008, bevel_segs=1))

    bm = bmesh.new()
    make_box(bm, (0.12, 1.54, 0.46), (-1.95, 0.36, 0.25))
    chassis_parts.append(create_mesh_obj("chassis_io_plate", bm, mat_steel, col, bevel_w=0.015, bevel_segs=2))
    apply_all_modifiers_and_join(chassis_parts, "chassis_mesh", groups["chassis"], col)

    # =========================================================================
    # LAYER 1: PCB (Main multi-layer board, traces, VRM, heatpipes, DIMMs, PCIe, ATX/EPS, SMDs, I/O)
    # =========================================================================
    pcb_parts = []
    bm = bmesh.new()
    make_box(bm, (3.82, 2.82, 0.085), (0, 0, 0))
    pcb_obj = create_mesh_obj("pcb_board", bm, mat_pcb, col, bevel_w=0.024, bevel_segs=2)

    # Real Boolean screw holes + socket center relief on PCB
    cut = bmesh.new()
    for sx in (-1.70, 1.70):
        for sy in (-1.20, 1.20):
            make_cyl(cut, 0.042, 0.042, 0.16, segs=12, center=(sx, sy, 0))
    apply_boolean_cut(pcb_obj, cut, "PCB_Holes")
    pcb_parts.append(pcb_obj)

    # Socket reinforcement frame + mounting collars + gold edge pads + ATX/EPS pins
    bm = bmesh.new()
    for sx in (-1.70, 1.70):
        for sy in (-1.20, 1.20):
            make_cyl(bm, 0.095, 0.095, 0.018, segs=14, center=(sx, sy, 0.045))
    for i in range(-6, 7):
        make_box(bm, (0.12, 0.055, 0.016), (i * 0.24, -1.35, 0.046))
    # 24-pin ATX + 8-pin EPS pins
    for p in range(12):
        make_cyl(bm, 0.011, 0.011, 0.055, segs=6, center=(1.65, -0.30 + p * 0.056, 0.145))
        make_cyl(bm, 0.011, 0.011, 0.055, segs=6, center=(1.71, -0.30 + p * 0.056, 0.145))
    for p in range(4):
        make_cyl(bm, 0.011, 0.011, 0.05, segs=6, center=(-1.36 + p * 0.064, 1.27, 0.14))
        make_cyl(bm, 0.011, 0.011, 0.05, segs=6, center=(-1.36 + p * 0.064, 1.21, 0.14))
    # PCIe gold fingers
    make_box(bm, (1.68, 0.055, 0.036), (0.02, -0.96, 0.165))
    pcb_parts.append(create_mesh_obj("pcb_gold", bm, mat_gold, col))

    # VRM ferrite chokes, heatsink fins, DIMM heatspreaders, NVMe shields, PCH chipset
    bm = bmesh.new()
    for i in range(6):
        y = -0.55 + i * 0.22
        make_box(bm, (0.18, 0.17, 0.14), (-1.18, y, 0.11))
    # VRM fin array
    make_box(bm, (0.24, 1.48, 0.24), (-1.49, -0.04, 0.16))
    for i in range(-6, 7):
        make_box(bm, (0.30, 0.042, 0.13), (-1.49, -0.04 + i * 0.11, 0.30))
    # 4 DDR5 DIMMs (Skills)
    for i in range(4):
        x = 0.96 + i * 0.145
        make_box(bm, (0.072, 1.12, 0.34), (x, -0.05, 0.21))
    # Dual M.2 NVMe armor + PCH chipset + Lab module + PCIe bridge
    make_box(bm, (0.82, 0.28, 0.088), (0.10, 0.76, 0.085))
    make_box(bm, (0.64, 0.46, 0.18), (1.24, 0.94, 0.13))
    make_box(bm, (0.68, 0.36, 0.14), (1.18, -0.96, 0.11))
    # Socket collar rails on PCB
    make_box(bm, (1.38, 0.15, 0.04), (0, 0.61, 0.055))
    make_box(bm, (1.38, 0.15, 0.04), (0, -0.61, 0.055))
    make_box(bm, (0.15, 1.07, 0.04), (-0.61, 0, 0.055))
    make_box(bm, (0.15, 1.07, 0.04), (0.61, 0, 0.055))
    pcb_parts.append(create_mesh_obj("pcb_armor_blocks", bm, mat_titanium, col, bevel_w=0.012, bevel_segs=2))

    # Rear I/O metallic cage with real Boolean port cutouts + DIMM latches + PCH fins
    bm = bmesh.new()
    make_box(bm, (0.48, 0.58, 0.35), (-1.44, 0.86, 0.21))
    io_obj = create_mesh_obj("pcb_io_cage", bm, mat_steel, col, bevel_w=0.010, bevel_segs=1)
    cut = bmesh.new()
    for pz in (0.14, 0.27):
        for py in (0.72, 0.86, 1.00):
            make_box(cut, (0.14, 0.09, 0.08), (-1.66, py, pz))
    apply_boolean_cut(io_obj, cut, "IO_Ports")
    pcb_parts.append(io_obj)

    bm = bmesh.new()
    for i in range(6):
        y = -0.55 + i * 0.22
        make_cyl(bm, 0.050, 0.050, 0.18, segs=10, center=(-0.94, y, 0.13))
    make_box(bm, (1.78, 0.15, 0.13), (0.02, -0.96, 0.11))
    make_box(bm, (0.14, 0.72, 0.10), (1.68, 0.01, 0.09))
    make_box(bm, (0.30, 0.14, 0.095), (-1.26, 1.24, 0.09))
    # DIMM end latches
    for i in range(4):
        x = 0.96 + i * 0.145
        make_box(bm, (0.068, 0.055, 0.10), (x, 0.54, 0.37))
        make_box(bm, (0.068, 0.055, 0.10), (x, -0.64, 0.37))
    # High-density SMD MLCC capacitors & IC chips
    for i in range(12):
        make_box(bm, (0.048, 0.030, 0.024), (-0.72 + i * 0.13, -0.69, 0.054))
        make_box(bm, (0.042, 0.030, 0.024), (0.56, -0.54 + i * 0.10, 0.054))
        make_box(bm, (0.038, 0.028, 0.022), (-0.76, -0.50 + i * 0.095, 0.052))
    make_box(bm, (0.24, 0.24, 0.042), (-0.68, -0.94, 0.06))
    make_box(bm, (0.16, 0.16, 0.038), (-1.04, -0.96, 0.058))
    pcb_parts.append(create_mesh_obj("pcb_steel_parts", bm, mat_steel, col, bevel_w=0.005, bevel_segs=1))

    # Twin curved copper heatpipes
    pcb_parts.append(make_pipe_curve("pcb_heatpipe_a", [(-1.49, 0.54, 0.22), (-1.49, -0.60, 0.22), (-1.28, -0.74, 0.16), (-0.72, -0.74, 0.13)], 0.028, mat_copper, col))
    pcb_parts.append(make_pipe_curve("pcb_heatpipe_b", [(-1.40, 0.48, 0.18), (-1.40, -0.54, 0.18), (-1.20, -0.66, 0.14)], 0.022, mat_copper, col))

    # Electric-blue 3D traces + DIMM light bars + Lab/PCIe/IO glow strips
    y_tr = 0.043
    trace_paths = [
        [(0.48, 0.24, y_tr), (0.78, 0.24, y_tr), (0.90, 0.36, y_tr), (1.14, 0.36, y_tr)],
        [(0.48, 0.14, y_tr), (0.82, 0.14, y_tr), (0.92, 0.22, y_tr), (1.14, 0.22, y_tr)],
        [(0.48, 0.05, y_tr), (0.86, 0.05, y_tr), (0.95, 0.08, y_tr), (1.14, 0.08, y_tr)],
        [(0.48, -0.05, y_tr), (0.86, -0.05, y_tr), (0.95, -0.08, y_tr), (1.14, -0.08, y_tr)],
        [(0.48, -0.14, y_tr), (0.82, -0.14, y_tr), (0.92, -0.22, y_tr), (1.14, -0.22, y_tr)],
        [(0.48, -0.24, y_tr), (0.78, -0.24, y_tr), (0.90, -0.36, y_tr), (1.14, -0.36, y_tr)],
        [(-0.48, 0.26, y_tr), (-0.80, 0.26, y_tr), (-0.94, 0.40, y_tr), (-1.20, 0.40, y_tr)],
        [(-0.48, 0.12, y_tr), (-0.86, 0.12, y_tr), (-1.04, 0.18, y_tr), (-1.20, 0.18, y_tr)],
        [(-0.48, 0.0, y_tr), (-0.92, 0.0, y_tr), (-1.20, 0.0, y_tr)],
        [(-0.48, -0.12, y_tr), (-0.86, -0.12, y_tr), (-1.04, -0.18, y_tr), (-1.20, -0.18, y_tr)],
        [(-0.48, -0.26, y_tr), (-0.80, -0.26, y_tr), (-0.94, -0.40, y_tr), (-1.20, -0.40, y_tr)],
        [(-0.26, -0.48, y_tr), (-0.26, -0.78, y_tr), (-0.46, -0.92, y_tr)],
        [(-0.12, -0.48, y_tr), (-0.12, -0.92, y_tr)],
        [(0.0, -0.48, y_tr), (0.0, -0.92, y_tr)],
        [(0.12, -0.48, y_tr), (0.12, -0.92, y_tr)],
        [(0.26, -0.48, y_tr), (0.26, -0.78, y_tr), (0.46, -0.92, y_tr)],
        [(0.22, 0.48, y_tr), (0.22, 0.78, y_tr), (0.68, 0.96, y_tr), (1.18, 0.96, y_tr)],
        [(0.36, 0.48, y_tr), (0.36, 0.68, y_tr), (0.84, 0.84, y_tr), (1.18, 0.84, y_tr)],
        [(-0.22, 0.48, y_tr), (-0.22, 0.74, y_tr), (-0.74, 0.86, y_tr), (-1.28, 0.86, y_tr)],
        [(-0.36, 0.48, y_tr), (-0.36, 0.66, y_tr), (-0.88, 0.74, y_tr), (-1.28, 0.74, y_tr)],
        [(0.62, -0.56, y_tr), (0.92, -0.78, y_tr), (1.16, -0.78, y_tr)],
        [(1.48, -0.04, y_tr), (1.62, -0.04, y_tr)],
    ]
    for idx, tp in enumerate(trace_paths):
        pcb_parts.append(make_tube_mesh(f"tr_{idx}", tp, 0.020, 0.014, mat_trace, col, bevel_w=0.0))
    bm = bmesh.new()
    for i in range(4):
        make_box(bm, (0.032, 1.04, 0.026), (0.96 + i * 0.145, -0.05, 0.39))
    make_box(bm, (0.56, 0.04, 0.024), (1.18, -0.96, 0.185))
    make_box(bm, (0.46, 0.08, 0.028), (1.24, 0.94, 0.23))
    make_box(bm, (0.055, 0.38, 0.18), (-1.69, 0.86, 0.22))
    pcb_parts.append(create_mesh_obj("pcb_emissive_strips", bm, mat_trace, col))
    apply_all_modifiers_and_join(pcb_parts, "pcb_mesh", groups["pcb"], col)

    # =========================================================================
    # LAYER 2: PROCESSOR (81 gold LGA pins, beveled interposer, gold pads, 6 silicon AI dies, bridges)
    # =========================================================================
    proc_parts = []
    bm = bmesh.new()
    for gx in range(-4, 5):
        for gy in range(-4, 5):
            make_cyl(bm, 0.014, 0.014, 0.075, segs=6, center=(gx * 0.095, gy * 0.095, -0.055))
    for i in range(-3, 4):
        make_box(bm, (0.058, 0.028, 0.012), (i * 0.14, 0.53, 0.034))
        make_box(bm, (0.058, 0.028, 0.012), (i * 0.14, -0.53, 0.034))
    proc_parts.append(create_mesh_obj("proc_gold", bm, mat_gold, col))

    bm = bmesh.new()
    make_box(bm, (1.20, 1.20, 0.06), (0, 0, 0))
    proc_parts.append(create_mesh_obj("proc_interposer", bm, mat_pcb, col, bevel_w=0.018, bevel_segs=2))

    bm = bmesh.new()
    for dx in (-0.28, 0.28):
        for dy in (-0.32, 0.0, 0.32):
            make_box(bm, (0.38, 0.24, 0.068), (dx, dy, 0.062))
    proc_parts.append(create_mesh_obj("proc_dies", bm, mat_silicon, col, bevel_w=0.012, bevel_segs=2))

    proc_parts.append(make_tube_mesh("br0", [(-0.10, 0.32, 0.032), (0.10, 0.32, 0.032)], 0.034, 0.022, mat_trace, col, bevel_w=0.0))
    proc_parts.append(make_tube_mesh("br1", [(-0.10, 0.0, 0.032), (0.10, 0.0, 0.032)], 0.034, 0.022, mat_trace, col, bevel_w=0.0))
    proc_parts.append(make_tube_mesh("br2", [(-0.10, -0.32, 0.032), (0.10, -0.32, 0.032)], 0.034, 0.022, mat_trace, col, bevel_w=0.0))
    proc_parts.append(make_tube_mesh("br3", [(0.0, -0.38, 0.032), (0.0, 0.38, 0.032)], 0.026, 0.020, mat_trace, col, bevel_w=0.0))
    apply_all_modifiers_and_join(proc_parts, "processor_mesh", groups["processor"], col)

    # =========================================================================
    # LAYER 3: RETENTION (Machined ILM bracket with Boolean aperture, lever arm, 4 bolts)
    # =========================================================================
    ret_parts = []
    bm = bmesh.new()
    make_box(bm, (1.46, 1.46, 0.075), (0, 0, 0))
    ret_frame = create_mesh_obj("ret_frame", bm, mat_steel, col, bevel_w=0.018, bevel_segs=2)
    cut = bmesh.new()
    make_box(cut, (1.06, 1.06, 0.20), (0, 0, 0))
    apply_boolean_cut(ret_frame, cut, "Ret_Aperture")
    ret_parts.append(ret_frame)

    bm = bmesh.new()
    for bx in (-0.61, 0.61):
        for by in (-0.61, 0.61):
            make_cyl(bm, 0.044, 0.044, 0.055, segs=6, center=(bx, by, 0.055))
    ret_parts.append(create_mesh_obj("ret_bolts", bm, mat_steel, col, bevel_w=0.005, bevel_segs=1))

    ret_parts.append(make_pipe_curve("ret_lever", [(0.77, 0.56, 0.03), (0.77, -0.68, 0.03), (0.58, -0.68, 0.03)], 0.022, mat_steel, col))
    apply_all_modifiers_and_join(ret_parts, "retention_mesh", groups["retention"], col)

    # =========================================================================
    # LAYER 4: COVER (Sculpted titanium shroud with Boolean window + recessed corner wells + trim)
    # =========================================================================
    cov_parts = []
    bm = bmesh.new()
    make_box(bm, (3.76, 2.76, 0.090), (0, 0, 0))
    cover_obj = create_mesh_obj("cover_shroud", bm, mat_titanium, col, bevel_w=0.024, bevel_segs=2)
    cut = bmesh.new()
    # Central processor viewing aperture
    make_box(cut, (1.28, 1.28, 0.24), (0, 0, 0))
    # 4 recessed corner screw pockets (real Boolean stepped pockets!)
    for sx in (-1.68, 1.68):
        for sy in (-1.18, 1.18):
            make_cyl(cut, 0.088, 0.088, 0.08, segs=16, center=(sx, sy, 0.042))
            make_cyl(cut, 0.038, 0.038, 0.20, segs=12, center=(sx, sy, 0.0))
    apply_boolean_cut(cover_obj, cut, "Cover_Cutouts")
    cov_parts.append(cover_obj)

    bm = bmesh.new()
    for i in range(-3, 4):
        make_box(bm, (0.86, 0.062, 0.052), (-1.24, i * 0.16, 0.066))
    make_box(bm, (0.84, 1.04, 0.052), (1.24, -0.02, 0.066))
    cov_parts.append(create_mesh_obj("cover_fins", bm, mat_titanium_dark, col, bevel_w=0.010, bevel_segs=2))

    bm = bmesh.new()
    make_box(bm, (1.34, 0.032, 0.026), (0, 0.65, 0.050))
    make_box(bm, (1.34, 0.032, 0.026), (0, -0.65, 0.050))
    make_box(bm, (0.032, 1.26, 0.026), (-0.65, 0, 0.050))
    make_box(bm, (0.032, 1.26, 0.026), (0.65, 0, 0.050))
    cov_parts.append(create_mesh_obj("cover_glow_trim", bm, mat_trace, col))
    apply_all_modifiers_and_join(cov_parts, "cover_mesh", groups["cover"], col)

    # =========================================================================
    # LAYER 5: FASTENERS (Floating machined M3 socket-head cap screws)
    # =========================================================================
    fast_parts = []
    # 4 Floating M3 Socket-Head Screws with genuine Boolean hex sockets aligned above recessed countersinks
    bm = bmesh.new()
    for sx in (-1.68, 1.68):
        for sy in (-1.18, 1.18):
            make_cyl(bm, 0.054, 0.054, 0.060, segs=12, center=(sx, sy, 0.26))
            make_cyl(bm, 0.024, 0.024, 0.16, segs=8, center=(sx, sy, 0.14))
    screw_obj = create_mesh_obj("fasteners_m3", bm, mat_steel, col, bevel_w=0.005, bevel_segs=1)
    cut = bmesh.new()
    for sx in (-1.68, 1.68):
        for sy in (-1.18, 1.18):
            make_cyl(cut, 0.028, 0.028, 0.04, segs=6, center=(sx, sy, 0.285))
    apply_boolean_cut(screw_obj, cut, "Hex_Sockets")
    fast_parts.append(screw_obj)
    apply_all_modifiers_and_join(fast_parts, "fasteners_mesh", groups["fasteners"], col)

    # Export clean GLB
    GLB_PATH.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_PATH),
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
    )

    glb_bytes = GLB_PATH.read_bytes()
    b64 = base64.b64encode(glb_bytes).decode("ascii")
    JS_PATH.write_text(
        "// Auto-generated from Blender 5.3 via tools/build_motherboard.py.\n"
        "// Source asset: design/motherboard.glb\n"
        f'export const MOTHERBOARD_GLB_BASE64 = "{b64}";\n',
        encoding="utf-8",
    )
    print(f"Exported {GLB_PATH} ({len(glb_bytes)} bytes) and {JS_PATH} ({len(b64)} base64 chars)")


if __name__ == "__main__":
    build_scene()
