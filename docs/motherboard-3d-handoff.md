# Antigravity assignment — interactive 3D portfolio motherboard

**Owner:** Antigravity (`D:\portfolio-antigravity`, `antigravity/design-qa`)
**Reference:** Piyush's supplied exploded motherboard portfolio concept (December 19, 2026).
**Status:** Assigned for implementation; Codex is not implementing the 3D model in this round.

## Objective
Build a genuine, interactive 3D hero for Piyush's portfolio. Match the original concept's visual direction: enormous editable name typography, black background, cinematic exploded motherboard, brushed dark titanium, metallic fasteners and components, central six-die AI processor, and electric-blue circuit illumination. The user wants real 3D structure, not a static image or CSS-only perspective trick.

## Antigravity owns the major work

1. Read `AGENTS.md`, `HANDOFF.md`, `docs/profile-facts.md` and inspect the existing `prototype/` and branch. Preserve all unrelated Polybyte work, backend APIs and demos.
2. Plan and build an actual 3D scene, including a layered PCB, separated cover and chassis, processor retention frame, realistic components, chip dies, traces, pins, fasteners, bevels, material shading, and lighting. Use a lightweight WebGL approach or an appropriate locally available 3D engine; document any dependency and licensing. Do not substitute a raster board for the model.
3. Implement an exploded resting pose, drag/orbit controls, zoom or reset, keyboard-accessible equivalents, and responsive camera framing. Add restrained motion and a reduced-motion mode. The scene must fit the viewport and not cause horizontal overflow.
4. Map the board's visible elements to About, Skills, Projects, Lab and GitHub. Use accessible HTML overlays or equivalent semantic navigation; keep all core content discoverable without WebGL. Implement X-ray and thermal as clearly illustrative views, not real instrument readings. The portfolio index and Contact must also work.
5. Align typography, layout, black/electric-blue identity, navigation and mobile layout to the reference. Preserve existing verified profile facts, project inspector, six demos and browser simulation. Keep the site functional in both static hosting and the local backend mode.
6. Test using a real browser at 375px and 1280px+; check WebGL rendering, drag/touch, keyboard, section links, mode changes, reduced motion, fallback, overflow and console errors. Run project regression tests and report exact results, changed files and remaining visual gaps.

## Codex role after Antigravity's work

Review the implemented scene and CSS/JS, integrate only intended changes, fix accessibility and regressions, then verify the project demos and build/tests. Do not edit Antigravity's model files concurrently. Do not merge, push, deploy or publish without the user's approval. Keep main untouched.

## Acceptance criteria

- Actual perspective 3D geometry remains coherent during rotation; distinct exploded layers are visible.
- Cinematic material and light treatment approaches the original concept, without hardcoded screenshot text.
- Functional navigation and view modes; all links and content remain available without WebGL.
- Responsive, accessible, performant and compatible with the existing project.
- Update Antigravity's HANDOFF.md with findings, tests and next steps.

## Transfer note

Codex attempted to invoke `agy` in the Antigravity worktree on 2026-12-28. The managed session could not authenticate and could not write the AGY cache/logs. No Antigravity implementation was produced by that attempt. Open the project in the authenticated Antigravity app, attach the original visual reference, and give it this assignment. The Antigravity worktree is outside Codex's writable roots for this session.
