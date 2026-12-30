# Anthropic stakeholder research

A public-source record of Anthropic’s early investors, founders and employee equity. Last reviewed **December 30, 2026**.

[Search investor names](data/anthropic/investors/index.csv) · [Website JSON](exports/anthropic.json) · [Source index](data/anthropic/sources.csv) · [Data guide](data/anthropic/README.md) · [Research leads](data/anthropic/research/README.md)

## [Stakeholder activity](data/anthropic/activity/)

Explore the [directory](data/anthropic/activity/stakeholders.csv) and sourced line items for media, nonprofit giving, campaign contributions and business formations from January 2024 onward. [Download the activity export](exports/activity.json).

## [Early investors](data/anthropic/investors/)

Through **December 31, 2024**, the [participation table](data/anthropic/investors/participation.csv) covers **48 backers and holder groups** across 59 records. The [searchable index](data/anthropic/investors/index.csv) also includes secondary buyers, fund names, family offices, related vehicles and indirect positions. These categories overlap.

| Financing | Lead | Reported amount | Names linked to round |
| --- | --- | ---: | ---: |
| [Series A · May 2021](https://www.anthropic.com/news/anthropic-raises-124-million-to-build-more-reliable-general-ai-systems) | Jaan Tallinn | $124M | 9 |
| [Series B · April 2022](https://www.anthropic.com/news/anthropic-raises-series-b-to-build-safe-reliable-ai) | Sam Bankman-Fried | $580M | 6 |
| [Series C · May 2023](https://www.anthropic.com/news/anthropic-series-c) | Spark Capital | $450M | 15 |
| [Series D · January–May 2024](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074338/anthropicpbc-sx1ax3.htm) | Menlo Ventures | $1.20B in preferred sales | 12 |

These counts include additional reporting and investor statements. The Series A assignment for Demis Hassabis is tentative. Repeat participants appear in each applicable round. Some backers remain unnamed in the announcements, and some sold their stakes before the IPO.

**Coverage limit.** The Series D filing reports 54 accredited purchasers without naming all of them. Round links include investors via pooled vehicles and documented holders of the security. They do not correspond one-for-one to the issuer’s legal purchasers. [Financings](data/anthropic/investors/financings.csv) and [note issuances](data/anthropic/investors/note-issuances.csv) distinguish commitments from cash funded by the cutoff.

**Secondary transactions.** The [two FTX estate sales](data/anthropic/investors/secondary/) cover **38 buyer labels** across 45 allocations worth **$1.336 billion**. ATIC Third (Mubadala), G Squared and Jane Street made the largest purchases. [Underlying funds](data/anthropic/investors/secondary/underlying-funds.csv) break out pooled positions. The separate [Fidelity schedules](data/anthropic/investors/fidelity-series-d.csv) document Series D shares.

## [Co-founders](data/anthropic/founders/)

The [founder records](data/anthropic/founders/cofounders.csv) cover **Dario Amodei, Daniela Amodei, Tom Brown, Jack Clark, Jared Kaplan, Sam McCandlish, Christopher Olah and Benjamin Mann**. Anthropic [calls Mann a co-founder](https://www.anthropic.com/news/singapore-office-opening). Its [final prospectus](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm) explains in footnote 19 why the other seven alone made up Founder LLC at the IPO.

## [Directors, trustees and executives](data/anthropic/governance/)

The [board and trust history](data/anthropic/governance/board-and-trust.csv) compares year-end 2024 with the IPO. The [executive roster](data/anthropic/governance/executives.csv) and [selected 2024 hires](data/anthropic/employees/selected-2024-hires.csv) cover additional leaders in product, policy, security and research.

## [Who cleared $100 million?](data/anthropic/employees/)

**Seven people sold more than $100 million each in the offering.** They were the seven members of Founder LLC. Each sold 3,378,378 shares at $83 for **$280,405,374 gross**, or about **$278.5 million after underwriting** and before other expenses and taxes. Their sales account for every selling-stockholder share in [Anthropic’s closing announcement](https://www.anthropic.com/news/ipo-close).

| Question | Data |
| --- | --- |
| Who sold in the IPO? | [Seven sales](data/anthropic/employees/ipo-sales.csv) and [offering terms](data/anthropic/employees/offering.json) |
| Whose disclosed equity exceeded $100M at the IPO price? | [Eight beneficial ownership records](data/anthropic/employees/equity-at-ipo.csv), including CFO Krishna Rao, who sold zero shares in the offering |
| How many other employees might have held that much? | [Two estimates](data/anthropic/employees/cohort-estimates.csv) for overlapping groups, with no individual allocation |
| How much equity would someone need? | [Minimum shares or options](data/anthropic/employees/threshold-scenarios.csv) at five example exercise prices |

[205 early staff and research affiliations](data/anthropic/research/early-team.csv) are available for follow-up. The website dataset excludes these research records and [25 investor leads and exclusions](data/anthropic/research/investor-leads.csv). Publicly documented executives can appear in both an employment history and a leadership record.

## [Early employee equity estimates](data/anthropic/estimates/)

The [named shortlist](data/anthropic/estimates/shortlist.md) tests which starting grants could have exceeded $100 million in vested, retained equity at the offer price. The [full screen](data/anthropic/estimates/screen.csv) covers all 205 affiliations. The base case clears $100 million for 79 of the 194 modeled roles. Eleven records remain unrated. It pairs [roles and dates](data/anthropic/estimates/roles.csv) with explicit assumptions about grants, vesting and retention. These estimates stay separate from individual disclosures and the website JSON.

## Use the data

GitHub renders each CSV as a searchable table. For the website, load [the JSON export](exports/anthropic.json). Look up citations by matching each record’s `source_ids` to `sources` in that file.

After editing the source files, rebuild the website export and the separate estimates from the repository root with Python 3.9 or newer. No dependencies are required.

```sh
python3 scripts/build.py
python3 scripts/build.py --check
python3 scripts/estimate_equity.py
python3 scripts/estimate_equity.py --check
python3 -B -m unittest discover -s scripts
```

Commit the edited inputs and regenerated outputs together. The checks validate references, share counts, proceeds, thresholds, roster coverage and whether the generated files match the source tables.
