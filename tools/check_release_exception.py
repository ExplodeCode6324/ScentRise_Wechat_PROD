"""Validate the full pip-audit report for the one-time #10 release decision."""

import json
import os
import sys
from datetime import UTC, datetime
from pathlib import Path

EXPIRES = datetime(2027, 1, 5, tzinfo=UTC)
SCOPE = {
    "GITHUB_REPOSITORY": "ExplodeCode6324/ScentRise_Wechat_PROD",
    "GITHUB_EVENT_NAME": "pull_request",
    "GITHUB_REF": "refs/pull/21/merge",
    "GITHUB_BASE_REF": "master",
    "GITHUB_HEAD_REF": "codex/issue-17-unified-20261229",
}


def check_exception(report, requirements, env, now):
    if now >= EXPIRES or any(env.get(k) != v for k, v in SCOPE.items()):
        return False
    packages = {}
    findings = []
    for item in report["dependencies"]:
        name, version = item["name"].lower(), item["version"]
        if (
            not version
            or name in packages
            or "skip_reason" in item
            or not isinstance(item["vulns"], list)
        ):
            return False
        packages[name] = version
        for finding in item["vulns"]:
            findings.append(
                (name, version, finding["id"], finding["aliases"], finding["fix_versions"])
            )
    for line in requirements.splitlines():
        if line.strip() and not line.startswith("#"):
            name, version = line.strip().split("==")
            if packages.get(name.lower()) != version:
                return False
    return findings == [("pillow", "13.0.0", "CVE-2026-137940", ["GHSA-rr9w-vmjp-9cg9"], [])]


if __name__ == "__main__":
    if not check_exception(
        json.loads(Path("dependency-audit.json").read_text(encoding="utf-8")),
        Path("requirements.txt").read_text(encoding="utf-8"),
        os.environ,
        datetime.now(UTC),
    ):
        sys.exit("Dependency audit failed outside the approved PR #21 exception.")
    print(
        "::warning::Issue #10: accepting GHSA-rr9w-vmjp-9cg9 in Pillow 13.0.0 only for PR #21 "
        "before 2027-01-05 UTC. See the unmodified dependency-audit.json artifact."
    )
