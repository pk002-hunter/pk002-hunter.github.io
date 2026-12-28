"""Deterministic PBR material library and PNG texture atlas generator."""

import math
from pathlib import Path
import struct
import zlib

import bpy


def _write_png_rgba(path: Path, width: int, height: int, pixels: bytearray) -> None:
    """Write an uncompressed/zlib-compressed RGBA PNG without external deps."""
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)  # filter type 0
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

    Layout across UV quadrants:
      - v in [0, 0.5): Brushed dark titanium / silver micro-grain (horizontal anisotropic)
      - v in [0.5, 1.0), u < 0.5: Near-black PCB solder mask + faint copper sub-traces & vias
      - v in [0.5, 1.0), u >= 0.5: Silicon die lithography grid + subtle blue/green microstructure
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
        # Precompute row brush value for brushed metal region
        row_noise = _hash2(y, 17)
        row_wave = math.sin(y * 0.42) * 0.5 + 0.5
        for x in range(w):
            idx = (y * w + x) * 4
            if y < half:
                # Top half (OpenGL v >= 0.5 or bottom depending on flip; we keep consistent UV mapping)
                # Brushed directional metal grain along X
                fine = _hash2(x // 16, y)
                streak = 0.75 * row_noise + 0.25 * fine
                val = int(218 + 34 * streak)
                alb[idx : idx + 4] = bytes((val, val, min(255, val + 4), 255))

                # Subtle directional normal ripple along Y (across brush lines)
                dy = (row_wave - 0.5) * 14.0 + (fine - 0.5) * 8.0
                dx = (_hash2(x // 8, y) - 0.5) * 4.0
                nx = max(0, min(255, int(128 + dx)))
                ny = max(0, min(255, int(128 + dy)))
                nrm[idx : idx + 4] = bytes((nx, ny, 252, 255))

                # ORM: AO~248, Roughness breakup 105..150, Metallic 245
                r_break = int(112 + 38 * streak)
                orm[idx : idx + 4] = bytes((248, r_break, 245, 255))
            elif x < half:
                # PCB solder mask + faint routed copper under-mask traces + micro-vias
                weave = (math.sin(x * 0.62) * math.sin(y * 0.62)) * 0.5 + 0.5
                diag = abs(((x + y) % 32) - 16)
                trace_hint = 1.0 if (diag < 2 and (x % 64) > 10) else 0.0
                via = 1.0 if ((x % 48 == 24) and (y % 48 == 24)) else 0.0
                base = 178 + int(22 * weave + 26 * trace_hint)
                b_chan = min(255, base + int(18 * trace_hint))
                if via > 0.5:
                    alb[idx : idx + 4] = bytes((210, 185, 120, 255))
                else:
                    alb[idx : idx + 4] = bytes((base, base + 2, b_chan, 255))

                nx = max(0, min(255, int(128 + (weave - 0.5) * 16 + trace_hint * 12)))
                ny = max(0, min(255, int(128 + (weave - 0.5) * 16)))
                nrm[idx : idx + 4] = bytes((nx, ny, 250, 255))

                rough = 140 if trace_hint < 0.5 else 112
                orm[idx : idx + 4] = bytes((244, rough, 20 if via < 0.5 else 230, 255))
            else:
                # Silicon die microstructure: crisp tiled lithography lines + subtle blue/green sheen
                gx = 1.0 if (x % 24 < 2) else 0.0
                gy = 1.0 if (y % 24 < 2) else 0.0
                cell = _hash2(x // 24, y // 24)
                grid = max(gx, gy)
                r_c = int(165 + 40 * cell + 30 * grid)
                g_c = int(188 + 38 * cell + 36 * grid)
                b_c = int(218 + 25 * cell + 34 * grid)
                alb[idx : idx + 4] = bytes((min(255, r_c), min(255, g_c), min(255, b_c), 255))
                nx = max(0, min(255, int(128 + (gx - 0.2) * 20)))
                ny = max(0, min(255, int(128 + (gy - 0.2) * 20)))
                nrm[idx : idx + 4] = bytes((nx, ny, 252, 255))
                orm[idx : idx + 4] = bytes((250, int(44 + 28 * grid), 235, 255))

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
    """Create PBR materials matching Issue #1 metallic/roughness/dielectric targets."""
    return {
        "lid_gunmetal": _make_mat("mat_lid_gunmetal", (0.145, 0.155, 0.172), metallic=0.95, roughness=0.32),
        "chassis_titanium": _make_mat("mat_chassis_titanium", (0.105, 0.112, 0.124), metallic=0.93, roughness=0.35),
        "retention_silver": _make_mat("mat_retention_silver", (0.72, 0.75, 0.80), metallic=0.97, roughness=0.21),
        "fastener_steel": _make_mat("mat_fastener_steel", (0.68, 0.72, 0.78), metallic=0.96, roughness=0.20),
        "pcb_mask": _make_mat("mat_pcb_mask", (0.026, 0.030, 0.040), metallic=0.0, roughness=0.54),
        "silicon_die": _make_mat("mat_silicon_die", (0.045, 0.070, 0.130), metallic=0.88, roughness=0.16),
        "gold_contact": _make_mat("mat_gold_contact", (0.94, 0.73, 0.28), metallic=1.0, roughness=0.26),
        "copper_pipe": _make_mat("mat_copper_pipe", (0.84, 0.46, 0.24), metallic=0.96, roughness=0.25),
        "trace_blue": _make_mat(
            "mat_trace_blue",
            (0.0, 0.396, 1.0),
            metallic=0.15,
            roughness=0.24,
            emissive=(0.04, 0.44, 1.0),
            emissive_strength=2.2,
        ),
        "plaque_metal": _make_mat("mat_plaque_metal", (0.085, 0.095, 0.115), metallic=0.92, roughness=0.28),
        "plaque_text": _make_mat("mat_plaque_text", (0.86, 0.89, 0.94), metallic=0.92, roughness=0.20),
    }
