/**
 * Honest status page for Artemis Fusion routes awaiting SingleFile design captures
 * and/or authorised provider wiring. Not a product mock and not marked complete.
 */
export type FusionPendingMeta = {
  title: string;
  section: string;
  reference: string;
  needs: string[];
  notes?: string;
};

export const FUSION_PENDING: Record<string, FusionPendingMeta> = {
  'find-people': {
    title: 'Find People',
    section: 'Prospect & Enrich',
    reference: 'Apollo.io people search (SingleFile capture required)',
    needs: ['apollo people-search HTML capture', 'Treg people-search / enrichment credentials'],
  },
  'find-companies': {
    title: 'Find Companies',
    section: 'Prospect & Enrich',
    reference: 'Apollo.io company search (SingleFile capture required)',
    needs: ['apollo company-search HTML capture', 'Treg company discovery credentials'],
  },
  'buying-intent': {
    title: 'Buying Intent',
    section: 'Prospect & Enrich',
    reference: 'Apollo.io Buying Intent (SingleFile capture required)',
    needs: ['apollo buying-intent HTML capture', 'verified intent / lead-signal providers'],
  },
  lists: {
    title: 'Lists',
    section: 'Prospect & Enrich',
    reference: 'Apollo.io Lists (SingleFile capture required)',
    needs: ['apollo lists HTML capture', 'extend GoHL smart lists / objects'],
    notes: 'CRM Contacts/Companies remain separate operational records.',
  },
  'data-enrichment': {
    title: 'Data Enrichment',
    section: 'Prospect & Enrich',
    reference: 'Apollo.io enrichment (SingleFile capture required)',
    needs: ['apollo enrichment HTML capture', 'Treg provider credentials'],
  },
  'supplier-discovery': {
    title: 'Supplier Discovery',
    section: 'Find Suppliers',
    reference: 'Thomasnet suppliers (SingleFile capture required)',
    needs: ['thomasnet suppliers HTML capture', 'authorised industrial supplier data source'],
  },
  'company-directory': {
    title: 'Company Directory',
    section: 'Find Suppliers',
    reference: 'Thomasnet browse companies (SingleFile capture required)',
    needs: ['thomasnet directory HTML capture', 'authorised directory data source'],
  },
  'product-catalogs': {
    title: 'Product Catalogs',
    section: 'Find Suppliers',
    reference: 'Thomasnet catalogs (SingleFile capture required)',
    needs: ['thomasnet catalogs HTML capture', 'authorised product/supplier data'],
    notes: 'Distinct from Revenue → Products / Online Store (own catalogue).',
  },
  'instant-quotes': {
    title: 'Instant Quotes',
    section: 'Find Suppliers',
    reference: 'Thomasnet Instant Quote (SingleFile capture required)',
    needs: ['thomasnet instant-quote HTML capture', 'authorised quoting service or GoHL RFQ reuse'],
    notes: 'No fabricated prices. No external RFQ without approval.',
  },
  'certification-glossary': {
    title: 'Certification Glossary',
    section: 'Find Suppliers',
    reference: 'Thomasnet certification glossary (SingleFile capture required)',
    needs: ['thomasnet glossary HTML capture', 'independently sourced certification descriptions'],
  },
  'fusion-tables': {
    title: 'Fusion Tables',
    section: 'GTM Engineering',
    reference: 'Clay intelligent tables (SingleFile capture required)',
    needs: ['clay workspace HTML capture', 'extend GoHL objects/lists + Treg enrichment columns'],
  },
};

export function FusionPendingPage({ route }: { route: string }) {
  const meta = FUSION_PENDING[route] ?? {
    title: route,
    section: 'Artemis Fusion',
    reference: 'Pending',
    needs: ['design capture', 'backend wiring'],
  };
  return (
    <div className="page" style={{ maxWidth: 840 }}>
      <header className="page-head">
        <h1>{meta.title}</h1>
        <p className="muted">
          {meta.section} · status: <strong>awaiting reference / credentials</strong> — not a completed feature.
        </p>
      </header>
      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Design reference</div>
        <p className="muted" style={{ margin: 0 }}>
          {meta.reference}
        </p>
        <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>
          Place authenticated SingleFile HTML under <code>references/</code> (gitignored). Do not invent this UI before the
          capture is inspected.
        </p>
      </section>
      <section className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Blocked until</div>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {meta.needs.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        {meta.notes ? (
          <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>
            {meta.notes}
          </p>
        ) : null}
      </section>
      <p className="muted" style={{ fontSize: 13 }}>
        Existing GoHyperLevel CRM and business modules remain available in their navigation groups. Discovery pages will not
        auto-import every search result into CRM.
      </p>
    </div>
  );
}
