# Piyush Karnatak — Live Portfolio Workspace

This workspace is configured for a dual-agent **Codex + Antigravity** workflow.

## Workspace Layout
- `AGENTS.md` — Shared engineering rules and design guardrails read automatically by both Codex and Antigravity.
- `HANDOFF.md` — Live task state and turn-by-turn handoff log so agents don't step on each other.
- `docs/profile-facts.md` — Verified bio, education, skills, and project metrics (anti-hallucination source of truth).
- `.agents/skills/codex-handoff/SKILL.md` — Antigravity workspace skill for delegating tasks and reviews to `codex exec`.

## Quick Commands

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
