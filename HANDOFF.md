# Agent Handoff & Task Board

Use this file so **Codex (ChatGPT)** and **Antigravity** stay aligned without duplicating or overwriting work.

## Current Status
- **Phase:** `Phase 1 — Concept Locked; Codex Prototyping Unique Core Module`
- **Integration:** `D:\portfolio` on `feat/codex-telemetry-prototype`. Combine reviewed work here. Leave main unchanged until approved.
- **Codex:** `D:\portfolio-codex` on `codex/implementation` for code and tests.
- **Antigravity:** `D:\portfolio-antigravity` on `antigravity/design-qa` for design, assets and Chrome QA.

- **Tech Stack:** Zero-dependency prototype
- **Hosting Target:** TBD

## Working together
1. Check your folder and branch with `git status -sb`. Use the assigned folder for edits and preview servers. The CLI example in the handoff skill targets the integration folder. Use `-C D:\portfolio-codex` for implementation instead.
2. Each folder has its own HANDOFF.md. To avoid conflicts during parallel work, update your own section below. Commit your changes locally and report the short commit ID.
3. For QA of Codex work, serve the Codex prototype folder read-only on a fresh port. To read committed notes without merging, use `git show codex/implementation:HANDOFF.md` or `git show antigravity/design-qa:HANDOFF.md`.
4. After both agents finish, review and merge both branches in the integration folder. Verify the combined result. With clean worktrees, fast-forward each agent branch from the integration branch before starting the next round. Stop on conflicts or unexpected edits.

### Codex notes
- Fixed mobile selection in `prototype/src/projects.js`, `prototype/index.html` and `prototype/styles.css`. The selected row stays visible above its panel, Tab reaches the demo, and reselecting a project preserves its state. Token splits are labeled illustrative. Desktop keeps the two-column inspector.
- Verified all six projects and three tokenizer samples in headless Chrome at 320, 375, 760, 761 and 1280 px with no horizontal overflow. Checked touch, keyboard, reduced motion and focus across breakpoint changes. JS syntax and whitespace checks passed. Reviewed the diff via Codex stdin after the review command could not access the workspace.
- Next step is independent Antigravity QA of the committed prototype, especially mobile navigation and native select behavior.

### Antigravity notes
Next up is Chrome verification of the mobile selection fix and desktop layout.
- **Chosen Concept:** `Concept A — System Telemetry & Live Sandbox Portfolio`

## Open Decisions Before Full Build
1. Pick visual reference inspirations (Godly / Awwwards / Linear / Raycast) and final palette.
2. Confirm final production framework (Next.js vs Vite + React vs Astro) after prototype review.
3. Confirm public contact email (`pkarnatak002@gmail.com` vs `indianotaku002@gmail.com`).

## Activity Log
| Date | Agent | Summary | Next Step |
| --- | --- | --- | --- |
| 2026-12-19 | Codex | Prepared separate Git worktrees with a common local checkpoint of HANDOFF.md and the five existing prototype files. JS syntax checks passed. | Open each agent in its assigned folder and coordinate review by commit ID. |
| 2026-12-19 | Antigravity | Initialized Git repo, `AGENTS.md`, `docs/profile-facts.md`, `codex-handoff` skill, and `HANDOFF.md`. | User selected Concept A. |
| 2026-12-19 | Antigravity | Locked Concept A in `HANDOFF.md` and branched `feat/codex-telemetry-prototype` for Codex. | Delegate unique interactive prototype to Codex via `codex exec`. |
| 2026-12-19 | Codex | Built offline Concept A in `prototype/index.html`, `styles.css`, and `src/{main,swarm,projects}.js`. Amber swarm trails, grid occupancy, measured browser telemetry, six interactive project demos and a keyboard command palette. All modules passed node --check, local references served correctly, and mock canvas controls passed. | Antigravity to review in Chrome at 375px and 1280px+ including overflow, keyboard and reduced motion. Browser access and headless rendering were blocked here. Placeholder `pkarnatak002@gmail.com` awaits user confirmation before publishing. |
| 2026-12-19 | Antigravity | Verified factual accuracy against `docs/profile-facts.md` and code quality; labeled `Baseline` vs `Optimized` in the tokenization demo, forced explicit inherited text color on `dialog`/`.search input`, and re-verified all JS files with `node --check`. Local preview server started on `http://127.0.0.1:8127/`. Automated Chrome DevTools check could not connect (remote debugging / `DevToolsActivePort` not enabled). | User to preview `http://127.0.0.1:8127/` (or enable Chrome remote debugging at `chrome://inspect/#remote-debugging` for automated QA) and share inspiration picks + final stack choice. |
| 2026-12-19 | Codex | Reviewed prototype source and live preview at 375px and 1280px. No horizontal overflow on initial layouts. Mobile tokenizer selection scrolled the selected row out of view. Only HANDOFF.md changed. | Clarify browser simulation and illustrative results, add verified project evidence and improve mobile selection. |
