# declaude

A public-source record of Anthropic’s early investors, founders and employee equity. Last reviewed **December 29, 2026**.

[Website JSON](exports/anthropic.json) · [Source index](data/anthropic/sources.csv) · [Data guide](data/anthropic/README.md) · [Research leads](data/anthropic/research/README.md)

## [Early investors](data/anthropic/investors/)

[**34 backers**](data/anthropic/investors/participation.csv) appear in 39 participation records from 2021 through 2023. The [financings](data/anthropic/investors/financings.csv) cover Series A through C and strategic transactions before Series D. [Related parties](data/anthropic/investors/related-parties.csv) connect backers with family offices, funds and other investment vehicles.

| Announced financing | Lead | Headline amount | Backers identified here |
| --- | --- | ---: | ---: |
| [Series A · May 2021](https://www.anthropic.com/news/anthropic-raises-124-million-to-build-more-reliable-general-ai-systems) | Jaan Tallinn | $124M | 9 |
| [Series B · April 2022](https://www.anthropic.com/news/anthropic-raises-series-b-to-build-safe-reliable-ai) | Sam Bankman-Fried | $580M | 6 |
| [Series C · May 2023](https://www.anthropic.com/news/anthropic-series-c) | Spark Capital | $450M | 13 |

These counts include additional reporting and investor statements. The Series A assignment for Demis Hassabis is tentative. Repeat participants appear in each applicable round. Some backers remain unnamed in the announcements, and some sold their stakes before the IPO.

## [Co-founders](data/anthropic/founders/)

The [founder records](data/anthropic/founders/cofounders.csv) cover **Dario Amodei, Daniela Amodei, Tom Brown, Jack Clark, Jared Kaplan, Sam McCandlish, Christopher Olah and Benjamin Mann**. Anthropic [calls Mann a co-founder](https://www.anthropic.com/news/singapore-office-opening). Its [final prospectus](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm) explains in footnote 19 why the other seven alone made up Founder LLC at the IPO.

## [Who cleared $100 million?](data/anthropic/employees/)

**Seven people sold more than $100 million each in the offering.** They were the seven members of Founder LLC. Each sold 3,378,378 shares at $83 for **$280,405,374 gross**, or about **$278.5 million after underwriting** and before other expenses and taxes. Their sales account for every selling-stockholder share in [Anthropic’s closing announcement](https://www.anthropic.com/news/ipo-close).

| Question | Data |
| --- | --- |
| Who sold in the IPO? | [Seven sales](data/anthropic/employees/ipo-sales.csv) and [offering terms](data/anthropic/employees/offering.json) |
| Whose disclosed equity exceeded $100M at the IPO price? | [Eight beneficial ownership records](data/anthropic/employees/equity-at-ipo.csv), including CFO Krishna Rao, who sold zero shares in the offering |
| How many other employees might have held that much? | [Two estimates](data/anthropic/employees/cohort-estimates.csv) for overlapping groups, with no individual allocation |
| How much equity would someone need? | [Minimum shares or options](data/anthropic/employees/threshold-scenarios.csv) at five example exercise prices |

[180 early staff and research affiliations](data/anthropic/research/early-team.csv) are available for follow-up. They carry no claim about individual wealth or sales. The website export excludes these names and the [19 investor leads and exclusions](data/anthropic/research/investor-leads.csv).

## [Early employee equity estimates](data/anthropic/estimates/)

The [named shortlist](data/anthropic/estimates/shortlist.md) tests which starting grants could have exceeded $100 million in vested, retained equity at the offer price. The [full screen](data/anthropic/estimates/screen.csv) covers all 180 affiliations. It pairs [roles and dates](data/anthropic/estimates/roles.csv) with explicit assumptions about grants, vesting and retention. These estimates stay separate from individual disclosures and the website JSON.

## Use the data

GitHub renders each CSV as a searchable table. For the website, load [the JSON export](exports/anthropic.json). Look up citations by matching each record’s `source_ids` to `sources` in that file.

After editing the source files, rebuild the website export and the separate estimates from the repository root with Python 3.9 or newer. No dependencies are required.

```sh
python3 scripts/build.py
python3 scripts/build.py --check
python3 scripts/estimate_equity.py
python3 scripts/estimate_equity.py --check
```

Commit the edited inputs and regenerated outputs together. The checks validate references, share counts, proceeds, thresholds, roster coverage and whether the generated files match the source tables.
