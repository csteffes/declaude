"""Run with python3 -B -m unittest discover -s scripts from the repository root."""

import json
import unittest

import estimate_equity as eq


MODEL = json.loads((eq.DIR / "model.json").read_text(encoding="utf-8"))
CASES = MODEL["cases"]


class EquityScreenTests(unittest.TestCase):
    def test_cliff_and_cap(self):
        for cutoff, expected in [("2024-06", 0), ("2024-07", 12), ("2026-11", 40),
                                 ("2027-07", 48), ("2028-01", 48)]:
            self.assertEqual(eq.months_vested("2023-07", cutoff, MODEL), expected)
        with self.assertRaises(ValueError):
            eq.months_vested("2023-07", "2023-06", MODEL)

    def test_grant_curve(self):
        self.assertEqual(eq.grant_size("2021-03", "technical", MODEL), 6_000_000)
        self.assertEqual(eq.grant_size("2022-07", "operations", MODEL), 1_125_000)
        self.assertEqual(eq.grant_size("2023-06", "technical", MODEL), 1_589_000)
        self.assertEqual(eq.grant_size("2024-09", "technical", MODEL), 590_000)

    def test_strict_threshold(self):
        self.assertLessEqual(1_212_415 * 8248, 100_000_000 * 100)
        self.assertGreater(1_212_416 * 8248, 100_000_000 * 100)
        self.assertFalse(eq.passes(1_212_415, 48, CASES["kept_all"], 1_212_416, 48))
        self.assertTrue(eq.passes(1_212_416, 48, CASES["kept_all"], 1_212_416, 48))

    def test_retention_changes_midyear_result(self):
        self.assertFalse(eq.passes(1_500_000, 40, CASES["base"], 1_212_416, 48))
        self.assertTrue(eq.passes(1_500_000, 40, CASES["kept_all"], 1_212_416, 48))

    def test_break_even_and_missing_data(self):
        for row in eq.records("estimates/screen.csv", "person_id").values():
            flags = [row[key + "_over_100m"] for key in eq.CASES]
            if row["tier"] == "unrated":
                self.assertFalse(any(flags))
                self.assertFalse(row["role_grant_units"])
                continue
            self.assertTrue(all(f in ("yes", "no") for f in flags))
            months = int(row["vested_months"])
            if not months:
                self.assertEqual(set(flags), {"no"})
                self.assertFalse(row["min_grant_at_90pct"])
                continue
            minimum = 1_223_991 if row["model_start"].startswith("2024") else 1_212_416
            first = int(row["min_grant_at_90pct"])
            self.assertTrue(eq.passes(first, months, CASES["base"], minimum, 48))
            self.assertFalse(eq.passes(first - 1, months, CASES["base"], minimum, 48))
            self.assertEqual(int(row["role_grant_units"]) >= first, row["base_over_100m"] == "yes")

    def test_departures_and_proxies(self):
        roles = eq.records("estimates/roles.csv", "person_id")
        screen = eq.records("estimates/screen.csv", "person_id")
        self.assertEqual(roles.keys(), screen.keys())
        for key, role in roles.items():
            outcome = screen[key]
            if role["end_month"]:
                self.assertEqual(role["end_month"], outcome["base_cutoff"])
                self.assertEqual(outcome["lower_over_100m"], "no")
            if role["proxy_start"] or role["end_month"] or role["status"] == "disputed":
                self.assertNotIn(outcome["tier"], ("stronger", "base"))

    def test_separate_from_website(self):
        website = (eq.DATA.parents[1] / "exports/anthropic.json").read_text(encoding="utf-8")
        data = json.loads(website)
        # A separate public executive appointment can overlap a research name.
        officers = {r["person_id"] for r in data["governance"]["executives"]}
        for key in eq.records("estimates/roles.csv", "person_id"):
            if key not in officers:
                self.assertNotIn(f'"{key}"', website)
        self.assertNotIn("min_grant_at_90pct", website)
        self.assertNotIn("proxy_start", website)
        self.assertNotIn("role_grant_units", website)
        self.assertNotIn("base_over_100m", website)
