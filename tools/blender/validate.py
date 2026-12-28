"""Offline GLB, texture atlas, and JS parity validation."""

import base64
import gzip
import json
from pathlib import Path
import re
import struct


ROOT = Path(__file__).resolve().parents[2]
GLB_PATH = ROOT / "design" / "motherboard.glb"
JS_PATH = ROOT / "prototype" / "src" / "motherboard-glb.js"
REQUIRED_GROUPS = {"chassis", "pcb", "processor", "retention", "cover", "fasteners"}
REQUIRED_TEXTURES = ("board-albedo.png", "board-normal.png", "board-orm.png")


def validate_all() -> dict:
    glb = GLB_PATH.read_bytes()
    magic, ver, total_len = struct.unpack_from("<III", glb, 0)
    if magic != 0x46546C67 or ver != 2 or total_len != len(glb):
        raise SystemExit(f"Invalid GLB header in {GLB_PATH}")

    c0_len, c0_type = struct.unpack_from("<II", glb, 12)
    if c0_type != 0x4E4F534A:
        raise SystemExit("Missing GLB JSON chunk")
    gltf = json.loads(glb[20 : 20 + c0_len])

    node_names = {n.get("name") for n in gltf.get("nodes", [])}
    missing = REQUIRED_GROUPS - node_names
    if missing:
        raise SystemExit(f"Missing required transformable groups: {sorted(missing)}")

    prims = [p for m in gltf.get("meshes", []) for p in m.get("primitives", [])]
    idx_types = {gltf["accessors"][p["indices"]]["componentType"] for p in prims}
    if idx_types != {5123}:
        raise SystemExit(f"Expected UNSIGNED_SHORT (5123) indices, got {idx_types}")

    tris = sum(gltf["accessors"][p["indices"]]["count"] // 3 for p in prims)
    if tris > 40_000:
        raise SystemExit(f"Triangle budget exceeded: {tris}")

    js_txt = JS_PATH.read_text(encoding="utf-8")
    m = re.search(r'MOTHERBOARD_GLB_BASE64\s*=\s*"([A-Za-z0-9+/=]+)"', js_txt)
    if not m:
        raise SystemExit(f"Missing MOTHERBOARD_GLB_BASE64 in {JS_PATH}")
    if base64.b64decode(m.group(1)) != glb:
        raise SystemExit("Embedded GLB module differs from design/motherboard.glb")

    tex_sizes = {}
    for name in REQUIRED_TEXTURES:
        tp = ROOT / "prototype" / "assets" / name
        if not tp.is_file() or tp.stat().st_size < 1000:
            raise SystemExit(f"Missing or empty texture atlas: {tp}")
        tex_sizes[name] = tp.stat().st_size

    gz_bytes = len(gzip.compress(glb))
    report = {
        "glb_bytes": len(glb),
        "glb_gzip_bytes": gz_bytes,
        "primitives": len(prims),
        "triangles": tris,
        "groups": sorted(REQUIRED_GROUPS),
        "textures": tex_sizes,
    }
    print(json.dumps(report, indent=2))
    return report


if __name__ == "__main__":
    validate_all()
