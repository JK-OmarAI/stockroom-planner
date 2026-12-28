# Stockroom Planner

![A carton and budget plan for nine stock lines](docs/overview.png)

**12 · Inventory planning** · [Desktop view](docs/desktop.png) · [Mobile view](docs/mobile.png) · [Example CSV](examples/inventory.csv)

A buyer has a fixed budget, orders due at different warehouses and a shipment arriving late. This offline planner estimates which products will run short before a standard reorder can arrive. It then allocates whole cartons within the available cash.

**Try it.** [Download the application](https://github.com/JK-OmarAI/stockroom-planner/raw/refs/heads/main/dist/index.html) and open the saved HTML file locally. If your browser displays source, save the link as an HTML file. You can also download the repository ZIP, extract it and open the root `index.html`. No installation or account is needed.

1. Select **Weekender 02**. At the sample demand pace, the first shortage occurs on day 5. Standard delivery is day 11. Buying 138 units still leaves a gap requiring expedited supply.
2. Change the budget from $10,000 to $0 and recalculate. Requested units stay visible. All funded quantities fall to zero.
3. Try a 25% demand increase. Compare the solid planned balance against the dashed existing balance. Use **Export CSV** for the complete plan, including unfunded units.

<!-- BW-VA1 -->
## Workflow map

An early shortage takes priority over a budget gap. A funded order may still arrive too late.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/visual-architecture/workflow-dark.png">
  <img src="docs/visual-architecture/workflow-light.png" alt="Stockroom Planner · Inventory CSV → Forecast demand → Fund cartons → Purchase plan" width="100%">
</picture>

[Light SVG](docs/visual-architecture/workflow-light.svg) · [Dark SVG](docs/visual-architecture/workflow-dark.svg) · [Source references](docs/visual-architecture/SOURCES.md) · [Editable data](docs/visual-architecture/diagram.json)

<!-- /BW-VA1 -->

## How the plan works

- Each SKU and warehouse form a distinct stock line. Weekly unit sales run from oldest to newest. The daily rate is `(w1 + 2*w2 + 3*w3 + 4*w4) / 70`, multiplied by the scenario demand factor. This weighted baseline assumes steady future demand.
- Today is day zero. The existing inbound shipment arrives before demand on its stated day. A new order arrives at the start of day `lead_days + 1`. Negative balances carry forward as backorders. The plot displays at most the first 60 days.
- The target covers lead time, extra coverage and safety days. Subtract stock and inbound arriving by the target. When inbound arrives after the new order, also cover the interval before inbound arrives. Use the greater shortage and round up to a whole pack.
- The suggested deadline subtracts lead and safety days from the last full day before the first shortage without the new purchase. A negative deadline means it is already overdue. The UI groups those under Today.
- Allocate cash by earliest deadline, breaking ties by warehouse and SKU. Buy as many full cartons as possible on each line before moving on. This is a greedy priority rule. It can leave unused cash and does not optimize profit.
- Expedite takes precedence over a budget gap. Compare planned and requested quantities to see both. No order is placed.

## CSV contract

[Use the template](examples/inventory.csv). One row per SKU and warehouse. Include every column. Headings may be reordered.

| Fields | Meaning |
| --- | --- |
| sku, warehouse | Case-sensitive identifiers, up to 48 characters |
| on_hand, inbound | Whole units from 0 to 1,000,000 |
| arrival_day | 1–365, or 0 only if inbound is zero |
| lead_days, pack | 1–180 days and 1–10,000 units per carton |
| unit_cost | Positive USD amount up to 100,000 with at most two decimal places |
| w1, w2, w3, w4 | Four complete weeks of units sold, each from 0 to 1,000,000 |

One inbound lot per line. Consolidate other receipts before use only if they have the same arrival date. Do not use stockout-constrained sales as an unbiased measure of demand. There is no automatic Shopify or supplier connection.

## Developer checks

Use Node.js 24 from the repository root.

```sh
node --test
node cli.js examples/inventory.csv > plan.csv
node build.js
```

The CLI uses the opening scenario of 21 extra days, 5 safety days, 0% demand shift and a $10,000 budget. The sample plans 660 of 932 units at $9,987.70. [Calculation code](engine.js) · [Regression checks](tests/plan.test.js).

## Privacy and verification

Sample data is synthetic. Imports stay in memory and disappear on reload. Keep downloaded reports and working data private. The app makes no network requests. CSV export protects formula-like free text. Open reports as data and check your spreadsheet's import settings for identifiers with leading zeros.

Use UTF-8 with comma separators, up to 2 MB and 5,000 data rows per file. A failed import preserves the previous results. Exports cover the complete run regardless of active filters. Use the source folder for development. Rebuild the single file after changing the app, guide or fonts.

Optional UI regression checks use Playwright with Chromium installed separately. From this directory run `node qa/ui.cjs` after building. Set CHROME_SHELL to a compatible headless executable if needed. The check uses an isolated offline context and regenerates the screenshots. Space Grotesk and JetBrains Mono are bundled with their OFL notices in [fonts](fonts/).
