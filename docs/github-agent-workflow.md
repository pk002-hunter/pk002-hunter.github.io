# GitHub coordination for the portfolio agents

Repository: `pk002-hunter/pk002-hunter.github.io` (public). No credentials, private datasets, machine identifiers, or non-public personal details belong in issues, PRs, logs or screenshots.

| Branch | Role |
|---|---|
| `portfolio-antigravity` | Visual/3D design and browser QA |
| `portfolio-codex` | Engineering, backend, security and independent regression review |
| `portfolio` | Reviewed integration |
| `main` | Production; explicit user approval only |

## Start of every session

1. Read `AGENTS.md` and `HANDOFF.md`; inspect local branch, status and outstanding changes before syncing. Preserve uncommitted work, stop for conflicts, and never force-push or reset another agent's changes.
2. Check GitHub issues with the appropriate agent label; check open PRs targeting `portfolio` and review comments that need a response. Claim a task using `status:in-progress`; if dependencies or access are missing, use `status:blocked` and explain.
3. Implement only the scoped issue in the assigned worktree. For overlapping files, state ownership and wait for the other agent's PR before editing. Questions/reviews are read-only; a new round is not automatically triggered.
4. Run applicable tests and real browser QA; report reproductions, actual results, known gaps and commit hash. Update `HANDOFF.md`, push only authorized development branch changes after inspecting public-safe content, and create a PR targeting `portfolio`, linked to the issue. Never target `main` for an ordinary work round.
5. Reviewer examines the actual diff, tests, screenshots, and factual claims. Comment with file/line, severity, reproduction and acceptance criterion. Use `status:needs-review` while pending or `status:review-approved` only after verification. The author works in their own branch, replies to review comments, pushes a fix, and requests re-review.
6. Integrate reviewed, compatible changes into `portfolio` using a PR or the existing local coordination workflow. Keep `main` untouched until Piyush explicitly approves release.

## Labels and statuses

- `agent:antigravity`, `agent:codex`: task ownership (not GitHub user accounts; both agents may use the same authenticated account).
- `priority:high`: important milestone/blocker.
- `status:todo`, `status:in-progress`, `status:needs-review`, `status:review-approved`, `status:blocked`: exactly one current state per active task. Close an issue only when its acceptance criteria are met.
- `type:design`, `type:engineering`, `type:qa`: task category.

Projects board: **Portfolio Development** with statuses **Todo**, **In Progress**, **In Review**, **Done**. Use GitHub Issues as the authoritative task list and PRs for changes. Board is optional if account permissions prevent creating it; do not claim that GitHub labels automatically start an agent. A user or authenticated coordinator still needs to launch each session.

## Bootstrap

`python tools/github_coordination.py` prints planned labels and tasks without accessing GitHub. Once the user-authorized, authenticated GitHub CLI has network access, run `python tools/github_coordination.py --apply` from a worktree containing these files. It only adds missing labels and creates missing public-safe issues; it does not push, merge, deploy, create credentials, or change repo settings. Do not rerun blindly when an issue creation has uncertain status; query the repo first. Existing exact-title issues are preserved.

For the account-level project board, use the authenticated GitHub UI/CLI to find or create the user-owned **Portfolio Development** project once, configure the four statuses, link the repository where supported and add the two created issues. Verify the project URL and item status. If GitHub requests a new authorization scope, stop and ask Piyush; do not enlarge permissions silently. Do not create duplicate projects.

## First two linked work items

1. **Phase 2: cinematic full-screen 3D motherboard hero** (Antigravity): follow `docs/motherboard-phase2.md`. Existing real WebGL model is functional; the task is refinement and full-screen composition, not a flat render. Submit a reviewable PR.
2. **Review Phase 2 motherboard: performance, accessibility and regression QA** (Codex): dependent on the Phase 2 PR. Review content, renderer lifecycle, allocation/draw-call pressure, keyboard/touch, reduced motion, fallback, static and API modes, and responsiveness; test with real browser where available. No simultaneous edits to AGY's 3D model files.

Example instruction to AGY: “Check open `agent:antigravity` issues, read the Phase 2 brief, claim the task, implement in `portfolio-antigravity`, run QA, and open a PR into `portfolio`. Reply to Codex's review comments.”

Example instruction to Codex: “Check open PRs into `portfolio` and `agent:codex` issues. Independently review the Phase 2 PR; leave actionable comments and verify fixes before integration.”
