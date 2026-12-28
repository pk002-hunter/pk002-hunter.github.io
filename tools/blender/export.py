"""GLB export and browser ES module packaging."""

import base64
from pathlib import Path
import bpy


def export_glb_and_module(glb_path: Path, js_path: Path) -> tuple[int, int]:
    glb_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
    )
    glb_bytes = glb_path.read_bytes()
    b64 = base64.b64encode(glb_bytes).decode("ascii")
    js_path.write_text(
        "// Auto-generated from Blender 5.3 via tools/blender/build.py.\n"
        "// Source asset: design/motherboard.glb\n"
        f'export const MOTHERBOARD_GLB_BASE64 = "{b64}";\n',
        encoding="utf-8",
    )
    return len(glb_bytes), len(b64)
