# Piyush Karnatak — Live Portfolio Workspace

This workspace is configured for a dual-agent **Codex + Antigravity** workflow.

## Workspace Layout
- `docs/motherboard-phase2.md` — Cinematic 3D hero design brief, owned by Antigravity.
- `docs/github-agent-workflow.md` — Task ownership, GitHub issues, PR reviews and coordination rules.
- `tools/github_coordination.py` — Dry-run-first bootstrap for task labels and the two Phase 2 issues.
- `AGENTS.md` — Shared engineering rules and design guardrails read automatically by both Codex and Antigravity.
- `HANDOFF.md` — Live task state and turn-by-turn handoff log so agents don't step on each other.
- `docs/profile-facts.md` — Verified bio, education, skills, and project metrics (anti-hallucination source of truth).
- `.agents/skills/codex-handoff/SKILL.md` — Antigravity workspace skill for delegating tasks and reviews to `codex exec`.
- `tools/team.py` — Local coordination helper validating the `portfolio`, `portfolio-codex`, and `portfolio-antigravity` worktrees.

## Branch Structure & Coordination
| Local Worktree | GitHub Branch | Purpose |
|---|---|---|
| `D:\portfolio` | `portfolio` | Integration and testing |
| `D:\portfolio-antigravity` | `portfolio-antigravity` | 3D development, visual design and assets |
| `D:\portfolio-codex` | `portfolio-codex` | Engineering, backend, security and code review |
| Production | `main` | Stable deployed portfolio (explicit approval only) |

- Both agents submit reviewed pull requests into `portfolio` (`origin/portfolio`).
- GitHub Pages (`.github/workflows/pages.yml`) triggers production deployment only on pushes to `main` (or manual `workflow_dispatch`).

## Quick Commands

### Run the project inspector locally

From the repository root with Node 24, run `node backend/server.mjs` and open
[Projects](http://127.0.0.1:4173/#projects). Set `PORT` to change the port.
Run `node --test tokenizer.test.mjs backend/server.test.mjs` for regression tests.

To enable neural inference, run `python backend/import_champion.py PATH_TO_SNAPSHOT`
before starting Node. Use a closed, checkpointed ALife SQLite snapshot with
`champion_brains(generation, weights_blob)`. The importer reads the latest
88 little-endian float32 weights into an ignored local file. Restart after importing.
Without the file, the ALife panel shows the browser checkpoint simulation.
The hero canvas always runs independently.

The server accepts JSON POSTs at `/api/{swarm,tokens,thermal,rent,agent,graph}`.
The swarm evaluates a 7–8–4 tanh network. The tokenizer trains on the portfolio
corpus at startup. Text goes to the local process and is not saved.
The other demos use a linear forecast on synthetic readings, two-feature Shapley
values on synthetic rent data, rule-based public source lookup, and Adamic–Adar
ranking on a sample graph. They do not connect to a phone, hosted LLM, or original
rent and graph model services.

GitHub Pages serves the static browser demos. Server mode requires running the Node
app, which binds to loopback for local use.

### Work in Antigravity (2.0 App or CLI)
- Open `D:\portfolio` as a Project in Antigravity, or run:
  ```powershell
  agy --add-dir D:\portfolio
  ```
- Ask Antigravity directly: *"Have Codex scaffold the Projects section"* or *"Run a Codex review on my uncommitted changes"*.

### Work in Codex (CLI or Desktop App)
- Open `D:\portfolio` in the Codex desktop app, or run:
  ```powershell
  codex -C D:\portfolio
  ```
- Ask Antigravity non-interactively from Codex:
  ```powershell
  agy --add-dir D:\portfolio -p "Check responsiveness and accessibility of the Hero section"
  ```

### Run Pre-Commit Cross-Review
```powershell
cd D:\portfolio
codex exec review --uncommitted
```
