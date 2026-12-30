# FTX estate sales of Anthropic Series B shares

[Buyers](ftx-buyers.csv) · [Sale totals](ftx-sales.csv) · [Underlying funds](underlying-funds.csv) · [All investors](../index.csv)

Clifton Bay Investments LLC, formerly Alameda Research Ventures, held 44,539,240 original Series B shares. The estate’s two schedules account for the full block at **$30.0045 per original share**. Cash went to the selling estate. Neither sale belongs in Anthropic’s financing total.

| Schedule | Authorization | Rows | Original shares | Printed total |
| --- | --- | ---: | ---: | ---: |
| [Revised March 25 list](https://storage.courtlistener.com/recap/gov.uscourts.deb.188450/gov.uscourts.deb.188450.10348.1.pdf) | [April 8, 2024](https://storage.courtlistener.com/recap/gov.uscourts.deb.188450/gov.uscourts.deb.188450.11460.0.pdf) | 24 | 29,465,891 | $884,109,327 |
| [May 31 list](https://storage.courtlistener.com/recap/gov.uscourts.deb.188450/gov.uscourts.deb.188450.16380.1.pdf) | [June 13, 2024](https://storage.courtlistener.com/recap/gov.uscourts.deb.188450/gov.uscourts.deb.188450.17380.0.pdf) | 21 | 15,073,349 | $452,268,300 |
| **Both** | | **45** | **44,539,240** | **$1,336,377,627** |

The largest allocations were Mubadala affiliate ATIC Third International Investment Company (about $500 million), G Squared VI Holdco (about $135 million) and Jane Street Global Trading (about $100 million). The [full schedule](ftx-buyers.csv) also includes individuals, family investment vehicles, venture funds and foundations. One person can have exposure through multiple vehicles.

## How to retrieve and reconcile

- `tranche` joins the sales, buyers and underlying funds. `row` follows the printed list. `purchaser` preserves each label. `name` normalizes spelling for repeat buyers. Group by `buyer_id` for **38 distinct labels**. The revised first schedule uses Alpha AZ, LLC.
- `affiliation` names an associated organization where identified. `related_investor_id` points to a group in [participation](../participation.csv) where the sources support a connection. It does not establish common beneficial ownership.
- Six Fidelity funds divide a single first-sale line of 1,499,775 shares. Picton Mahoney is trustee for nine named funds. The individual Picton allocations are blank because the filed list does not allocate that block. Do not add the underlying rows to buyer totals.
- `unit_price_usd_x10000` stores 300045 for exact arithmetic. Round the result of multiplying each line by $30.0045 to the nearest dollar. The printed totals round independently, leaving the buyer rows $2 higher in the first sale and $1 higher in the second.
- Authorization dates do not establish individual closing dates. The underlying documents are from *In re FTX Trading Ltd.*, No. 22-11068, District of Delaware. The [source catalog](../../sources.csv) includes both purchase agreements and buyer declarations. These records only cover the two estate transactions.

[Investor guide](../README.md) · [Stakeholder index](../../../../STAKEHOLDERS.md)
