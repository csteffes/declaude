"""Regression checks for the historical transaction and governance tables."""

from copy import deepcopy
import csv
from io import StringIO
import unittest

import build


class StakeholderTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dataset = build.build()
        cls.investors = cls.dataset["investors"]
        cls.cutoff = cls.dataset["metadata"]["early_investor_cutoff"]

    def check_sales(self, data):
        build.validate_sales(data["ftx_sales"], data["ftx_buyers"], data["underlying_funds"],
                             self.cutoff, {r["investor_id"] for r in data["participation"]})

    def test_ftx_schedule_totals_and_rounding(self):
        sales = self.investors["ftx_sales"]
        buyers = self.investors["ftx_buyers"]
        self.assertEqual(sum(x["amount_usd"] for x in sales), 1_336_377_627)
        self.assertEqual(len({x["buyer_id"] for x in buyers}), 38)
        for sale, count, rounding in zip(sales, [24, 21], [2, 1]):
            rows = [r for r in buyers if r["tranche"] == sale["tranche"]]
            self.assertEqual(len(rows), count)
            self.assertEqual(sum(r["amount_usd"] for r in rows) - sale["amount_usd"], rounding)

    def test_reject_wrong_price_or_allocation(self):
        for table, field in [("ftx_sales", "unit_price_usd_x10000"), ("ftx_buyers", "shares"),
                             ("ftx_buyers", "amount_usd"), ("underlying_funds", "shares")]:
            with self.subTest(table=table, field=field):
                data = deepcopy(self.investors)
                data[table][0][field] += 1
                with self.assertRaises(ValueError):
                    self.check_sales(data)

    def test_fund_disaggregation(self):
        funds = self.investors["underlying_funds"]
        self.assertEqual(sum(f["shares"] is None for f in funds), 9)
        self.assertEqual(sum(f["shares"] or 0 for f in funds), 1_499_775)
        series_d = self.investors["fidelity_series_d"]
        self.assertEqual(len(series_d), 12)
        self.assertEqual(sum(f["shares"] for f in series_d), 1_787_145)
        self.assertEqual({f["acquired"] for f in series_d}, {"2024-05-31"})

    def test_note_principal_through_cutoff(self):
        self.assertEqual(self.cutoff, "2024-12-31")
        notes = self.investors["note_issuances"]
        for company, total in [("amazon", 5_300_000_000), ("google", 2_550_000_000)]:
            self.assertEqual(sum(r["principal_usd"] for r in notes if r["investor_id"] == company),
                             total)
        self.assertTrue(all(r["period"][:4] <= "2024" for r in notes))

    def test_series_d_purchasers_and_conversions(self):
        rows = self.investors["series_d_issuances"]
        self.assertEqual(sum(r["new_capital_usd"] for r in rows), 1_199_540_154)
        self.assertEqual(sum(r["converted_principal_usd"] or 0 for r in rows), 121_000_000)
        self.assertEqual([r["reported_purchasers"] for r in rows if r["event_id"] == "d"], [54])

    def test_named_purchasers_are_not_extra_financings(self):
        participations = self.investors["participation"]
        self.assertFalse(any((r["event_id"] or "").startswith("ftx") for r in participations))
        amounts = {r["event_id"]: r["headline_usd"] for r in self.investors["financings"]}
        self.assertEqual(amounts["d"], 1_199_540_154)
        self.assertIsNone(amounts["d-safe"])
        access = list(csv.DictReader(StringIO(build.investor_index(self.dataset))))
        self.assertTrue(all(set(r["source_ids"].split("|")) <= self.dataset["sources"].keys()
                            for r in access))
        hof = [r for r in access if r["lookup_id"] == "hof-capital"]
        self.assertEqual([x["events"] for x in hof], ["c|d"])
        repeated = [r for r in access if r["table"] == "secondary/ftx-buyers.csv"
                    and r["events"] == "ftx-1|ftx-2"]
        self.assertEqual(len(repeated), 7)

    def test_distinguish_former_and_current_governance(self):
        people = self.dataset["governance"]["board_and_trust"]
        for body, year_end, ipo in [("board", 4, 6), ("ltbt", 3, 4)]:
            rows = [r for r in people if r["body"] == body]
            self.assertEqual(sum(r["at_2024_year_end"] for r in rows), year_end)
            self.assertEqual(sum(r["at_ipo"] for r in rows), ipo)
        founders = self.dataset["cofounders"]
        self.assertEqual(len(founders), 8)
        self.assertEqual(sum(r["founder_llc_at_ipo"] for r in founders), 7)
