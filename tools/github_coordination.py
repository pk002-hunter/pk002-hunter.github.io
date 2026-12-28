"""Explicit, idempotent bootstrap of public-safe portfolio coordination metadata.

Dry-run by default. --apply requires an authenticated GitHub CLI. Never pushes,
merges, deploys, grants scopes, changes repo settings, or creates credentials.
"""

import argparse
import json
from pathlib import Path
import subprocess


ROOT = Path(__file__).resolve().parents[1]
REPO = "pk002-hunter/pk002-hunter.github.io"
LABELS = (
    ("agent:antigravity", "4285F4", "Antigravity visual and 3D work"),
    ("agent:codex", "10B981", "Codex engineering and independent review"),
    ("priority:high", "D73A4A", "High-priority milestone or blocker"),
    ("status:todo", "BFDADC", "Ready or waiting for dependencies"),
    ("status:in-progress", "FBCA04", "Work is in progress"),
    ("status:needs-review", "5319E7", "Awaiting independent review"),
    ("status:review-approved", "0E8A16", "Verified and ready for integration"),
    ("status:blocked", "B60205", "Blocked by access, dependency, or a decision"),
    ("type:design", "BFD4F2", "Visual presentation and design"),
    ("type:engineering", "C2E0C6", "Engineering, performance, and security"),
    ("type:qa", "D4C5F9", "Regression tests and review"),
)
AGY_TITLE = "Phase 2: cinematic full-screen 3D motherboard hero"
CODEX_TITLE = "Review Phase 2 motherboard: performance, accessibility and regression QA"
AGY_LABELS = ("agent:antigravity", "priority:high", "status:todo", "type:design")
CODEX_LABELS = ("agent:codex", "priority:high", "status:todo", "type:qa")


def gh(*args: str) -> str:
    return subprocess.check_output(["gh", *args], cwd=ROOT, text=True, encoding="utf-8").strip()


def get_json(*args: str):
    return json.loads(gh(*args))


def issue_body(review_dependency: str) -> str:
    return (
        "## Ownership and dependency\n"
        "Codex, on `portfolio-codex`. Wait for the Phase 2 visual PR targeting `portfolio`: "
        f"{review_dependency}. Do not edit Antigravity's renderer/model files while that work is active.\n\n"
        "## Acceptance criteria\n"
        "- Review the actual WebGL/HTML/CSS diff, shader/render lifecycle, draw calls, GPU allocation, resize, "
        "paused rendering when hidden or off-screen, and browser compatibility.\n"
        "- Verify meaningful keyboard/touch controls, labels, focus, reduced motion, X-ray/thermal view labeling, "
        "section links and non-WebGL fallback.\n"
        "- Verify 375px and 1280px+ layouts, both static and backend modes, no horizontal overflow or console errors, "
        "six existing project demos and factual claims.\n"
        "- Run `node --test backend/server.test.mjs tokenizer.test.mjs`, JS syntax checks, and `git diff --check`; "
        "record actual browser results or blockers.\n"
        "- Leave actionable review findings and request changes if needed. Re-review fixes before approving. "
        "Update HANDOFF.md with files, checks and gaps.\n\n"
        "No merge or push to `main`, deployment, or public sharing of secrets/private data."
    )


def ensure_issue(existing: dict, title: str, body: str, labels: tuple[str, ...]) -> str:
    if title in existing:
        item = existing[title]
        print(f"Existing issue (unchanged, {item['state']}): {item['url']}")
        return item["url"]
    args = ["issue", "create", "-R", REPO, "--title", title, "--body", body]
    for label in labels:
        args.extend(["--label", label])
    url = gh(*args)
    print(f"Created issue: {url}")
    return url


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Create missing labels and issues on GitHub")
    args = parser.parse_args()
    # Read and validate the brief before any external mutations.
    brief = (ROOT / "docs" / "motherboard-phase2.md").read_text(encoding="utf-8")
    if not brief.strip() or len(brief) > 65_000:
        raise SystemExit("Missing or oversized Phase 2 brief")
    if not args.apply:
        print(f"DRY RUN — {REPO}; no network calls or changes")
        for name, color, description in LABELS:
            print(f"Label: {name} (#{color}) — {description}")
        print(f"Issue: {AGY_TITLE} | {', '.join(AGY_LABELS)}")
        print(f"Issue: {CODEX_TITLE} | {', '.join(CODEX_LABELS)}")
        print("Apply only with an authenticated GitHub CLI: python tools/github_coordination.py --apply")
        return
    # Verify the explicit target and read existing state first. Authentication or
    # connectivity errors exit before any remote changes.
    repo = get_json("repo", "view", REPO, "--json", "nameWithOwner,visibility")
    if repo["nameWithOwner"].lower() != REPO.lower():
        raise SystemExit("Unexpected repository target")
    print(f"Repository: {repo['nameWithOwner']} ({repo['visibility']})")
    current = {row["name"] for row in get_json("label", "list", "-R", REPO, "--limit", "1000", "--json", "name")}
    issues = get_json("issue", "list", "-R", REPO, "--state", "all", "--limit", "1000", "--json", "title,url,state")
    existing = {row["title"]: row for row in issues}
    for name, color, description in LABELS:
        if name in current:
            print(f"Existing label (unchanged): {name}")
            continue
        gh("label", "create", name, "-R", REPO, "--color", color, "--description", description)
        print(f"Created label: {name}")
    design_issue = ensure_issue(existing, AGY_TITLE, brief, AGY_LABELS)
    ensure_issue(existing, CODEX_TITLE, issue_body(design_issue), CODEX_LABELS)
    print("Bootstrap complete. Verify issues and add to the Portfolio Development project board.")


if __name__ == "__main__":
    main()
