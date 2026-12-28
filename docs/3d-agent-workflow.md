# 3D Agent Workflow & Asset Architecture

This document defines the reproducible Blender 5.3 → WebGL2 PBR pipeline used in `D:\portfolio-antigravity` on `portfolio-antigravity-phase2` / `portfolio-antigravity`.

## Pipeline Overview

1. **Deterministic Scene Build (`tools/blender/build.py`):**
   - Entry point `tools/build_motherboard.py` delegates to `tools/blender/build.py`.
   - Builds separated named collections (`Chassis`, `Main_PCB`, `Processor_Assembly`, `Six_Die_Core`, `Retention_Frame`, `Top_Cover`, `Microcomponents`, `Navigation_Modules`, `Circuit_Traces`, `Fasteners`, `Lighting`, `Cameras`) using `bmesh`, `BEVEL`, and `EXACT` `BOOLEAN` modifiers.
2. **PBR Materials & Texture Atlas (`tools/blender/materials.py`):**
   - Generates deterministic 2048×1024 / 1024×1024 PNG textures directly into `prototype/assets/` (`board-albedo.png`, `board-normal.png`, `board-orm.png`) so both static GitHub Pages and `node backend/server.mjs` serve them with zero backend modifications.
   - Uses sRGB sampling (`SRGB8_ALPHA8` in WebGL2) for albedo and linear sampling for tangent-space normal and packed Occlusion/Roughness/Metallic (`ORM`) maps, with mipmaps and `EXT_texture_filter_anisotropic` when supported.
3. **Export & Browser Packaging (`tools/blender/export.py`):**
   - Exports standard binary glTF 2.0 to `design/motherboard.glb`.
   - Embeds the exact GLB byte payload into `prototype/src/motherboard-glb.js` so `backend/server.mjs` (which allows `.html/.m?js/.css/.svg/.png`) requires no changes and static hosting works offline.
4. **Validation (`tools/blender/validate.py`):**
   - Verifies GLB header, JSON/BIN chunks, required node groups, `UNSIGNED_SHORT` (`5123`) index accessors, triangle/primitive budgets, and byte-for-byte parity between `design/motherboard.glb` and `prototype/src/motherboard-glb.js`.

## Commands

```powershell
# Full build + Blender studio preview + validation
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/blender/build.py -- --preview
python tools/blender/validate.py
```

## Dependencies & Licensing

- **Blender 5.3.1** (GPL-3.0-or-later, build-time tool only; not shipped to browser).
- **WebGL Renderer** (`prototype/src/webgl.js`): Zero-dependency first-party GLB/PBR WebGL2/WebGL1 engine. No Three.js or external CDN runtime dependencies.
- **Local Fonts (`prototype/fonts.css`):** Embedded Latin WOFF2 subsets of `Inter Tight` (900) and `IBM Plex Mono` (500) under SIL Open Font License 1.1 (`docs/licenses/FONTS-OFL.txt`).
