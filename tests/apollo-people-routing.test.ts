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

describe('Apollo-ported Find People & preserved Open Mercato CRM People routing', () => {
  it('routes /app/find-people to ApolloPeoplePage and preserves Open Mercato People on /app/crm-people', () => {
    const mainSrc = readFileSync(resolve(ROOT, 'web/src/main.tsx'), 'utf8');
    const routesSrc = readFileSync(resolve(ROOT, 'web/src/gtm/routes.ts'), 'utf8');

    expect(routesSrc).toContain("import('../pages/ApolloPeople')");
    expect(routesSrc).toContain("'crm-people': [FindPeopleVerbatimPage");

    expect(mainSrc).toContain("case 'find-people':");
    expect(mainSrc).toContain('<ApolloPeoplePage />');
    expect(mainSrc).toContain("case 'crm-people':");
    expect(mainSrc).toContain('<FindPeopleVerbatimPage />');
    expect(mainSrc).toContain('<FindPeopleCreateVerbatimPage />');
    expect(mainSrc).toContain('<PersonProfileVerbatimPage id={id} />');
  });

  it('contains the ported Apollo workspace controls and links to Open Mercato People without legacy Anna/Apollo branding', () => {
    const pageSrc = readFileSync(resolve(ROOT, 'web/src/pages/ApolloPeople.tsx'), 'utf8');

    for (const label of [
      'Find people',
      'Default view',
      'Hide Filters',
      'Search people',
      'Research with AI',
      'Create workflow',
      'Save as new search',
      'Search settings',
      'Total',
      'Net New',
      'Saved',
      'Job Titles',
      'People Lookalikes',
      'Company',
      'Location',
      'Industry &amp; Keywords',
      'Clear all',
      'View 60+ Filters',
      '/app/crm-people',
      'Open Mercato People',
    ]) {
      expect(pageSrc).toContain(label);
    }

    expect(pageSrc).not.toContain('Hey Anna');
    expect(pageSrc).not.toContain('app.apollo.io');
    expect(pageSrc).not.toContain('#/settings/plans/upgrade');
  });

  it('scopes all Apollo People CSS rules strictly under .ap-people-root', () => {
    const cssSrc = readFileSync(resolve(ROOT, 'web/src/pages/apollo-people.css'), 'utf8');
    const lines = cssSrc
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.endsWith('{') && !l.startsWith('@media') && !l.startsWith('/*'));
    expect(lines.length).toBeGreaterThan(20);
    for (const line of lines) {
      expect(line.startsWith('.ap-people-root')).toBe(true);
    }
  });

  it('maps UI filters cleanly to Treg Apollo.io People Search API parameters', async () => {
    const { buildTregApolloParams } = await import('../web/src/pages/ApolloPeople');
    const params = buildTregApolloParams({
      tab: 'total',
      query: 'founder',
      jobTitles: 'CEO, VP Sales',
      company: 'Canal Hotel',
      location: 'Berlin, Germany',
      industryKeywords: 'Services, Trades',
      emailStatus: 'verified',
      employees: ['11-50', '51-200'],
      tags: ['VIP'],
      sources: ['LinkedIn'],
    });

    expect(params).toEqual({
      q_keywords: 'founder',
      person_titles: ['CEO', 'VP Sales'],
      person_locations: ['Berlin', 'Germany'],
      q_organization_name: 'Canal Hotel',
      q_organization_keyword_tags: ['Services', 'Trades'],
      organization_num_employees_ranges: ['11-50', '51-200'],
      contact_email_status: ['verified'],
    });
  });

  it('parses natural-language AI prompts into live PeopleFilters', async () => {
    const { parsePeopleAiPrompt } = await import('../web/src/pages/ApolloPeople');
    const empty = {
      tab: 'total' as const,
      query: '',
      jobTitles: '',
      company: '',
      location: '',
      industryKeywords: '',
      emailStatus: '' as const,
      employees: [],
      tags: [],
      sources: [],
    };
    const r1 = parsePeopleAiPrompt('Designers in Berlin', empty);
    expect(r1.jobTitles).toBe('Designer');
    expect(r1.location).toBe('Berlin');

    const r2 = parsePeopleAiPrompt('CEOs at 11-50 companies with verified email', empty);
    expect(r2.jobTitles).toBe('CEO');
    expect(r2.employees).toContain('11-50');
    expect(r2.emailStatus).toBe('verified');
  });

  it('builds valid RFC-4180 CSV and normalises Treg Apollo.io people results', async () => {
    const { buildPeopleCsv, extractTregPeople } = await import('../web/src/pages/ApolloPeople');
    const csv = buildPeopleCsv([
      {
        id: 'p1',
        fullName: 'Ada, Lovelace',
        initials: 'AL',
        jobTitle: 'CTO',
        company: 'Analytical "Engines"',
        companyDomain: 'analytical.example',
        email: 'ada@analytical.example',
        emailStatus: 'verified',
        phone: '+44 20 1234',
        location: 'London, UK',
        employees: '11-50',
        industry: 'Software',
        source: 'CRM',
        tags: ['saved', 'vip'],
        createdAt: '',
        lastActivityAt: '',
      },
    ]);
    expect(csv).toContain('"Ada, Lovelace"');
    expect(csv).toContain('"Analytical ""Engines"""');
    expect(csv).toContain('saved; vip');

    const tregRows = extractTregPeople({
      people: [
        { first_name: 'Grace', last_name: 'Hopper', title: 'VP Engineering', organization_name: 'Compiler Labs', email: 'grace@compiler.example', city: 'London', country: 'UK' },
      ],
    });
    expect(tregRows).toHaveLength(1);
    expect(tregRows[0].name).toBe('Grace Hopper');
    expect(tregRows[0].company).toBe('Compiler Labs');
    expect(tregRows[0].location).toBe('London, UK');
  });

  it('wires persistent PostgreSQL tags, bulk actions, CSV import, and Treg search endpoint', () => {
    const src = readFileSync(resolve(ROOT, 'web/src/pages/ApolloPeople.tsx'), 'utf8');
    expect(src).toContain('/tags');
    expect(src).toContain('/api/contacts/bulk');
    expect(src).toContain('/api/contacts/import');
    expect(src).toContain('/api/treg/call');
    expect(src).toContain('treg.people.search');
    expect(src).toContain('provider_execution_disabled');
  });
});
