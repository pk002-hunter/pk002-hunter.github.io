"""Offline checks for the coordination bootstrap; no live GitHub access."""

from contextlib import redirect_stdout
import io
from unittest import TestCase, main
from unittest.mock import patch

import github_coordination as coordination


class BootstrapTests(TestCase):
    def test_default_dry_run_never_calls_github(self):
        with patch("sys.argv", ["github_coordination.py"]), patch.object(coordination, "gh") as gh, redirect_stdout(io.StringIO()):
            coordination.main()
        gh.assert_not_called()

    def test_existing_issue_is_unchanged(self):
        existing = {coordination.AGY_TITLE: {"state": "OPEN", "url": "https://example.test/1"}}
        with patch.object(coordination, "gh") as gh, redirect_stdout(io.StringIO()):
            result = coordination.ensure_issue(existing, coordination.AGY_TITLE, "body", coordination.AGY_LABELS)
        self.assertEqual(result, "https://example.test/1")
        gh.assert_not_called()

    def test_second_apply_creates_nothing(self):
        labels = [{"name": row[0]} for row in coordination.LABELS]
        issues = [
            {"title": coordination.AGY_TITLE, "state": "OPEN", "url": "https://example.test/1"},
            {"title": coordination.CODEX_TITLE, "state": "OPEN", "url": "https://example.test/2"},
        ]
        with patch("sys.argv", ["github_coordination.py", "--apply"]), patch.object(coordination, "get_json", side_effect=[
            {"nameWithOwner": coordination.REPO, "visibility": "PUBLIC"}, labels, issues
        ]), patch.object(coordination, "gh") as gh, redirect_stdout(io.StringIO()):
            coordination.main()
        gh.assert_not_called()


if __name__ == "__main__":
    main()
