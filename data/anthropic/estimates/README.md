# Estimated equity at Anthropic’s IPO

[**Named shortlist**](shortlist.md) · [All 205 results](screen.csv) · [Roles and dates](roles.csv) · [Model inputs](model.json) · [Sources](sources.csv)

**Start with the first 22 names on the shortlist.** Their work histories extend into 2026 and the modeled starting grant clears $100 million even under the smaller-grant test. Another 33 cross in the base case with recent role evidence. For the remaining 24 base-case names, start dates, service or retention after departure need more work.

These are hypotheses about initial option grants. Public work histories do not disclose how much anyone received, exercised, sold, donated or still owned. The [disclosed ownership](../employees/equity-at-ipo.csv) and [actual IPO sales](../employees/ipo-sales.csv) are separate. This directory stays outside the [website export](../../../exports/anthropic.json). Reviewed December 30, 2026.

## Reading the results

| Category in [screen.csv](screen.csv) | People | How to use it |
| --- | ---: | --- |
| `stronger` | 22 | First leads. Both lower and base scenarios pass, with dated or approximate starts and recent work evidence. |
| `base` | 33 | Also worth checking. These miss under the lower scenario. |
| `conditional` | 24 | Base passes, but the start is a proxy, dates conflict, service ended or the last usable evidence predates 2026. |
| `kept_all` | 11 | Keeping all vested units puts them over the threshold. Keeping 90% leaves them below it. |
| `higher` | 45 | Need more than the reference grant. Pass with 1.5 times the grant and all vested units kept. |
| `below` | 59 | None of the tested cases passes. Other awards or different terms could change this. |
| `unrated` | 11 | No defensible staff grant or duration assumption. Scenario fields are blank. |

Each person appears once. The first three groups sum to **79**. Of the 23 lower-case passes, one has only older service evidence and therefore stays in `conditional`. Recent means a usable 2026 affiliation signal, including a profile that still listed an ongoing role at review. Evidence quality varies. The categories describe sensitivity to assumptions. There is no calibrated probability for any individual.

The December 30 audit added 24 staff histories and one contractor. Two existing records now use proxy dates. The result increased from 74 to 79 base-case names. Four additions are Kathryn Wright, Jesse Mu, Ruhua Jiang and Thomas Buehner. Cameron McKinnon joins the conditional group using a tentative identity match and start date. The strongest group stayed at 22. The selected 2024 hires are outside this early-work cohort.

## What would it take?

Use the [November 18, 2026 offer price](../employees/offering.json) of **$83**, before taxes. Subtract the assumed exercise price from each option. The [final prospectus](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm) gives weighted-average strikes in its stock option activity table. The $0.52 figure covers options outstanding at December 31, 2023. Use $1.30 for a 2024 grant. These are aggregate proxies on the post-split basis.

- At $82.48 of intrinsic value, **1,212,416** vested and retained options clear $100 million. The screen uses strictly greater than $100 million.
- A July 2023 technical start with 1.5 million options vests 40 of 48 months at pricing, or 1.25 million options. Holding all gives **$103.10 million**. Holding 90% gives **$92.79 million**.
- The [shortlist](shortlist.md) shows what fraction of vested options would have to remain. A June 2023 technical start needs **89.4%**, while a July start needs **97.0%**, each rounded up to 0.1 percentage point. A month’s difference can reverse a result.

We model the economic gain on retained options or shares acquired on exercise, net of strike. Gross share value would be higher after exercise. No attempt is made to estimate net worth, taxes, IPO cash, lockup discounts or the proceeds from earlier sales. The [published workforce estimates](../employees/cohort-estimates.csv) use a broader population and different definitions. They do not identify members of this list.

## How the assumptions work

### 1. Start with the earliest supportable staff role

Of the [205 affiliations](../research/early-team.csv), 177 have a reported start month, three have a particularly uncertain month and 14 use an explicitly marked proxy. Eleven remain unrated. A directory month may be approximate even when reported. The model starts with regular staff work. It leaves out residencies, consulting and visits, although the stock plan can count certain consulting service. For example, Scott Johnston’s model begins in February 2022 after a residency. For Justin Spahr-Summers, the model begins in May 2023 after contract work. A change of title alone does not end vesting.

[roles.csv](roles.csv) contains editable evidence and judgments. `staff_start` and `proxy_start` are mutually exclusive. Proxy dates can come from a dated project paired with separate evidence of a staff position, or a tentative career history. `evidence_through` is the month used to cap service in the lower case. It can be a profile observation, directory update or dated work credit, capped at pricing. Later coverage may support the earlier affiliation retrospectively. An open entry in [AI Watch](https://www.causeprioritization.org/?organization=Anthropic) alone goes no further than its May 2025 update. A stale directory, paper or public statement cannot confirm continuous employment.

`status` records an open role, an end, a possible transfer (`role_end`), conflicting evidence (`disputed`) or an unrated history (`unknown`). Where an end is plausible, `end_month` stops the clock even if the evidence conflicts. Otherwise the base case assumes service to pricing. Read `notes` before relying on a row. Names on the shortlist link to one work source. Look up `source_ids` beginning with `role-` in the [supplemental sources](sources.csv) and all others in the [shared source catalog](../sources.csv). Professional profiles may require sign-in or change after review.

### 2. Estimate a grant for the job and month

[Drew Venerable’s offer analysis](https://notlooking.co/anthropic) illustrates a senior engineer joining in mid-2023 with 1.5 million options. It draws on reported offers and explicitly extrapolates earlier years. We use that example as the reference for technical work because individual seniority and grants are generally unavailable. Applying a senior benchmark to every technical role may overstate junior grants and understate special early packages.

| July anchor | Technical options | Basis |
| --- | ---: | --- |
| 2021 | 6,000,000 | Two annual doublings backward from 2023, highly uncertain |
| 2022 | 3,000,000 | One doubling, highly uncertain |
| 2023 | 1,500,000 | Published illustrative offer |
| 2024 | 590,000 | Approximate units implied by the same analysis’s $48.1M illustration at an $81.70 spread |

For scale, the starting grants modeled for the 193 rated 2021–2023 starts total about 376 million options. The prospectus shows 532.827 million options outstanding companywide at year-end 2023. The latter covers a different population and reflects exercises and cancellations, so it cannot validate the grant assumed for a person.

The [model](model.json) interpolates geometrically by month, holds the nearest anchor outside the range and rounds each role grant to the nearest 1,000 units. The model uses the initial job where known. Later promotions do not automatically increase the grant.

| Role group | Factor | Examples |
| --- | ---: | --- |
| `technical` | 1.00 | Research, engineering, technical staff |
| `executive` | 1.50 | General counsel, chief information security officer, head of engineering |
| `lead` | 0.75 | Functional heads, directors, deputy general counsel |
| `product` | 0.65 | Product, design, technical program management |
| `operations` | 0.375 | Recruiting, business, policy, finance, IT support, legal staff |
| `sales_support` | 0.25 | Sales, accounts, customer support |

The exact factors are modeling choices. Venerable places nontechnical grants roughly between a quarter and half of comparable engineering grants. [Index Ventures’ allocation examples](https://www.indexventures.com/rewarding-talent/allocation-by-seniority) inform the differences by function and seniority. Neither source establishes Anthropic’s pay bands or any person’s award.

### 3. Vest, apply retention and test the threshold

Use elapsed whole months between start and cutoff, ignoring day of month. The [prospectus](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm) describes several vesting arrangements. We assume a one-year cliff, 25% at month 12, then monthly through month 48. Different schedules, follow-on grants, restricted stock and refresh awards can materially change the result.

| Scenario | Grant multiplier | Vested units kept | Service assumption |
| --- | ---: | ---: | --- |
| `lower` | 0.5 | 75% | Stop at the last usable signal. Assume no retained units for a dated exit. |
| `half_kept` | 1 | 50% | Stop at exit or pricing. |
| `base` | 1 | 90% | Stop at exit or pricing. |
| `kept_all` | 1 | 100% | Stop at exit or pricing. |
| `higher` | 1.5 | 100% | Stop at exit or pricing. |

Retention is an assumption. Tenders and charitable commitments described in the prospectus make a full-retention assumption uncertain. For leavers the base and upside cases require exercise or surviving rights and continued ownership. The [stock plan](https://www.sec.gov/Archives/edgar/data/2130357/000213035726000009/filename7.htm) allows awards to expire after departure. We do not infer anyone’s individual choices.

`role_grant_units` is the reference offer for the role and month. `vested_months` is zero before the cliff and capped at 48. `min_grant_at_90pct` is the smallest initial grant that would cross the threshold under base service and retention. `min_kept_pct` instead holds grant size fixed and solves for retention. It can exceed 100. Both minima are blank when no units vest. Scenario flags use whole options, rounding down at each step, and the [exact integer thresholds](../employees/threshold-scenarios.csv).

## Rebuild separately

Join by `person_id`. Edit [roles.csv](roles.csv), [sources.csv](sources.csv) or [model.json](model.json) and regenerate the screen and shortlist from the repository root. Review these notes and counts if inputs change.

```sh
python3 scripts/estimate_equity.py
python3 scripts/estimate_equity.py --check
python3 scripts/build.py --check
python3 -B -m unittest discover -s scripts
```

[Calculation code](../../../scripts/estimate_equity.py) · [Data guide](../README.md) · [Stakeholder index](../../../STAKEHOLDERS.md)
