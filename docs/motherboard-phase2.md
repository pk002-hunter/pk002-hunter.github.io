# Phase 2 — cinematic motherboard portfolio

**Owner:** Antigravity (visual and 3D implementation). **Reviewer:** Codex (engineering, accessibility, performance, regression tests). **Base for review:** `portfolio`; implementation branch: `portfolio-antigravity`.

## The intended experience

Piyush's original reference is a premium black, brushed-metal and electric-blue exploded AI motherboard hero. This is a personal software and AI systems engineer portfolio, not a generic analytics dashboard, and the hardware is an interactive visual metaphor for navigating his work. Aim for a polished product-launch experience with a single composed hero as the first impression.

The actual source reference depicts a thin top navigation with the PK mark and role, enormous *PIYUSH KARNATAK* typography spanning nearly the entire viewport, and an obliquely viewed motherboard occupying the center and foreground. A dark detached cover floats to the upper left, a metal retention bracket to the upper right, and a bottom chassis below the main PCB. Six central chip dies sit inside a precisely machined frame. Vibrant blue light follows detailed traces from the core. Labeled modules lead to About, Skills, Projects, Lab and GitHub. Minimal bottom controls communicate index/progress, scroll/orbit and the X-ray/thermal views. Use the original attached concept image as the visual reference; do not merely embed it as a background, include baked-in text, or rebuild the model as a flat image.

## Starting point and ownership

The initial real 3D scene exists in commit `36e805f` on `portfolio-antigravity`: `prototype/src/webgl.js` and `prototype/src/motherboard.js` implement first-party WebGL geometry, five exploded layers, six dies, drag/orbit, zoom, assemble/reset, view modes and HTML hotspots. Preserve this foundation and its existing keyboard controls, semantic navigation and no-WebGL fallback. The present hero instead places the board inside a conventional dashboard panel beside a small introductory column. Phase 2 must remove that visual constraint while retaining the working systems below it. Do not restart a working renderer without a documented technical necessity.

## Project owner clarification — reference fidelity is the primary gate

Piyush wants the supplied original personal portfolio concept matched as closely as practically possible, not a loose dashboard-inspired interpretation. The image is the design target. If procedural geometry cannot create the required quality, Antigravity is authorized to pursue a proper Blender (or comparable 3D DCC) asset workflow, subject to installed tools, dependencies and licensing. Do not present a static raster screenshot as genuine 3D or make an unverified pixel-perfect claim.

- Match the wide desktop camera, relative positioning and proportions of the top-left detached dark lid, upper-right floating retention bracket, main PCB, six-die core, lower chassis and surrounding small chips. Premium dark brushed metal, crisp bevels, fine gold contacts, high-density circuitry and blue illumination are not optional decorative extras; they create the intended look. Maintain the single giant editable name heading, thin header and restrained bottom controls.
- Model original geometry in Blender if needed. Keep separate named transformable object groups for chassis, PCB/subcomponents, processor assembly, retention frame, cover/shroud, fasteners and clickable modules. Use PBR metallic/roughness, normal details and emissive traces; set the default exploded pose and studio lighting/camera to align with the reference. Bake economical material detail as appropriate, not the whole scene as a flat image.
- Deliver a browser-optimized glTF/GLB or a demonstrably equivalent real-time representation, retaining object transforms, orbit/zoom, assemble/explode and projected accessible hotspots. Evaluate the existing renderer versus a lightweight standard glTF-capable renderer; document the chosen approach, dependency/license, asset sizes and performance rather than changing stacks for novelty. Keep editable 3D source or reproducible asset-generation scripts in an organized workflow; do not commit unnecessarily huge source caches or private assets.
- Before closing Phase 2, submit side-by-side desktop screenshots at 1440px+ and 1280px against the supplied reference, noting remaining deviations (composition, metal fidelity, component density, typography). Also test the 375px mobile presentation, controls, accessibility, reduced motion, no-WebGL fallback, and all existing project demos in static and backend modes. Codex independently reviews the visual result and engineering in the PR; leave `main` untouched.

## Desktop visual acceptance criteria

1. **Composition:** At 1280×800 or larger, the hero reads as a single full-viewport product showcase, not a split-column card. Make the title a bold, dominant, editable HTML heading in one line on appropriate wide displays, and allow intentional wrapping on narrower screens. Place the prominent 3D assembly beneath/partly overlapping the typography without obscuring the name. Default camera framing must show the complete motherboard, all key exploded layers and major components; no accidental clipping.
2. **Visual hierarchy:** Black background, large silver-white typography, minimal header and bottom utility controls. Remove redundant dashboard bars, decorative labels, card frames or repeated hero copy that compete with the model. Keep the role and necessary accessible navigation. Provide a strong, discoverable primary path directly into Projects.
3. **Geometry:** Refine the current genuine 3D assembly; ensure layer separation, precision-machined cover, retention frame, chassis, standoffs, multiple chip dies, realistic PCB proportions, tiny chips/capacitors, connectors, gold contact details and visibly recessed screw holes where feasible. Preserve physically coherent positioning during orbit and assembly.
4. **Material and light:** Improve metallic appearance through brushed anisotropic-looking highlights, controlled roughness/specular response, beveled edges, distinct dark PCB and silicon materials, believable gold/copper accents and directional studio-quality lighting. Concentrate electric-blue illumination along traces and core; keep bloom or glow economical and avoid neon washing out geometry or text. Prefer honest approximation of the concept over unverified claims of photorealism.
5. **Navigation integrated into hardware:** About, Skills, Projects, Lab and GitHub remain functional, with well-placed, legible labels that track the corresponding physical elements as the board rotates. The HTML overlay must not cover key geometry unnecessarily. Provide a regular index/section navigation alternative, especially for narrow viewports and fallback.
6. **Interaction:** Keep orbit, zoom, reset, explode/assemble and keyboard controls functional; use controlled transitions, restrained initial animation and clear active states. Standard, X-ray and thermal are illustrative visual modes, not real instrument measurements. Do not introduce sound/music. Respect `prefers-reduced-motion`; avoid forced scroll-lock or scroll hijacking.

## Mobile and fallback

- At 375×812 and 320px width, maintain a clean full-width presentation with a readable heading, an unobstructed viewport, appropriately sized board and 44px-class touch targets. Keep touch scroll usable when not interacting with the model. Labels can move to a compact semantic index instead of persistent overlapping overlays if needed.
- All portfolio content, core navigation and contact details must remain reachable if WebGL is unavailable or fails. Use a lightweight schematic/meaningful static fallback, never an empty hero.
- Keep keyboard focus visible, links semantic, view controls labeled and reachable with Tab, and visual mode state communicated without relying on color alone.

## Preserve the portfolio substance

- Preserve verified facts from `docs/profile-facts.md`; never fabricate credentials, roles, metrics or project links.
- Preserve the accessible six-project inspector, live browser ALife simulation, Polybyte summary and local API/static hosting compatibility. Do not imply the illustrative or synthetic demos are production telemetry or actual hardware measurements.
- Do not touch unrelated Polybyte training/data, backend implementation or other agents' worktrees. Keep the lightweight structure unless justified; document any new dependency and its license. Do not embed secrets or local-only model files.
- Update the outdated OG/social preview asset only if time allows and the essential hero work is complete; otherwise report it clearly.

## Performance targets and verification

- Avoid unnecessary geometry/draw calls and continuous rendering while the hero is off-screen or tab hidden. Avoid giant texture downloads or unbounded device-pixel-ratio allocations. Report actual browser frame behavior and GPU/DPR constraints rather than invented FPS figures.
- Run `node --test backend/server.test.mjs tokenizer.test.mjs`, JavaScript syntax checks and `git diff --check`. Verify both static and local backend modes.
- Manually or automatically inspect real Chrome at 1280×860, 1440×900 and 375×812, including default/exploded and assembled states, orbit, zoom, modes, project hotspot/navigation, touch/keyboard, reduced motion, WebGL-disabled fallback, console errors and zero horizontal overflow. Report any unavailable checks honestly.
- Include desktop and mobile screenshots in the PR, contrasting the current and revised composition; confirm all layers are visible. Keep public screenshots free of sensitive information.
- Use a focused PR from `portfolio-antigravity` into `portfolio`; include only intended visual/3D changes, summarize design decisions and residual gaps, link the issue, and request Codex review. No merge or push to `main`, deployment or production publication without Piyush's explicit approval.

## Definition of done

A recruiter should see a polished full-screen, interactive hardware portfolio that visually approaches the source concept, while the existing portfolio remains accessible, truthful and functional. Passing tests is necessary but not sufficient; the composition and material fidelity must be visibly improved. Codex will independently review engineering and regressions before integration.
