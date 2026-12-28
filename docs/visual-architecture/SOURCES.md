# Stockroom Planner · implementation map

An early shortage takes priority over a budget gap. A funded order may still arrive too late.

Based on `62a7c42335868efa76b2021c98efa860dc5a1069`. These diagrams summarize selected source paths. They do not certify a deployed environment.

| Diagram | PNG | Editable SVG |
| --- | --- | --- |
| Workflow Light | [Open](workflow-light.png) | [Edit](workflow-light.svg) |
| Workflow Dark | [Open](workflow-dark.png) | [Edit](workflow-dark.svg) |
| Linkedin | [Open](linkedin.png) | [Edit](linkedin.svg) |

[Shared diagram data](diagram.json) defines the labels, order, branches and source keys for both themes. The SVGs retain text. The PNGs preserve the intended typography.

## Reading the arrows

The rows below pair each transition with its implementation references. Numbers refer to the source table. Dashed connectors show conditional paths or related outcomes.

| View | From | To | Condition or operation | Sources |
| --- | --- | --- | --- | --- |
| Workflow | Inventory CSV | Forecast demand | Weight four weeks | 1, 2 |
| Workflow | Forecast demand | Fund cartons | Order by urgency | 2, 3 |
| Workflow | Fund cartons | Purchase plan | Export CSV | 2, 3, 4 |
| Branch | Inventory CSV | Show error | Invalid row · Keep prior results | 1 |
| Branch | Forecast demand | Expedite | Early shortage · Before lead time | 2, 3 |
| Branch | Fund cartons | Budget gap | Short on cash · Cartons unfunded | 2, 3 |
| Branch | Purchase plan | Reorder or covered | Fully funded, safe · Check units needed | 3, 4 |
| Overview | Read stock and sales | Spot early shortages | Compare stock with incoming shipments. | 1, 2, 3, 4 |
| Overview | Spot early shortages | Allocate the budget | Fund whole cartons in urgency order. | 1, 2, 3, 4 |

## Source references

| Key | Responsibility | Files at the reviewed revision |
| --- | --- | --- |
| 1 | Input validation | [app.js L40–47](../../app.js#L40-L47) · [app.js L113–128](../../app.js#L113-L128) · [engine.js L4–18](../../engine.js#L4-L18) |
| 2 | Demand | [engine.js L18–38](../../engine.js#L18-L38) |
| 3 | Allocation | [engine.js L39–48](../../engine.js#L39-L48) |
| 4 | Export | [engine.js L50–57](../../engine.js#L50-L57) · [app.js L113–130](../../app.js#L113-L130) |

## Boundaries

- OFFLINE · CARTON PLANNING. An early shortage takes priority over a budget gap. A funded order may still arrive too late.
