---
name: blender-asset-engineer
description: >-
  Reusable headless Blender 5.3 + Web3D asset engineering skill for building,
  rendering, critiquing, validating, and exporting deterministic GLB/PBR scenes
  into the portfolio workspace.
---

# Blender Asset Engineer

Use this skill for 3D hardware modeling, PBR texture generation/baking, studio preview rendering, and glTF/GLB validation in `D:\portfolio-antigravity`.

## Toolchain & Paths
- **Blender Executable:** `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`
- **Modular Pipeline (`tools/blender/`):**
  - `tools/blender/geometry.py` — Named collections (`Chassis`, `Main_PCB`, `Processor_Assembly`, `Six_Die_Core`, `Retention_Frame`, `Top_Cover`, `Microcomponents`, `Navigation_Modules`, `Circuit_Traces`, `Fasteners`), Boolean pockets, bevels, and curved heatpipes.
  - `tools/blender/materials.py` — PBR material setup + deterministic 2K/1K PNG texture atlas (`prototype/assets/board-albedo.png`, `board-normal.png`, `board-orm.png`).
  - `tools/blender/render.py` — Headless EEVEE/Workbench studio preview renders at low/high resolution for visual critique.
  - `tools/blender/export.py` — Standard binary glTF 2.0 export (`design/motherboard.glb`) and ES module wrapper (`prototype/src/motherboard-glb.js`).
  - `tools/blender/validate.py` — Offline GLB schema, triangle budget, primitive count, index type (`UNSIGNED_SHORT`), and collection integrity checks.
  - `tools/blender/build.py` — Orchestrator invoked by `tools/build_motherboard.py`.

## Workflow Stages (Roles)
1. **Reference Check:** Verify `docs/reference/motherboard-concept.png` exists before claiming pixel/overlay parity against the original concept. Never fabricate comparisons without the actual image.
2. **Smoke / Build & Export:**
   ```powershell
   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/blender/build.py -- --preview
   ```
3. **Validate GLB & Budgets:**
   ```powershell
   python tools/blender/validate.py
   ```
4. **Visual Critique:** Inspect generated renders alongside browser screenshots at `1920x1080`, `1440x900`, `1280x860`, `375x812`, and `320x720`; log concrete deviations and scores in `docs/3d-progress.md` (up to 3 focused iterations per major stage).
5. **Browser Integration & Regression QA:** Verify static HTTP mode, `node backend/server.mjs`, `node --test backend/server.test.mjs tokenizer.test.mjs`, `python -m unittest discover -s tools -p "test_*.py"`, `WEBGL_lose_context` recovery, touch vertical scroll, and `git diff --check`.
