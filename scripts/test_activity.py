"""Checks for the public directory, ledger and generated activity export."""
import unittest
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

import build_activity as activity


class ActivityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = activity.build()
        cls.people = cls.data["stakeholders"]
        cls.payment = next(e for e in cls.data["events"] if e["status"] == "paid" and e["amount"])

    def test_full_roster(self):
        for name in ("research/early-team", "governance/board-and-trust", "founders/cofounders",
                     "governance/executives", "employees/selected-2024-hires", "employees/equity-at-ipo"):
            for person in activity.rows(name, activity.DATA):
                self.assertEqual(self.people[person["person_id"]]["kind"], "person")
        names = {name for p in self.people.values() for name in (p["name"], *p["aliases"])}
        for row in activity.rows("investors/index", activity.DATA):
            self.assertIn(row["name"], names)

    def test_roles_and_boundaries(self):
        self.assertEqual(sum("Co-founder" in p["roles"] for p in self.people.values()), 8)
        self.assertIn("Contractor", self.people["jeffrey-ladish"]["roles"])
        self.assertIn("Directory only · unverified", self.people["jia-yuan-loke"]["roles"])
        self.assertIn("Visiting researcher", self.people["roger-grosse"]["roles"])
        self.assertNotIn("grant_units", str(self.people))
        self.assertNotIn("private_note", str(self.data))

    def test_public_source_coverage(self):
        jurisdictions = {r["code"] for r in activity.rows("jurisdictions")}
        self.assertLessEqual({r["country"] for r in self.data["events"]}, jurisdictions)
        self.assertEqual({e["category"] for e in self.data["events"]}, set(activity.CATEGORIES))
        self.assertTrue(any(e["also_nonprofit"] for e in self.data["events"]))
        for item in self.data["events"]:
            self.assertTrue(all(s in self.data["sources"] for s in item["source_ids"]))

    def test_one_hop_associations(self):
        links = {(l["from_id"], l["to_id"]): l["show_activity"] for l in self.data["relationships"]}
        self.assertTrue(links["eric-schmidt", "hillspire"])
        self.assertTrue(links["dustin-moskovitz", "good-ventures"])
        self.assertFalse(links["dustin-moskovitz", "cari-tuna"])
        self.assertFalse(links["omidyar-network-fund", "omidyar-network-fund-inc"])
        self.assertEqual(sum(e["recipient"] == "Ricursive Intelligence" for e in self.data["events"]), 1)

    def validate(self, *changes):
        rows = []
        for edit in changes:
            row = deepcopy(self.payment)
            row.update(source_ids="|".join(row["source_ids"]), also_nonprofit="false")
            rows.append(dict(row, **edit))
        activity.validate_ledger(rows, self.people, self.data["sources"])

    def test_cutoff_precision_and_non_cash(self):
        for when in ("2024", "2024-02", "2024-02-29", "2024-01-01"):
            self.validate(dict(date=when))
        self.validate(dict(status="disclosed", amount="", currency=""))
        self.validate(dict(status="formed", category="business-formations", amount="", currency=""))
        self.validate(dict(status="refund"))
        for when in ("2023", "2023-12-31", "2024-02-30", "2024-1", "2099-01-01"):
            with self.assertRaises(ValueError):
                self.validate(dict(date=when))

    def test_reject_invalid_claims(self):
        for edit in (dict(currency=""), dict(currency="XYZ"), dict(amount="0"),
                     dict(amount="-1"), dict(country="XX"), dict(status="pending"),
                     dict(source_ids=""), dict(source_ids="no-such-citation"), dict(actor_id="unknown"),
                     dict(category="business-formations"), dict(category="politics", also_nonprofit="true")):
            with self.subTest(edit=edit), self.assertRaises(ValueError):
                self.validate(edit)

    def test_duplicates_and_amendments(self):
        with self.assertRaises(ValueError):
            self.validate({}, dict(id="dupe"))
        with self.assertRaises(ValueError):
            self.validate(dict(record_id="abc"), dict(id="revision", record_id="abc", amount="7"))
        self.validate(dict(record_id="payment-1"), dict(id="other", record_id="payment-2"))

    def test_reject_private_columns(self):
        with TemporaryDirectory() as d:
            path = Path(d)
            (path/"sources.csv").write_text("id,publisher,title,date,url,private_note\n")
            with self.assertRaises(ValueError):
                activity.rows("sources", path)


if __name__ == "__main__":
    unittest.main()
