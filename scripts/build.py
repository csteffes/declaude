"""Check the Anthropic CSVs and export the website dataset. Uses only Python's standard library."""

import argparse
import csv
from datetime import date
import json
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "anthropic"
EXPORT = ROOT / "exports" / "anthropic.json"
NUMERIC = {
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
    if field == "founder_llc_at_ipo":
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

    public_sources = set()
    research_sources = set()
    for table in [events, checks, related, founders, sales, stakes, estimates, scenarios, [offer], team, leads]:
        target = research_sources if table is team or table is leads else public_sources
        for row in table:
            refs = row["source_ids"]
            require(refs and len(set(refs)) == len(refs) and set(refs) <= sources.keys(),
                    f"Invalid references: {row}")
            target.update(refs)
    unused = sources.keys() - public_sources - research_sources
    require(not unused, f"Unused sources: {unused}")

    people = {}
    for row in founders + sales + stakes + team:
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

    print(f"{len(investors)} investors, {len(checks)} participations, {len(founders)} founder records, "
          f"{len(sales)} sellers, {len(stakes)} equity records, {len(sources)} sources")
    print(f"Excluded from website export: {len(team)} affiliations and {len(leads)} investor leads")
    return {
        "metadata": meta,
        "investors": {"financings": events, "participation": checks, "related_parties": related},
        "cofounders": founders,
        "employees": {"offering": offer, "ipo_sales": sales, "equity_at_ipo": stakes,
                      "cohort_estimates": estimates, "threshold_scenarios": scenarios},
        "sources": {key: sources[key] for key in sorted(public_sources)},
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if the saved export is stale")
    args = parser.parse_args()
    result = json.dumps(build(), ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if not EXPORT.exists() or EXPORT.read_text(encoding="utf-8") != result:
            raise SystemExit("Stale export. Run python3 scripts/build.py and commit the result.")
    else:
        EXPORT.parent.mkdir(exist_ok=True)
        EXPORT.write_text(result, encoding="utf-8")
