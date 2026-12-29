# Anthropic data guide

[Repository index](../../README.md) · [Source catalog](sources.csv) · [Website export](../../exports/anthropic.json) · [Research notes](research/README.md)

## Read a record

For the website and research sections, the CSV files and the two JSON inputs, [metadata](metadata.json) and [offering terms](employees/offering.json), are the editable records. The [builder](../../scripts/build.py) converts the tables into a single JSON file and keeps research leads out of the website data.

- CSV uses UTF-8, a header row, dollar amounts in whole USD unless labeled cents, and dates at their known precision. An empty cell means unknown or inapplicable. A zero is an observed or derived zero.
- Each `source_ids` cell uses a vertical bar between citations. The JSON version uses an array. Source dates describe publication, filing or the update indicated in the title. The event date may differ.
- Join people by `person_id` and investments by `investor_id`. IDs stay stable across spelling changes. A single person may appear as both a founder and a seller.
- The website can resolve a row’s citations with `row.source_ids.map(id => data.sources[id])`. The [shared source index](sources.csv) also covers follow-up research. The separate [estimates](estimates/) use [supplemental sources](estimates/sources.csv) for additional employment evidence.

## Browse by subject

| Section | Coverage | Main table |
| --- | --- | --- |
| [Early investors](investors/) | Funding rounds, strategic deals and related legal entities | [Participation](investors/participation.csv) |
| [Co-founders](founders/) | Founding roles and voting rights | [Co-founders](founders/cofounders.csv) |
| [Employees](employees/) | Offering proceeds, disclosed equity and scenario calculations | [IPO sales](employees/ipo-sales.csv) |
| [Research](research/) | Early affiliations and open investor questions | [Early team](research/early-team.csv) |
| [Estimates](estimates/) | Hypothetical starting grants, vesting and retention outside the website export | [Named shortlist](estimates/shortlist.md) |

## Keep the history usable

Add sources before adding new claims. If a later filing corrects an earlier amount, preserve the earlier source and explain the change. Keep announcements, commitments and subsequent payments distinct. Retain the original IPO price and ownership snapshot when adding later transactions.

Run `python3 scripts/build.py` from the repository root to regenerate [the website file](../../exports/anthropic.json). Then run `python3 scripts/build.py --check` to confirm that the export matches the edited inputs.
