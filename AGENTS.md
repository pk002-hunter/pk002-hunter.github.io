# Portfolio Workspace Rules (Shared by Antigravity & Codex)

## 1. Source of Truth
- Read `docs/profile-facts.md` before writing any bio, project card, metric, or link. Never fabricate metrics, roles, companies, or skills.
- Read `HANDOFF.md` at the start of every session and update it when you finish a milestone.

## 2. Multi-Agent Division of Labor (Codex + Antigravity)
- **Codex (`codex` / ChatGPT):** Component scaffolding, TypeScript/CSS/logic implementation, refactoring, and pre-commit code reviews (`codex exec review --uncommitted`).
- **Antigravity (`agy` / Antigravity 2.0):** Architecture planning, visual/SVG/image asset generation, running the local dev server + Chrome visual QA across desktop and mobile viewports, and deployment setup.
- **Avoid File Collisions:** Never have both agents edit the same file simultaneously. Use clean feature branches or git worktrees (`codex --worktree`), or alternate turns cleanly via `HANDOFF.md`.

## 3. Engineering & Design Standards
- Keep layouts responsive across mobile (`375px`) and desktop (`1280px+`) with zero horizontal overflow.
- Prioritize fast initial load, semantic HTML, accessible contrast, keyboard navigation, and `prefers-reduced-motion` support.
- Keep components small, modular, and strictly typed; avoid unused dependencies or bloated template boilerplate.
- Never commit `.env` secrets, API keys, or private phone/ID information.

## 4. Verification Before Marking Done
- Run the project's build/lint/typecheck command cleanly with zero errors.
- Check live rendered UI in a real browser (not just build output) before closing UI tasks.
- Log the completed work, files touched, and next step in `HANDOFF.md`.
