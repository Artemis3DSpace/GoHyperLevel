import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

if (typeof (globalThis as any).localStorage === 'undefined') {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
}

const ROOT = resolve(__dirname, '..');

describe('Apollo.io Companies port (/app/find-companies) & preserved Open Mercato (/app/crm-companies)', () => {
  it('routes /app/find-companies to ApolloCompaniesPage while preserving Open Mercato Companies at /app/crm-companies', () => {
    const routesSrc = readFileSync(resolve(ROOT, 'web/src/gtm/routes.ts'), 'utf8');
    const mainSrc = readFileSync(resolve(ROOT, 'web/src/main.tsx'), 'utf8');

    expect(routesSrc).toContain("import('../pages/ApolloCompanies')");
    expect(routesSrc).toContain("'find-companies': [ApolloCompaniesPage, CompanyProfileVerbatimPage]");
    expect(routesSrc).toContain("'crm-companies': [FindCompaniesVerbatimPage, FindCompaniesCreateVerbatimPage, CompanyProfileVerbatimPage]");

    expect(mainSrc).toContain("case 'find-companies':");
    expect(mainSrc).toContain('<ApolloCompaniesPage />');
    expect(mainSrc).toContain("case 'crm-companies':");
    expect(mainSrc).toContain('<FindCompaniesVerbatimPage />');
  });

  it('scopes all Apollo Companies CSS rules strictly under .ap-companies-root with zero global bleed', () => {
    const css = readFileSync(resolve(ROOT, 'web/src/pages/apollo-companies.css'), 'utf8');
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const selectorBlocks = stripped.match(/^[^{}@]+\{/gm) ?? [];
    expect(selectorBlocks.length).toBeGreaterThan(20);
    for (const block of selectorBlocks) {
      const selectors = block
        .replace(/\{$/, '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const sel of selectors) {
        expect(sel.startsWith('.ap-companies-root')).toBe(true);
      }
    }
  });

  it('strips hardcoded Apollo.io chrome, Anna/AJ persona, and app.apollo.io links', () => {
    const src = readFileSync(resolve(ROOT, 'web/src/pages/ApolloCompanies.tsx'), 'utf8');
    expect(src).not.toContain('Hey Anna');
    expect(src).not.toContain('app.apollo.io');
    expect(src).not.toContain('View plans');
    expect(src).toContain('Open Mercato Companies');
    expect(src).toContain('/app/crm-companies');
  });

  it('maps UI company filters cleanly into Treg Apollo.io organization search params (£0 pure helper)', async () => {
    const { buildTregApolloCompanyParams, EMPTY_COMPANY_FILTERS } = await import('../web/src/pages/ApolloCompanies');
    const params = buildTregApolloCompanyParams({
      ...EMPTY_COMPANY_FILTERS,
      query: 'Nordic',
      company: 'Northern Light',
      lookalikeDomain: 'https://www.stripe.com/pricing',
      location: 'Berlin',
      employees: ['11-50', '51-200'],
      industryKeywords: 'SaaS, Digital',
      revenue: '$1M-$10M',
      technologies: 'HubSpot, AWS',
      funding: 'Series A',
      intent: 'CRM migration',
      lifecycleStages: ['customer'],
    });

    expect(params).toEqual({
      query: 'Nordic',
      q_organization_name: 'Northern Light',
      similar_to_domain: 'stripe.com',
      organization_locations: ['Berlin'],
      organization_num_employees_ranges: ['11-50', '51-200'],
      q_organization_keyword_tags: ['SaaS', 'Digital'],
      revenue_range: '$1M-$10M',
      currently_using_any_of_technology_uids: ['HubSpot', 'AWS'],
      organization_latest_funding_stage_cd: ['Series A'],
      intent_topics: ['CRM migration'],
      lifecycle_stages: ['customer'],
    });
  });

  it('parses natural-language AI prompts and builds valid RFC-4180 CSV exports', async () => {
    const { parseCompanyAiPrompt, buildCompaniesCsv, EMPTY_COMPANY_FILTERS } = await import('../web/src/pages/ApolloCompanies');
    const parsed = parseCompanyAiPrompt('SaaS companies in Berlin with 11-50 employees using HubSpot', EMPTY_COMPANY_FILTERS);
    expect(parsed.location).toBe('Berlin');
    expect(parsed.employees).toContain('11-50');
    expect(parsed.technologies).toBe('HubSpot');
    expect(parsed.industryKeywords).toBe('SaaS');

    const csv = buildCompaniesCsv([
      {
        id: 'co1',
        name: 'Northern Light, Inc.',
        initials: 'NL',
        domain: 'northernlight.example',
        website: 'https://northernlight.example',
        industry: 'Digital Agency',
        location: 'Berlin, Germany',
        employees: '11-50',
        phone: '+49 30 1234',
        lifecycleStage: 'customer',
        description: 'Says "hello"',
        contactCount: 12,
        saved: true,
        revenue: '',
        technologies: '',
        funding: '',
        createdAt: '',
        updatedAt: '',
      },
    ]);
    expect(csv).toContain('"Northern Light, Inc."');
    expect(csv).toContain('"Says ""hello"""');
    expect(csv).toContain('northernlight.example');
  });
});
