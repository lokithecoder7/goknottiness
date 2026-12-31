# GoKnottiness master inventory — price review

> Review copy, 31 December 2026. This GitHub inventory snapshot was reconstructed from the master inventory's indexed sheet content. Preserve the source workbook separately; this CSV is designed for GitHub version control and does not retain its Excel formatting or formulas.

## Rules
- **Current Stock = Opening Stock − Sold**. Blank opening or sold in source is treated as zero; no stock quantity was invented.
- Existing purchase costs, stock figures, shade codes and SKUs were preserved. Olivia selling price updated from ₹103 to **₹110** on 64 rows.
- **Verified Package MRP** is filled only for Olivia: **₹130**, explicitly confirmed by the owner.
- **Official Store Online Reference** is a *comparison listing price*, not necessarily package MRP. Do not print it as a crossed-out MRP or advertise a legal discount until label MRP is verified.
- No production database, website or POS prices were changed by this inventory review commit.

## Price review
| Yarn | Store online reference | Current GoKnottiness selling price | Difference vs store | Package MRP verified? |
|---|---:|---:|---:|---|
| Desire | ₹130 | ₹110 | 15.38% | No |
| Olivia | ₹130 | ₹110 | 15.38% | Yes — ₹130 (owner confirmed) |
| Cotton delight | ₹155 | ₹135 | 12.90% | No |
| Cotton candy | ₹145 | ₹125 | 13.79% | No |
| Picnic (50 g) | ₹85 | ₹80 | 5.88% | No |
| Blankie Basic | ₹125 | ₹110 | 12.00% | No |
| Blankie multi | ₹135 | ₹110 | 18.52% | No |
| Plush | ₹135 | ₹115 | 14.81% | No |
| Spectrum | ₹130 | ₹125 | 3.85% | No |
| Crypto | ₹135 | ₹130 | 3.70% | No |
| Summer bloom | ₹190 | ₹160 | 15.79% | No |
| Super Stitch | ₹340 | ₹300 | 11.76% | No |
| Milka | ₹75 | ₹75 | 0.00% | No |

**Other product lines:** Keep existing selling prices where recorded; no comparison or MRP percentage until verified.

## Review coverage
- Inventory rows: **584**
- Distinct product names: **41**
- Olivia rows changed to ₹110: **64**
- Rows with store reference: **507**
- Rows without SKU in source: **5** (preserved, not fabricated)
- Rows without selling price: **54** (preserved, not fabricated)
- Stock arithmetic mismatches: **0**

## Source and scope
- Original: `GoKnottiness_Master_Inventory.xlsx` from the user's personal Library (indexed sheet data).
- Comparison: [Knitting Happiness Ganga collection](https://knittinghappiness.com/collections/ganga-acrowools-knitting-yarn). Prices were captured in the conversation and require review against current listings.
- Original stock snapshot and sell-through amounts have *not* been synchronized with a live POS database in this commit.
