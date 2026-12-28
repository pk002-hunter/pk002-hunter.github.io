# AGY assignment: autonomous Blender / Web3D development agent

**Owner:** Antigravity (AGY) · **Reviewer:** Codex · **Implementation:** `portfolio-antigravity` · **Integration:** `portfolio`  
**Repository:** `pk002-hunter/pk002-hunter.github.io`  
**Work items:** [Issue #1](https://github.com/pk002-hunter/pk002-hunter.github.io/issues/1), [Issue #2](https://github.com/pk002-hunter/pk002-hunter.github.io/issues/2), [PR #3](https://github.com/pk002-hunter/pk002-hunter.github.io/pull/3).

## Mission

Build and validate a reusable, agentic 3D development system, then use it to produce the premium interactive exploded motherboard from Piyush's original portfolio concept. AGY owns the major modelling, assets, visual design, and browser integration work. Codex handles independent engineering/security/accessibility/regression review. This is an execution assignment, not a request for a plan alone.

## Start here

1. Work in `D:\portfolio-antigravity` on `portfolio-antigravity`. Read `AGENTS.md`, `HANDOFF.md`, `docs/motherboard-phase2.md`, `docs/github-agent-workflow.md`, and Codex's review in `D:\portfolio-codex\docs\reviews\pr-3-phase2.md`. Read the latest issues and PR #3 reviews/comments; claim the active task using the existing labels. Preserve local changes; do not reset, force-push, or edit the other worktrees. The public repo must not contain private data or secrets.
2. Obtain the **exact original concept image**, originally named `ChatGPT Image Dec 19, 2026, 09_39_38 PM.png`. The intended shared repository path is `docs/reference/motherboard-concept.png`. Check whether it exists before using it. If absent, ask Piyush for that specific original PNG instead of using a substitute. Chat attachments do not automatically synchronize into GitHub; do not assume a textual description or earlier screenshot is the original. Record the source path, dimensions and hash once available. The user's reference is the fidelity gate, not an image to embed as a flat hero.
3. Verify installed Blender versions and executable paths (including typical Windows install locations, not just PATH). PR #3 previously reported Blender not detected. If absent, identify the official appropriate installer and ask permission before installing. Do not download random agent packages, execute unreviewed third-party scripts, change permissions, or expose credentials.
4. Inspect actual Antigravity-supported agents, skills, CLI and MCP facilities. Create real reusable workspace capability `blender-asset-engineer` with docs and working commands; use native subagents when available, otherwise represent roles as distinct stages of a project skill and a reproducible local Python runner. Do not invent unsupported config formats or claim nonexistent agents were created.

## Toolchain and agent roles

Prefer direct headless Blender Python (`bpy`) for reproducible scene generation, rendering, and glTF/GLB export. Example: `blender --background --factory-startup --python tools/blender/build.py`. Consider a trustworthy local Blender MCP bridge only if demonstrably useful; keep it on localhost and inspect its permissions. Do not expose unrestricted execution over a network. Prefer local tools, no paid APIs/cloud rendering by default. Smoke test by generating a small scene, rendering a preview, reopening the source and exporting a functioning GLB before building the main scene.

AGY orchestrates these scoped roles; use actual subagents if supported rather than claiming parallelism when stages run sequentially:

| Role | Responsibility |
|---|---|
| Blender geometry/material agent | Original geometry, machined metal, circuit board, six dies, contacts and high-density components; PBR materials, bevels and lighting. |
| Visual critic | Inspect actual reference and renders; identify specific discrepancies and rank fixes. Never approve merely because a scene renders. |
| Web3D integration agent | Export and load model, evaluate current WebGL vs a lightweight standard GLB renderer such as Three.js; maintain orbit, zoom, assemble/explode, hotspots, modes and fallback. |
| Optimization/QA agent | Measure load, geometry, draw calls, textures, browser performance; responsive layout, touch, keyboard, reduced motion and lost-context handling. |

## Model target and acceptance

Match the supplied personal portfolio image closely: a full-viewport black product-launch composition with a dominant silver-white editable HTML PIYUSH KARNATAK heading, thin top navigation, understated bottom controls and a large three-quarter-view exploded assembly. Do not create a generic dashboard or place a small model inside a card.

- Floating brushed dark titanium lid at upper left, with original PK mark; separate machined retention frame upper right.
- Main black PCB occupying most of the viewport: precise proportions, crisp bevels, gold/copper contacts, realistically recessed fasteners, capacitors, connectors, dense microchips and thin electric-blue emissive traces.
- Central unobstructed processor cluster: six visible dies in a realistic machined frame, concentrated blue lighting around the core.
- Lower metallic chassis, standoffs, separate floating fasteners and chips. Keep the detached layers visually coherent in both exploded and assembled states.
- About, Skills, Projects, Lab and GitHub plates integrated into the hardware; semantic HTML links and accessible alternative navigation must stay usable. Use projected anchors on 3D groups, not arbitrary floating pills.
- Preserve the original concept composition, proportions, lighting, metallic realism and typography; provide real interactive 3D, not a baked screenshot, video or flat background.
- Keep separate named object collections and stable transforms: Chassis, Main_PCB, Processor_Assembly, Six_Die_Core, Retention_Frame, Top_Cover, Microcomponents, Navigation_Modules, Circuit_Traces, Fasteners, Lighting, Cameras.
- Use physically based roughness/metallic properties, brushed detail, convincing edge highlights, economical emissive traces, baked normal/detail maps where useful and coherent studio lighting. EEVEE for fast previews; optional Cycles for high-quality comparison, not a requirement for browser playback.

## Autonomous improvement loop

1. Analyze the actual reference. Establish camera, relative component sizes and desired composition.
2. Generate or update the scene and render a real low-resolution preview.
3. Visually compare render with the reference; log specific geometry, perspective, placement, material and detail differences.
4. Select high-impact changes, implement, render again and compare. Keep the best checkpoints; revert unsuccessful experiments safely without discarding other work.
5. Stop on genuine blockers, repeated failures or diminishing improvements. Start with up to 3 focused iterations per major stage, extending the budget only if justified. Prioritize geometry/composition before high-resolution renders. Do not loop indefinitely or fabricate visual evidence.
6. Score each iteration subjectively with actual observations: geometry/silhouette 20%, camera/composition 20%, materials 20%, lighting/reflections 15%, PCB density 10%, typography/hierarchy 10%, interaction integration 5%. A 90/100 target is aspirational, not proof or an objective pixel-match. Include side-by-side renders, remaining deviations and the next prioritized change. Codex independently reviews.

## Reusable deliverables

Suggested layout (adapt to actual supported agent/skill conventions):
```
.agents/skills/blender-asset-engineer/SKILL.md
tools/blender/build.py
tools/blender/geometry.py
tools/blender/materials.py
tools/blender/render.py
tools/blender/export.py
tools/blender/validate.py
docs/3d-agent-workflow.md
docs/3d-progress.md
docs/reference/motherboard-concept.png
docs/screenshots/
prototype/assets/models/
prototype/assets/textures/
```

Provide editable Blender source or deterministic scene-generation code, efficient production GLB, render previews, object/hotspot mapping, documentation, asset budgets, dependencies/licenses, and regeneration/validation commands. Prefer small focused changes over gratuitous migrations. Avoid huge caches/binaries, unlicensed assets and private source material. Document any unavoidable large files before committing them. A single AGY invocation should be able to build, render, critique, refine, validate and export the scene within bounded resources.

## Browser integration and verification

Keep the current portfolio's real functionality, verified profile facts, project inspector and six existing project demos, static and Node backend modes, responsive HTML and navigation. Do not alter unrelated Polybyte experiments/training or backend ownership. Resolve Codex's prior findings: mobile scroll must work over/around the 3D canvas, WebGL context loss must not restart an invalid renderer, fallback navigation should remain reachable, idle/reduced-motion rendering overhead must be controlled. Standard, X-ray and thermal are illustrative modes, not actual hardware measurements.

Optimize for an ordinary laptop/mobile and the development GTX 1650: use instancing, economical texture/geometry budgets, measured load times and bounded DPR; pause hidden and offscreen rendering. Report actual browser measurements rather than invented frame-rate claims.

Test real browser at 1920×1080, 1440×900, 1280×860, 375×812 and 320px width; zero horizontal overflow, orbit/zoom/reset, assemble/explode, modes, all hotspots, navigation, touch scroll, keyboard/focus, reduced motion, WebGL unavailable/lost, no console errors, static/backend. Run syntax/build/lint/typecheck as applicable, `node --test backend/server.test.mjs tokenizer.test.mjs`, `python -m unittest discover -s tools -p "test_*.py"`, and `git diff --check`. Record anything unavailable honestly.

## GitHub handoff

Update Issue #1 with progress, the exact scope/acceptance criteria, blockers, screenshots and validated commands. Use PR #3 for a reviewed scope or propose focused replacement PR(s) if earlier unrelated Polybyte changes need isolation; preserve branch history. Keep Codex's Issue #2 dependent on a reviewable result. Use the agreed labels and `HANDOFF.md`; report changed files, commit SHA, dependency/license decisions, actual tests, visual comparison, limitations and next tasks. Push authorized development changes only, request Codex review into `portfolio`, and never push/merge/deploy to `main` without explicit owner approval.

**Begin with toolchain and reference verification, then build and test the reusable agent and execute the modelling loop. Do not stop after writing a skill or delivering a generic 3D model.**
