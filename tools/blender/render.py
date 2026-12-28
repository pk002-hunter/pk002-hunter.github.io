"""Headless Blender studio lighting and preview renderer."""

import math
from pathlib import Path
import bpy
from mathutils import Euler, Vector


def _look_at(obj, target=(0, 0, 0)):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def render_exploded_preview(groups: dict, out_path: Path, width: int = 960, height: int = 540) -> None:
    """Temporarily apply exploded pose, add studio lights/camera, and render preview."""
    saved = {k: (g.location.copy(), g.rotation_euler.copy()) for k, g in groups.items()}

    # Blender is Z-up; glTF Y-up (X, Y, Z) corresponds to Blender (X, -Z, Y)
    groups["chassis"].location = (0.0, 0.0, -0.66)
    groups["pcb"].location = (0.0, 0.0, -0.04)
    groups["processor"].location = (0.0, 0.0, 0.11)
    groups["retention"].location = (1.54, 0.24, 0.74)
    groups["retention"].rotation_euler = Euler((0.04, 0.06, -0.14), "XYZ")
    groups["cover"].location = (-1.18, 0.32, 0.84)
    groups["cover"].rotation_euler = Euler((-0.04, -0.06, 0.08), "XYZ")
    groups["fasteners"].location = (-1.18, 0.32, 0.84)
    groups["fasteners"].rotation_euler = Euler((-0.04, -0.06, 0.08), "XYZ")

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items else "BLENDER_EEVEE"
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(out_path)

    world = bpy.data.worlds.new("StudioWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bg.inputs["Strength"].default_value = 1.0
    scene.world = world

    # Reversed yaw camera: front-left elevation (~30 deg) so front edge slopes up-right
    cam_data = bpy.data.cameras.new("HeroCam")
    cam_data.lens = 46
    cam_obj = bpy.data.objects.new("HeroCam", cam_data)
    cam_obj.location = (-4.5, -7.8, 4.4)
    scene.collection.objects.link(cam_obj)
    _look_at(cam_obj, (0.0, 0.0, 0.02))
    scene.camera = cam_obj

    def add_area(name, loc, energy, color, size):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.color = color
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        scene.collection.objects.link(lo)
        _look_at(lo, (0, 0, 0))
        return lo

    lights = [
        add_area("KeyUpperLeft", (-4.4, -3.4, 5.2), 250, (0.96, 0.98, 1.0), 4.4),
        add_area("RimRear", (1.6, 5.0, 3.0), 220, (0.85, 0.92, 1.0), 3.2),
        add_area("UnderGold", (0.2, -3.8, -0.5), 48, (1.0, 0.88, 0.68), 2.4),
        add_area("CoreBlue", (0.25, 0.20, 0.35), 42, (0.05, 0.48, 1.0), 1.0),
    ]

    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.render.render(write_still=True)

    # Restore clean assembled origin before GLB export
    for lo in lights:
        bpy.data.objects.remove(lo, do_unlink=True)
    bpy.data.objects.remove(cam_obj, do_unlink=True)
    for k, (loc, rot) in saved.items():
        groups[k].location = loc
        groups[k].rotation_euler = rot
