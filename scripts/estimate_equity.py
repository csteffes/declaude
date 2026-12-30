"""Rebuild the separate early-team option scenarios. No third-party dependencies."""

import argparse
from collections import Counter
import csv
from datetime import date
from io import StringIO
import json
from pathlib import Path
from urllib.parse import urlsplit

DATA = Path(__file__).resolve().parents[1] / "data" / "anthropic"
DIR = DATA / "estimates"
CASES = ("lower", "half_kept", "base", "kept_all", "higher")
TIERS = {
    "stronger": "Passes the lower and base cases with recent role evidence",
    "base": "Passes the base case with recent role evidence, misses the lower case",
    "conditional": "Passes the base case with a material tenure or retention question",
    "kept_all": "Passes at full retention on the reference grant, misses at 90%",
    "higher": "Passes only with the larger grant",
    "below": "Below the threshold in every case",
    "unrated": "Insufficient evidence for a staff grant and service period",
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def records(path, key):
    with (DATA / path).open(encoding="utf-8", newline="") as stream:
        rows = {}
        for row in csv.DictReader(stream, strict=True):
            require(None not in row and None not in row.values(), f"{path}: malformed row")
            k = row[key]
            require(k and k not in rows, f"{path}: repeated or empty key {k}")
            rows[k] = row
        require(rows, f"{path}: empty")
        return rows


def month(stamp):
    d = date.fromisoformat(stamp + "-01")
    return d.year * 12 + d.month


def grant_size(start, group, model):
    """Geometrically interpolate in months, with flat tails and 1,000-unit rounding."""
    points = sorted((month(k), v) for k, v in model["technical_grant_by_month"].items())
    t = month(start)
    units = points[0][1]
    for (a, lo), (b, hi) in zip(points, points[1:]):
        if t <= a:
            break
        units = lo * (hi / lo) ** (min(t - a, b - a) / (b - a))
    return round(units * model["role_factor"][group] / 1000) * 1000


def months_vested(start, cutoff, model):
    n = month(cutoff) - month(start)
    require(n >= 0, f"Cutoff before start {start} – {cutoff}")
    return min(n, model["vesting_months"]) if n >= model["cliff_months"] else 0


def passes(units, vest, scenario, minimum, duration):
    granted = units * scenario["grant_percent"] // 100
    vested = granted * vest // duration
    retained = vested * scenario["kept_percent"] // 100
    return retained >= minimum


def validate_role(row, groups, pricing):
    k = row["person_id"]
    basis = row["start_basis"]
    start, proxy = row["staff_start"], row["proxy_start"]
    status, end = row["status"], row["end_month"]
    through = row["evidence_through"]
    require(row["role"] and row["notes"], f"{k}: missing role or evidence note")
    require(month(through) <= month(pricing), f"{k}: invalid observation month")
    if basis == "unrated":
        require(not (start or proxy or end or row["group"]) and status == "unknown",
                f"{k}: unexpected assumption for an unrated record")
        return
    require((basis == "proxy" and proxy and not start) or
            (basis in ("dated", "approximate") and start and not proxy), f"{k}: start basis")
    require(row["group"] in groups, f"{k}: missing role factor")
    require(month(start or proxy) <= month(through), f"{k}: late start")
    require(status in ("open", "ended", "disputed", "role_end"), f"{k}: status")
    require(not end or (month(end) == month(through) and status != "open"), f"{k}: end date")
    require(end or status in ("open", "disputed"), f"{k}: missing end")


def estimate(row, model, pricing, minima):
    start = row["staff_start"] or row["proxy_start"]
    result = {k: row[k] for k in ("person_id", "name", "role", "group", "start_basis")}
    result.update(model_start=start, tier="unrated", caveat="", base_cutoff="",
                  vested_months="", role_grant_units="", min_grant_at_90pct="", min_kept_pct="")
    result.update({k + "_over_100m": "" for k in CASES})
    if not start:
        result["caveat"] = row["notes"]
        return result

    end = row["end_month"]
    through = row["evidence_through"]
    cutoff = end or pricing
    vest = months_vested(start, cutoff, model)
    duration = model["vesting_months"]
    minimum = minima[start[:4]]
    units = grant_size(start, row["group"], model)
    flags = {}
    for key in CASES:
        # The lower case ends service at the last signal and assumes no retained
        # award for a dated leaver. Other cases allow exercised shares to survive.
        credit = vest
        if key == "lower":
            credit = 0 if end else months_vested(start, through, model)
        flags[key] = passes(units, credit, model["cases"][key], minimum, duration)
        result[key + "_over_100m"] = "yes" if flags[key] else "no"
    ordered = list(flags.values())
    require(ordered == sorted(ordered), f"{row['person_id']}: inconsistent scenarios")
    # Invert both whole-unit floors, rounding up at each step.
    if vest:
        available = units * vest // duration
        tenths = (minimum * 1000 + available - 1) // available
        result["min_kept_pct"] = f"{tenths / 10:.1f}"
        required_vested = (minimum * 100 + 89) // 90
        result["min_grant_at_90pct"] = (required_vested * duration + vest - 1) // vest

    caveats = []
    if row["start_basis"] == "proxy":
        caveats.append("proxy start")
    if row["status"] == "disputed":
        caveats.append("conflicting dates")
    if end:
        caveats.append(f"service cut off {end}, exercise unknown")
    elif through < pricing[:4] + "-01":
        caveats.append(f"last signal {through}")
    if flags["base"]:
        tier = "conditional" if caveats else "stronger" if flags["lower"] else "base"
    elif flags["kept_all"]:
        tier = "kept_all"
    else:
        tier = "higher" if flags["higher"] else "below"
    if row["start_basis"] == "approximate":
        caveats.append("approximate start month")
    if not end and through < pricing and through[:4] == pricing[:4]:
        caveats.append(f"continued from {through}")
    if not vest:
        caveats.append("before cliff")
    result.update(tier=tier, caveat=" / ".join(caveats), base_cutoff=cutoff,
                  vested_months=vest, role_grant_units=units)
    return result


def shortlist(results, roles, sources):
    counts = Counter(r["tier"] for r in results)
    base = sum(r["base_over_100m"] == "yes" for r in results)
    lines = [
        "# Who crosses $100 million in the model?",
        "",
        f"**{base} of {len(results)} names clear the base case.** These are role and date "
        "scenarios. No individual grant, retained balance or cash proceeds are established here.",
        "",
        "[Method and assumptions](README.md) · [All scenarios](screen.csv) · "
        "[Employment evidence](roles.csv) · [Additional sources](sources.csv)",
        "",
        "The base case counts vested options held at pricing, net of the assumed strike, "
        "with 90% retained. A dated departure requires keeping the vested rights or exercising "
        "and retaining shares. A proxy is a modeling date, separate from a verified hire month.",
        "",
        "| Scenario | Names over $100M |",
        "| --- | ---: |",
    ]
    labels = ["Smaller grant, shorter service and 75% kept", "Reference grant, half kept",
              "Base, 90% kept", "Reference grant, all kept", "Larger grant, all kept"]
    for key, label in zip(CASES, labels):
        count = sum(r[key + "_over_100m"] == "yes" for r in results)
        lines.append(f"| {label} | {count} |")
    lines += ["", "## By modeled staff start", "",
              "| Start | Rated | Base case over $100M | With recent evidence and no major date conflict |",
              "| --- | ---: | ---: | ---: |"]
    for year in sorted({r["model_start"][:4] for r in results if r["model_start"]}):
        cohort = [r for r in results if r["model_start"].startswith(year)]
        over = sum(r["base_over_100m"] == "yes" for r in cohort)
        recent = sum(r["tier"] in ("stronger", "base") for r in cohort)
        lines.append(f"| {year} | {len(cohort)} | {over} | {recent} |")
    lines += ["", "The scenario counts overlap. The groups below are mutually exclusive. "
              "The first three groups form the base shortlist. "
              "Names link to evidence of work only. Roles may include later responsibilities.",
        "", "**Keep at least** is the minimum share of the reference vested grant needed to "
        "exceed $100M, rounded up to a tenth of a percentage point. More than 100% means "
        "the reference grant alone would not suffice."]
    ordered = sorted(results, key=lambda x: (x["model_start"], x["name"]))
    for key, title in TIERS.items():
        lines += ["", f"## {title} ({counts[key]})", ""]
        if key == "below":
            lines += ["See [the full screen](screen.csv) for these names. "
                      "Larger or additional grants could change the result."]
            continue
        lines += ["| Name | Model start | Role | Keep at least | What to check |",
                  "| --- | --- | --- | ---: | --- |"]
        for r in ordered:
            if r["tier"] == key:
                role = roles[r["person_id"]]
                note = r["caveat"] or "Grant and retention"
                evidence = sources[role["work_source"]]["url"]
                percent = r["min_kept_pct"] + "%" if r["min_kept_pct"] else "—"
                lines.append(f"| [{r['name']}]({evidence}) | {r['model_start'] or '—'} "
                             f"| {role['role']} | {percent} | {note} |")
    return "\n".join(lines) + "\n"


def build():
    model = json.loads((DIR / "model.json").read_text(encoding="utf-8"))
    offering = json.loads((DATA / "employees/offering.json").read_text(encoding="utf-8"))
    pricing = offering["pricing_date"][:7]
    thresholds = records("employees/threshold-scenarios.csv", "id")
    minima = {}
    for year in ("2021", "2022", "2023", "2024"):
        row = thresholds["grants-2024" if year == "2024" else "options-2023"]
        spread = offering["price_usd"] * 100 - int(row["strike_us_cents"])
        minima[year] = offering["threshold_usd"] * 100 // spread + 1
        require(minima[year] == int(row["minimum_units_over_100m"]), "Stale threshold")
    require(0 < model["cliff_months"] <= model["vesting_months"], "Invalid vesting")
    require(all(x > 0 for x in model["role_factor"].values()), "Invalid role factor")
    require(all(x > 0 for x in model["technical_grant_by_month"].values()), "Invalid grants")
    require(model["cases"]["base"] == {"grant_percent": 100, "kept_percent": 90},
            "Base case must match the 90% break-even column")
    roster = records("research/early-team.csv", "person_id")
    roles = records("estimates/roles.csv", "person_id")
    require(roster.keys() == roles.keys(), "Roles must cover exactly the early-team roster")
    shared = records("sources.csv", "id")
    extra = records("estimates/sources.csv", "id")
    require(not shared.keys() & extra.keys(), "Duplicate citation IDs")
    for k, source in extra.items():
        url = urlsplit(source["url"])
        require(url.scheme == "https" and url.hostname and source["site"], f"{k}: invalid link")
    used = set()
    results = []
    for key, row in roles.items():
        require(row["name"] == roster[key]["name"], f"{key}: name mismatch")
        refs = row["source_ids"].split("|")
        require(set(roster[key]["source_ids"].split("|")) <= set(refs), f"{key}: lost citations")
        require(len(set(refs)) == len(refs), f"{key}: duplicate references")
        require(row["work_source"] in refs, f"{key}: invalid work citation")
        used.update(refs)
        validate_role(row, model["role_factor"], pricing)
        results.append(estimate(row, model, pricing, minima))
    require(used - shared.keys() == extra.keys(), "Unknown or unused supplemental references")
    results.sort(key=lambda r: (list(TIERS).index(r["tier"]), r["model_start"], r["name"]))
    table = StringIO()
    writer = csv.DictWriter(table, fieldnames=list(results[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(results)
    print(f"{len(results)} affiliations, {len(extra)} additional sources")
    print(dict(Counter(r["tier"] for r in results)))
    return {"screen.csv": table.getvalue(), "shortlist.md": shortlist(results, roles, {**shared, **extra})}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="validate without changing files")
    args = parser.parse_args()
    for filename, content in build().items():
        path = DIR / filename
        if args.check:
            require(path.exists() and path.read_bytes() == content.encode("utf-8"),
                    f"{filename} is stale. Run python3 scripts/estimate_equity.py")
        else:
            path.write_bytes(content.encode("utf-8"))
