# Early investors

[Participation](participation.csv) · [Financing history](financings.csv) · [People and vehicles](related-parties.csv) · [Unresolved claims](../research/investor-leads.csv)

[Participation](participation.csv) has one row per backer and identified financing, or one record without a round where only the year can be established. The year describes the event or year by which participation was documented. It can differ from the date a check cleared. Filter by `event_id` to see a round and group by `investor_id` to count distinct backers.

| Field | Meaning |
| --- | --- |
| `event_id` | Matches [financings](financings.csv). Blank when no specific round is assigned. |
| `event_basis` | `identified` links the source to the event. `inferred` maps a description such as “first round” to a named event. `tentative` relies on a directory for timing. `unassigned` preserves uncertainty. |
| `evidence` | `issuer` for Anthropic announcements, `filing` for legal or regulatory evidence, `self_report` for a backer or representative, and `reported` for press coverage. This field describes participation. |
| `amount_basis` | `disclosed` for stated check sizes, `vehicle` for capital attributable to a named vehicle, `reported` or `reported_approx` for press figures, and `initial_tranche` for the first installment. |

The cutoff is December 31, 2023. The prospectus dates the first Series D preferred stock sales to January 2024. The population includes the first strategic agreements with Google and Amazon. Their full commitments span multiple years. No comprehensive shareholder register was available in the sources reviewed.

**Avoid double counting.** The [related parties](related-parties.csv) link people and entities behind a position. For example, the FTX debtors identify Clifton Bay Investments LLC as the holder of the $500 million agreement converted into Series B shares. Anthropic named Sam Bankman-Fried as round lead. Those records describe one investment. The source does not support treating the amount as his personal cash.

The [financing table](financings.csv) distinguishes headline totals from individual amounts. The [Series C announcement](https://www.anthropic.com/news/anthropic-series-c) gives $450 million, while the prospectus lists $445,337,400 of preferred stock purchases plus a $1 million conversion. No missing balance is allocated to unnamed backers. Use the financing notes and source dates when comparing figures.

[Source index](../sources.csv) · [Data guide](../README.md) · [Repository index](../../../README.md)
