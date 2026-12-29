import unittest
from datetime import timedelta

from tools.check_release_exception import EXPIRES, SCOPE, check_exception


class ReleaseExceptionTests(unittest.TestCase):
    def setUp(self):
        self.finding = {
            "id": "CVE-2026-137940",
            "aliases": ["GHSA-rr9w-vmjp-9cg9"],
            "fix_versions": [],
        }
        self.pillow = {"name": "pillow", "version": "13.0.0", "vulns": [self.finding]}
        self.other = {"name": "flask", "version": "3.1.3", "vulns": []}
        self.report = {"dependencies": [self.pillow, self.other]}
        self.pins = "Pillow==13.0.0\nFlask==3.1.3"
        self.env = SCOPE.copy()
        self.now = EXPIRES - timedelta(seconds=1)

    def allowed(self):
        return check_exception(self.report, self.pins, self.env, self.now)

    def test_exact_finding_only(self):
        self.assertTrue(self.allowed())
        self.finding["id"] = "different"
        self.assertFalse(self.allowed())

    def test_expires_at_cutoff(self):
        self.now = EXPIRES
        self.assertFalse(self.allowed())

    def test_every_scope_field_required(self):
        for key in SCOPE:
            with self.subTest(key=key):
                self.env = {**SCOPE, key: "different"}
                self.assertFalse(self.allowed())

    def test_rejects_fix_available(self):
        self.finding["fix_versions"] = ["next"]
        self.assertFalse(self.allowed())

    def test_rejects_changed_pin(self):
        self.pillow["version"] = "13.0.1"
        self.pins = self.pins.replace("13.0.0", "13.0.1")
        self.assertFalse(self.allowed())

    def test_rejects_additional_finding(self):
        self.other["vulns"].append(self.finding)
        self.assertFalse(self.allowed())

    def test_rejects_skipped_or_missing_package(self):
        self.other["skip_reason"] = "skipped"
        self.assertFalse(self.allowed())
        self.report["dependencies"].pop()
        self.assertFalse(self.allowed())
