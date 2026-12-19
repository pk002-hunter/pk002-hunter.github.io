# Agent Handoff & Task Board

Use this file so **Codex (ChatGPT)** and **Antigravity** stay aligned without duplicating or overwriting work.

## Current Status
- **Phase:** Obsidian Telemetry implemented and tested locally. The live prototype predates this redesign.
- **Integration:** `D:\portfolio` on `feat/codex-telemetry-prototype`. Combine reviewed work here. Leave main unchanged until approved.
- **Codex:** `D:\portfolio-codex` on `codex/implementation` for code and tests.
- **Antigravity:** `D:\portfolio-antigravity` on `antigravity/design-qa` for design, assets and Chrome QA.

- **Tech Stack:** Zero-dependency prototype
- **Hosting Target:** GitHub Pages (`pk002-hunter.github.io`)

## Working together
For a coordinated round, give Codex one implementation prompt in the integration folder. Follow the one-prompt workflow in AGENTS.md using `tools/team.py`. Codex reviews and commits both agents' work and records integrated notes here. The manual process below is for separate sessions only.

1. Check your folder and branch with `git status -sb`. Use the assigned folder for edits and preview servers. The CLI example in the handoff skill targets the integration folder. Use `-C D:\portfolio-codex` for implementation instead.
2. Each folder has its own HANDOFF.md. To avoid conflicts during parallel work, update your own section below. Commit your changes locally and report the short commit ID.
3. For QA of Codex work, serve the Codex prototype folder read-only on a fresh port. To read committed notes without merging, use `git show codex/implementation:HANDOFF.md` or `git show antigravity/design-qa:HANDOFF.md`.
4. After both agents finish, review and merge both branches in the integration folder. Verify the combined result. With clean worktrees, fast-forward each agent branch from the integration branch before starting the next round. Stop on conflicts or unexpected edits.

### Codex notes
- Fixed mobile selection in `prototype/src/projects.js`, `prototype/index.html` and `prototype/styles.css`. The selected row stays visible above its panel, Tab reaches the demo, and reselecting a project preserves its state. Token splits are labeled illustrative. Desktop keeps the two-column inspector.
- Verified all six projects and three tokenizer samples in headless Chrome at 320, 375, 760, 761 and 1280 px with no horizontal overflow. Checked touch, keyboard, reduced motion and focus across breakpoint changes. JS syntax and whitespace checks passed. Reviewed the diff via Codex stdin after the review command could not access the workspace.
- The horizontal project selector supersedes the inline layout above. Review the local design before any publication.

### Antigravity notes
- **Chosen Concept:** `Concept A — System Telemetry & Live Sandbox Portfolio`
- **Design Review & Spec:** Completed audit of `prototype/` and authored [docs/design-spec.md](docs/design-spec.md) evaluating 3 directions (`Obsidian Telemetry`, `Phosphor Lab`, `Dieter Paper`) with **Direction A (`Obsidian Telemetry`)** recommended.
- **Visual Assets Created:** `design/assets/brand-mark.svg`, `favicon.svg`, `telemetry-backdrop.svg`, `graph-recommender-diagram.svg`, `og-card.svg`, and `design-tokens-board.svg` (all XML-validated; no implementation files in `prototype/` modified).
- **Next Up:** Follow [the recruiter audit plan](docs/recruiter-audit.md). Codex owns metric wording and evidence links. Antigravity owns recruiter-path QA. Keep all changes local.

## Open Decisions Before Full Build
1. Obsidian Telemetry approved and implemented.
2. Confirm final production framework (Next.js vs Vite + React vs Astro) after prototype review.
3. ~~Confirm public contact email~~ Confirmed: `indianotaku002@gmail.com`.

## Activity Log
| Date | Agent | Summary | Next Step |
| --- | --- | --- | --- |
| 2026-12-19 | Codex + Antigravity | Integrated 5cfd659 in polybyte/ (factorial, heldout, compare, model, tests, manifest, docs and factorial/ evidence). Antigravity advised on matched budgets and exact decoding. Local review, Ruff, 19 tests and repeat scoring of 12 checkpoints on 22,236 aligned Belebele questions and MASSIVE utterances passed. Cross-word led seven new variants at 5.14% vs BPE and 8.81% vs byte WordPiece. All missed 15%. | Keep the mark-aware control. Use fresh external data for new tuning. Website unchanged. |
| 2026-12-19 | Codex + Antigravity | Integrated dae903a in polybyte/ (adaptive, external and measure modules, manifest, tests, README, ADAPTIVE.md and adaptive/ results). Antigravity suggested allocation and coverage checks. Local review, Ruff, 13 tests and integrated retraining reproduced all scores and hashes. FLORES-200 and Tatoeba, 12,071 sentences. Macro savings 5.04% vs BPE, 7.67% vs byte WordPiece, −0.01% vs unweighted gradual pruning. No website changes. | Keep unweighted pruning as control. Reserve fresh tests for subsequent model changes. |
| 2026-12-19 | Codex + Antigravity | Integrated 16acdb4 under polybyte/ (package, CLI, protocol, source hashes, tests, results and README). Antigravity advised on coverage and reconstruction. Local review after external review was blocked. Installed in a fresh venv, passed Ruff and nine tests, reproduced all four models' 7,012 test counts and exact decodes. Six-treebank macro savings 7.08% vs byte BPE and 10.36% vs byte WordPiece. Pooled 15.71% and 17.28%, driven by Hindi. Website unchanged. | Use fresh held-out data for future experiments. Keep the 15% macro target marked missed. |
| 2026-12-19 | Codex | Integrated 7f64500. Replaced illustrative splits and withdrew unsupported tokenizer claims in prototype/index.html, instruments.css, src/projects.js and docs/{profile-facts,design-spec,recruiter-audit}.md. Added src/{bpe.mjs,corpus.mjs,token-demo.js}, tokenizer.test.mjs and docs/tokenizer.md. JS syntax, Node tests (8 held-out round trips), and Chrome at 320/375/761/1280 px passed with keyboard selection and no horizontal overflow. Antigravity CLI permissions and automated review unavailable. Reviewed locally. | Evaluate on a larger independent corpus before making comparative claims. No publication. |
| 2026-12-19 | Codex + Antigravity | Reviewed the portfolio-codex audit and compared local coverage. Recorded findings and acceptance checks in docs/recruiter-audit.md and HANDOFF.md. No site edits. | Obtain a public-safe résumé and project evidence. Omit the ambiguous rent percentage unless its evaluation is documented. |
| 2026-12-19 | Codex | Integrated Obsidian Telemetry locally in prototype/index.html, styles.css, instruments.css, src/{main,projects,swarm}.js and assets/. Antigravity provided a read-only design review. Preserved the separate Pages workflow, handoff and confirmed profile email from 47a7621. Reviewed the staged diff through stdin. JS syntax, whitespace and Chrome checks passed at 320, 375, 760, 761, 901, 1041, 1280 and 1440 px across six demos, navigation, keyboard controls and reduced motion. | Review locally. Do not push the redesign without approval. The existing Pages workflow publishes pushes to main and the integration branch. |
| 2026-12-19 | Codex | Added one-prompt coordination in AGENTS.md, tools/team.py and HANDOFF.md. Antigravity read the correct worktree in a live read-only assignment. Disposable worktrees passed merge, sync, restart and unsafe-state checks. | Give the next implementation prompt in D:\portfolio. Verify any Antigravity edits before committing. |
| 2026-12-19 | Codex | Integrated 5123aa9 (prototype) and da7926f (design assets and specification). Updated HANDOFF.md and docs/design-spec.md to distinguish the mobile fix from the proposed redesign. JS syntax passed. Chrome passed all six project selections, three tokenizer samples and overflow checks at 375, 760, 761 and 1280 px, plus mobile Tab navigation. All six SVGs parsed and opened in Chrome. | Review Obsidian Telemetry and choose the mobile layout before styling. |
| 2026-12-19 | Codex | Prepared separate Git worktrees with a common local checkpoint of HANDOFF.md and the five existing prototype files. JS syntax checks passed. | Open each agent in its assigned folder and coordinate review by commit ID. |
| 2026-12-19 | Antigravity | Initialized Git repo, `AGENTS.md`, `docs/profile-facts.md`, `codex-handoff` skill, and `HANDOFF.md`. | User selected Concept A. |
| 2026-12-19 | Antigravity | Locked Concept A in `HANDOFF.md` and branched `feat/codex-telemetry-prototype` for Codex. | Delegate unique interactive prototype to Codex via `codex exec`. |
| 2026-12-19 | Codex | Built offline Concept A in `prototype/index.html`, `styles.css`, and `src/{main,swarm,projects}.js`. Amber swarm trails, grid occupancy, measured browser telemetry, six interactive project demos and a keyboard command palette. All modules passed node --check, local references served correctly, and mock canvas controls passed. | Antigravity to review in Chrome at 375px and 1280px+ including overflow, keyboard and reduced motion. Browser access and headless rendering were blocked here. Placeholder `pkarnatak002@gmail.com` awaits user confirmation before publishing. |
| 2026-12-19 | Antigravity | Verified factual accuracy against `docs/profile-facts.md` and code quality; labeled `Baseline` vs `Optimized` in the tokenization demo, forced explicit inherited text color on `dialog`/`.search input`, and re-verified all JS files with `node --check`. Local preview server started on `http://127.0.0.1:8127/`. Automated Chrome DevTools check could not connect (remote debugging / `DevToolsActivePort` not enabled). | User to preview `http://127.0.0.1:8127/` (or enable Chrome remote debugging at `chrome://inspect/#remote-debugging` for automated QA) and share inspiration picks + final stack choice. |
| 2026-12-19 | Codex | Reviewed prototype source and live preview at 375px and 1280px. No horizontal overflow on initial layouts. Mobile tokenizer selection scrolled the selected row out of view. Only HANDOFF.md changed. | Clarify browser simulation and illustrative results, add verified project evidence and improve mobile selection. |
| 2026-12-19 | Antigravity | Reviewed `prototype/` architecture, typography, contrast, hierarchy, and interactions. Authored `docs/design-spec.md` (3 directions, WCAG-verified Obsidian Telemetry tokens, mobile inspector rail fix, micro-instrument upgrades) and created 6 SVG assets in `design/assets/`. No implementation files modified. | User to review design spec & visual board to confirm direction, stack, and public email before Codex implements. |
| 2026-12-19 | Antigravity | Confirmed public email `indianotaku002@gmail.com` in `prototype/index.html`, added `.github/workflows/pages.yml` to publish `prototype/`, created public repo `pk002-hunter/pk002-hunter.github.io`, and deployed live to `https://pk002-hunter.github.io/` (HTTP 200 verified on HTML + all JS/CSS assets; automated Chrome DevTools QA blocked because `DevToolsActivePort` is not enabled). | User to open `https://pk002-hunter.github.io/` for resume/Capgemini submission; then decide on Obsidian Telemetry visual upgrade & final stack. |
