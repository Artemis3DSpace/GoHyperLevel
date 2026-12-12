import { useState } from 'react';
import { defaultInput } from '../../../server/services/calc-engine';
import { EST_YEARS, SOLI_FREIGRENZE } from '../../../server/services/calc-tax';
import { Chk, N, NumList, Sec, Sel, T, useCalc } from './CalcKit';

/**
 * The input panel of the Gewinnrechner: seven groups that edit the engine's JSON input field by field. Every number
 * field shows the unit and – as a tooltip – the description of calc-spec.ts; lists (Tarife, Add-ons, Zahlungsarten …)
 * can grow and shrink within the limits of the spec.
 */

const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const pct = (v: number) => `${Math.round(v * 10) / 10}`;

function Remove({ onClick, label, disabled }: { onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" className="icon-btn" onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      ✕
    </button>
  );
}

// --- Preismodell -------------------------------------------------------------------------------------------------------

function Plans() {
  const { input, update } = useCalc();
  const plans = input.pricing.plans;
  const total = sum(plans.map((p) => p.mix));
  // Plans fold away (a model with six tariffs is long); the first one starts open.
  const [open, setOpen] = useState<number[]>([0]);
  const move = (i: number, d: number) => {
    update((x) => {
      const j = i + d;
      if (j < 0 || j >= x.pricing.plans.length) return;
      [x.pricing.plans[i], x.pricing.plans[j]] = [x.pricing.plans[j], x.pricing.plans[i]];
      if (x.matrix.plan_index === i) x.matrix.plan_index = j;
      else if (x.matrix.plan_index === j) x.matrix.plan_index = i;
    });
    setOpen([i + d]);
  };
  const price = (v: number) => `${new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format(v)} €`;
  return (
    <>
      {plans.map((pl, i) => (
        <details
          className="calc-plan"
          key={i}
          open={open.includes(i)}
          data-tour={i === 0 ? 'calc-plan-first' : undefined}
          onToggle={(e) => {
            const on = (e.currentTarget as HTMLDetailsElement).open;
            setOpen((o) => (on ? (o.includes(i) ? o : [...o, i]) : o.includes(i) ? o.filter((x) => x !== i) : o));
          }}
        >
          <summary>
            <span className="calc-plan-no">{i + 1}</span>
            <strong>{pl.name || `Plan ${i + 1}`}</strong>
            <span className="muted small">
              {price(pl.base_price)}
              {pl.unit_price > 0 ? ` + ${price(pl.unit_price)}/unit` : ''} · {pct(pl.mix)} % of customers
            </span>
          </summary>
          <div className="calc-plan-body">
            <div className="calc-plan-head">
              <T p={`pricing.plans.${i}.name`} label="Plan name" />
              <span className="calc-plan-tools">
                <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" title="Move up">
                  ↑
                </button>
                <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === plans.length - 1} aria-label="Move down" title="Move down">
                  ↓
                </button>
                <Remove
                  label={`Remove plan ${pl.name || i + 1}`}
                  disabled={plans.length < 2}
                  onClick={() => {
                    update((x) => {
                      x.pricing.plans.splice(i, 1);
                      x.matrix.plan_index = Math.min(x.matrix.plan_index, x.pricing.plans.length - 1);
                    });
                    setOpen([0]);
                  }}
                />
              </span>
            </div>
            <div className="calc-grid-f">
              <N p={`pricing.plans.${i}.mix`} label="Customer share" />
              <N p={`pricing.plans.${i}.base_price`} label="Base price" />
              <N p={`pricing.plans.${i}.included_units`} label="Included units" unit="pcs" />
              <N p={`pricing.plans.${i}.unit_price`} label="Per extra unit" />
              <N p={`pricing.plans.${i}.cap`} label="Cap (0 = none)" />
              <N p={`pricing.plans.${i}.setup_fee`} label="One-off setup" />
              <N p={`pricing.plans.${i}.users`} label="Users per customer" unit="users" />
              <N p={`pricing.plans.${i}.avg_units`} label="Avg units (0 = default)" unit="pcs" />
              <N p={`pricing.plans.${i}.extra_cost`} label="Extra costs" />
              <T p={`pricing.plans.${i}.note`} label="Note" wide />
            </div>
          </div>
        </details>
      ))}
      <div className="calc-list-foot">
        <button
          type="button"
          className="btn secondary small"
          disabled={plans.length >= 12}
          data-tour="calc-plan-add"
          onClick={() => {
            update((x) => {
              const base = defaultInput().pricing.plans[0];
              x.pricing.plans.push({ ...base, name: `Plan ${x.pricing.plans.length + 1}`, mix: 10 });
            });
            setOpen((o) => [...o, plans.length]);
          }}
        >
          + Add plan
        </button>
        <span className={`small ${Math.abs(total - 100) > 0.5 ? 'calc-warn' : 'muted'}`}>Share total: {pct(total)} %{Math.abs(total - 100) > 0.5 ? ' – scaled to 100 %' : ''}</span>
      </div>
    </>
  );
}

function Addons() {
  const { input, update } = useCalc();
  const list = input.pricing.addons;
  return (
    <>
      {list.map((a, i) => (
        <div className="calc-row" key={i}>
          <T p={`pricing.addons.${i}.name`} label="Add-on" />
          <N p={`pricing.addons.${i}.price`} label="Price" />
          <N p={`pricing.addons.${i}.take_rate`} label="Take-up rate" />
          <Chk p={`pricing.addons.${i}.per_unit`} label="per unit" />
          <Remove label={`Remove add-on ${a.name}`} onClick={() => update((x) => void x.pricing.addons.splice(i, 1))} />
        </div>
      ))}
      <button type="button" className="btn secondary small" disabled={list.length >= 12} onClick={() => update((x) => void x.pricing.addons.push({ name: `Add-on ${x.pricing.addons.length + 1}`, price: 19, take_rate: 10, per_unit: false }))}>
        + Add-on
      </button>
    </>
  );
}

function PricingSection() {
  return (
    <Sec title="Pricing model" tour="calc-pricing" open hint="Plans, tiers, discount">
      <Sel
        p="pricing.price_basis"
        label="All prices are"
        options={[
          ['net', 'Net (ex VAT)'],
          ['gross', 'Gross (incl. VAT)'],
        ]}
      />
      <p className="muted small calc-note">Per plan: base price plus tier price per unit beyond the included amount, capped by the ceiling. Units are locations, seats or customer accounts.</p>
      <Plans />
      <h4>Annual billing</h4>
      <div className="calc-grid-f">
        <N p="pricing.annual.share" label="Pay yearly" />
        <N p="pricing.annual.discount" label="Discount" />
      </div>
      <h4>Add-ons</h4>
      <Addons />
    </Sec>
  );
}

// --- Kunden -------------------------------------------------------------------------------------------------------------

function UnitMix() {
  const { input, update } = useCalc();
  const list = input.customers.unit_mix;
  const total = sum(list.map((u) => u.share));
  return (
    <>
      {list.map((_, i) => (
        <div className="calc-row" key={i}>
          <N p={`customers.unit_mix.${i}.units`} label="Units" unit="pcs" />
          <N p={`customers.unit_mix.${i}.share`} label="Share of customers" />
          <Remove label="Remove row" onClick={() => update((x) => void x.customers.unit_mix.splice(i, 1))} />
        </div>
      ))}
      <div className="calc-list-foot">
        <button type="button" className="btn secondary small" disabled={list.length >= 12} onClick={() => update((x) => void x.customers.unit_mix.push({ units: 1, share: 0 }))}>
          + Distribution
        </button>
        {list.length > 0 && <span className={`small ${Math.abs(total - 100) > 0.5 ? 'calc-warn' : 'muted'}`}>Total: {pct(total)} %</span>}
      </div>
    </>
  );
}

function CustomersSection() {
  return (
    <Sec title="Customers" tour="calc-customers" open hint="Count, churn, growth">
      <div className="calc-grid-f">
        <N p="customers.count" label="Paying customers" />
        <N p="customers.avg_units" label="Avg units per customer" unit="pcs" />
        <N p="customers.churn" label="Churn rate" />
        <N p="customers.max_lifetime_months" label="Maximum term" />
        <N p="customers.b2b_share" label="Business customers" />
        <N p="customers.eu_share" label="Customers elsewhere in the EU" />
      </div>
      <h4>Unit distribution</h4>
      <p className="muted small calc-note">More precise than an average: caps and included units are not linear. Leave empty = all customers use the average.</p>
      <UnitMix />
      <h4>Growth (for the forecast)</h4>
      <div className="calc-grid-f">
        <N p="customers.growth.start" label="Customers at start" />
        <N p="customers.growth.monthly_new" label="New customers per month" />
        <N p="customers.growth.monthly_new_growth" label="New-customer growth" />
        <N p="customers.growth.months" label="Forecast length" />
      </div>
    </Sec>
  );
}

// --- Umsatzsteuer, Kosten -------------------------------------------------------------------------------------------------

function VatSection() {
  const { input } = useCalc();
  return (
    <Sec title="VAT" tour="calc-vat" hint="19 / 7 / 0 %, Kleinunternehmer scheme">
      <Chk p="vat.kleinunternehmer" label="Small-business scheme (§ 19 UStG): no VAT charged, no input VAT" />
      <div className="calc-grid-f">
        <Sel
          p="vat.rate"
          label="Domestic tax rate"
          options={[
            ['19', '19 %'],
            ['7', '7 %'],
            ['0', '0 %'],
          ]}
        />
        <N p="vat.eu_b2c_rate" label="VAT for EU private customers" />
        {input.vat.kleinunternehmer && <N p="vat.input_rate" label="Input VAT on purchases" />}
      </div>
      <p className="muted small calc-note">EU business customers pay without German VAT (reverse charge); EU private customers pay their country’s VAT. Payment fees apply to the gross amount.</p>
    </Sec>
  );
}

function Methods() {
  const { input, update } = useCalc();
  const list = input.costs.variable.payment.methods;
  const total = sum(list.map((m) => m.share));
  return (
    <>
      {list.map((m, i) => (
        <div className="calc-plan slim" role="group" aria-label={`Payment method ${m.label}`} key={i}>
          <div className="calc-plan-head">
            <T p={`costs.variable.payment.methods.${i}.label`} label="Payment method" />
            <Remove label={`Remove ${m.label}`} onClick={() => update((x) => void x.costs.variable.payment.methods.splice(i, 1))} />
          </div>
          <div className="calc-grid-f">
            <N p={`costs.variable.payment.methods.${i}.share`} label="Share" />
            <N p={`costs.variable.payment.methods.${i}.pct`} label="Fee in €" />
            <N p={`costs.variable.payment.methods.${i}.fixed`} label="Fixed per charge" />
            <N p={`costs.variable.payment.methods.${i}.cap`} label="Fee cap (0 = none)" />
          </div>
        </div>
      ))}
      <div className="calc-list-foot">
        <button type="button" className="btn secondary small" disabled={list.length >= 8} onClick={() => update((x) => void x.costs.variable.payment.methods.push({ label: 'PayPal', share: 0, pct: 2.99, fixed: 0.39, cap: 0 }))}>
          + Payment method
        </button>
        {list.length > 0 && <span className={`small ${Math.abs(total - 100) > 0.5 ? 'calc-warn' : 'muted'}`}>Total: {pct(total)} %</span>}
      </div>
    </>
  );
}

function CostLine({ p, title }: { p: string; title: string }) {
  return (
    <>
      <h5>{title} (€ per month)</h5>
      <div className="calc-grid-f three">
        <N p={`${p}.per_customer`} label="per customer" unit="" compact />
        <N p={`${p}.per_user`} label="per user" unit="" compact />
        <N p={`${p}.per_unit`} label="per unit" unit="" compact />
      </div>
    </>
  );
}

function CostsSection() {
  return (
    <Sec title="Variable costs" tour="calc-costs" hint="Fees, hosting, AI, support">
      <h4>Payment providers</h4>
      <Methods />
      <h4>Costs that rise with each customer</h4>
      <CostLine p="costs.variable.hosting" title="Hosting" />
      <CostLine p="costs.variable.ai" title="AI tokens" />
      <CostLine p="costs.variable.messaging" title="Email/SMS" />
      <h5>Support</h5>
      <div className="calc-grid-f">
        <N p="costs.variable.support.minutes_per_customer" label="Minutes per customer" />
        <N p="costs.variable.support.hourly_rate" label="Hourly rate" />
      </div>
      <h5>Other</h5>
      <div className="calc-grid-f">
        <N p="costs.variable.other.per_customer" label="per customer" />
        <N p="costs.variable.other.pct_of_revenue" label="of net revenue" />
      </div>
      <h5>Partner commission</h5>
      <div className="calc-grid-f">
        <N p="costs.variable.referral.commission_pct" label="Commission" />
        <N p="costs.variable.referral.share" label="Customers via partners" />
      </div>
      <h5>App-Store</h5>
      <div className="calc-grid-f">
        <N p="costs.variable.app_store.fee_pct" label="Store fee" />
        <N p="costs.variable.app_store.share" label="Customers via the store" />
      </div>
    </Sec>
  );
}

function FixedSection() {
  return (
    <Sec title="Fixed costs & acquisition" tour="calc-fixed" hint="per month, CAC">
      <div className="calc-grid-f">
        <N p="costs.fixed.servers_tools" label="Server & Tools" />
        <N p="costs.fixed.salaries" label="Salaries" />
        <N p="costs.fixed.insurance" label="Insurance" />
        <N p="costs.fixed.marketing" label="Marketing" />
        <N p="costs.fixed.other" label="Other" />
        <N p="costs.fixed.one_time" label="One-off investment" />
        <N p="costs.cac" label="Cost per new customer (CAC)" />
      </div>
    </Sec>
  );
}

// --- Steuern ----------------------------------------------------------------------------------------------------------------

const EST_FIELDS: [string, string][] = [
  ['grundfreibetrag', 'Basic allowance'],
  ['zone2_end', 'End of zone 2'],
  ['zone3_end', 'End of zone 3'],
  ['zone4_end', 'Start of wealth tax rate'],
  ['y_a', 'Zone 2: factor y²'],
  ['y_b', 'Zone 2: factor y'],
  ['z_a', 'Zone 3: factor z²'],
  ['z_b', 'Zone 3: factor z'],
  ['z_c', 'Zone 3: amount'],
  ['rate4', 'Top rate (factor)'],
  ['sub4', 'Top rate: subtraction'],
  ['rate5', 'Wealth tax rate (factor)'],
  ['sub5', 'Wealth tax rate: subtraction'],
];

function TaxSection() {
  const { input, set, update } = useCalc();
  const form = input.tax.legal_form;
  const year = input.tax.est.year;
  const builtIn = EST_YEARS[year] && JSON.stringify(EST_YEARS[year]) === JSON.stringify(input.tax.est);
  return (
    <Sec title="Taxes" tour="calc-tax" hint="Income, trade, corporate tax — estimate">
      <p className="calc-disclaimer-s">Estimate only — not tax advice. Simplified: no loss carry-forward, child allowances, or special cases.</p>
      <Sel
        p="tax.legal_form"
        label="Legal form"
        options={[
          ['einzelunternehmen', 'Sole trader / freelancer (income tax)'],
          ['kapitalgesellschaft', 'GmbH / UG (corporation tax)'],
          ['keine', 'No tax (result before tax)'],
        ]}
      />
      {form === 'einzelunternehmen' && (
        <>
          <label className="calc-f" title="2024–2026 are built in; the tariff values below can be edited">
            <span>Tax year for tariff values</span>
            <span className="calc-in">
              <select
                aria-label="Tax year"
                value={builtIn ? String(year) : 'custom'}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  if (!EST_YEARS[y]) return;
                  update((x) => {
                    x.tax.est = { ...EST_YEARS[y] };
                    x.tax.soli.freigrenze = SOLI_FREIGRENZE[y];
                  });
                }}
              >
                {Object.keys(EST_YEARS).map((y) => (
                  <option key={y} value={y}>
                    {y}
                    {Number(y) === 2026 ? ' (current, Steuerfortentwicklungsgesetz)' : ''}
                  </option>
                ))}
                {!builtIn && <option value="custom">Custom</option>}
              </select>
            </span>
          </label>
          <div className="calc-grid-f">
            <Chk p="tax.joint" label="Joint assessment (splitting)" />
            <Chk p="tax.church.enabled" label="Church tax" />
            {input.tax.church.enabled && <N p="tax.church.rate" label="Church tax rate" />}
            <N p="tax.other_income" label="Other income" />
            <N p="tax.deductions" label="Other deductions" />
            <N p="tax.vorsorge_monat" label="Health/pension insurance" />
            <N p="tax.soli.rate" label="Soli" />
            <N p="tax.soli.freigrenze" label="Soli allowance" />
          </div>
          <details className="calc-sub">
            <summary>Edit tariff values § 32a EStG</summary>
            <div className="calc-grid-f">
              {EST_FIELDS.map(([k, l]) => (
                <N key={k} p={`tax.est.${k}`} label={l} />
              ))}
            </div>
            <button type="button" className="btn ghost small" onClick={() => set('tax.est', { ...EST_YEARS[2026] })}>
              Reset to 2026
            </button>
          </details>
        </>
      )}
      {form === 'kapitalgesellschaft' && (
        <div className="calc-grid-f">
          <N p="tax.kst.rate" label="Corporate income tax" />
          <N p="tax.kst.soli_rate" label="Soli on corporation tax" />
          <N p="tax.kst.distribution_pct" label="Distribution to owner" />
          <N p="tax.kst.dividend_rate" label="Tax on distributions" />
        </div>
      )}
      {form !== 'keine' && (
        <>
          <h4>Trade tax (Gewerbesteuer)</h4>
          <Chk p="tax.gewerbesteuer.enabled" label="Calculate trade tax (off for freelancers)" />
          {input.tax.gewerbesteuer.enabled && (
            <div className="calc-grid-f">
              <N p="tax.gewerbesteuer.hebesatz" label="Trade-tax multiplier (Hebesatz)" />
              <N p="tax.gewerbesteuer.messzahl" label="Base rate (Messzahl)" />
              {form === 'einzelunternehmen' && <N p="tax.gewerbesteuer.freibetrag" label="Allowance" />}
              <N p="tax.gewerbesteuer.hinzurechnung" label="Add-backs" />
              {form === 'einzelunternehmen' && <N p="tax.gewerbesteuer.s35_factor" label="§ 35 credit (factor)" />}
            </div>
          )}
        </>
      )}
    </Sec>
  );
}

// --- Matrix ------------------------------------------------------------------------------------------------------------------

function MatrixSection() {
  const { input } = useCalc();
  const cols = input.matrix.columns;
  return (
    <Sec title="Table (matrix)" tour="calc-matrix-settings" hint="Rows and columns">
      <NumList p="matrix.customers" label="Rows: customer counts (separate with ;)" />
      <Sel
        p="matrix.columns"
        label="Columns"
        options={[
          ['price', 'Base prices'],
          ['factor', 'Price factors'],
          ['plan', 'One plan per column'],
        ]}
      />
      {cols === 'price' && <NumList p="matrix.prices" label="Base prices per month" max={12} />}
      {cols === 'factor' && <NumList p="matrix.factors" label="Factors (1 = current prices)" max={12} />}
      {cols !== 'plan' && input.pricing.plans.length > 1 && (
        <Sel p="matrix.plan_index" label="Plan whose price changes" options={input.pricing.plans.map((p, i): [string, string] => [String(i), p.name || `Plan ${i + 1}`])} />
      )}
      <N p="matrix.sensitivity_pct" label="Swing for lever analysis" />
    </Sec>
  );
}

export function CalcInputs() {
  return (
    <div className="calc-sections" data-tour="calc-inputs">
      <PricingSection />
      <CustomersSection />
      <VatSection />
      <CostsSection />
      <FixedSection />
      <TaxSection />
      <MatrixSection />
    </div>
  );
}
