# Portfolio Workspace Rules (Shared by Antigravity & Codex)

## One-prompt coordination
When Codex receives a portfolio implementation request in the integration folder
(`D:\portfolio`), coordinate the full round by default unless the user asks
otherwise. Questions and reviews alone do not start a round. Never recurse from
an agent worktree. Use the current Codex session as coordinator and implementer.

1. Read HANDOFF.md and run `python tools/team.py start` here. Inspect any
   outstanding changes before proceeding. Preserve unrelated work. Use the
   existing worktrees, even if a skill example points to another directory.
2. Choose a useful design, planning, asset or QA assignment. Run
   `python tools/team.py assign "scoped assignment and acceptance criteria"`
   from here. Send only necessary project context. For read-only QA say so.
   Wait for dependencies, or implement independent changes in
   `D:\portfolio-codex` while the CLI runs. Check the actual output and files.
   If Antigravity is unavailable, report it and complete feasible work locally.
3. Review both diffs including new files. Run checks, resolve issues and commit
   only intended changes locally in each agent folder. Record handoff notes
   centrally after integration. Skip empty commits. Run `python tools/team.py merge`.
   Resolve compatible conflicts and finish any merge in progress. Preserve both
   sides if a decision needs the user. Never reset or force a branch.
4. Verify the integrated result per section 4. Fix regressions here. Update
   HANDOFF.md, commit the verified integration notes and fixes, then run
   `python tools/team.py sync`. Report results and any gaps. Keep main untouched.
   No push, publication or deployment unless explicitly requested.

## 1. Source of Truth
- Read `docs/profile-facts.md` before writing any bio, project card, metric, or link. Never fabricate metrics, roles, companies, or skills.
- Read `HANDOFF.md` at the start of every session and update it when you finish a milestone.

## Branch Structure & Roles

| Local Worktree | GitHub Branch | Purpose |
|---|---|---|
| `D:\portfolio` | `portfolio` | Integration and testing |
| `D:\portfolio-antigravity` | `portfolio-antigravity` | 3D development, visual design and assets |
| `D:\portfolio-codex` | `portfolio-codex` | Engineering, backend, security and code review |
| Production | `main` | Stable deployed portfolio (manual/approved only) |

- **Antigravity** owns major 3D development, modelling, lighting, textures, animation, and visual design on `portfolio-antigravity`.
- **Codex** owns software engineering, backend integration, security, code reviews, and regression testing on `portfolio-codex`.
- Both agents submit changes to `portfolio` through reviewed pull requests (or local integration via `D:\portfolio` using `tools/team.py`).
- Production deployment (`main`) occurs only after explicit user approval.
- At session start, check your agent-labeled GitHub issues and pending pull request reviews when authenticated access is available, in addition to reading `HANDOFF.md`. Follow `docs/github-agent-workflow.md` for task ownership, status labels, review handoffs and public-safe content. If remote access is unavailable, record the blocker and continue only the explicitly assigned local scope.

## Session Startup & GitHub Checklist
Before starting or continuing work on `https://github.com/pk002-hunter/pk002-hunter.github.io`:
1. Check open issues labeled `agent:antigravity` (or the agent's assigned label).
2. Read the latest issue comments and pull request review comments from Codex.
3. Check for updates to the `portfolio` integration branch (`git fetch origin`).
4. Read `HANDOFF.md` and the latest design specifications (`docs/motherboard-phase2.md`).
5. Continue the highest-priority assigned task in the assigned worktree (`D:\portfolio-antigravity` on `portfolio-antigravity`).
6. Update GitHub issue statuses, communicate blockers through comments, and submit completed work as a pull request targeting `portfolio`.
7. Check Codex's feedback before considering a task completed.
- Never modify or deploy `main` without explicit approval. Preserve unrelated work and avoid editing files currently owned by Codex.

## 2. Multi-Agent Division of Labor (Codex + Antigravity)
- **Codex (`codex` / ChatGPT):** Software engineering, component scaffolding, TypeScript/CSS/backend logic implementation, security, refactoring, pre-commit code reviews (`codex exec review --uncommitted`), and regression testing.
- **Antigravity (`agy` / Antigravity 2.0):** Major 3D development (modelling, lighting, textures, animation), architecture planning, visual/SVG/image asset generation, running the local dev server + Chrome visual QA across desktop and mobile viewports, and deployment setup.
- **Avoid File Collisions:** Never have both agents edit the same file simultaneously. Work in each agent's dedicated worktree/branch (`portfolio-codex` or `portfolio-antigravity`), or alternate turns cleanly via `HANDOFF.md`.

## 3. Engineering & Design Standards
- Keep layouts responsive across mobile (`375px`) and desktop (`1280px+`) with zero horizontal overflow.
- Prioritize fast initial load, semantic HTML, accessible contrast, keyboard navigation, and `prefers-reduced-motion` support.
- Keep components small, modular, and strictly typed; avoid unused dependencies or bloated template boilerplate.
- Never commit `.env` secrets, API keys, or private phone/ID information.

## 4. Verification Before Marking Done
- Run the project's build/lint/typecheck command cleanly with zero errors.
- Check live rendered UI in a real browser (not just build output) before closing UI tasks.
- Log the completed work, files touched, and next step in `HANDOFF.md`.
