# Gewinnrechner (profit calculator)

"What do I earn at which price and how many customers – after VAT, payment fees, running costs, acquisition costs and taxes?" The Gewinnrechner answers that for any pricing model: a flat price per company, per seat, per location with included units, a step price and a cap, size bands by team size (Solo / Team / Firma), agency tiers by client accounts, or a mix of all of them. It was built to price HyperLevel Cloud itself, and works just as well for an agency retainer, a course membership or a craftsman's job.

Where: **Umsatz → Gewinnrechner** (route `/app/calc`). Training for the team: **Akademie → Gewinnrechner: Was bleibt übrig?**.

> **Estimate, not tax advice.** The numbers are a planning aid with simplified assumptions. The tax part is an estimate, not tax advice; the notice is shown on the page, in every API answer and in the CSV export. Have the result checked by your Steuerberater before you rely on it.

What you get:

- **Input panel + six presets** (HyperLevel Staffel, HyperLevel Standort-Modell, SaaS pro Nutzer, Agentur-Retainer, Kurs/Community, Handwerk).
- **One-sentence answer** and the key figures: revenue, after variable costs, EBIT, net profit, break-even, MRR/ARR, customer value (LTV), LTV/CAC, payback.
- **Heatmap matrix** customers × price points with a metric selector (revenue gross/net, after variable costs, EBIT, net profit after taxes, margin), per month or per year. A click on a cell shows its calculation.
- **Waterfall** (payments → VAT → fees → variable → fixed → acquisition → taxes → net profit), **tornado** (which input moves the net profit most) and a **12/24/36-month projection** with customer growth and churn – all hand-made SVG, no chart library.
- **Scenarios** per sub-account: save, reopen, compare up to six side by side, CSV export (German spreadsheet format).
- **API, MCP tools and the HyperLevel Agent** use exactly the same engine, so "what does 300 customers on the Standort-Modell leave me?" gets the same answer in the browser, from a script and from Claude.

Nothing to set up: no credentials, no environment variables, no outgoing requests. The calculation runs in the browser; only saving a scenario talks to the server.

## How a number is calculated

A **cell** is one steady-state month with *N* active customers at one set of prices. Everything is computed per customer and multiplied by *N*, so the matrix, the break-even and the projection all agree.

1. **Customers per plan.** The plans' `mix` values are scaled to 100 %. Within a plan, customers are spread over a **distribution of units** (`customers.unit_mix`, e.g. 35 % with 1 location, 3 % with 30), or the plan's `avg_units`, or `customers.avg_units`. A distribution is more exact than an average because caps and included units do not act linearly.
2. **Price per customer:** `base_price + max(0, units − included_units) × unit_price`, limited by `cap` (0 = no cap). The cap acts **per customer**, not on the average. *Examples:* flat per company = base price only; per seat = base price 0 and a unit price; HyperLevel Standort-Modell = 49 € incl. 3 locations, +10 € each, cap 499 €.
3. **Add-ons** add `price × take_rate` (× units for per-unit add-ons). **Prices are net or gross** (`pricing.price_basis`): a gross price of 119 € is 100 € net at 19 % VAT.
4. **Annual payers:** the share that pays yearly gets `discount` percent off (16.7 % = two months free), so the average revenue drops by `share × discount`. The payment fee is then charged once a year, not twelve times.
5. **Umsatzsteuer.** Domestic customers carry the VAT rate (19 / 7 / 0 %). EU business customers pay **no** German VAT (reverse charge), EU consumers the VAT of their country (one-stop shop, default 21 %). **Kleinunternehmer** (§ 19 UStG) charge no VAT, but cannot deduct input VAT, so purchases cost gross. The VAT is not revenue – the waterfall shows it as the first step.
6. **Payment fees** fall on the **gross** charge: per method `pct × gross + fixed`, limited by `cap`, blended by share (default: Stripe EU cards 1.5 % + 0.25 €). The setup fee is its own charge. Customers who pay through an app store pay no payment fee but the store fee.
7. **Variable costs per month:** hosting, AI tokens and e-mail/SMS (each per customer, per user and per unit), support (minutes × hourly rate), other, partner commission (percent of the net revenue of the referred share) and app-store fees.
8. **Fixed costs** per month, and **CAC** for every new customer. In a steady-state month the new customers are the ones replacing the churn (`N × churn`), so no churn means no acquisition cost – and the **setup fees** come in with the same customers.
9. **EBIT** = net revenue − variable costs − fixed costs − acquisition costs.
10. **Taxes** are computed on the yearly profit (12 × the month) by legal form (below). **Net profit** = EBIT − taxes − Vorsorge (health and pension insurance of a sole proprietor, entered as a monthly amount).

### Key figures

| Figure | Definition |
| --- | --- |
| ARPU | recurring net revenue per customer and month (all plans, units, VAT segments) |
| Contribution per customer | ARPU minus payment fees and variable costs |
| Lifetime | `1 / churn`, at most `max_lifetime_months` |
| LTV | contribution × lifetime + setup fee (net of its fee) |
| LTV / CAC | LTV divided by the cost per new customer (3× or more is the usual rule of thumb) |
| Payback | `(CAC − setup fee) / contribution` months until a new customer has paid for his acquisition |
| Break-even | smallest number of customers with EBIT ≥ 0 – and, separately, with net profit ≥ 0 after taxes and Vorsorge |
| Minimum price | lowest base price of the reference plan at which the chosen customer count reaches EBIT 0 |
| MRR / ARR | recurring net revenue per month / times twelve |

### Projection

`customers(t) = customers(t−1) × (1 − churn) + new(t)`, billed on the customers at the end of the month; `new(t)` starts at `growth.monthly_new` and grows by `growth.monthly_new_growth` percent a month. Taxes are computed per fiscal year of twelve months and spread evenly; the one-time investment (`costs.fixed.one_time`) is deducted in month 1. The **break-even month** is the first month after which the cumulative profit stays at or above zero.

### Tornado

Every lever is moved by ± `matrix.sensitivity_pct` (default 20 %) with everything else fixed, and the yearly net profit is recalculated: customers, prices, churn, units per customer, add-on bookings, payment fees, hosting, AI, e-mail/SMS, support, partner commission, CAC and fixed costs. Bars are sorted by their swing.

## Taxes (estimate)

| Legal form | What is calculated |
| --- | --- |
| *Einzelunternehmen / Freiberufler* | Einkommensteuer by the **§ 32a EStG** Grundtarif (or Splittingtarif for joint assessment) on profit + other income − Vorsorge − deductions, income rounded down to full euros; **Solidaritätszuschlag** with Freigrenze and Milderungszone; optional Kirchensteuer (8 / 9 %); **Gewerbesteuer** with Hebesatz, Freibetrag 24,500 € and the credit against the income tax under **§ 35 EStG** (4.0 × the Messbetrag, at most the Gewerbesteuer and at most the share of the income tax that falls on the business income). Freiberufler pay no Gewerbesteuer: switch it off. With *other income* only the extra tax caused by the profit counts. |
| *GmbH / UG* | Körperschaftsteuer 15 % + Soli 5.5 % on it, Gewerbesteuer without a Freibetrag (and without § 35); optionally the Abgeltungsteuer (25 % + Soli) on the share of the profit that is paid out. A managing director's salary belongs in the fixed costs (*Gehälter*) – the calculator warns when it is 0. |
| *Keine* | no taxes: net profit is the result before taxes |

**Sources and parameters.** The tariff coefficients are plain input fields (*Steuern → Tarifwerte bearbeiten*, `tax.est.*`), so a new year is a data change, not a code change. Built in and labelled by year:

| Year | Grundfreibetrag | Zone 2 ends | Zone 3 ends | Soli-Freigrenze (single) |
| --- | --- | --- | --- | --- |
| 2024 | 11,604 € | 17,005 € | 66,760 € | 18,130 € |
| 2025 | 12,096 € | 17,443 € | 68,480 € | 19,950 € |
| **2026** (default) | 12,348 € | 17,799 € | 69,878 € | 20,350 € |

2025 and 2026 follow the **Steuerfortentwicklungsgesetz** (higher Grundfreibetrag and shifted zone borders; 42 % from the end of zone 3 up to 277,825 €, 45 % above). 2026 is the newest enacted tariff at the time of writing – pick the year in the tax box, or set `tax.est: { year: 2025 }` in the API to load another one. **Check the values against the current BMF notice (Programmablaufplan / Lohnsteuer-Tabellen) before relying on them.**

Reference values the tests assert against an independent implementation of the formula (Grundtarif 2026, zu versteuerndes Einkommen → Einkommensteuer, rounded down to full euros): 15,000 € → 435 €, 30,000 € → 4,217 €, 60,000 € → 14,233 €, 100,000 € → 30,864 €, 300,000 € → 115,529 €.

**What is deliberately not modelled** (all of these change the real bill): Verlustvortrag, Kinderfreibeträge and other allowances (use *Weitere Abzüge*), Hinzurechnungen and Kürzungen beyond a flat amount, Investitionsabzugsbetrag and depreciation, income tax on a managing director's salary, Kirchensteuer on dividends, the Vorauszahlungs schedule, and anything about timing within the year.

## Inputs

The whole input is one JSON object. Everything is optional: missing fields take the defaults below, unknown fields are an **error** (an agent typing `custmers` must not get a silently wrong answer), lists are replaced as a whole, objects merge field by field. `GET /api/calc/schema` returns the same as a JSON Schema (draft 2020-12) with a `description` and `default` on every field. Amounts are euros, "pro Monat" unless noted, percentages are 0–100.

The *Meaning* column is the German text the page shows as a tooltip on each field.

<!-- defaults:start -->
| Field | Type | Unit | Default | Meaning |
| --- | --- | --- | --- | --- |
| `pricing.price_basis` | net \| gross |  | `net` | Prices are net (ex VAT) or gross (incl. German VAT, as end customers see them) |
| `pricing.plans[]` | list |  | `[Standard]` | Plans with customer mix (team-size tiers, agency stages, location model …) |
| `pricing.plans[].name` | text |  | `Standard` | Plan name (e.g. Solo, Team, Agency Pro) |
| `pricing.plans[].mix` | number | % | `100` | Share of customers on this plan; all plan shares are scaled to 100 % |
| `pricing.plans[].base_price` | number | €/month | `49` | Flat price per customer and month (band price, not per seat) |
| `pricing.plans[].included_units` | number |  | `0` | Units included in the base price (locations, seats or customer accounts) |
| `pricing.plans[].unit_price` | number | €/month | `0` | Price per extra unit beyond the included amount (step price) |
| `pricing.plans[].cap` | number | €/month | `0` | Cap: highest monthly price (0 = no cap) |
| `pricing.plans[].setup_fee` | number | € | `0` | One-off setup fee per new customer |
| `pricing.plans[].users` | number |  | `1` | Average users per customer on this plan (for per-user costs) |
| `pricing.plans[].avg_units` | number |  | `0` | Average units per customer on this plan; 0 = use customer settings (distribution or average) |
| `pricing.plans[].extra_cost` | number | €/month | `0` | Extra variable cost per customer of this plan (e.g. white-label app) |
| `pricing.plans[].note` | text |  | – | Note for the plan (e.g. “2–99 users”, “up to 5 clients”) |
| `pricing.annual.share` | number | % | `0` | Share of customers who pay yearly in advance |
| `pricing.annual.discount` | number | % | `16.7` | Discount for annual billing (16.7 % = two months free) |
| `pricing.addons[]` | list |  | `[]` | Add-ons (optional extras) |
| `pricing.addons[].name` | text |  | `Add-on` | Name |
| `pricing.addons[].price` | number | €/month | `0` | Price per month |
| `pricing.addons[].take_rate` | number | % | `0` | Share of customers who book it |
| `pricing.addons[].per_unit` | yes/no |  | `false` | Price is per unit (location/seat) instead of per customer |
| `customers.count` | integer |  | `100` | Paying customers for the single calculation (“What do I earn at … customers?”) |
| `customers.avg_units` | number |  | `1` | Average units (locations/seats/accounts) per customer when no distribution is given |
| `customers.unit_mix[]` | list |  | `[]` | Distribution of units per customer, e.g. 40 % with 1 location, 10 % with 30 (more precise than an average because caps and included units are not linear) |
| `customers.unit_mix[].units` | number |  | `1` | Units |
| `customers.unit_mix[].share` | number | % | `0` | Share of customers |
| `customers.b2b_share` | number | % | `80` | Share of business customers (B2B); matters for VAT on customers elsewhere in the EU |
| `customers.eu_share` | number | % | `0` | Share of customers in other EU countries (B2B: reverse charge without German VAT, B2C: that country’s VAT) |
| `customers.churn` | number | % per month | `3` | Churn rate per month |
| `customers.max_lifetime_months` | number | months | `60` | Cap on customer lifetime for LTV, e.g. when churn is 0 |
| `customers.growth.start` | integer |  | `0` | Customers at the start |
| `customers.growth.monthly_new` | number |  | `10` | New customers per month |
| `customers.growth.monthly_new_growth` | number | % per month | `0` | Growth of new customers per month (e.g. 2 = 2 % more new customers each month) |
| `customers.growth.months` | integer | months | `36` | Forecast length |
| `vat.rate` | number | % | `19` | Domestic VAT rate (19, 7 or 0) |
| `vat.kleinunternehmer` | yes/no |  | `false` | Small-business scheme (§ 19 UStG): no VAT on sales and no input VAT — purchases cost gross |
| `vat.eu_b2c_rate` | number | % | `21` | VAT rate for private customers elsewhere in the EU (One-Stop-Shop, average) |
| `vat.input_rate` | number | % | `19` | Input VAT rate on purchases (relevant for the small-business scheme) |
| `costs.variable.payment.methods[]` | list |  | `[Card (EU)]` | Payment methods with share and fee (indicative — check with the provider); the fee applies to the gross amount per charge |
| `costs.variable.payment.methods[].label` | text |  | `Card (EU)` | Name |
| `costs.variable.payment.methods[].share` | number | % | `100` | Share of payments |
| `costs.variable.payment.methods[].pct` | number | % | `1.5` | Percent of the gross amount (Stripe, EU cards: 1.5 %) |
| `costs.variable.payment.methods[].fixed` | number | € | `0.25` | Fixed amount per charge (Stripe: €0.25) |
| `costs.variable.payment.methods[].cap` | number | € | `0` | Fee cap per charge (0 = none) |
| `costs.variable.hosting.per_customer` | number | €/month | `1` | Hosting: per customer and month |
| `costs.variable.hosting.per_user` | number | €/month | `0` | Hosting: per user and month |
| `costs.variable.hosting.per_unit` | number | €/month | `0` | Hosting: per unit (location/account) and month |
| `costs.variable.ai.per_customer` | number | €/month | `1.5` | AI tokens: per customer and month |
| `costs.variable.ai.per_user` | number | €/month | `0` | AI tokens: per user and month |
| `costs.variable.ai.per_unit` | number | €/month | `0` | AI tokens: per unit (location/account) and month |
| `costs.variable.messaging.per_customer` | number | €/month | `0.5` | Email/SMS: per customer and month |
| `costs.variable.messaging.per_user` | number | €/month | `0` | Email/SMS: per user and month |
| `costs.variable.messaging.per_unit` | number | €/month | `0` | Email/SMS: per unit (location/account) and month |
| `costs.variable.support.minutes_per_customer` | number | min | `5` | Support minutes per customer and month |
| `costs.variable.support.hourly_rate` | number | €/h | `45` | Hourly rate for support (fully loaded) |
| `costs.variable.other.per_customer` | number | €/month | `0` | Other variable costs per customer and month |
| `costs.variable.other.pct_of_revenue` | number | % | `0` | Other variable costs as a percent of net revenue |
| `costs.variable.referral.commission_pct` | number | % | `20` | Commission as a percent of net revenue from referred customers (ongoing) |
| `costs.variable.referral.share` | number | % | `0` | Share of customers who come via partners |
| `costs.variable.app_store.fee_pct` | number | % | `15` | Store fee as a percent of net revenue (Apple/Google: 15–30 %) |
| `costs.variable.app_store.share` | number | % | `0` | Share of customers who pay via an app store (then no payment fees apply) |
| `costs.fixed.servers_tools` | number | €/month | `150` | Servers and software tools |
| `costs.fixed.salaries` | number | €/month | `0` | Salaries incl. on-costs (excluding owner’s draw) |
| `costs.fixed.insurance` | number | €/month | `50` | Insurance |
| `costs.fixed.marketing` | number | €/month | `500` | Marketing (ongoing) |
| `costs.fixed.other` | number | €/month | `100` | Other fixed costs (bookkeeping, office …) |
| `costs.fixed.one_time` | number | € | `0` | One-off start-up investment (forecast only; deducted in the first month) |
| `costs.cac` | number | € | `150` | Cost per new customer (CAC: ads, sales, onboarding) |
| `tax.legal_form` | einzelunternehmen \| kapitalgesellschaft \| keine |  | `einzelunternehmen` | Legal form: sole trader (income tax), GmbH/UG (corporation tax), or no tax (result before tax) |
| `tax.est.year` | integer |  | `2026` | Assessment year for tariff values (label only; 2024–2026 are built in; “year” alone loads the values) |
| `tax.est.grundfreibetrag` | number | € | `12348` | Basic allowance: no tax up to this amount |
| `tax.est.zone2_end` | number | € | `17799` | End of the first progression zone |
| `tax.est.zone3_end` | number | € | `69878` | End of the second progression zone (top rate applies after this) |
| `tax.est.zone4_end` | number | € | `277825` | From here the wealth tax rate applies |
| `tax.est.y_a` | number |  | `914.51` | Zone 2: coefficient of y² ((a·y + b)·y) |
| `tax.est.y_b` | number |  | `1400` | Zone 2: coefficient of y |
| `tax.est.z_a` | number |  | `173.1` | Zone 3: coefficient of z² ((a·z + b)·z + c) |
| `tax.est.z_b` | number |  | `2397` | Zone 3: coefficient of z |
| `tax.est.z_c` | number |  | `1034.87` | Zone 3: constant amount |
| `tax.est.rate4` | number |  | `0.42` | Top rate as a factor (0.42) |
| `tax.est.sub4` | number | € | `11135.63` | Top rate: amount to subtract |
| `tax.est.rate5` | number |  | `0.45` | Wealth tax rate as a factor (0.45) |
| `tax.est.sub5` | number | € | `19470.38` | Wealth tax rate: amount to subtract |
| `tax.soli.rate` | number | % | `5.5` | Percent of income tax |
| `tax.soli.freigrenze` | number | € | `20350` | Income-tax exemption threshold (single assessment; doubled for joint assessment) |
| `tax.soli.milderung` | number | % | `11.9` | Relief zone: at most this percent of the amount above the exemption threshold |
| `tax.church.enabled` | yes/no |  | `false` | Calculate church tax |
| `tax.church.rate` | number | % | `9` | Percent of income tax (8 in Bavaria and Baden-Württemberg, otherwise 9) |
| `tax.joint` | yes/no |  | `false` | Joint assessment (splitting tariff) instead of single assessment |
| `tax.other_income` | number | €/year | `0` | Other taxable income per year (e.g. salary, partner); profit is added on top |
| `tax.deductions` | number | €/year | `0` | Other deductions per year (special expenses, allowances) beside provisions |
| `tax.vorsorge_monat` | number | €/month | `0` | Health, care and pension insurance as a fixed monthly amount (sole traders only; reduces tax and profit) |
| `tax.gewerbesteuer.enabled` | yes/no |  | `true` | Calculate trade tax (freelancers pay none: turn off) |
| `tax.gewerbesteuer.hebesatz` | number | % | `400` | Municipal multiplier (Hebesatz) |
| `tax.gewerbesteuer.messzahl` | number | % | `3.5` | Base rate (Messzahl) |
| `tax.gewerbesteuer.freibetrag` | number | €/year | `24500` | Allowance for sole traders (corporations have none) |
| `tax.gewerbesteuer.hinzurechnung` | number | €/year | `0` | Add-backs to trade income per year |
| `tax.gewerbesteuer.s35_factor` | number |  | `4` | Credit against income tax under § 35 EStG: multiple of the measurement amount (sole traders) |
| `tax.kst.rate` | number | % | `15` | Corporation tax |
| `tax.kst.soli_rate` | number | % | `5.5` | Solidarity surcharge on corporation tax |
| `tax.kst.distribution_pct` | number | % | `0` | Share of after-tax profit distributed to the owner |
| `tax.kst.dividend_rate` | number | % | `25` | Withholding tax on distributions (plus soli on that) |
| `matrix.customers` | list |  | `[10,25,50,100,250,500,1000,5000]` | Rows: customer counts |
| `matrix.columns` | price \| factor \| plan |  | `price` | Columns: price = base price of plan “plan_index”, factor = all prices scaled by a factor, plan = one plan per column |
| `matrix.prices` | list | €/month | `[29,49,79,99,149]` | Columns when columns=price: base prices per month |
| `matrix.factors` | list |  | `[0.6,0.8,1,1.25,1.5]` | Columns when columns=factor: price factors (1 = current prices) |
| `matrix.plan_index` | integer |  | `0` | Plan (0 = first) whose base price is replaced when columns=price |
| `matrix.sensitivity_pct` | number | % | `20` | Swing for the sensitivity analysis (tornado) |
<!-- defaults:end -->

## Presets

All numbers are examples; replace them with your own.

| Preset | Idea |
| --- | --- |
| **HyperLevel Staffel (Vorschlag)** | Solo 49 € (1 user), Team 99 € (2–99 users), Firma 199 € (100+), each with included locations, a step price per extra location and a cap; agency tiers Start 99 € (up to 5 client accounts), Pro 249 € (unlimited, white-label) and SaaS 449 € (resell + own app); customer mix 50 / 35 / 10 / 3 / 1.5 / 0.5 % |
| **HyperLevel Standort-Modell** | 49 € per company incl. 3 locations, +10 € per extra location, cap 499 €; a distribution of locations per customer shows how the cap works |
| **SaaS pro Nutzer** | classic per-seat subscription: 12 € per user and month, 8 users on average, GmbH |
| **Agentur-Retainer** | packages 1,500 / 2,500 / 4,500 € plus a setup fee; the work is support minutes × hourly rate; columns are the packages |
| **Kurs/Community** | membership at 29 € gross for consumers, annual discount, EU customers, card / PayPal / direct debit, a coaching add-on |
| **Handwerk** | jobs per month as "customers" (churn 100 % = every job is new), the job value as the setup fee, labour and material as costs |

## Scenarios, comparison, export

**Als Szenario speichern** stores the complete input (with a name and a note) for the sub-account – up to 200. **Szenarien** lists them with their key figures, reopens one (`/app/calc/<id>`) and compares up to six side by side: every key figure per scenario, the difference to the first one and the best value per row. The comparison is recalculated with the current engine. **CSV** exports the matrix (one row per customers × price, per month and per year, `;` separated, decimal comma, UTF-8 with BOM for German Excel). **JSON** copies the input for the API or the agent.

Unsaved work is kept in your browser (per sub-account, never sent anywhere), so a reload does not lose it.

## API

Sub-account routes: login with `x-location-id`, a sub-account API key, or an agency key with `x-location-id`. **Rights:** the area *Rechnungen & Produkte* (`payments`) for every route; a client login without it gets `403`. Scenarios belong to one sub-account – another account's id is `404`. Calculations (`run`, `breakeven`, `compare`) change nothing and leave no audit entry; saving, changing and deleting a scenario do. Read-only agency keys cannot call the POST routes (the same limit as every other computed endpoint).

| Route | What |
| --- | --- |
| `GET /api/calc/schema` | JSON Schema of the input with descriptions and defaults |
| `GET /api/calc/presets`, `GET /api/calc/presets/:key` | the six presets; with `:key` the complete input |
| `POST /api/calc/run` | `{preset?, scenario_id?, input?, customers?, column?, sensitivity?, compact?, metric?, period?}` → headline, warnings, the matrix (rows × columns), unit economics and break-even per column and the **focus** (`customers` at the configured prices, or at the matrix column `column`: cell with month and year lines, taxes, waterfall, projection, optional tornado). `compact: true` returns one matrix metric (`metric`: `revenue_gross`, `revenue_net`, `contribution`, `ebit`, `net_profit`, `margin`; `period`: `month` \| `year`) plus the assumptions – what agents get |
| `POST /api/calc/breakeven` | same inputs, plus `target_net_profit_month` → break-even customers per price column (before and after taxes), minimum price for `customers`, and with a target the customers or the price needed |
| `GET/POST /api/calc/scenarios` | list with key figures / save `{name, note?, preset?, input?}` |
| `GET/PATCH/DELETE /api/calc/scenarios/:id` | open / change `{name?, note?, input?}` (input is a partial over the stored one) / delete |
| `POST /api/calc/scenarios/:id/run` | run with temporary changes: `{input?, customers?, column?, sensitivity?, compact?}` |
| `POST /api/calc/compare` | `{ids: [2–6 scenario ids]}` → key figures side by side |
| `GET /api/calc/scenarios/:id/export.csv` | the matrix as CSV (recorded as an export in the audit log) |

Errors are German and specific: `Ungültige Eingabe: customers.churn: muss zwischen 0 und 100 liegen`.

```bash
curl -s https://office.example.com/api/calc/run \
  -H "authorization: Bearer $KEY" -H "x-location-id: $LOCATION" -H 'content-type: application/json' \
  -d '{"preset":"gohigh-standort","customers":500,"compact":true}'
```

## MCP tools and the HyperLevel Agent

| Tool | What |
| --- | --- |
| `ghl_calc_run` | calculate (preset, saved scenario or own input): headline, key figures, one matrix metric, top levers, assumptions. Read-only; `location_id` is optional for agency keys |
| `ghl_calc_breakeven` | break-even per price, minimum price, and customers / price for a target net profit per month |
| `ghl_calc_scenarios_list` | saved scenarios with key figures, and the presets |
| `ghl_calc_scenario_run` | recalculate a scenario with changes, or compare it with others (`compare_with`) |
| `ghl_calc_scenario_save` | save a new scenario or change one (a write: the HyperLevel Agent asks for confirmation as usual) |

The tool descriptions double as the **agent hint**: they say when to use the calculator (price, profit, margin, break-even, customer value, "what is left?"), list the input fields, and tell the agent to quote the key figures **and the assumptions**, to ask when price or customer count is missing instead of guessing, and to add *Estimate, not tax advice*. Results carry a `link` (`/app/calc/<id>`), which the in-app agent shows as an "Öffnen" button. Examples to ask:

- "Was bleibt bei 300 Kunden im HyperLevel Standort-Modell nach allen Kosten und Steuern übrig?"
- "Ab wie vielen Kunden bin ich mit der HyperLevel Staffel im Plus?"
- "Welcher Grundpreis bringt bei 200 Kunden 5.000 € Nettogewinn im Monat?"
- "Vergleiche meine gespeicherten Szenarien."

The page has buttons that put these questions into the agent. Mobile API (native app, read-only): `GET /api/mobile/calc/scenarios?location=` and `POST /api/mobile/calc/scenarios/:id/run` `{location_id, customers?, input?}` – see [docs/api.md](api.md).

## For self-hosters

- Nothing to configure and no credentials: the module ships with HyperLevel, creates its table (`calc_scenarios`) on start and uses no outside service. The HyperLevel Agent needs an AI connection like for everything else ([docs/agent.md](agent.md)); the calculator itself does not.
- Access follows the member areas: give a client login the area *Rechnungen & Produkte* to let it use the calculator. With SaaS plans the area is the one the plan gates.
- Scenarios contain no personal data (only your own prices and costs); they are deleted with the sub-account. They are not part of the GDPR contact export.

## For developers

The engine is pure TypeScript without imports from the app: `server/services/calc-engine.ts` (cells, break-even, projection, waterfall, tornado, CSV), `calc-spec.ts` (the declarative input: defaults, JSON Schema, validation and the table below), `calc-tax.ts` (the tax functions), `calc-presets.ts`, `calc-summary.ts` (key figures, comparison, compact answers, targets). The browser imports the same files, which keeps page, API and tools identical, and makes the engine packageable as a plugin later. `tests/calc-engine.test.ts` covers the maths (price models, VAT, fees, taxes with reference values, break-even, projection, matrix), `tests/calc-api.test.ts` the API, rights, isolation, MCP tools and app endpoints. This page's defaults table is generated: change a default in `calc-spec.ts` and the test tells you to refresh it.
