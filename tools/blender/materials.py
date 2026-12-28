"""Deterministic PBR material library and PNG texture atlas generator."""

import math
from pathlib import Path
import struct
import zlib

import bpy


def _write_png_rgba(path: Path, width: int, height: int, pixels: bytearray) -> None:
    """Write a zlib-compressed RGBA PNG without external dependencies."""
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        start = y * stride
        raw.extend(pixels[start : start + stride])
    compressed = zlib.compress(bytes(raw), level=9)

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", compressed) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


def _hash2(ix: int, iy: int) -> float:
    n = (ix * 374761393 + iy * 668265263) ^ 0x5BF03635
    n = (n ^ (n >> 13)) * 1274126177
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def generate_pbr_atlas(assets_dir: Path, size: int = 1024) -> dict[str, Path]:
    """Generate deterministic PBR detail maps (albedo sRGB, normal linear, ORM linear).

    Quadrants (in OpenGL V orientation where geometry V in [0.55, 0.95] maps to y < half):
      - y < half: Fine horizontal directional brushed metal streaks + micro-anisotropy
      - y >= half, x < half: Matte PCB solder mask weave, dense hairline copper/blue sub-traces & gold vias
      - y >= half, x >= half: Iridescent silicon lithography macro-block + micro-cell grid
    """
    albedo_path = assets_dir / "board-albedo.png"
    normal_path = assets_dir / "board-normal.png"
    orm_path = assets_dir / "board-orm.png"

    w = h = size
    alb = bytearray(w * h * 4)
    nrm = bytearray(w * h * 4)
    orm = bytearray(w * h * 4)

    half = size // 2
    for y in range(h):
        row_coarse = _hash2(y // 2, 17)
        row_fine = _hash2(y, 91)
        row_wave = math.sin(y * 0.58) * 0.5 + 0.5
        for x in range(w):
            idx = (y * w + x) * 4
            if y < half:
                fine = _hash2(x // 24, y)
                streak = 0.58 * row_coarse + 0.28 * row_fine + 0.14 * fine
                val = int(202 + 52 * streak)
                alb[idx : idx + 4] = bytes((val, val, min(255, val + 5), 255))

                dy = (row_wave - 0.5) * 18.0 + (row_fine - 0.5) * 12.0
                dx = (_hash2(x // 10, y) - 0.5) * 5.0
                nx = max(0, min(255, int(128 + dx)))
                ny = max(0, min(255, int(128 + dy)))
                nrm[idx : idx + 4] = bytes((nx, ny, 250, 255))

                r_break = int(96 + 52 * streak)
                orm[idx : idx + 4] = bytes((248, r_break, 245, 255))
            elif x < half:
                weave = (math.sin(x * 0.78) * math.sin(y * 0.78)) * 0.5 + 0.5
                bus = abs(((x + y) % 24) - 12)
                horiz = 1.0 if (y % 18 < 2 and (x % 48) > 6) else 0.0
                trace_hint = 1.0 if ((bus == 0 or bus == 4 or bus == 8) and (x % 48) > 6) or horiz > 0.5 else 0.0
                via = 1.0 if ((x % 32 == 16) and (y % 32 == 16)) else 0.0
                base = 172 + int(22 * weave + 24 * trace_hint)
                b_chan = min(255, base + int(26 * trace_hint))
                if via > 0.5:
                    alb[idx : idx + 4] = bytes((224, 194, 128, 255))
                else:
                    alb[idx : idx + 4] = bytes((base, base + 2, b_chan, 255))

                nx = max(0, min(255, int(128 + (weave - 0.5) * 18 + trace_hint * 16)))
                ny = max(0, min(255, int(128 + (weave - 0.5) * 18 + horiz * 14)))
                nrm[idx : idx + 4] = bytes((nx, ny, 248, 255))

                rough = 148 if trace_hint < 0.5 else 108
                orm[idx : idx + 4] = bytes((242, rough, 24 if via < 0.5 else 232, 255))
            else:
                # Iridescent checked silicon die lithography grid
                gx = 1.0 if (x % 16 < 2) else 0.0
                gy = 1.0 if (y % 16 < 2) else 0.0
                macro_x = (x // 48) % 2
                macro_y = (y // 48) % 2
                block = 1.0 if (macro_x ^ macro_y) == 0 else 0.55
                cell = _hash2(x // 16, y // 16)
                grid = max(gx, gy)
                r_c = int(128 + 38 * cell + 36 * grid + 22 * block)
                g_c = int(172 + 42 * cell + 38 * grid + 24 * (1.0 - block))
                b_c = int(208 + 32 * cell + 34 * grid)
                alb[idx : idx + 4] = bytes((min(255, r_c), min(255, g_c), min(255, b_c), 255))
                nx = max(0, min(255, int(128 + (gx - 0.25) * 26)))
                ny = max(0, min(255, int(128 + (gy - 0.25) * 26)))
                nrm[idx : idx + 4] = bytes((nx, ny, 250, 255))
                orm[idx : idx + 4] = bytes((252, int(36 + 32 * grid), 238, 255))

    _write_png_rgba(albedo_path, w, h, alb)
    _write_png_rgba(normal_path, w, h, nrm)
    _write_png_rgba(orm_path, w, h, orm)
    return {"albedo": albedo_path, "normal": normal_path, "orm": orm_path}


def _make_mat(name, base_color, metallic=0.0, roughness=0.5, emissive=(0.0, 0.0, 0.0), emissive_strength=1.0):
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


def create_material_library() -> dict[str, bpy.types.Material]:
    """Create PBR materials matching docs/reference/motherboard-concept.png contrast & metals."""
    return {
        "lid_gunmetal": _make_mat("mat_lid_gunmetal", (0.142, 0.154, 0.174), metallic=0.94, roughness=0.28),
        "chassis_titanium": _make_mat("mat_chassis_titanium", (0.150, 0.162, 0.184), metallic=0.94, roughness=0.28),
        "retention_silver": _make_mat("mat_retention_silver", (0.76, 0.79, 0.84), metallic=0.97, roughness=0.18),
        "fastener_steel": _make_mat("mat_fastener_steel", (0.72, 0.75, 0.80), metallic=0.96, roughness=0.19),
        "pcb_mask": _make_mat("mat_pcb_mask", (0.028, 0.033, 0.045), metallic=0.04, roughness=0.50),
        "silicon_die": _make_mat("mat_silicon_die", (0.075, 0.135, 0.240), metallic=0.86, roughness=0.14),
        "gold_contact": _make_mat("mat_gold_contact", (0.95, 0.74, 0.29), metallic=1.0, roughness=0.24),
        "copper_pipe": _make_mat("mat_copper_pipe", (0.85, 0.48, 0.25), metallic=0.96, roughness=0.24),
        "trace_blue": _make_mat(
            "mat_trace_blue",
            (0.06, 0.46, 1.0),
            metallic=0.12,
            roughness=0.20,
            emissive=(0.12, 0.58, 1.0),
            emissive_strength=3.0,
        ),
        "plaque_metal": _make_mat("mat_plaque_metal", (0.095, 0.105, 0.125), metallic=0.90, roughness=0.28),
        "plaque_text": _make_mat("mat_plaque_text", (0.92, 0.94, 0.98), metallic=0.12, roughness=0.20),
        "plaque_text_dark": _make_mat("mat_plaque_text_dark", (0.04, 0.05, 0.07), metallic=0.15, roughness=0.30),
        "hot_plus": _make_mat(
            "mat_hot_plus",
            (0.95, 0.98, 1.0),
            metallic=0.0,
            roughness=0.15,
            emissive=(0.82, 0.93, 1.0),
            emissive_strength=3.5,
        ),
    }
