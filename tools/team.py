"""Local portfolio coordination. Codex reviews changes and runs QA between steps."""
import argparse
from pathlib import Path
import subprocess


ROOT = Path(__file__).resolve().parents[1]
CODE = ROOT.with_name("portfolio-codex")
DESIGN = ROOT.with_name("portfolio-antigravity")
BRANCHES = {ROOT: "feat/codex-telemetry-prototype", CODE: "codex/implementation",
            DESIGN: "antigravity/design-qa"}


def git(folder, *args):
    return subprocess.check_output(["git", *args], cwd=folder, text=True,
                                   encoding="utf-8").strip()


def check(condition, message):
    if not condition:
        raise SystemExit(message)


def inspect():
    heads = {}
    for folder, branch in BRANCHES.items():
        check(folder.is_dir(), f"Missing {folder}")
        check(Path(git(folder, "rev-parse", "--show-toplevel")).resolve() == folder,
              f"Unexpected repository in {folder}")
        common = git(folder, "rev-parse", "--path-format=absolute", "--git-common-dir")
        check(Path(common).resolve() == ROOT / ".git", f"Unrelated worktree {folder}")
        check(git(folder, "branch", "--show-current") == branch, f"Wrong branch in {folder}")
        for marker in ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply", "sequencer"):
            path = git(folder, "rev-parse", "--git-path", marker)
            check(not (folder / path).exists(), f"Finish {marker} in {folder}")
        check(not git(folder, "status", "--porcelain", "-uall"), f"Review pending edits in {folder}")
        heads[folder] = git(folder, "rev-parse", "HEAD")
        print(branch, heads[folder], flush=True)
    return heads


def ancestor(old, new):
    git(ROOT, "merge-base", "--is-ancestor", old, new)


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("step", choices=["start", "assign", "merge", "sync"])
    parser.add_argument("task", nargs="?")
    args = parser.parse_args()
    heads = inspect()
    base = heads[ROOT]
    if args.step == "start":
        check(len(set(heads.values())) == 1, "Review outstanding commits before starting.")
    elif args.step == "assign":
        check(args.task and args.task.strip(), "Supply a scoped assignment.")
        prompt = (
            "You are Antigravity in the portfolio design worktree. Read AGENTS.md and "
            "HANDOFF.md here. Follow profile-facts rules. Work only in this folder. "
            "No delegation, Git writes, publishing, installs or edits to agent instructions. "
            "Codex will review and commit. Report files, checks and blockers. Task: "
            + args.task
        )
        subprocess.run(["agy", "--sandbox", "--mode", "accept-edits",
                        "--print-timeout", "20m", "--print", prompt], cwd=DESIGN, check=True)
        print(git(DESIGN, "status", "--short", "-uall"))
    elif args.step == "merge":
        # Preflight both tips before moving either branch. Leave conflicts for Codex.
        for folder in (CODE, DESIGN):
            ancestor(base, heads[folder])
            git(ROOT, "diff", "--check", base, heads[folder])
        for folder in (CODE, DESIGN):
            if heads[folder] != base:
                subprocess.run(["git", "merge", "--ff", "--no-edit", heads[folder]],
                               cwd=ROOT, check=True)
    else:
        for folder in (CODE, DESIGN):
            ancestor(heads[folder], base)
        for folder in (CODE, DESIGN):
            subprocess.run(["git", "merge", "--ff-only", base], cwd=folder, check=True)
        check(set(inspect().values()) == {base}, "Check final branch tips.")


if __name__ == "__main__":
    run()
