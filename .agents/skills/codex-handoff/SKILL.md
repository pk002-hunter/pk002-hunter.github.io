---
name: codex-handoff
description: >-
  Use when delegating implementation, refactoring, or code review tasks in D:\portfolio
  to the local OpenAI Codex CLI (`codex exec`) and syncing results via HANDOFF.md.
---

# Codex CLI Handoff Workflow

Use this skill when the user wants Antigravity and Codex to collaborate on `D:\portfolio`.

## Prerequisites
- Ensure `git status` is clean or changes are intentional before delegating edits so Codex's diff stays easy to inspect.
- Check [HANDOFF.md](../../../HANDOFF.md) and [docs/profile-facts.md](../../../docs/profile-facts.md) so the prompt includes exact context and constraints.

## 1. Delegate Implementation to Codex
Run Codex non-interactively inside `D:\portfolio` using `workspace-write` sandboxing and capture its final summary:

```powershell
codex exec -C "D:\portfolio" -s workspace-write -o "D:\portfolio\.codex-last-message.txt" "<clear, scoped task with acceptance criteria>"
```

- For isolated parallel work without touching the active working tree, add `--worktree`.
- After `codex exec` finishes, inspect `git status`, `git diff`, and `.codex-last-message.txt`.
- Delete `.codex-last-message.txt` (or keep it gitignored) and update `HANDOFF.md`.

## 2. Run a Codex Code Review
Before committing or deploying Antigravity's changes, ask Codex to review uncommitted changes from inside `D:\portfolio`:

```powershell
Set-Location "D:\portfolio"
codex exec review --uncommitted
```

To review against a base branch instead:

```powershell
Set-Location "D:\portfolio"
codex exec review --base main
```

## 3. Verification
1. Verify build/typecheck passes after any Codex or Antigravity edits.
2. Inspect rendered UI in Chrome before marking visual tasks done.
3. Update `HANDOFF.md` with what was verified and what remains.
