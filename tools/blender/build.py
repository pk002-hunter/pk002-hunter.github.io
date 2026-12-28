"""Main Blender 5.3 pipeline entrypoint for the exploded AI motherboard.

Usage:
  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b --factory-startup -P tools/blender/build.py -- --preview
"""

from pathlib import Path
import sys

import bpy

THIS_DIR = Path(__file__).resolve().parent
ROOT = THIS_DIR.parents[1]
if str(THIS_DIR) not in sys.path:
    sys.path.insert(0, str(THIS_DIR))

from export import export_glb_and_module
from geometry import build_motherboard_scene
from materials import create_material_library, generate_pbr_atlas
from render import render_exploded_preview


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    want_preview = "--preview" in argv

    bpy.ops.wm.read_factory_settings(use_empty=True)
    generate_pbr_atlas(ROOT / "prototype" / "assets", size=1024)
    mats = create_material_library()
    groups = build_motherboard_scene(mats)

    if want_preview:
        render_exploded_preview(groups, ROOT / "docs" / "screenshots" / "blender-preview.png")

    glb_len, b64_len = export_glb_and_module(
        ROOT / "design" / "motherboard.glb",
        ROOT / "prototype" / "src" / "motherboard-glb.js",
    )
    print(f"Build complete: design/motherboard.glb={glb_len} bytes, b64={b64_len} chars")


if __name__ == "__main__":
    main()
