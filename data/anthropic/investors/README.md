# Anthropic investors through December 31, 2024

[**Search all names**](index.csv) · [Round participation](participation.csv) · [Financings](financings.csv) · [FTX sales](secondary/) · [Unresolved claims](../research/investor-leads.csv)

Use [index.csv](index.csv) to find a firm, person, fund, affiliate or purchasing vehicle. The table and lookup ID lead to its source records. Each row covers one name in one table. A vehicle can appear under multiple relationships. **Do not count index rows as distinct shareholders.** Names reflect historical positions and may have changed since a transaction.

| Question | Table | Coverage |
| --- | --- | --- |
| Who backed Anthropic or held its early rounds? | [Participation](participation.csv) | 48 names or groups across 59 records, including pooled participants and holders whose purchase route is unknown |
| How much did each round raise? | [Financings](financings.csv) | Series A through D, SAFE conversions, strategic transactions and commitments |
| How much note principal was issued by year-end? | [Note issuances](note-issuances.csv) | Six dated draws for Google and Amazon, including draws against earlier commitments |
| Which related people and entities matter? | [Related parties](related-parties.csv) | Family offices, joint backers, affiliates and legal vehicles |
| Who acquired existing shares from Clifton Bay? | [FTX buyer schedules](secondary/ftx-buyers.csv) | 45 allocations across 38 buyer labels in two court-authorized sales |
| What do the fund filings show? | [Fidelity Series D](fidelity-series-d.csv) | 12 US fund positions on a different share class from the FTX sale |
| Who reported indirect exposure? | [Other interests](indirect.csv) | Three positions where counting another issuer check would be misleading |
| Which names need more evidence? | [Open leads and exclusions](../research/investor-leads.csv) | Directory claims, unclear dates, vehicle filings and later investments |

## What changed in the 2024 audit

**[Series D issuances](series-d-issuances.csv).** The [amended S-1, Item 15](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074338/anthropicpbc-sx1ax3.htm) reports **54 accredited purchasers** of 39,978,675 D-1 and D-3 shares between January and May. The [final prospectus](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm) gives the total as **$1,199,540,154**. Use this figure for completed preferred sales. The $750 million figure in early coverage described a narrower fundraising effort. Separately, three SAFE investments with $121 million of principal converted in January. The conversion did not bring in another $121 million of cash.

The 12 entries tagged `d` span four types of evidence. They cannot be subtracted from the 54 to calculate how many legal purchasers are missing.

| Relationship | Names |
| --- | --- |
| Lead | [Menlo Ventures](https://menlovc.com/perspective/an-extraordinary-journey-celebrating-anthropics-ipo/) reports investing over $500 million, much of it pooled. |
| Other round participants | Spark Capital, Lightspeed, Salesforce Ventures, 7GC, Al Moammar Information Systems, Bessemer and West Quad |
| Participation reported via Menlo’s vehicle | Qualcomm Ventures and Intuit Ventures |
| D holdings documented, acquisition route unresolved | HOF Capital affiliates and Fidelity-managed funds |

Spark’s two funds paid $74,999,968 for D-1 shares. [MIS](https://www.argaam.com/en/article/articledetail/id/1699208) announced $5 million. The [Fidelity filings](fidelity-series-d.csv) list 1,787,145 Series D shares acquired May 31, 2024 across 12 US portfolios. Separate fund accounts reveal more detail about a group, and do not establish that each fund subscribed directly. Individual LP lists and the complete set of purchasers were unavailable.

**Earlier rounds.** [ARK Venture Fund](https://www.sec.gov/Archives/edgar/data/1905088/000175272423294340/AIA0010_ARK10.31.23.htm) reported acquiring C-1 shares on March 31, 2023. IronArc dates its first investment to April 2023. [LG](https://www.lgcorp.com/media/release/27647) and [SV Angel](https://svaai.vc/about) both place their backing in 2023 without a definitive round here. Sworn buyer declarations establish earlier holdings by HOF, GA-IP and SCVC affiliates. [Qualcomm](https://www.qualcommventures.com/insights/blog/anthropics-ipo-a-new-chapter-for-ai-built-on-trust/) distinguishes a December 2023 decision from a January 2024 close.

**Strategic funding.** The [Amazon 10-K](https://www.sec.gov/Archives/edgar/data/1018724/000101872425000004/amzn-20241231.htm) and Anthropic’s prospectus distinguish Amazon’s $2.75 billion first-quarter 2024 installment from November’s $1.3 billion initial draw under a second $4 billion agreement. Google’s September $750 million tranche came under its 2023 agreement. The additional August 2024 note was approximately $1.3 billion. Some installments fell in 2025 and are excluded from [the draw table](note-issuances.csv). These figures exclude Google’s earlier equity investment.

## Interpreting a row

- Group participation by `investor_id`. Filter `event_id` to see one financing. A blank round preserves uncertainty. The year describes the event or a year by which the holding was documented.
- `role` distinguishes a lead, participant, strategic backer, holder, vehicle subscriber or unassigned backer. `event_basis` distinguishes identified, inferred, tentative and unassigned timing. `evidence` refers to the source of the relationship.
- `amount_basis` describes disclosed, reported, approximate, lower-bound, vehicle or initial-tranche amounts. A blank amount means no defensible figure. Combining round totals, draw amounts, fund allocations and individual amounts will double count capital.
- Amounts and share counts retain the basis of each source. The 2024 transfers and fund positions use original shares. The IPO tables use the prospectus’s adjusted basis.
- A Form D for a fund raising money establishes an offering by that fund. Verify the underlying Anthropic purchase separately. A directory alone is a lead.

[Source catalog](../sources.csv) · [Data guide](../README.md) · [Stakeholder index](../../../STAKEHOLDERS.md)
