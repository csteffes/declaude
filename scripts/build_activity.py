"""Validate the public ledger and emit the exact static payload consumed by /activity/."""
import argparse
import csv
import json
import re
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data/anthropic"
PUBLIC = DATA / "activity"
OUTPUT = ROOT / "exports/activity.json"
START = "2024-01-01"
TODAY = datetime.now(timezone.utc).date().isoformat()
CATEGORIES = ("media", "nonprofits", "politics", "business-formations")
# ISO 3166-1 and 4217 alphabetic codes. No runtime dependency on an OS registry.
COUNTRIES = set("""
AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS
BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE
EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM
HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC
LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA
NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW
SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO
TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW
""".split())
CURRENCIES = set("""
AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BOV BRL BSD BTN BWP
BYN BZD CAD CDF CHE CHF CHW CLF CLP CNY COP COU CRC CUC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB
EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HRK HTG HUF IDR ILS INR IQD IRR ISK JMD JOD
JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU
MUR MVR MWK MXN MXV MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD
RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SLL SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY
TTD TWD TZS UAH UGX USD USN UYI UYU UYW UZS VED VES VND VUV WST XAF XAG XAU XBA XBB XBC XBD XCD
XDR XOF XPD XPF XPT XSU XTS XUA XXX YER ZAR ZMW ZWL
""".split()) - {"XXX", "XTS"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


# Public schemas are an allowlist. Never serialize private editorial columns.
SCHEMAS = {
    "stakeholders": "id name kind roles summary aliases countries source_ids",
    "sources": "id publisher title date url",
    "relationships": "from_id to_id relationship start end show_activity source_ids",
    "coverage": "stakeholder_id category country status checked source_ids",
    "jurisdictions": "code jurisdiction portal",
    **{c: "id actor_id recipient date country amount currency status title detail "
          "also_nonprofit record_id published source_ids" for c in CATEGORIES},
}


def rows(name, directory=PUBLIC):
    with (directory / (name + ".csv")).open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream)
        if name in SCHEMAS:
            require(reader.fieldnames == SCHEMAS[name].split(), f"Unexpected columns in {name}")
        records = list(reader)
        for row in records:
            require(None not in row and None not in row.values(), f"Malformed row in {name}")
            if directory == PUBLIC:
                require(all(not v.startswith(("=", "+", "-", "@")) and v.strip() == v
                            for v in row.values()), f"Unsafe or untrimmed field in {name}")
        return records


def split(value):
    return value.split("|") if value else []


def valid_id(value):
    require(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value), f"Invalid identifier {value}")


def unique(records):
    result = {}
    for row in records:
        key = row["id"]
        require(key and key not in result, f"Missing or repeated ID {key}")
        result[key] = row
    return result


def check_date(value, exact=False):
    require(re.fullmatch(r"\d{4}(?:-\d\d){0,2}", value) and (not exact or len(value) == 10),
            f"Bad date {value}")
    first = date.fromisoformat(value + {4: "-01-01", 7: "-01", 10: ""}[len(value)]).isoformat()
    require(first <= TODAY, f"Future date {value}")
    return first


def refs(row, sources):
    ids = split(row["source_ids"])
    require(ids and set(ids) <= sources.keys(), f"Missing evidence {row.get('id', '')} {ids}")
    row["source_ids"] = ids


def validate_ledger(events, people, sources):
    unique(events)
    claims, fingerprints = set(), set()
    for event in events:
        key = event["id"]
        valid_id(key)
        refs(event, sources)
        actor = event["actor_id"]
        require(actor in people and event["recipient"].strip() and event["title"].strip(),
                f"{key} needs a named actor, recipient and description")
        require(START <= check_date(event["date"]) <= check_date(event["published"], True),
                f"{key} outside reporting period")
        require(event["country"] in COUNTRIES, f"{key} invalid country")
        category = event["category"]
        money, currency = event["amount"], event["currency"]
        status = event["status"]
        if category == "business-formations":
            require(status == "formed" and not money and not currency, f"{key} invalid formation")
        else:
            require(category in CATEGORIES and status in ("committed", "paid", "disclosed", "refund"),
                    f"{key} invalid status")
            require((not money and not currency) or
                    (currency in CURRENCIES and re.fullmatch(r"(?:0|[1-9]\d*)(?:\.\d{1,4})?", money)
                     and int(money.replace(".", "")) > 0), f"{key} invalid amount or currency")
        require(event["also_nonprofit"] in ("true", "false") and
                (category == "media" or event["also_nonprofit"] == "false"), f"{key} invalid cross-tag")
        event["also_nonprofit"] = event["also_nonprofit"] == "true"
        # Allow two genuinely different receipts of the same amount when IDs distinguish them.
        rid = event["record_id"]
        if rid:
            claim = (actor, rid)
            require(claim not in claims, f"Duplicate record {claim}")
            claims.add(claim)
        fingerprint = (actor, event["recipient"].strip().casefold(), event["date"],
                       money.partition(".")[0], money.partition(".")[2].rstrip("0"), currency,
                       status, rid)
        require(fingerprint not in fingerprints, f"Duplicate activity {key}")
        fingerprints.add(fingerprint)


def build():
    sources = unique(rows("sources", DATA) + rows("sources"))
    for row in sources.values():
        url = urlsplit(row["url"])
        require(url.scheme == "https" and url.hostname and url.username is None
                and not re.search(r"[\\\s]", row["url"]), row["id"])
    people = unique(rows("stakeholders"))
    for key, p in people.items():
        valid_id(key)
        refs(p, sources)
        require(p["name"] and p["summary"] and p["roles"] and p["kind"] in ("person", "organization"), key)
        for field in ("aliases", "countries", "roles"):
            p[field] = split(p[field])
        require(set(p["countries"]) <= COUNTRIES, f"{key} invalid jurisdiction")
    links = rows("relationships")
    seen = set()
    for link in links:
        a, b = link["from_id"], link["to_id"]
        pair = (a, b)
        require(a in people and b in people and a != b and pair not in seen and link["relationship"], pair)
        seen.add(pair)
        refs(link, sources)
        require(link["show_activity"] in ("true", "false"), pair)
        link["show_activity"] = link["show_activity"] == "true"
        for field in ("start", "end"):
            if link[field]:
                check_date(link[field])
        require(not link["end"] or link["start"] <= link["end"], pair)
    events = [dict(row, category=category) for category in CATEGORIES for row in rows(category)]
    validate_ledger(events, people, sources)
    coverage = rows("coverage")
    checks = set()
    for row in coverage:
        k = (row["stakeholder_id"], row["category"], row["country"])
        require(k[0] in people and k[1] in CATEGORIES and k[2] in COUNTRIES and k not in checks, k)
        checks.add(k)
        require(row["status"] in ("partial", "reviewed") and check_date(row["checked"], True) >= START, k)
        refs(row, sources)
    used = {s for item in [*people.values(), *events, *links, *coverage] for s in item["source_ids"]}
    return dict(since=START, updated=max((r["published"] for r in events), default=None),
                stakeholders=people, relationships=links, events=events, coverage=coverage,
                sources={key: sources[key] for key in sorted(used)})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    payload = build()
    data = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        require(OUTPUT.exists() and OUTPUT.read_text(encoding="utf-8") == data,
                "Stale activity export. Run python3 scripts/build_activity.py")
    else:
        OUTPUT.write_text(data, encoding="utf-8")
    print(f"{len(payload['stakeholders'])} stakeholders, {len(payload['events'])} events, "
          f"{len(payload['relationships'])} links, {len(payload['sources'])} citations")


if __name__ == "__main__":
    main()
