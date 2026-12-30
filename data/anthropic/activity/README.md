# Stakeholder activity

[Open locally](http://localhost:4173/activity/) · [Methodology](../../../activity/methodology/index.html) · [Download the public JSON](../../../exports/activity.json)

Activity starts on **January 1, 2024** and continues beyond the investor cutoff. The directory is a historical roster. Financial activity is a partial record drawn from public sources. A missing record has no financial meaning.

## Browse the data

| Table | What it contains |
| --- | --- |
| [Stakeholders](stakeholders.csv) | Stable directory IDs, people or organizations, roles, evidence summaries, aliases and research jurisdictions |
| [Relationships](relationships.csv) | Documented links between people, family offices, firms, foundations and funds |
| [Media](media.csv) | Donations and grants supporting newsrooms and journalism |
| [Nonprofits](nonprofits.csv) | Charitable, public-interest and in-kind giving |
| [Politics](politics.csv) | Reported contributions to campaigns, parties, committees and ballot measures |
| [Formations](business-formations.csv) | Founded organizations and legal formations, with the basis for each date |
| [Sources](sources.csv) and [shared sources](../sources.csv) | Citations for each record and relationship |
| [Coverage](coverage.csv) | Documented checks by actor, category and country |
| [International sources](jurisdictions.csv) | Public portals for country-specific checks and worldwide research |

The roster reconciles all names in the [investor index](../investors/index.csv), [early research roster](../research/early-team.csv), founders, board, trust, executives, selected hires and the named equity table. Preserve each person’s existing ID. Merge only confirmed spelling variants or aliases, and keep different legal entities separate. A directory-only role or an affiliated research credit gets an explicit qualification. Unconfirmed investor leads and modeled wealth are excluded. Countries guide source searches and include recipient countries, without identifying residences.

## Maintain the ledger

Use only editorially reviewed material. Keep raw search results, ambiguous name matches, internal notes, keys and rejected leads in the private review system. Never put them on a public branch. Confirm the person or entity against the actual filing or announcement and additional identifying context. Exclude contact data, residential addresses, financial projections and inferred political views. Review the [FEC restrictions](https://www.fec.gov/updates/sale-or-use-contributor-information/) before using political records.

- Keep IDs stable and unique. List multiple values in `aliases`, `roles`, `countries` and `source_ids` with `|`. Add new HTTPS citations to the local catalog and reuse existing IDs.
- Record the actual contributor in `actor_id`. For media grants to known nonprofits, set `also_nonprofit` to `true` and enter the record only once. Input dates keep year, month or day precision. `published` is the date added to this edition, separate from the event date. A source publication date may be blank.
- Use ISO country and currency codes. Keep an undisclosed or in-kind amount and its currency empty. Use positive decimal strings for known amounts, including refunds, and explain ranges, joint gifts, periods, amendments and original units in `detail`. Status is `paid`, `committed`, `disclosed`, `refund` or `formed`. Only itemized payments and refunds enter separate annual totals.
- Prefer a transaction-level `record_id`. For a report covering multiple transactions by the same donor, include a disambiguating line or date with the filing ID. Check multiple-source reports, amended filings, earmarks and joint fundraising memos before adding any record. Reconcile later payment evidence with existing pledges.
- A relationship with `show_activity=true` allows the direct records of `to_id` on the profile of `from_id` within the supported dates. These links work in one direction and one step only. Historical affiliations without support for attribution stay link-only.
- Set coverage to `partial` for a specific source check. Use `reviewed` only for a documented jurisdiction and category search covering the period. Add the check date and citations. Unlisted checks are pending. Review the jurisdiction guide when adding a new country.
- Correct an existing transaction in place, preserving its stable ID. Include the changed facts, reason and supporting source in the record details and pull request. For retractions, remove the inaccurate row and document the correction without repeating sensitive information. Rebuild the export in the same change.

## Build and verify

Run from the repository root with Python 3.12. The public website is static and reads the committed export without credentials.

```sh
python3 scripts/build_activity.py
python3 scripts/build_activity.py --check
python3 -B -m unittest discover -s scripts
python3 -m http.server 4173
```

With Playwright for Python and Chromium installed, run `python3 -B tests/activity_browser.py` in another terminal. The test checks filters, history, deep links, direct and related records, mobile layouts and failure recovery. An editor reviews the publication pull request before merge. Keep the CSV changes and `exports/activity.json` together.

The feed uses `/activity/`. Share a directory with `?view=stakeholders`, a profile with `?stakeholder=eric-schmidt` or a record with `?record=<event-id>`. The export exposes separate `stakeholders` and `sources` maps keyed by ID, plus `relationships`, `events`, `coverage`, `since` and `updated`. The small map samples public-domain [Natural Earth country polygons](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson). It illustrates only the countries represented in the ledger.
