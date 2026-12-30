"""Check the Anthropic CSVs and export the website dataset. Uses only Python's standard library."""

import argparse
import csv
from datetime import date
from io import StringIO
import json
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "anthropic"
EXPORT = ROOT / "exports" / "anthropic.json"
NUMERIC = {
    "reported_purchasers", "shares", "tranche", "row", "unit_price_usd_x10000", "prospectus_class_a_after",
    "people", "year", "documented_by_year", "class_a_before", "class_a_after",
    "shares_sold", "ipo_shares_sold", "strike_us_cents", "minimum_units_over_100m",
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def convert(field, value):
    if not value:
        return None
    if field.endswith(("_usd", "_shares")) or field in NUMERIC:
        require(value.isdecimal(), f"Expected an unsigned integer for {field}: {value}")
        return int(value)
    if field in {"founder_llc_at_ipo", "at_2024_year_end", "at_ipo", "in_ir_roster"}:
        return {"true": True, "false": False}[value]
    if field == "source_ids":
        return value.split("|")
    return value


def read_table(path, *keys):
    rows = []
    seen = set()
    with (DATA / (path + ".csv")).open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        require(len(set(reader.fieldnames)) == len(reader.fieldnames), f"{path}: duplicate header")
        for raw in reader:
            where = f"{path}:{reader.line_num}"
            require(None not in raw and None not in raw.values(), f"{where}: incorrect field count")
            row = {k: convert(k, v) for k, v in raw.items()}
            key = tuple(row[k] for k in keys)
            require(key[0] and key not in seen, f"{where}: duplicate or missing key {key}")
            seen.add(key)
            rows.append(row)
    require(rows, f"{path} is empty")
    return rows


def validate_offering(offer, sales, stakes):
    shares = offer["selling_stockholder_shares"]
    price = offer["price_usd"]
    require(shares + offer["issuer_shares"] == offer["total_ipo_shares"], "IPO total mismatch")
    require(sum(r["shares_sold"] for r in sales) == shares, "Unreconciled selling stockholder shares")
    sold = {r["person_id"]: r["shares_sold"] for r in sales}
    require(sold.keys() <= {r["person_id"] for r in stakes}, "Missing seller ownership record")
    for row in sales:
        n = row["shares_sold"]
        gross = price * n
        estimate = round(offer["selling_stockholder_proceeds_before_expenses_usd"] * n / shares)
        require(row["price_usd"] == price and row["gross_proceeds_usd"] == gross, row["name"])
        require(row["estimated_after_underwriting_usd"] == estimate, row["name"])
        require(gross > offer["threshold_usd"], f"Below or at threshold: {row['name']}")
    for row in stakes:
        before = row["record_or_trust_shares"] + row["option_shares"] + row["rsu_shares"]
        sale = sold.get(row["person_id"], 0)
        require(before == row["class_a_before"] and row["ipo_shares_sold"] == sale, row["name"])
        require(before - sale == row["class_a_after"], row["name"])
        require(row["class_a_after"] * price == row["gross_reference_value_usd"], row["name"])


def validate_sales(sales, allocations, funds, cutoff, investors):
    """Reconcile the original Series B unit basis, rounding dollars once per row."""
    tranches = {r["tranche"]: r for r in sales}
    require(set(tranches) == {1, 2}, "Missing FTX sale")
    require(sum(r["shares"] for r in sales) == 44_539_240, "Clifton Bay position mismatch")
    buyers = {}
    for number, sale in tranches.items():
        require(sale["schedule_date"] <= sale["order_date"] <= cutoff, "Invalid court dates")
        require(sale["seller_id"] == "clifton-bay", "Unknown FTX seller")
        price = sale["unit_price_usd_x10000"]
        require(price == 300045, "Incorrect 2024 sale price")
        rows = [r for r in allocations if r["tranche"] == number]
        require(sum(r["shares"] for r in rows) == sale["shares"], "Incorrect FTX allocation")
        for row in rows + [sale]:
            require(row["amount_usd"] == (row["shares"] * price + 5000) // 10000,
                    f"Price mismatch in FTX tranche {number}")
    for r in allocations:
        require(r["tranche"] in tranches, "Unknown FTX sale")
        require(buyers.setdefault(r["buyer_id"], r["name"]) == r["name"], "Buyer name mismatch")
        require(not r["related_investor_id"] or r["related_investor_id"] in investors,
                f"Unknown group for {r['name']}")
    parents = {(r["tranche"], r["buyer_id"]): r["shares"] for r in allocations}
    groups = {}
    for fund in funds:
        key = fund["tranche"], fund["buyer_id"]
        require(key in parents, "Orphaned underlying fund")
        groups.setdefault(key, []).append(fund["shares"])
    for key, quantities in groups.items():
        if any(x is not None for x in quantities):
            require(None not in quantities and sum(quantities) == parents[key], "Fund split mismatch")
    print(f"{len(allocations)} FTX allocations across {len(buyers)} buyer labels")


def validate_governance(history, directors):
    for row in history:
        start, end = row["start_month"] or "2023-09", row["end_month"]
        require(row["body"] in ("board", "ltbt") and (not end or start <= end), row["name"])
        for month, field in [("2024-12", "at_2024_year_end"), ("2026-11", "at_ipo")]:
            require(row[field] == (start <= month and (not end or end > month)), row["name"])
    board = {r["person_id"] for r in history if r["body"] == "board" and r["at_ipo"]}
    for r in directors:
        require(r["person_id"] in board, f"Director missing from board: {r['name']}")
        require(r["record_or_vehicle_shares"] + r["rsu_shares"] - r["ipo_shares_sold"] ==
                r["prospectus_class_a_after"], r["name"])


def investor_index(data):
    """One search entry per name and source table, without summing overlapping interests."""
    investors = data["investors"]
    out = {}
    for path, rows, key in (
        ("participation", investors["participation"], "investor_id"),
        ("related-parties", investors["related_parties"], "id"),
        ("indirect", investors["indirect"], "investor_id"),
        ("fidelity-series-d", investors["fidelity_series_d"], "investor_id"),
        ("secondary/ftx-buyers", investors["ftx_buyers"], "buyer_id"),
        ("secondary/underlying-funds", investors["underlying_funds"], "buyer_id"),
    ):
        for row in rows:
            ident = row[key]
            index_key = (row["name"], path, ident)
            info = out.setdefault(index_key, {
                "name": row["name"], "table": path + ".csv", "lookup_id": ident,
                "affiliation": row.get("affiliation") or row.get("related_investor_id") or "",
                "events": [], "source_ids": [],
            })
            if path == "related-parties":
                info["affiliation"] = row["investor_id"]
            event = row.get("event_id") or row.get("year") or row.get("security") or row.get("by_date")
            if "tranche" in row:
                event = f"ftx-{row['tranche']}"
            if event:
                info["events"].append(str(event))
            info["source_ids"].extend(row["source_ids"])
    stream = StringIO()
    writer = csv.DictWriter(stream, fieldnames=next(iter(out.values())).keys(), lineterminator="\n")
    writer.writeheader()
    for k in sorted(out, key=lambda key: key[0].casefold()):
        row = out[k]
        writer.writerow({k: "|".join(dict.fromkeys(v)) if isinstance(v, list) else v
                         for k, v in row.items()})
    return stream.getvalue()


def build():
    meta = json.loads((DATA / "metadata.json").read_text(encoding="utf-8"))
    offer = json.loads((DATA / "employees/offering.json").read_text(encoding="utf-8"))
    sources = {r["id"]: r for r in read_table("sources", "id")}
    for key, source in sources.items():
        url = urlsplit(source["url"])
        require(url.scheme == "https" and url.hostname, f"Invalid URL for {key}")
        if source["date"]:
            require(date.fromisoformat(source["date"]) <= date.fromisoformat(meta["as_of"]), key)

    events = read_table("investors/financings", "event_id")
    checks = read_table("investors/participation", "investor_id", "event_id")
    related = read_table("investors/related-parties", "id")
    founders = read_table("founders/cofounders", "person_id")
    sales = read_table("employees/ipo-sales", "person_id")
    stakes = read_table("employees/equity-at-ipo", "person_id")
    estimates = read_table("employees/cohort-estimates", "id")
    scenarios = read_table("employees/threshold-scenarios", "id")
    team = read_table("research/early-team", "person_id")
    leads = read_table("research/investor-leads", "id")

    extra = {
        "indirect": read_table("investors/indirect", "investor_id"),
        "note_issuances": read_table("investors/note-issuances", "event_id", "period"),
        "series_d_issuances": read_table("investors/series-d-issuances", "event_id", "security"),
        "fidelity_series_d": read_table("investors/fidelity-series-d", "name"),
        "ftx_sales": read_table("investors/secondary/ftx-sales", "tranche"),
        "ftx_buyers": read_table("investors/secondary/ftx-buyers", "tranche", "buyer_id"),
        "underlying_funds": read_table("investors/secondary/underlying-funds", "buyer_id", "name"),
    }
    governance = {
        "board_and_trust": read_table("governance/board-and-trust", "person_id", "body"),
        "executives": read_table("governance/executives", "person_id"),
        "director_holdings": read_table("governance/director-holdings", "person_id"),
    }
    hires = read_table("employees/selected-2024-hires", "person_id")
    public_sources = set()
    research_sources = set()
    for table in [events, checks, related, founders, sales, stakes, estimates, scenarios, [offer],
                  team, leads, hires, *extra.values(), *governance.values()]:
        target = research_sources if table is team or table is leads else public_sources
        for row in table:
            refs = row["source_ids"]
            require(refs and len(set(refs)) == len(refs) and set(refs) <= sources.keys(),
                    f"Invalid references: {row}")
            target.update(refs)
    unused = sources.keys() - public_sources - research_sources
    require(not unused, f"Unused sources: {unused}")

    people = {}
    for row in founders + sales + stakes + team + hires + sum(governance.values(), []):
        prior = people.setdefault(row["person_id"], row["name"])
        require(prior == row["name"], f"Inconsistent name for {row['person_id']}")
    require(len(set(people.values())) == len(people), "Repeated name under different IDs")
    require(not {r["person_id"] for r in team} & {r["person_id"] for r in founders + stakes},
            "Keep identified stakeholders out of the affiliation leads")
    validate_offering(offer, sales, stakes)
    for row in scenarios:
        spread = offer["price_usd"] * 100 - row["strike_us_cents"]
        minimum = offer["threshold_usd"] * 100 // spread + 1
        require(row["minimum_units_over_100m"] == minimum, row["id"])

    investors = {}
    years = {r["event_id"]: int(r["date"][:4]) for r in events}
    for row in checks:
        key = row["investor_id"]
        identity = (row["name"], row["type"])
        require(investors.setdefault(key, identity) == identity, f"Inconsistent investor: {key}")
        if row["event_id"]:
            require(years[row["event_id"]] == row["year"], f"Event year mismatch: {key}")
        require(row["year"] <= date.fromisoformat(meta["early_investor_cutoff"]).year, key)
        require((row["amount_usd"] is None) == (row["amount_basis"] is None), key)
    require(all(r["investor_id"] in investors for r in related), "Missing investor for related party")
    require(not investors.keys() & {r["id"] for r in leads}, "Duplicate investor in leads")

    cutoff = meta["early_investor_cutoff"]
    require(all(r["date"] <= cutoff for r in events), "Late financing")
    require(all(r["by_date"] <= cutoff for r in extra["indirect"]), "Late indirect position")
    for r in extra["note_issuances"]:
        require(r["period"][:4] <= cutoff[:4] and any(
            (c["investor_id"], c["event_id"]) == (r["investor_id"], r["event_id"])
            for c in checks), "Invalid note issuance")
    for r in extra["series_d_issuances"]:
        require(r["event_id"] in years and r["first_month"] <= r["last_month"] <= cutoff,
                "Invalid Series D issuance")
        if r["transaction"] == "preferred_sale":
            require(r["new_capital_usd"] == (r["shares"] * r["unit_price_usd_x10000"] + 5000) // 10000,
                    "Preferred sale price mismatch")
        else:
            require(r["transaction"] == "safe_conversion" and r["new_capital_usd"] == 0
                    and r["converted_principal_usd"], "Invalid SAFE treatment")
    for r in extra["fidelity_series_d"]:
        require(r["investor_id"] in investors and r["acquired"] <= r["as_of"] <= cutoff,
                "Invalid Fidelity position")
    validate_sales(extra["ftx_sales"], extra["ftx_buyers"], extra["underlying_funds"],
                   cutoff, investors)
    validate_governance(governance["board_and_trust"], governance["director_holdings"])
    print(f"{len(investors)} investors, {len(checks)} participations, {len(founders)} founder records, "
          f"{len(sales)} sellers, {len(stakes)} equity records, {len(sources)} sources")
    print(f"Separate research tables: {len(team)} affiliations and {len(leads)} investor leads")
    return {
        "metadata": meta,
        "investors": {"financings": events, "participation": checks, "related_parties": related, **extra},
        "governance": governance,
        "cofounders": founders,
        "employees": {"selected_2024_hires": hires, "offering": offer,
                      "ipo_sales": sales, "equity_at_ipo": stakes,
                      "cohort_estimates": estimates, "threshold_scenarios": scenarios},
        "sources": {key: sources[key] for key in sorted(public_sources)},
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if the saved export is stale")
    args = parser.parse_args()
    data = build()
    outputs = {
        EXPORT: json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        DATA / "investors/index.csv": investor_index(data),
    }
    for path, content in outputs.items():
        if args.check:
            if not path.exists() or path.read_bytes() != content.encode("utf-8"):
                raise SystemExit(f"Stale {path.name}. Run python3 scripts/build.py and commit the result.")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content.encode("utf-8"))
