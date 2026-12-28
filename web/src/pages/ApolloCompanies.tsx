import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, api } from '../api';
import { useSession } from '../session';
import { Link, navigate, toast } from '../ui';
import './apollo-companies.css';

interface RawCompany {
  id: string;
  name?: string | null;
  domain?: string | null;
  industry?: string | null;
  size?: string | null;
  phone?: string | null;
  website?: string | null;
  address?: string | null;
  postal_code?: string | null;
  city?: string | null;
  country?: string | null;
  lifecycle_stage?: string | null;
  description?: string | null;
  custom?: Record<string, unknown> | string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

interface RawContact {
  id: string;
  company?: string | null;
  company_id?: string | null;
  email?: string | null;
}

export interface EnrichedCompany {
  id: string;
  name: string;
  initials: string;
  domain: string;
  website: string;
  industry: string;
  location: string;
  employees: string;
  phone: string;
  lifecycleStage: string;
  description: string;
  contactCount: number;
  saved: boolean;
  revenue: string;
  technologies: string;
  funding: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyFilters {
  tab: 'total' | 'net_new' | 'saved';
  query: string;
  company: string;
  lookalikeDomain: string;
  location: string;
  employees: string[];
  industryKeywords: string;
  websiteVisitors: '' | 'has_website';
  lifecycleStages: string[];
  revenue: string;
  technologies: string;
  funding: string;
  intent: string;
}

interface SavedCompanySearch {
  id: string;
  name: string;
  filters: CompanyFilters;
  createdAt: string;
}

interface TregCompanyResult {
  name: string;
  domain?: string;
  website?: string;
  industry?: string;
  location?: string;
  employees?: string;
  description?: string;
}

type SortKey = 'name_asc' | 'name_desc' | 'contacts_desc' | 'employees_desc' | 'newest';
type ViewMode = 'default' | 'compact' | 'ai_prompt';

const EMPLOYEE_BUCKETS = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'];
const LIFECYCLE_BUCKETS = ['lead', 'subscriber', 'mql', 'sql', 'opportunity', 'customer', 'evangelist'];

const AI_CRITERIA_CHIPS: Array<{ label: string; snippet: string }> = [
  { label: 'Industry', snippet: 'in SaaS software' },
  { label: 'Headcount', snippet: 'with 11-50 employees' },
  { label: 'Revenue', snippet: 'revenue $1M-$10M' },
  { label: 'Location', snippet: 'in Berlin' },
  { label: 'Technologies', snippet: 'using HubSpot' },
  { label: 'Funding', snippet: 'Series A funded' },
  { label: 'Intent', snippet: 'hiring sales' },
];

export const EMPTY_COMPANY_FILTERS: CompanyFilters = {
  tab: 'total',
  query: '',
  company: '',
  lookalikeDomain: '',
  location: '',
  employees: [],
  industryKeywords: '',
  websiteVisitors: '',
  lifecycleStages: [],
  revenue: '',
  technologies: '',
  funding: '',
  intent: '',
};

function parseCustom(raw: RawCompany['custom']): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' ? raw : {};
}

function pickStr(obj: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return '';
}

function makeInitials(name: string, domain: string): string {
  const parts = (name || domain || 'CO').trim().split(/s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0] || 'CO').slice(0, 2).toUpperCase();
}

function cleanDomain(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/.*$/, '')
    .toLowerCase();
}

function employeeRank(size: string): number {
  const s = (size || '').trim();
  const idx = EMPLOYEE_BUCKETS.indexOf(s);
  if (idx >= 0) return idx + 1;
  const num = parseInt(s.replace(/[^0-9]/g, ''), 10);
  if (!Number.isFinite(num)) return 0;
  if (num > 1000) return 6;
  if (num > 500) return 5;
  if (num > 200) return 4;
  if (num > 50) return 3;
  if (num > 10) return 2;
  return 1;
}

/**
 * Pure mapper from UI filters to Treg Apollo.io organization search parameters.
 * Kept pure & exported for unit tests and live payload preview (£0 spend).
 */
export function buildTregApolloCompanyParams(filters: CompanyFilters): Record<string, unknown> {
  return {
    ...(filters.query.trim() ? { query: filters.query.trim() } : {}),
    ...(filters.company.trim() ? { q_organization_name: filters.company.trim() } : {}),
    ...(filters.lookalikeDomain.trim() ? { similar_to_domain: cleanDomain(filters.lookalikeDomain) } : {}),
    ...(filters.location.trim() ? { organization_locations: [filters.location.trim()] } : {}),
    ...(filters.employees.length ? { organization_num_employees_ranges: filters.employees } : {}),
    ...(filters.industryKeywords.trim()
      ? { q_organization_keyword_tags: filters.industryKeywords.split(',').map((s) => s.trim()).filter(Boolean) }
      : {}),
    ...(filters.revenue.trim() ? { revenue_range: filters.revenue.trim() } : {}),
    ...(filters.technologies.trim()
      ? { currently_using_any_of_technology_uids: filters.technologies.split(',').map((s) => s.trim()).filter(Boolean) }
      : {}),
    ...(filters.funding.trim() ? { organization_latest_funding_stage_cd: [filters.funding.trim()] } : {}),
    ...(filters.intent.trim() ? { intent_topics: filters.intent.split(',').map((s) => s.trim()).filter(Boolean) } : {}),
    ...(filters.lifecycleStages.length ? { lifecycle_stages: filters.lifecycleStages } : {}),
  };
}

/**
 * Pure natural-language parser for the Apollo Companies AI Discovery prompt.
 */
export function parseCompanyAiPrompt(rawText: string, base: CompanyFilters): CompanyFilters {
  const text = rawText.trim();
  if (!text) return base;
  const next: CompanyFilters = { ...base };
  let matchedStructured = false;

  const bucketMatches = EMPLOYEE_BUCKETS.filter((b) =>
    new RegExp('(^|[^0-9])' + b.replace('+', '\\+') + '([^0-9]|$)', 'i').test(text),
  );
  if (bucketMatches.length > 0) {
    next.employees = Array.from(new Set([...next.employees, ...bucketMatches]));
    matchedStructured = true;
  }

  const locMatch = text.match(/\bin\s+([A-Z][A-Za-zÀ-ÿ\s,-]{1,32}?)(?=\s+(?:with|using|revenue|funded|hiring|companies|agencies|firms)\b|$)/);
  if (locMatch && locMatch[1]) {
    next.location = locMatch[1].trim().replace(/[,\.\s]+$/, '');
    matchedStructured = true;
  }

  const techMatch = text.match(/\busing\s+([A-Za-z0-9.+_-]{2,28})/i);
  if (techMatch && techMatch[1]) {
    next.technologies = techMatch[1].trim();
    matchedStructured = true;
  }

  const revMatch = text.match(/\brevenue\s+([£$€]?[0-9A-Za-z.+_-]{2,20})/i);
  if (revMatch && revMatch[1]) {
    next.revenue = revMatch[1].trim();
    matchedStructured = true;
  }

  const fundMatch = text.match(/\b(Pre-Seed|Seed|Series\s+[A-E]|Bootstrapped|IPO)\b/i);
  if (fundMatch && fundMatch[1]) {
    next.funding = fundMatch[1].trim();
    matchedStructured = true;
  }

  const indMatch = text.match(/\b(SaaS|software|digital|agency|coaching|roastery|coffee|electric|electrical|physio|health|healthcare|fintech|e-commerce|ecommerce|manufacturing|consulting|marketing)\b/i);
  if (indMatch && indMatch[1]) {
    next.industryKeywords = indMatch[1].trim();
    matchedStructured = true;
  }

  if (!matchedStructured) {
    next.query = text;
  }
  return next;
}

function csvCell(val: string | number | boolean | null | undefined): string {
  const s = val == null ? '' : String(val);
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

/** RFC-4180 CSV builder for selected or filtered companies. */
export function buildCompaniesCsv(rows: EnrichedCompany[]): string {
  const header = ['Name', 'Domain', 'Website', 'Industry', 'Location', 'Employees', 'Lifecycle Stage', 'Contacts', 'Phone', 'Saved', 'Description'];
  const lines = [
    header.map(csvCell).join(','),
    ...rows.map((c) =>
      [
        c.name,
        c.domain,
        c.website,
        c.industry,
        c.location,
        c.employees,
        c.lifecycleStage,
        c.contactCount,
        c.phone,
        c.saved ? 'yes' : 'no',
        c.description,
      ]
        .map(csvCell)
        .join(','),
    ),
  ];
  return lines.join('\r\n');
}

function downloadCsvFile(filename: string, csvContent: string) {
  const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function extractTregCompanies(data: unknown): TregCompanyResult[] {
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray((data as any)?.companies)
      ? (data as any).companies
      : Array.isArray((data as any)?.organizations)
        ? (data as any).organizations
        : Array.isArray((data as any)?.results)
          ? (data as any).results
          : [];
  return rawList
    .filter((item: any) => item && typeof item === 'object')
    .map((item: any) => ({
      name: String(item.name || item.organization_name || item.domain || 'Unnamed company'),
      domain: item.domain || item.primary_domain ? String(item.domain || item.primary_domain) : undefined,
      website: item.website_url || item.website ? String(item.website_url || item.website) : undefined,
      industry: item.industry ? String(item.industry) : undefined,
      location: [item.city, item.country].filter(Boolean).join(', ') || (item.location ? String(item.location) : undefined),
      employees: item.estimated_num_employees ? String(item.estimated_num_employees) : item.size ? String(item.size) : undefined,
      description: item.short_description || item.description ? String(item.short_description || item.description) : undefined,
    }));
}

const Ico = {
  ChevronDown: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Table: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2 6h12M6.5 6v7.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  ),
  Sliders: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 4h11M4.5 8h7M6.5 12h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  Search: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7.2" cy="7.2" r="4.8" stroke="currentColor" strokeWidth="1.5" />
      <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  Sparkle: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 1.5l1.4 3.8L13.2 6.7 9.4 8.1 8 11.9 6.6 8.1 2.8 6.7l3.8-1.4L8 1.5z" fill="currentColor" />
    </svg>
  ),
  Workflow: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="10" y="10" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 4h3a2 2 0 0 1 2 2v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  Sort: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M5 3v10M5 13l-2.2-2.2M5 13l2.2-2.2M11 13V3M11 3L8.8 5.2M11 3l2.2 2.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Cog: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="2.3" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 1.8v1.5M8 12.7v1.5M1.8 8h1.5M12.7 8h1.5M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  Building: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 14V3a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v11M10 6h2a1 1 0 0 1 1 1v7M1.5 14h13" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <path d="M5.5 5h2M5.5 8h2M5.5 11h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  Target: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.35" />
      <circle cx="8" cy="8" r="2.4" stroke="currentColor" strokeWidth="1.35" />
      <circle cx="8" cy="8" r="0.8" fill="currentColor" />
    </svg>
  ),
  Pin: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 14s4.5-3.9 4.5-7.6a4.5 4.5 0 1 0-9 0C3.5 10.1 8 14 8 14z" stroke="currentColor" strokeWidth="1.35" />
      <circle cx="8" cy="6.4" r="1.5" stroke="currentColor" strokeWidth="1.35" />
    </svg>
  ),
  Users: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="6" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.35" />
      <path d="M2 13a4 4 0 0 1 8 0" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <circle cx="11.2" cy="6.2" r="1.7" stroke="currentColor" strokeWidth="1.3" />
      <path d="M10.5 13a3.2 3.2 0 0 1 3.7-2.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  Tag: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 8.2V3.5a1 1 0 0 1 1-1h4.7l5.3 5.3a1 1 0 0 1 0 1.4l-4.3 4.3a1 1 0 0 1-1.4 0L2.5 8.2z" stroke="currentColor" strokeWidth="1.35" />
      <circle cx="5.8" cy="5.8" r="1" fill="currentColor" />
    </svg>
  ),
  Globe: () => (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.35" />
      <path d="M2.5 8h11M8 2.5c1.6 1.6 2.2 3.5 2.2 5.5S9.6 11.9 8 13.5M8 2.5C6.4 4.1 5.8 6 5.8 8s.6 3.9 2.2 5.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  ),
  Star: ({ filled }: { filled?: boolean }) => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill={filled ? 'currentColor' : 'none'} aria-hidden="true">
      <path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  ),
  External: () => (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M9.5 2.5h4v4M13.5 2.5L7.5 8.5M6.5 4H3.5a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1H11a1 1 0 0 0 1-1v-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ArrowRight: () => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

export function ApolloCompaniesPage() {
  const session = useSession();
  const locationId = session?.locationId || '';
  const firstName = useMemo(() => {
    const raw = (session?.user?.name || '').trim();
    return raw ? raw.split(/s+/)[0] : 'there';
  }, [session?.user?.name]);

  const currentLocationName = useMemo(
    () => session?.locations?.find((l) => l.id === locationId)?.name || 'Current project',
    [session?.locations, locationId],
  );

  const [companies, setCompanies] = useState<RawCompany[]>([]);
  const [contacts, setContacts] = useState<RawContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [tregInfo, setTregInfo] = useState<{ ready: boolean; count: number; label: string }>({
    ready: false,
    count: 0,
    label: 'Treg connector',
  });

  const [filters, setFilters] = useState<CompanyFilters>(EMPTY_COMPANY_FILTERS);
  const [showFilters, setShowFilters] = useState(true);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<ViewMode>('default');
  const [sortBy, setSortBy] = useState<SortKey>('name_asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [savedSearches, setSavedSearches] = useState<SavedCompanySearch[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [aiPromptOpen, setAiPromptOpen] = useState(false);
  const [aiPromptText, setAiPromptText] = useState('');
  const [openMenu, setOpenMenu] = useState<null | 'import' | 'view' | 'ai' | 'sort' | 'settings'>(null);

  const [tregPanelOpen, setTregPanelOpen] = useState(false);
  const [tregRunning, setTregRunning] = useState(false);
  const [tregStatus, setTregStatus] = useState<{ kind: 'idle' | 'blocked' | 'ok' | 'error'; message: string; results: TregCompanyResult[] }>({
    kind: 'idle',
    message: '',
    results: [],
  });

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState('name,domain,industry,size,city,country\n');
  const [importingCsv, setImportingCsv] = useState(false);

  const [visibleCols, setVisibleCols] = useState({
    domain: true,
    industry: true,
    location: true,
    employees: true,
    contacts: true,
    lifecycle: true,
    description: true,
  });

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openMenu]);

  useEffect(() => {
    try {
      const qRaw = localStorage.getItem('af.apollo_companies.searches.' + locationId);
      setSavedSearches(qRaw ? JSON.parse(qRaw) : []);
    } catch {
      setSavedSearches([]);
    }
    setSelectedIds(new Set());
    setPage(0);
  }, [locationId]);

  const reloadData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [coRes, cRes] = await Promise.all([
        api.get<{ companies?: RawCompany[]; total?: number }>('/api/companies?limit=250&offset=0'),
        api.get<{ contacts?: RawContact[]; total?: number }>('/api/contacts?limit=500&offset=0').catch(() => ({ contacts: [] })),
      ]);
      setCompanies(Array.isArray(coRes?.companies) ? coRes.companies : []);
      setContacts(Array.isArray(cRes?.contacts) ? cRes.contacts : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load companies');
      setCompanies([]);
      setContacts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reloadData();
  }, [locationId]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<any>('/api/treg/capabilities')
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.capabilities) ? res.capabilities : Array.isArray(res) ? res : [];
        setTregInfo({
          ready: true,
          count: list.length,
          label: list.length > 0 ? 'Treg ready · ' + list.length + ' capabilities (£0)' : 'Treg connected (£0)',
        });
      })
      .catch(() => {
        if (cancelled) return;
        setTregInfo({ ready: false, count: 0, label: 'Treg offline · Local CRM' });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const enrichedCompanies: EnrichedCompany[] = useMemo(() => {
    const countById = new Map<string, number>();
    const countByName = new Map<string, number>();
    const countByDomain = new Map<string, number>();

    for (const c of contacts) {
      if (c.company_id) countById.set(c.company_id, (countById.get(c.company_id) || 0) + 1);
      const cn = (c.company || '').trim().toLowerCase();
      if (cn) countByName.set(cn, (countByName.get(cn) || 0) + 1);
      const email = (c.email || '').trim().toLowerCase();
      const at = email.indexOf('@');
      if (at > 0) {
        const dom = email.slice(at + 1);
        countByDomain.set(dom, (countByDomain.get(dom) || 0) + 1);
      }
    }

    return companies.map((co) => {
      const name = (co.name || '').trim() || co.domain || 'Unnamed company';
      const domain = cleanDomain(co.domain || co.website || '');
      const website = (co.website || (domain ? 'https://' + domain : '')).trim();
      const location = [co.city, co.country].map((s) => (s || '').trim()).filter(Boolean).join(', ');
      const custom = parseCustom(co.custom);
      const saved = Boolean(custom.ap_saved === true || custom.ap_saved === 'true' || custom.saved === true);
      const byId = countById.get(co.id) || 0;
      const byName = countByName.get(name.toLowerCase()) || 0;
      const byDomain = domain ? countByDomain.get(domain) || 0 : 0;

      return {
        id: co.id,
        name,
        initials: makeInitials(name, domain),
        domain,
        website,
        industry: (co.industry || '').trim(),
        location,
        employees: (co.size || '').trim(),
        phone: (co.phone || '').trim(),
        lifecycleStage: (co.lifecycle_stage || '').trim(),
        description: (co.description || '').trim(),
        contactCount: Math.max(byId, byName, byDomain),
        saved,
        revenue: pickStr(custom, ['revenue', 'annual_revenue', 'arr']),
        technologies: pickStr(custom, ['technologies', 'tech_stack', 'tech']),
        funding: pickStr(custom, ['funding', 'funding_stage']),
        createdAt: co.created_at || '',
        updatedAt: co.updated_at || co.created_at || '',
      };
    });
  }, [companies, contacts]);

  const facets = useMemo(() => {
    const companySet = new Set<string>();
    const locationSet = new Set<string>();
    const industrySet = new Set<string>();
    const stageSet = new Set<string>();
    for (const co of enrichedCompanies) {
      if (co.name) companySet.add(co.name);
      if (co.location) locationSet.add(co.location);
      if (co.industry) industrySet.add(co.industry);
      if (co.lifecycleStage) stageSet.add(co.lifecycleStage);
    }
    return {
      companies: [...companySet].sort().slice(0, 10),
      locations: [...locationSet].sort().slice(0, 10),
      industries: [...industrySet].sort().slice(0, 10),
      stages: [...stageSet].sort(),
    };
  }, [enrichedCompanies]);

  const baseFiltered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const coQ = filters.company.trim().toLowerCase();
    const lookQ = cleanDomain(filters.lookalikeDomain);
    const locQ = filters.location.trim().toLowerCase();
    const indQ = filters.industryKeywords.trim().toLowerCase();
    const revQ = filters.revenue.trim().toLowerCase();
    const techQ = filters.technologies.trim().toLowerCase();
    const fundQ = filters.funding.trim().toLowerCase();
    const intQ = filters.intent.trim().toLowerCase();

    return enrichedCompanies.filter((co) => {
      if (q) {
        const hay = [co.name, co.domain, co.industry, co.location, co.employees, co.lifecycleStage, co.description].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (coQ && !co.name.toLowerCase().includes(coQ) && !co.domain.toLowerCase().includes(coQ)) return false;
      if (lookQ) {
        const hay = [co.domain, co.industry, co.name].join(' ').toLowerCase();
        if (!hay.includes(lookQ)) return false;
      }
      if (locQ && !co.location.toLowerCase().includes(locQ)) return false;
      if (filters.employees.length > 0 && !filters.employees.includes(co.employees)) return false;
      if (indQ) {
        const hay = [co.industry, co.description, co.name].join(' ').toLowerCase();
        if (!hay.includes(indQ)) return false;
      }
      if (filters.websiteVisitors === 'has_website' && !co.domain && !co.website) return false;
      if (filters.lifecycleStages.length > 0 && !filters.lifecycleStages.includes(co.lifecycleStage.toLowerCase())) return false;
      if (revQ && !co.revenue.toLowerCase().includes(revQ)) return false;
      if (techQ && ![co.technologies, co.description].join(' ').toLowerCase().includes(techQ)) return false;
      if (fundQ && !co.funding.toLowerCase().includes(fundQ)) return false;
      if (intQ && ![co.description, co.industry].join(' ').toLowerCase().includes(intQ)) return false;
      return true;
    });
  }, [enrichedCompanies, filters]);

  const tabCounts = useMemo(() => {
    let saved = 0;
    for (const co of baseFiltered) if (co.saved) saved += 1;
    return { total: baseFiltered.length, net_new: baseFiltered.length - saved, saved };
  }, [baseFiltered]);

  const filteredCompanies = useMemo(() => {
    const list = baseFiltered.filter((co) => {
      if (filters.tab === 'saved') return co.saved;
      if (filters.tab === 'net_new') return !co.saved;
      return true;
    });
    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'name_desc':
          return b.name.localeCompare(a.name);
        case 'contacts_desc':
          return b.contactCount - a.contactCount || a.name.localeCompare(b.name);
        case 'employees_desc':
          return employeeRank(b.employees) - employeeRank(a.employees) || a.name.localeCompare(b.name);
        case 'newest':
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        case 'name_asc':
        default:
          return a.name.localeCompare(b.name);
      }
    });
    return sorted;
  }, [baseFiltered, filters.tab, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCompanies.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = useMemo(
    () => filteredCompanies.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [filteredCompanies, safePage, pageSize],
  );

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.query.trim()) n += 1;
    if (filters.company.trim()) n += 1;
    if (filters.lookalikeDomain.trim()) n += 1;
    if (filters.location.trim()) n += 1;
    if (filters.industryKeywords.trim()) n += 1;
    if (filters.websiteVisitors) n += 1;
    if (filters.revenue.trim()) n += 1;
    if (filters.technologies.trim()) n += 1;
    if (filters.funding.trim()) n += 1;
    if (filters.intent.trim()) n += 1;
    n += filters.employees.length + filters.lifecycleStages.length;
    return n;
  }, [filters]);

  const tregPayload = useMemo(() => buildTregApolloCompanyParams(filters), [filters]);

  const toggleAccordion = (key: string) =>
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));

  const updateFilter = <K extends keyof CompanyFilters>(key: K, value: CompanyFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };

  const toggleArrayFilter = (key: 'employees' | 'lifecycleStages', value: string) => {
    setFilters((prev) => {
      const curr = prev[key];
      const next = curr.includes(value) ? curr.filter((x) => x !== value) : [...curr, value];
      return { ...prev, [key]: next };
    });
    setPage(0);
  };

  const clearAllFilters = () => {
    setFilters((prev) => ({ ...EMPTY_COMPANY_FILTERS, tab: prev.tab }));
    setAiPromptText('');
    setPage(0);
  };

  const toggleSavedCompany = async (co: EnrichedCompany) => {
    const nextSaved = !co.saved;
    setSavingId(co.id);
    setCompanies((prev) =>
      prev.map((row) =>
        row.id === co.id ? { ...row, custom: { ...parseCustom(row.custom), ap_saved: nextSaved } } : row,
      ),
    );
    try {
      await api.patch('/api/companies/' + encodeURIComponent(co.id), { custom: { ap_saved: nextSaved } });
      toast(nextSaved ? 'Saved "' + co.name + '"' : 'Removed "' + co.name + '" from Saved');
    } catch (err) {
      setCompanies((prev) =>
        prev.map((row) =>
          row.id === co.id ? { ...row, custom: { ...parseCustom(row.custom), ap_saved: co.saved } } : row,
        ),
      );
      toast(err instanceof Error ? err.message : 'Failed to update saved state');
    } finally {
      setSavingId(null);
    }
  };

  const markSelectedSaved = async () => {
    const ids = [...selectedIds];
    if (!ids.length) return;
    try {
      await Promise.all(
        ids.map((id) => api.patch('/api/companies/' + encodeURIComponent(id), { custom: { ap_saved: true } })),
      );
      setCompanies((prev) =>
        prev.map((row) =>
          selectedIds.has(row.id) ? { ...row, custom: { ...parseCustom(row.custom), ap_saved: true } } : row,
        ),
      );
      toast('Saved ' + ids.length + ' companies to PostgreSQL');
      setSelectedIds(new Set());
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to save selected companies');
    }
  };

  const exportCsv = (rows: EnrichedCompany[]) => {
    if (!rows.length) {
      toast('No companies to export');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile('artemis-companies-' + stamp + '.csv', buildCompaniesCsv(rows));
    toast('Exported ' + rows.length + ' companies to CSV');
  };

  const saveCurrentSearch = () => {
    const label =
      filters.query.trim() ||
      filters.industryKeywords.trim() ||
      filters.company.trim() ||
      filters.location.trim() ||
      'Company search ' + (savedSearches.length + 1);
    const entry: SavedCompanySearch = {
      id: 'cs_' + Date.now(),
      name: label,
      filters: { ...filters },
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...savedSearches].slice(0, 12);
    setSavedSearches(next);
    try {
      localStorage.setItem('af.apollo_companies.searches.' + locationId, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    toast('Saved search "' + label + '"');
  };

  const deleteSavedSearch = (id: string) => {
    const next = savedSearches.filter((s) => s.id !== id);
    setSavedSearches(next);
    try {
      localStorage.setItem('af.apollo_companies.searches.' + locationId, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const applyAiPrompt = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    const next = parseCompanyAiPrompt(text, filters);
    setFilters(next);
    if (next.location) setOpenAccordions((p) => ({ ...p, account_location: true }));
    if (next.employees.length) setOpenAccordions((p) => ({ ...p, num_employees: true }));
    if (next.industryKeywords) setOpenAccordions((p) => ({ ...p, industry_keywords: true }));
    if (enrichedCompanies.length > 0) setViewMode('default');
    setPage(0);
    toast('Applied AI prompt criteria to filters');
  };

  const runTregCompanySearch = async () => {
    setTregPanelOpen(true);
    setTregRunning(true);
    try {
      const res = await api.post<any>('/api/treg/call', {
        endpoint: 'treg.companies.search',
        params: tregPayload,
      });
      const rows = extractTregCompanies(res?.data);
      setTregStatus({
        kind: 'ok',
        message: 'Treg returned ' + rows.length + ' companies.',
        results: rows,
      });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      const code = apiErr?.data?.code;
      if (apiErr?.status === 503 || code === 'provider_execution_disabled') {
        setTregStatus({
          kind: 'blocked',
          message:
            'Live paid provider calls are disabled (£0 spend) — showing mapped Treg Apollo.io payload ready to run once ALLOW_PAID_PROVIDER_CALLS=true is approved.',
          results: [],
        });
      } else {
        setTregStatus({
          kind: 'error',
          message: err instanceof Error ? err.message : 'Treg search failed',
          results: [],
        });
      }
    } finally {
      setTregRunning(false);
    }
  };

  const saveTregCompanyToCrm = async (item: TregCompanyResult) => {
    try {
      await api.post('/api/companies', {
        name: item.name,
        domain: item.domain,
        website: item.website,
        industry: item.industry,
        size: item.employees,
        description: item.description,
        custom: { ap_saved: true, treg_source: 'treg.companies.search' },
      });
      toast('Saved "' + item.name + '" to CRM');
      await reloadData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to save company');
    }
  };

  const submitCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importCsvText.trim()) return;
    setImportingCsv(true);
    try {
      const res = await api.post<{ created?: number; updated?: number; skipped?: number }>('/api/companies/import', {
        csv: importCsvText,
      });
      toast('Imported companies: ' + (res.created ?? 0) + ' created, ' + (res.updated ?? 0) + ' updated');
      setImportModalOpen(false);
      await reloadData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'CSV import failed');
    } finally {
      setImportingCsv(false);
    }
  };

  const allOnPageSelected = pageRows.length > 0 && pageRows.every((r) => selectedIds.has(r.id));
  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) for (const r of pageRows) next.delete(r.id);
      else for (const r of pageRows) next.add(r.id);
      return next;
    });
  };

  const showEmptyPromptStage = !loading && (enrichedCompanies.length === 0 || viewMode === 'ai_prompt');
  const demoProjectTarget = useMemo(
    () => session?.locations?.find((l) => l.name === 'Northern Light Digital') || session?.locations?.find((l) => l.id !== locationId),
    [session?.locations, locationId],
  );

  return (
    <div className="ap-companies-root" ref={rootRef} data-cy="companies-page-v2" data-testid="apollo-companies-page">
      <header className="ap-header">
        <div className="ap-header-left">
          <h1 className="ap-title">Find companies</h1>
          <span className="ap-treg-pill" title="Non-billable Treg connector status (ALLOW_PAID_PROVIDER_CALLS=false)">
            <span className={'ap-treg-dot' + (tregInfo.ready ? '' : ' offline')} />
            {tregInfo.label}
          </span>
        </div>

        <div className="ap-header-actions">
          <Link
            to="/app/crm-companies"
            className="ap-btn ap-btn-tertiary"
            label="Open the preserved Open Mercato CRM Companies view"
          >
            <span>Open Mercato Companies</span>
            <Ico.External />
          </Link>

          <Link to="/app/crm-companies/create" className="ap-btn ap-btn-secondary" label="Create new company">
            + New company
          </Link>

          <div className="ap-menu-wrap">
            <button
              type="button"
              className="ap-btn ap-btn-secondary"
              aria-expanded={openMenu === 'import'}
              aria-haspopup="menu"
              onClick={() => setOpenMenu(openMenu === 'import' ? null : 'import')}
            >
              <span>Import</span>
              <Ico.ChevronDown />
            </button>
            {openMenu === 'import' && (
              <div className="ap-menu" role="menu">
                <button type="button" className="ap-menu-item" onClick={() => { setOpenMenu(null); setImportModalOpen(true); }}>
                  <span>Import CSV</span>
                </button>
                <button type="button" className="ap-menu-item" onClick={() => { setOpenMenu(null); navigate('/app/crm-companies/create'); }}>
                  <span>+ New company (CRM)</span>
                </button>
                <button type="button" className="ap-menu-item" onClick={() => { setOpenMenu(null); navigate('/app/crm-companies'); }}>
                  <span>Open Mercato Companies</span>
                </button>
                <div className="ap-menu-divider" />
                <button type="button" className="ap-menu-item" onClick={() => { setOpenMenu(null); navigate('/app/data-providers'); }}>
                  <span>Configure Treg providers</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="ap-toolbar" data-testid="finder-shell-toolbar">
        <div className="ap-toolbar-group">
          <div className="ap-menu-wrap">
            <button
              type="button"
              role="combobox"
              aria-label="Select view"
              aria-expanded={openMenu === 'view'}
              className="ap-btn ap-btn-tertiary"
              onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
            >
              <Ico.Table />
              <span>
                {viewMode === 'default' ? 'Default view' : viewMode === 'compact' ? 'Compact view' : 'AI Prompt view'}
              </span>
              <Ico.ChevronDown />
            </button>
            {openMenu === 'view' && (
              <div className="ap-menu align-left" role="menu">
                <div className="ap-menu-section">Views</div>
                <button type="button" className={'ap-menu-item' + (viewMode === 'default' ? ' selected' : '')} onClick={() => { setViewMode('default'); setOpenMenu(null); }}>
                  <span>Default view</span>
                </button>
                <button type="button" className={'ap-menu-item' + (viewMode === 'compact' ? ' selected' : '')} onClick={() => { setViewMode('compact'); setOpenMenu(null); }}>
                  <span>Compact table</span>
                </button>
                <button type="button" className={'ap-menu-item' + (viewMode === 'ai_prompt' ? ' selected' : '')} onClick={() => { setViewMode('ai_prompt'); setOpenMenu(null); }}>
                  <span>AI Prompt &amp; Discovery</span>
                </button>
                {savedSearches.length > 0 && (
                  <>
                    <div className="ap-menu-divider" />
                    <div className="ap-menu-section">Saved searches</div>
                    {savedSearches.map((s) => (
                      <div key={s.id} className="ap-saved-search-row">
                        <button
                          type="button"
                          className="ap-menu-item"
                          onClick={() => {
                            setFilters(s.filters);
                            setViewMode('default');
                            setPage(0);
                            setOpenMenu(null);
                            toast('Loaded search "' + s.name + '"');
                          }}
                        >
                          <span>{s.name}</span>
                        </button>
                        <button
                          type="button"
                          className="ap-saved-search-del"
                          aria-label={'Delete saved search ' + s.name}
                          onClick={() => deleteSavedSearch(s.id)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            id="finder-shell-toolbar-filters-button"
            className={'ap-btn ap-btn-tertiary' + (activeFilterCount > 0 ? ' active' : '')}
            onClick={() => setShowFilters((v) => !v)}
          >
            <Ico.Sliders />
            <span>{showFilters ? 'Hide Filters' : 'Show Filters'}</span>
            {activeFilterCount > 0 && <span className="ap-active-dot">{activeFilterCount}</span>}
          </button>
        </div>

        <div className="ap-search-box" data-element="finder-toolbar-search">
          <span style={{ display: "inline-flex", color: "var(--ap-sand-60)" }}><Ico.Search /></span>
          <input
            type="text"
            placeholder="Search companies"
            aria-label="Search companies"
            data-element="finder-toolbar-search-input"
            value={filters.query}
            onChange={(e) => updateFilter('query', e.target.value)}
          />
          {filters.query && (
            <button type="button" className="ap-search-clear" aria-label="Clear search" onClick={() => updateFilter('query', '')}>×</button>
          )}
        </div>

        <div className="ap-toolbar-right">
          <div className="ap-menu-wrap">
            <button
              type="button"
              className={'ap-btn ap-btn-ai' + (aiPromptOpen || tregPanelOpen || openMenu === 'ai' ? ' active' : '')}
              aria-expanded={openMenu === 'ai'}
              onClick={() => setOpenMenu(openMenu === 'ai' ? null : 'ai')}
            >
              <Ico.Sparkle />
              <span>Research with AI</span>
              <Ico.ChevronDown />
            </button>
            {openMenu === 'ai' && (
              <div className="ap-menu" role="menu">
                <button
                  type="button"
                  className="ap-menu-item"
                  onClick={() => {
                    setOpenMenu(null);
                    if (enrichedCompanies.length === 0) setViewMode('ai_prompt');
                    else setAiPromptOpen((v) => !v);
                  }}
                >
                  <span>Filter with AI prompt</span>
                </button>
                <button
                  type="button"
                  className="ap-menu-item"
                  onClick={() => {
                    setOpenMenu(null);
                    setTregPanelOpen(true);
                  }}
                >
                  <span>Preview Treg Apollo.io query</span>
                </button>
                <button
                  type="button"
                  className="ap-menu-item"
                  onClick={() => {
                    setOpenMenu(null);
                    void runTregCompanySearch();
                  }}
                >
                  <span>Search via Treg (Apollo.io)</span>
                </button>
              </div>
            )}
          </div>

          <button type="button" className="ap-btn ap-btn-secondary" onClick={() => navigate('/app/workflows')}>
            <Ico.Workflow />
            <span>Create workflow</span>
          </button>

          <button type="button" className="ap-btn ap-btn-secondary" onClick={saveCurrentSearch}>
            <span>Save as new search</span>
          </button>

          <div className="ap-menu-wrap">
            <button
              type="button"
              className="ap-btn ap-btn-tertiary"
              data-cy="companies-finder-sort-button"
              aria-expanded={openMenu === 'sort'}
              onClick={() => setOpenMenu(openMenu === 'sort' ? null : 'sort')}
            >
              <Ico.Sort />
              <span>Sort</span>
              <Ico.ChevronDown />
            </button>
            {openMenu === 'sort' && (
              <div className="ap-menu" role="menu">
                {([
                  ['name_asc', 'Name (A–Z)'],
                  ['name_desc', 'Name (Z–A)'],
                  ['contacts_desc', 'Contacts (High–Low)'],
                  ['employees_desc', '# Employees (High–Low)'],
                  ['newest', 'Newest first'],
                ] as [SortKey, string][]).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={'ap-menu-item' + (sortBy === k ? ' selected' : '')}
                    onClick={() => { setSortBy(k); setOpenMenu(null); }}
                  >
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="ap-menu-wrap">
            <button
              type="button"
              className="ap-btn ap-btn-tertiary"
              aria-label="View settings"
              aria-expanded={openMenu === 'settings'}
              onClick={() => setOpenMenu(openMenu === 'settings' ? null : 'settings')}
            >
              <Ico.Cog />
              <span>Search settings</span>
            </button>
            {openMenu === 'settings' && (
              <div className="ap-settings-panel" role="dialog" aria-label="Search settings">
                <div className="ap-menu-section" style={{ paddingLeft: 0 }}>Visible columns</div>
                {([
                  ['domain', 'Domain / Website'],
                  ['industry', 'Industry'],
                  ['location', 'Account Location'],
                  ['employees', '# Employees'],
                  ['contacts', 'Contacts'],
                  ['lifecycle', 'Lifecycle Stage'],
                  ['description', 'Description'],
                ] as [keyof typeof visibleCols, string][]).map(([col, label]) => (
                  <label key={col} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', fontSize: 12.5, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={visibleCols[col]}
                      onChange={() => setVisibleCols((p) => ({ ...p, [col]: !p[col] }))}
                    />
                    <span>{label}</span>
                  </label>
                ))}
                <div className="ap-menu-divider" />
                <div className="ap-menu-section" style={{ paddingLeft: 0 }}>Treg Apollo.io query payload (£0 preview)</div>
                <pre className="ap-code-preview">{JSON.stringify({ endpoint: 'treg.companies.search', params: tregPayload }, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="ap-split">
        {showFilters && (
          <aside className="ap-filters" aria-label="Company filters" data-testid="finder-filters-sidebar">
            <div className="ap-filters-tabs-wrap">
              <div className="ap-seg-tabs" role="radiogroup" aria-label="Company filter scope">
                <button
                  type="button"
                  role="radio"
                  aria-checked={filters.tab === 'total'}
                  data-testid="prospecting-filter-total"
                  className={'ap-seg-tab' + (filters.tab === 'total' ? ' active' : '')}
                  onClick={() => updateFilter('tab', 'total')}
                >
                  <span>Total</span>
                  <span className="ap-count-pill">{tabCounts.total}</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={filters.tab === 'net_new'}
                  data-testid="prospecting-filter-net-new"
                  className={'ap-seg-tab' + (filters.tab === 'net_new' ? ' active' : '')}
                  onClick={() => updateFilter('tab', 'net_new')}
                >
                  <span>Net New</span>
                  <span className="ap-count-pill">{tabCounts.net_new}</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={filters.tab === 'saved'}
                  data-testid="prospecting-filter-saved"
                  className={'ap-seg-tab' + (filters.tab === 'saved' ? ' active' : '')}
                  onClick={() => updateFilter('tab', 'saved')}
                >
                  <span>Saved</span>
                  <span className="ap-count-pill">{tabCounts.saved}</span>
                </button>
              </div>
            </div>

            <div id="finder-filters" className="ap-filters-scroll">
              <div className="ap-accordion" data-sieve-name="company_name">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.company_name} onClick={() => toggleAccordion('company_name')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Building /></span>
                    <span>Company</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.company && <span className="ap-active-dot">1</span>}
                    <Ico.ChevronDown />
                  </span>
                </button>
                {openAccordions.company_name && (
                  <div className="ap-accordion-body">
                    <input
                      className="ap-filter-input"
                      type="text"
                      placeholder="Company name or domain..."
                      value={filters.company}
                      onChange={(e) => updateFilter('company', e.target.value)}
                    />
                    {facets.companies.length > 0 && (
                      <div className="ap-chip-list">
                        {facets.companies.map((co) => (
                          <button
                            key={co}
                            type="button"
                            className={'ap-chip' + (filters.company.toLowerCase() === co.toLowerCase() ? ' selected' : '')}
                            onClick={() => updateFilter('company', filters.company.toLowerCase() === co.toLowerCase() ? '' : co)}
                          >
                            {co}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="ap-accordion" data-sieve-name="lookalikes">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.lookalikes} onClick={() => toggleAccordion('lookalikes')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Target /></span>
                    <span>Lookalikes</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.lookalikeDomain && <span className="ap-active-dot">1</span>}
                    <Ico.ChevronDown />
                  </span>
                </button>
                {openAccordions.lookalikes && (
                  <div className="ap-accordion-body">
                    <input
                      className="ap-filter-input"
                      type="text"
                      placeholder="Seed domain (e.g. stripe.com)..."
                      value={filters.lookalikeDomain}
                      onChange={(e) => updateFilter('lookalikeDomain', e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="ap-accordion" data-sieve-name="account_location">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.account_location} onClick={() => toggleAccordion('account_location')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Pin /></span>
                    <span>Account Location</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.location && <span className="ap-active-dot">1</span>}
                    <Ico.ChevronDown />
                  </span>
                </button>
                {openAccordions.account_location && (
                  <div className="ap-accordion-body">
                    <input
                      className="ap-filter-input"
                      type="text"
                      placeholder="City, region or country..."
                      value={filters.location}
                      onChange={(e) => updateFilter('location', e.target.value)}
                    />
                    {facets.locations.length > 0 && (
                      <div className="ap-chip-list">
                        {facets.locations.map((loc) => (
                          <button
                            key={loc}
                            type="button"
                            className={'ap-chip' + (filters.location.toLowerCase() === loc.toLowerCase() ? ' selected' : '')}
                            onClick={() => updateFilter('location', filters.location.toLowerCase() === loc.toLowerCase() ? '' : loc)}
                          >
                            {loc}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="ap-accordion" data-sieve-name="num_employees">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.num_employees} onClick={() => toggleAccordion('num_employees')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Users /></span>
                    <span># Employees</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.employees.length > 0 && <span className="ap-active-dot">{filters.employees.length}</span>}
                    <Ico.ChevronDown />
                  </span>
                </button>
                {openAccordions.num_employees && (
                  <div className="ap-accordion-body">
                    <div className="ap-chip-list">
                      {EMPLOYEE_BUCKETS.map((bucket) => (
                        <button
                          key={bucket}
                          type="button"
                          className={'ap-chip' + (filters.employees.includes(bucket) ? ' selected' : '')}
                          onClick={() => toggleArrayFilter('employees', bucket)}
                        >
                          {bucket}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="ap-accordion" data-sieve-name="industry_keywords">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.industry_keywords} onClick={() => toggleAccordion('industry_keywords')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Tag /></span>
                    <span>Industry &amp; Keywords</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.industryKeywords && <span className="ap-active-dot">1</span>}
                    <Ico.ChevronDown />
                  </span>
                </button>
                {openAccordions.industry_keywords && (
                  <div className="ap-accordion-body">
                    <input
                      className="ap-filter-input"
                      type="text"
                      placeholder="Industry or keyword..."
                      value={filters.industryKeywords}
                      onChange={(e) => updateFilter('industryKeywords', e.target.value)}
                    />
                    {facets.industries.length > 0 && (
                      <div className="ap-chip-list">
                        {facets.industries.map((ind) => (
                          <button
                            key={ind}
                            type="button"
                            className={'ap-chip' + (filters.industryKeywords.toLowerCase() === ind.toLowerCase() ? ' selected' : '')}
                            onClick={() => updateFilter('industryKeywords', filters.industryKeywords.toLowerCase() === ind.toLowerCase() ? '' : ind)}
                          >
                            {ind}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="ap-accordion" data-sieve-name="website_visitors">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.website_visitors} onClick={() => toggleAccordion('website_visitors')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Globe /></span>
                    <span>Website Visitors</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.websiteVisitors && <span className="ap-active-dot">1</span>}
                    <Ico.ChevronDown />
                  </span>
                </button>
                {openAccordions.website_visitors && (
                  <div className="ap-accordion-body">
                    <div className="ap-chip-list">
                      <button
                        type="button"
                        className={'ap-chip' + (filters.websiteVisitors === '' ? ' selected' : '')}
                        onClick={() => updateFilter('websiteVisitors', '')}
                      >
                        All companies
                      </button>
                      <button
                        type="button"
                        className={'ap-chip' + (filters.websiteVisitors === 'has_website' ? ' selected' : '')}
                        onClick={() => updateFilter('websiteVisitors', 'has_website')}
                      >
                        Has website / domain
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {showMoreFilters && (
                <>
                  <div className="ap-accordion" data-sieve-name="lifecycle_stage">
                    <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.lifecycle_stage} onClick={() => toggleAccordion('lifecycle_stage')}>
                      <span className="ap-accordion-left">
                        <span className="ap-accordion-icon"><Ico.Tag /></span>
                        <span>Lifecycle Stage</span>
                      </span>
                      <span className="ap-accordion-right">
                        {filters.lifecycleStages.length > 0 && <span className="ap-active-dot">{filters.lifecycleStages.length}</span>}
                        <Ico.ChevronDown />
                      </span>
                    </button>
                    {openAccordions.lifecycle_stage && (
                      <div className="ap-accordion-body">
                        <div className="ap-chip-list">
                          {(facets.stages.length > 0 ? facets.stages : LIFECYCLE_BUCKETS).map((st) => (
                            <button
                              key={st}
                              type="button"
                              className={'ap-chip' + (filters.lifecycleStages.includes(st.toLowerCase()) ? ' selected' : '')}
                              onClick={() => toggleArrayFilter('lifecycleStages', st.toLowerCase())}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="ap-accordion" data-sieve-name="revenue">
                    <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.revenue} onClick={() => toggleAccordion('revenue')}>
                      <span className="ap-accordion-left">
                        <span className="ap-accordion-icon"><Ico.Building /></span>
                        <span>Revenue</span>
                      </span>
                      <span className="ap-accordion-right">
                        {filters.revenue && <span className="ap-active-dot">1</span>}
                        <Ico.ChevronDown />
                      </span>
                    </button>
                    {openAccordions.revenue && (
                      <div className="ap-accordion-body">
                        <input
                          className="ap-filter-input"
                          type="text"
                          placeholder="e.g. $1M-$10M"
                          value={filters.revenue}
                          onChange={(e) => updateFilter('revenue', e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  <div className="ap-accordion" data-sieve-name="technologies">
                    <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.technologies} onClick={() => toggleAccordion('technologies')}>
                      <span className="ap-accordion-left">
                        <span className="ap-accordion-icon"><Ico.Cog /></span>
                        <span>Technologies</span>
                      </span>
                      <span className="ap-accordion-right">
                        {filters.technologies && <span className="ap-active-dot">1</span>}
                        <Ico.ChevronDown />
                      </span>
                    </button>
                    {openAccordions.technologies && (
                      <div className="ap-accordion-body">
                        <input
                          className="ap-filter-input"
                          type="text"
                          placeholder="HubSpot, Stripe, AWS..."
                          value={filters.technologies}
                          onChange={(e) => updateFilter('technologies', e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  <div className="ap-accordion" data-sieve-name="funding">
                    <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.funding} onClick={() => toggleAccordion('funding')}>
                      <span className="ap-accordion-left">
                        <span className="ap-accordion-icon"><Ico.Sparkle /></span>
                        <span>Funding</span>
                      </span>
                      <span className="ap-accordion-right">
                        {filters.funding && <span className="ap-active-dot">1</span>}
                        <Ico.ChevronDown />
                      </span>
                    </button>
                    {openAccordions.funding && (
                      <div className="ap-accordion-body">
                        <input
                          className="ap-filter-input"
                          type="text"
                          placeholder="Seed, Series A, Bootstrapped..."
                          value={filters.funding}
                          onChange={(e) => updateFilter('funding', e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  <div className="ap-accordion" data-sieve-name="intent">
                    <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.intent} onClick={() => toggleAccordion('intent')}>
                      <span className="ap-accordion-left">
                        <span className="ap-accordion-icon"><Ico.Target /></span>
                        <span>Intent</span>
                      </span>
                      <span className="ap-accordion-right">
                        {filters.intent && <span className="ap-active-dot">1</span>}
                        <Ico.ChevronDown />
                      </span>
                    </button>
                    {openAccordions.intent && (
                      <div className="ap-accordion-body">
                        <input
                          className="ap-filter-input"
                          type="text"
                          placeholder="Buying intent topic..."
                          value={filters.intent}
                          onChange={(e) => updateFilter('intent', e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="ap-filters-footer">
              <button
                type="button"
                data-cy="clear-filters"
                className="ap-btn ap-btn-tertiary ap-btn-sm"
                disabled={activeFilterCount === 0}
                onClick={clearAllFilters}
              >
                Clear filters
              </button>
              <button
                type="button"
                className="ap-btn ap-btn-secondary ap-btn-sm"
                onClick={() => setShowMoreFilters((v) => !v)}
              >
                {showMoreFilters ? 'Fewer filters' : 'View 30+ Filters'}
              </button>
            </div>
          </aside>
        )}

        <section className="ap-stage" data-finder-shell-view="true" aria-label="Company results">
          {aiPromptOpen && !showEmptyPromptStage && (
            <form
              className="ap-ai-bar"
              onSubmit={(e) => {
                e.preventDefault();
                applyAiPrompt(aiPromptText);
              }}
            >
              <Ico.Sparkle />
              <input
                type="text"
                placeholder="Describe your ideal company, and we'll apply the filters"
                value={aiPromptText}
                onChange={(e) => setAiPromptText(e.target.value)}
              />
              <button type="submit" className="ap-btn ap-btn-primary ap-btn-sm">Apply filters</button>
              <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={() => setAiPromptOpen(false)}>Close</button>
            </form>
          )}

          {tregPanelOpen && (
            <div className="ap-treg-panel" data-testid="treg-company-search-panel">
              <div className="ap-treg-panel-head">
                <div className="ap-treg-panel-title">
                  <Ico.Sparkle />
                  <span>Treg Apollo.io Organization Search (treg.companies.search)</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="ap-btn ap-btn-primary ap-btn-sm"
                    disabled={tregRunning}
                    onClick={() => void runTregCompanySearch()}
                  >
                    {tregRunning ? 'Searching...' : 'Search via Treg (Apollo.io)'}
                  </button>
                  <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={() => setTregPanelOpen(false)}>
                    Close
                  </button>
                </div>
              </div>

              {tregStatus.kind !== 'idle' && (
                <div className={'ap-treg-notice ' + (tregStatus.kind === 'error' ? 'error' : tregStatus.kind === 'ok' ? 'success' : '')}>
                  {tregStatus.message}
                </div>
              )}

              <pre className="ap-code-preview">{JSON.stringify({ endpoint: 'treg.companies.search', params: tregPayload }, null, 2)}</pre>

              {tregStatus.results.length > 0 && (
                <div className="ap-treg-results">
                  {tregStatus.results.map((item, idx) => (
                    <div key={item.domain || item.name + idx} className="ap-treg-card">
                      <div className="ap-treg-card-title">{item.name}</div>
                      <div className="ap-treg-card-sub">
                        {[item.domain, item.industry, item.location, item.employees].filter(Boolean).join(' · ') || 'No firmographics'}
                      </div>
                      <div>
                        <button type="button" className="ap-btn ap-btn-secondary ap-btn-sm" onClick={() => void saveTregCompanyToCrm(item)}>
                          Save to CRM
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className="ap-empty-stage">
              <div className="ap-empty-center" style={{ alignItems: 'center' }}>
                <span className="ap-subtext">Loading companies for {currentLocationName}...</span>
              </div>
            </div>
          ) : loadError ? (
            <div className="ap-empty-stage">
              <div className="ap-empty-center">
                <p style={{ color: '#b91c1c', margin: 0 }}>{loadError}</p>
              </div>
            </div>
          ) : showEmptyPromptStage ? (
            <div className="ap-empty-stage" data-testid="apollo-companies-empty-state">
              <div className="ap-empty-center">
                <h2 className="ap-empty-heading">Hey {firstName}, tell us who you&apos;re looking for?</h2>
                <form
                  className="ap-prompt-card"
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyAiPrompt(aiPromptText);
                  }}
                >
                  <div className="ap-prompt-input-row">
                    <span style={{ color: 'var(--ap-iris-70)', paddingTop: 4, display: 'inline-flex' }}><Ico.Sparkle /></span>
                    <textarea
                      rows={2}
                      className="ap-prompt-textarea"
                      placeholder="Describe your ideal company, and we'll apply the filters"
                      aria-label="Describe your ideal company, and we'll apply the filters"
                      value={aiPromptText}
                      onChange={(e) => setAiPromptText(e.target.value)}
                    />
                    <button type="submit" className="ap-btn ap-btn-primary ap-btn-sm" disabled={!aiPromptText.trim()}>
                      <span>Apply</span>
                      <Ico.ArrowRight />
                    </button>
                  </div>

                  <div className="ap-prompt-footer">
                    <span className="ap-prompt-subtext">Suggested criteria to include in your prompt</span>
                    <div className="ap-badge-group">
                      {AI_CRITERIA_CHIPS.map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          className="ap-criteria-badge"
                          aria-label={'Show ' + chip.label + ' details'}
                          onClick={() =>
                            setAiPromptText((prev) => (prev.trim() ? prev.trim() + ' ' + chip.snippet : 'Companies ' + chip.snippet))
                          }
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </form>

                {enrichedCompanies.length === 0 && demoProjectTarget && (
                  <div className="ap-workspace-hint">
                    <span>
                      <strong>{currentLocationName}</strong> has 0 companies. Switch to <strong>{demoProjectTarget.name}</strong> in the top-left project dropdown to view restored demo companies, or{' '}
                      <Link to="/app/crm-companies/create">create a company</Link>.
                    </span>
                  </div>
                )}

                {enrichedCompanies.length > 0 && viewMode === 'ai_prompt' && (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <button type="button" className="ap-btn ap-btn-secondary" onClick={() => setViewMode('default')}>
                      Back to companies table ({enrichedCompanies.length})
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {activeFilterCount > 0 && (
                <div className="ap-active-bar">
                  {filters.query && <span className="ap-active-pill">Search: {filters.query}<button type="button" onClick={() => updateFilter('query', '')}>×</button></span>}
                  {filters.company && <span className="ap-active-pill">Company: {filters.company}<button type="button" onClick={() => updateFilter('company', '')}>×</button></span>}
                  {filters.lookalikeDomain && <span className="ap-active-pill">Lookalike: {filters.lookalikeDomain}<button type="button" onClick={() => updateFilter('lookalikeDomain', '')}>×</button></span>}
                  {filters.location && <span className="ap-active-pill">Location: {filters.location}<button type="button" onClick={() => updateFilter('location', '')}>×</button></span>}
                  {filters.industryKeywords && <span className="ap-active-pill">Industry: {filters.industryKeywords}<button type="button" onClick={() => updateFilter('industryKeywords', '')}>×</button></span>}
                  {filters.websiteVisitors && <span className="ap-active-pill">Has website<button type="button" onClick={() => updateFilter('websiteVisitors', '')}>×</button></span>}
                  {filters.employees.map((e) => <span key={e} className="ap-active-pill">Employees: {e}<button type="button" onClick={() => toggleArrayFilter('employees', e)}>×</button></span>)}
                  {filters.lifecycleStages.map((st) => <span key={st} className="ap-active-pill">Stage: {st}<button type="button" onClick={() => toggleArrayFilter('lifecycleStages', st)}>×</button></span>)}
                  {filters.revenue && <span className="ap-active-pill">Revenue: {filters.revenue}<button type="button" onClick={() => updateFilter('revenue', '')}>×</button></span>}
                  {filters.technologies && <span className="ap-active-pill">Tech: {filters.technologies}<button type="button" onClick={() => updateFilter('technologies', '')}>×</button></span>}
                  {filters.funding && <span className="ap-active-pill">Funding: {filters.funding}<button type="button" onClick={() => updateFilter('funding', '')}>×</button></span>}
                  {filters.intent && <span className="ap-active-pill">Intent: {filters.intent}<button type="button" onClick={() => updateFilter('intent', '')}>×</button></span>}
                  <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={clearAllFilters}>Clear all</button>
                </div>
              )}

              {selectedIds.size > 0 && (
                <div className="ap-bulk-bar" data-testid="companies-bulk-bar">
                  <span>{selectedIds.size} selected</span>
                  <button type="button" className="ap-btn ap-btn-secondary ap-btn-sm" onClick={() => void markSelectedSaved()}>
                    Save selected
                  </button>
                  <button
                    type="button"
                    className="ap-btn ap-btn-secondary ap-btn-sm"
                    onClick={() => exportCsv(filteredCompanies.filter((c) => selectedIds.has(c.id)))}
                  >
                    Export CSV
                  </button>
                  <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={() => setSelectedIds(new Set())}>
                    Clear selection
                  </button>
                </div>
              )}

              <div className="ap-table-wrap">
                <table className="ap-table" data-testid="apollo-companies-table">
                  <thead>
                    <tr>
                      <th style={{ width: 38 }}>
                        <input type="checkbox" aria-label="Select all on page" checked={allOnPageSelected} onChange={toggleSelectAllOnPage} />
                      </th>
                      <th>Company</th>
                      {visibleCols.domain && <th>Domain / Website</th>}
                      {visibleCols.industry && <th>Industry</th>}
                      {visibleCols.location && <th>Account Location</th>}
                      {visibleCols.employees && <th># Employees</th>}
                      {visibleCols.contacts && <th>Contacts</th>}
                      {visibleCols.lifecycle && <th>Stage</th>}
                      {visibleCols.description && <th>Description</th>}
                      <th style={{ width: 92 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.length === 0 ? (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: 36, color: 'var(--ap-sand-60)' }}>
                          No companies match the active filters.{' '}
                          <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={clearAllFilters}>
                            Clear filters
                          </button>
                        </td>
                      </tr>
                    ) : (
                      pageRows.map((co) => {
                        const checked = selectedIds.has(co.id);
                        return (
                          <tr
                            key={co.id}
                            className={checked ? 'selected' : ''}
                            style={viewMode === 'compact' ? { height: 38 } : undefined}
                          >
                            <td>
                              <input
                                type="checkbox"
                                aria-label={'Select ' + co.name}
                                checked={checked}
                                onChange={() => {
                                  setSelectedIds((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(co.id)) next.delete(co.id);
                                    else next.add(co.id);
                                    return next;
                                  });
                                }}
                              />
                            </td>
                            <td>
                              <div className="ap-cell-name">
                                <span className="ap-company-badge" aria-hidden="true">{co.initials}</span>
                                <div style={{ minWidth: 0 }}>
                                  <button type="button" className="ap-person-link" onClick={() => navigate('/app/crm-companies/' + encodeURIComponent(co.id))}>
                                    {co.name}
                                  </button>
                                  {co.phone && <div className="ap-subtext">{co.phone}</div>}
                                </div>
                              </div>
                            </td>
                            {visibleCols.domain && (
                              <td>
                                {co.domain ? (
                                  <a
                                    href={co.website.startsWith('http') ? co.website : 'https://' + co.domain}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="ap-email-btn"
                                  >
                                    {co.domain}
                                  </a>
                                ) : (
                                  <span style={{ color: 'var(--ap-sand-40)' }}>—</span>
                                )}
                              </td>
                            )}
                            {visibleCols.industry && (
                              <td>
                                {co.industry ? <span className="ap-tag-pill industry">{co.industry}</span> : <span style={{ color: 'var(--ap-sand-40)' }}>—</span>}
                              </td>
                            )}
                            {visibleCols.location && <td>{co.location || <span style={{ color: 'var(--ap-sand-40)' }}>—</span>}</td>}
                            {visibleCols.employees && <td>{co.employees || <span style={{ color: 'var(--ap-sand-40)' }}>—</span>}</td>}
                            {visibleCols.contacts && (
                              <td>
                                <span className="ap-count-pill">{co.contactCount}</span>
                              </td>
                            )}
                            {visibleCols.lifecycle && (
                              <td>
                                {co.lifecycleStage ? <span className="ap-tag-pill">{co.lifecycleStage}</span> : <span style={{ color: 'var(--ap-sand-40)' }}>—</span>}
                              </td>
                            )}
                            {visibleCols.description && (
                              <td style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={co.description}>
                                {co.description || <span style={{ color: 'var(--ap-sand-40)' }}>—</span>}
                              </td>
                            )}
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <button
                                  type="button"
                                  className={'ap-star-btn' + (co.saved ? ' saved' : '')}
                                  aria-label={co.saved ? 'Remove from Saved' : 'Save company'}
                                  title={co.saved ? 'Saved in PostgreSQL' : 'Save company'}
                                  disabled={savingId === co.id}
                                  onClick={() => void toggleSavedCompany(co)}
                                >
                                  <Ico.Star filled={co.saved} />
                                </button>
                                <Link
                                  to={'/app/crm-companies/' + encodeURIComponent(co.id)}
                                  className="ap-btn ap-btn-tertiary ap-btn-sm"
                                  label={'Open ' + co.name}
                                >
                                  View
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="ap-pagination">
                <span>
                  Showing <strong>{filteredCompanies.length === 0 ? 0 : safePage * pageSize + 1}–{Math.min((safePage + 1) * pageSize, filteredCompanies.length)}</strong> of <strong>{filteredCompanies.length}</strong> companies in {currentLocationName}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="ap-btn ap-btn-tertiary ap-btn-sm"
                    onClick={() => exportCsv(filteredCompanies)}
                  >
                    Export CSV
                  </button>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span>Per page</span>
                    <select
                      value={pageSize}
                      onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}
                      style={{ height: 26, borderRadius: 6, border: '1px solid var(--ap-alpha-4)', background: 'var(--ap-sand-0)', padding: '0 6px', fontSize: 12 }}
                    >
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </label>
                  <button type="button" className="ap-btn ap-btn-secondary ap-btn-sm" disabled={safePage === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>Prev</button>
                  <span>Page {safePage + 1} / {totalPages}</span>
                  <button type="button" className="ap-btn ap-btn-secondary ap-btn-sm" disabled={safePage + 1 >= totalPages} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}>Next</button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {importModalOpen && (
        <div className="ap-modal-backdrop" role="dialog" aria-modal="true" aria-label="Import companies CSV">
          <form className="ap-modal" onSubmit={(e) => void submitCsvImport(e)}>
            <div className="ap-modal-head">
              <h3 className="ap-modal-title">Import companies from CSV</h3>
              <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={() => setImportModalOpen(false)}>Close</button>
            </div>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ap-sand-70)' }}>
              Upload a CSV file or paste rows below. Imports directly into PostgreSQL for <strong>{currentLocationName}</strong>.
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void file.text().then((txt) => setImportCsvText(txt));
              }}
            />
            <textarea value={importCsvText} onChange={(e) => setImportCsvText(e.target.value)} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="ap-btn ap-btn-secondary" onClick={() => setImportModalOpen(false)}>Cancel</button>
              <button type="submit" className="ap-btn ap-btn-primary" disabled={importingCsv}>
                {importingCsv ? 'Importing...' : 'Import CSV'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default ApolloCompaniesPage;
