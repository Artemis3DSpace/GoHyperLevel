import { useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, api } from '../api';
import { useSession } from '../session';
import { Link, navigate, toast } from '../ui';
import './apollo-people.css';

interface RawContact {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  address?: string | null;
  city?: string | null;
  postal_code?: string | null;
  country?: string | null;
  website?: string | null;
  source?: string | null;
  tags?: string[] | string | null;
  custom?: Record<string, unknown> | string | null;
  dnd?: number | boolean | null;
  last_activity_at?: string | null;
  created_at?: string | null;
}

interface RawCompany {
  id: string;
  name?: string | null;
  domain?: string | null;
  industry?: string | null;
  size?: string | null;
  website?: string | null;
  city?: string | null;
  country?: string | null;
  lifecycle_stage?: string | null;
}

interface EnrichedPerson {
  id: string;
  fullName: string;
  initials: string;
  jobTitle: string;
  company: string;
  companyDomain: string;
  email: string;
  emailStatus: 'verified' | 'dnd' | 'missing';
  phone: string;
  location: string;
  employees: string;
  industry: string;
  source: string;
  tags: string[];
  createdAt: string;
  lastActivityAt: string;
}

export interface PeopleFilters {
  tab: 'total' | 'net_new' | 'saved';
  query: string;
  jobTitles: string;
  company: string;
  location: string;
  industryKeywords: string;
  emailStatus: '' | 'verified' | 'missing' | 'dnd';
  employees: string[];
  tags: string[];
  sources: string[];
}

interface SavedSearch {
  id: string;
  name: string;
  filters: PeopleFilters;
  createdAt: string;
}

type SortKey = 'name_asc' | 'name_desc' | 'company_asc' | 'newest' | 'active';
type ViewMode = 'default' | 'compact' | 'ai_prompt';

const EMPTY_FILTERS: PeopleFilters = {
  tab: 'total',
  query: '',
  jobTitles: '',
  company: '',
  location: '',
  industryKeywords: '',
  emailStatus: '',
  employees: [],
  tags: [],
  sources: [],
};

const SUGGESTED_CRITERIA = [
  { label: 'Job title', filterKey: 'job_titles', hint: 'VP of Sales' },
  { label: 'Seniority', filterKey: 'job_titles', hint: 'Director' },
  { label: 'Department', filterKey: 'industry_and_keyword', hint: 'Marketing' },
  { label: 'Location', filterKey: 'person_contact_hq_location', hint: 'Berlin' },
  { label: 'Industry', filterKey: 'industry_and_keyword', hint: 'Services' },
  { label: 'Headcount', filterKey: 'employees', hint: '51-200' },
  { label: 'Technologies', filterKey: 'industry_and_keyword', hint: 'SaaS' },
] as const;

const EMPLOYEE_RANGES = ['1-10', '11-50', '51-200', '201-500', '500+'];

function Svg({ children, size = 15 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      {children}
    </svg>
  );
}

const Ico = {
  Search: () => <Svg><circle cx="7" cy="7" r="4.8" /><path d="M10.7 10.7L14 14" /></Svg>,
  ChevronDown: () => <Svg size={13}><path d="M4 6l4 4 4-4" /></Svg>,
  ChevronUp: () => <Svg size={13}><path d="M4 10l4-4 4 4" /></Svg>,
  Sliders: () => <Svg><path d="M2.5 4h11M4.5 8h7M6.5 12h3" /></Svg>,
  Table: () => <Svg><rect x="2" y="2.5" width="12" height="11" rx="1.5" /><path d="M2 6h12M6 6v7.5" /></Svg>,
  Sparkle: () => <Svg><path d="M8 2l1.3 3.7L13 7l-3.7 1.3L8 12l-1.3-3.7L3 7l3.7-1.3L8 2z" /><path d="M12.5 10.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6z" /></Svg>,
  Workflow: () => <Svg><rect x="2" y="2" width="4" height="4" rx="1" /><rect x="10" y="10" width="4" height="4" rx="1" /><path d="M6 4h3a2 2 0 0 1 2 2v4" /></Svg>,
  Sort: () => <Svg><path d="M5 3v10M5 3L3 5M5 3l2 2M11 13V3M11 13l-2-2M11 13l2-2" /></Svg>,
  Cog: () => <Svg><circle cx="8" cy="8" r="2.2" /><path d="M8 2.2v1.3M8 12.5v1.3M2.2 8h1.3M12.5 8h1.3M3.9 3.9l.9.9M11.2 11.2l.9.9M12.1 3.9l-.9.9M4.8 11.2l-.9.9" /></Svg>,
  Medal: () => <Svg><circle cx="8" cy="6.2" r="3.4" /><path d="M6 9.2L5 14l3-1.6L11 14l-1-4.8" /></Svg>,
  User: () => <Svg><circle cx="8" cy="5.2" r="2.7" /><path d="M3 13.5c.6-2.5 2.4-3.7 5-3.7s4.4 1.2 5 3.7" /></Svg>,
  Lock: () => <Svg size={13}><rect x="3.5" y="7" width="9" height="6.5" rx="1.5" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></Svg>,
  Company: () => <Svg><rect x="2.5" y="3" width="6.5" height="10.5" rx="1" /><path d="M9 6.5h4.5v7H9M4.8 5.5h2M4.8 8h2M4.8 10.5h2M10.8 9h1" /></Svg>,
  Location: () => <Svg><path d="M8 14s4.5-4.1 4.5-7.8A4.5 4.5 0 0 0 3.5 6.2C3.5 9.9 8 14 8 14z" /><circle cx="8" cy="6.2" r="1.5" /></Svg>,
  Industry: () => <Svg><path d="M2.5 13.5V6.5l4 2.2V6.5l4 2.2V4.5h3v9H2.5z" /></Svg>,
  Mail: () => <Svg size={13}><rect x="2" y="3.5" width="12" height="9" rx="1.5" /><path d="M2.5 4.2L8 8.5l5.5-4.3" /></Svg>,
  Users: () => <Svg><circle cx="6" cy="5.5" r="2.2" /><path d="M2 13c.4-2 1.8-3 4-3s3.6 1 4 3" /><circle cx="11.2" cy="6.2" r="1.7" /><path d="M11.2 10c1.4 0 2.5.7 2.8 2.2" /></Svg>,
  Tag: () => <Svg><path d="M2.5 8.2V3.5a1 1 0 0 1 1-1h4.7l5.3 5.3a1 1 0 0 1 0 1.4l-4.3 4.3a1 1 0 0 1-1.4 0L2.5 8.2z" /><circle cx="5.7" cy="5.7" r=".8" fill="currentColor" /></Svg>,
  Dollar: () => <Svg size={13}><path d="M8 2.5v11M10.8 4.8c0-1-1.2-1.6-2.8-1.6s-2.6.7-2.6 1.7c0 2.2 5.4 1.2 5.4 3.6 0 1.1-1.2 1.8-2.8 1.8s-2.8-.7-2.8-1.8" /></Svg>,
  Star: ({ filled }: { filled: boolean }) => (
    <svg width="14" height="14" viewBox="0 0 16 16" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M8 2.1l1.8 3.6 4 .6-2.9 2.8.7 4L8 11.2 4.4 13.1l.7-4-2.9-2.8 4-.6L8 2.1z" />
    </svg>
  ),
  External: () => <Svg size={13}><path d="M9.5 2.5h4v4M13.5 2.5L7.5 8.5M6.5 4H3.5a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1H11a1 1 0 0 0 1-1v-3" /></Svg>,
};

function parseTags(raw: RawContact['tags']): string[] {
  if (Array.isArray(raw)) return raw.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    } catch {
      return raw.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

function parseCustom(raw: RawContact['custom']): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
    } catch {
      /* ignore */
    }
  }
  return {};
}

function pickString(obj: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

function makeInitials(first: string, last: string, email: string): string {
  const a = first.trim()[0] || '';
  const b = last.trim()[0] || '';
  if (a || b) return (a + b).toUpperCase();
  return (email.trim()[0] || '?').toUpperCase();
}

/** Maps active UI filters cleanly to Treg Apollo.io People Search parameters. */
export function buildTregApolloParams(filters: PeopleFilters) {
  const splitList = (v: string) => v.split(',').map((s) => s.trim()).filter(Boolean);
  return {
    ...(filters.query.trim() ? { q_keywords: filters.query.trim() } : {}),
    ...(splitList(filters.jobTitles).length ? { person_titles: splitList(filters.jobTitles) } : {}),
    ...(splitList(filters.location).length ? { person_locations: splitList(filters.location) } : {}),
    ...(splitList(filters.company).length ? { q_organization_name: filters.company.trim() } : {}),
    ...(splitList(filters.industryKeywords).length ? { q_organization_keyword_tags: splitList(filters.industryKeywords) } : {}),
    ...(filters.employees.length ? { organization_num_employees_ranges: filters.employees } : {}),
    ...(filters.emailStatus === 'verified' ? { contact_email_status: ['verified'] } : {}),
  };
}


export interface TregPersonResult {
  name: string;
  first_name?: string;
  last_name?: string;
  title?: string;
  company?: string;
  email?: string;
  location?: string;
  linkedin_url?: string;
}

const AI_EMPLOYEE_BUCKETS = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'];

const KNOWN_TITLE_PATTERNS = [
  /\b(CEOs?|CTOs?|CFOs?|COOs?|CMOs?|CROs?|CIOs?)\b/i,
  /\b(Founders?|Co-Founders?|Owners?|Partners?|Presidents?)\b/i,
  /\b(VPs?|Vice Presidents?|Directors?|Heads? of [A-Za-z]+|Managers?)\b/i,
  /\b(Designers?|Engineers?|Developers?|Architects?|Consultants?|Analysts?|Marketers?|Account Executives?|SDRs?|BDRs?)\b/i,
];

/**
 * Pure natural-language prompt parser for the Apollo People AI Discovery bar.
 * Maps phrases like "Designers in Berlin" or "CEOs at 11-50 companies" into live PeopleFilters.
 */
export function parsePeopleAiPrompt(rawText: string, base: PeopleFilters): PeopleFilters {
  const text = rawText.trim();
  if (!text) return base;
  const next: PeopleFilters = { ...base };
  let matchedStructured = false;

  // Employee headcount buckets (e.g. "11-50", "51-200", "1000+")
  const bucketMatches = AI_EMPLOYEE_BUCKETS.filter((b) =>
    new RegExp('(^|[^0-9])' + b.replace('+', '\\+') + '([^0-9]|$)', 'i').test(text),
  );
  if (bucketMatches.length > 0) {
    next.employees = Array.from(new Set([...next.employees, ...bucketMatches]));
    matchedStructured = true;
  }

  // Verified email intent
  if (/\bverified\s+email/i.test(text)) {
    next.emailStatus = 'verified';
    matchedStructured = true;
  }

  // Job title detection
  for (const re of KNOWN_TITLE_PATTERNS) {
    const m = text.match(re);
    if (m && m[1]) {
      // Singularise trailing 's' for common plural queries like "Designers" or "CEOs"
      next.jobTitles = m[1].trim().replace(/s$/i, '');
      matchedStructured = true;
      break;
    }
  }

  // Location: "in Berlin", "in London"
  const inMatch = text.match(/\bin\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s,-]{1,28}?)(?=\s+(?:at|with|from|companies|firms|using)\b|$)/i);
  if (inMatch && inMatch[1]) {
    next.location = inMatch[1].trim().replace(/[,\.\s]+$/, '');
    matchedStructured = true;
  }

  // Company: "at Northern Light" (skip if it's "at 11-50 companies")
  const atMatch = text.match(/\bat\s+([A-Za-z0-9&À-ÿ][A-Za-z0-9&À-ÿ\s.-]{1,32}?)(?=\s+(?:in|with|companies|firms)\b|$)/i);
  if (atMatch && atMatch[1] && !/^[0-9+-]+$/.test(atMatch[1].trim())) {
    next.company = atMatch[1].trim().replace(/[,\.\s]+$/, '');
    matchedStructured = true;
  }

  // Industry keywords
  const indMatch = text.match(/\b(SaaS|software|digital|services|agency|coaching|roastery|coffee|electric|physio|health|healthcare|fintech|e-commerce|consulting|marketing)\b/i);
  if (indMatch && indMatch[1]) {
    next.industryKeywords = indMatch[1].trim();
    matchedStructured = true;
  }

  if (!matchedStructured) {
    next.query = text;
  }
  return next;
}

function peopleCsvCell(val: string | number | boolean | null | undefined): string {
  const s = val == null ? '' : String(val);
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

/** RFC-4180 CSV builder for selected or filtered people. */
export function buildPeopleCsv(rows: EnrichedPerson[]): string {
  const header = ['Name', 'Job Title', 'Company', 'Domain', 'Email', 'Email Status', 'Phone', 'Location', 'Employees', 'Industry', 'Source', 'Tags'];
  const lines = [
    header.map(peopleCsvCell).join(','),
    ...rows.map((p) =>
      [
        p.fullName,
        p.jobTitle === '—' ? '' : p.jobTitle,
        p.company,
        p.companyDomain,
        p.email,
        p.emailStatus,
        p.phone,
        p.location,
        p.employees,
        p.industry,
        p.source,
        p.tags.join('; '),
      ]
        .map(peopleCsvCell)
        .join(','),
    ),
  ];
  return lines.join('\r\n');
}

function downloadPeopleCsv(filename: string, csvContent: string) {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Normalise Treg people search response shapes into CRM-ready rows. */
export function extractTregPeople(data: unknown): TregPersonResult[] {
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray((data as any)?.people)
      ? (data as any).people
      : Array.isArray((data as any)?.contacts)
        ? (data as any).contacts
        : Array.isArray((data as any)?.results)
          ? (data as any).results
          : [];
  return rawList
    .filter((item: any) => item && typeof item === 'object')
    .map((item: any) => {
      const first = item.first_name ? String(item.first_name) : '';
      const last = item.last_name ? String(item.last_name) : '';
      const fullName = String(item.name || [first, last].filter(Boolean).join(' ') || item.email || 'Unnamed person');
      return {
        name: fullName,
        first_name: first || undefined,
        last_name: last || undefined,
        title: item.title || item.job_title ? String(item.title || item.job_title) : undefined,
        company: item.organization_name || item.company ? String(item.organization_name || item.company) : undefined,
        email: item.email ? String(item.email) : undefined,
        location: [item.city, item.country].filter(Boolean).join(', ') || (item.location ? String(item.location) : undefined),
        linkedin_url: item.linkedin_url ? String(item.linkedin_url) : undefined,
      };
    });
}

export function ApolloPeoplePage() {
  const session = useSession();
  const locationId = session?.locationId || '';
  const firstName = useMemo(() => {
    const raw = (session?.user?.name || '').trim();
    return raw ? raw.split(/\s+/)[0] : 'there';
  }, [session?.user?.name]);

  const currentLocationName = useMemo(
    () => session?.locations?.find((l) => l.id === locationId)?.name || 'Current project',
    [session?.locations, locationId],
  );

  const [contacts, setContacts] = useState<RawContact[]>([]);
  const [companies, setCompanies] = useState<RawCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [tregInfo, setTregInfo] = useState<{ ready: boolean; count: number; label: string }>({
    ready: false,
    count: 0,
    label: 'Treg connector',
  });

  const [filters, setFilters] = useState<PeopleFilters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(true);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<ViewMode>('default');
  const [sortBy, setSortBy] = useState<SortKey>('name_asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [aiPromptOpen, setAiPromptOpen] = useState(false);
  const [aiPromptText, setAiPromptText] = useState('');
  const [openMenu, setOpenMenu] = useState<null | 'import' | 'view' | 'ai' | 'sort' | 'settings'>(null);

  const [bulkTagOpen, setBulkTagOpen] = useState(false);
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState('first_name,last_name,email,company,phone,city,country\n');
  const [importCsvTags, setImportCsvTags] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);

  const [tregPanelOpen, setTregPanelOpen] = useState(false);
  const [tregRunning, setTregRunning] = useState(false);
  const [tregStatus, setTregStatus] = useState<{ kind: 'idle' | 'blocked' | 'ok' | 'error'; message: string; results: TregPersonResult[] }>({
    kind: 'idle',
    message: '',
    results: [],
  });
  const [visibleCols, setVisibleCols] = useState({
    jobTitle: true,
    company: true,
    email: true,
    phone: true,
    location: true,
    employees: true,
    industry: true,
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
      const qRaw = localStorage.getItem('af.apollo_people.searches.' + locationId);
      setSavedSearches(qRaw ? JSON.parse(qRaw) : []);
    } catch {
      setSavedSearches([]);
    }
    setSelectedIds(new Set());
    setBulkTagOpen(false);
    setPage(0);
  }, [locationId]);

  const reloadPeopleData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [cRes, coRes] = await Promise.all([
        api.get<{ contacts?: RawContact[]; total?: number }>('/api/contacts?limit=250&offset=0'),
        api.get<{ companies?: RawCompany[]; total?: number }>('/api/companies?limit=200&offset=0').catch(() => ({ companies: [] })),
      ]);
      setContacts(Array.isArray(cRes?.contacts) ? cRes.contacts : []);
      setCompanies(Array.isArray(coRes?.companies) ? coRes.companies : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load people');
      setContacts([]);
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reloadPeopleData();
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

  const people: EnrichedPerson[] = useMemo(() => {
    const companyByName = new Map<string, RawCompany>();
    for (const co of companies) {
      const key = (co.name || '').trim().toLowerCase();
      if (key) companyByName.set(key, co);
    }

    return contacts.map((c) => {
      const first = (c.first_name || '').trim();
      const last = (c.last_name || '').trim();
      const email = (c.email || '').trim();
      const fullName = [first, last].filter(Boolean).join(' ') || email || 'Unnamed person';
      const custom = parseCustom(c.custom);
      const companyName = (c.company || '').trim();
      const matchedCo = companyName ? companyByName.get(companyName.toLowerCase()) : undefined;

      const jobTitle =
        pickString(custom, ['job_title', 'jobTitle', 'title', 'role', 'position']) ||
        (c.source ? c.source + ' contact' : '—');
      const industry =
        (matchedCo?.industry || '').trim() ||
        pickString(custom, ['industry', 'branche', 'sector', 'vertical']) ||
        '';
      const city = (c.city || matchedCo?.city || '').trim();
      const country = (c.country || matchedCo?.country || '').trim();
      const location = [city, country].filter(Boolean).join(', ');
      const employees = (matchedCo?.size || '').trim();
      const companyDomain = (matchedCo?.domain || matchedCo?.website || c.website || '').trim();
      const tags = parseTags(c.tags);
      const emailStatus: EnrichedPerson['emailStatus'] = !email ? 'missing' : c.dnd ? 'dnd' : 'verified';

      return {
        id: c.id,
        fullName,
        initials: makeInitials(first, last, email),
        jobTitle,
        company: companyName,
        companyDomain,
        email,
        emailStatus,
        phone: (c.phone || '').trim(),
        location,
        employees,
        industry,
        source: (c.source || '').trim(),
        tags,
        createdAt: c.created_at || '',
        lastActivityAt: c.last_activity_at || c.created_at || '',
      };
    });
  }, [contacts, companies]);

  const isPersonSaved = (p: EnrichedPerson) =>
    p.tags.some((t) => t.toLowerCase() === 'saved' || t.toLowerCase() === 'vip');

  const facets = useMemo(() => {
    const companySet = new Set<string>();
    const locationSet = new Set<string>();
    const industrySet = new Set<string>();
    const tagSet = new Set<string>();
    const sourceSet = new Set<string>();
    const titleSet = new Set<string>();

    for (const p of people) {
      if (p.company) companySet.add(p.company);
      if (p.location) locationSet.add(p.location);
      if (p.industry) industrySet.add(p.industry);
      if (p.source) sourceSet.add(p.source);
      if (p.jobTitle && p.jobTitle !== '—') titleSet.add(p.jobTitle);
      for (const tg of p.tags) tagSet.add(tg);
    }
    for (const co of companies) {
      if (co.name) companySet.add(co.name);
      if (co.industry) industrySet.add(co.industry);
      const loc = [co.city, co.country].filter(Boolean).join(', ');
      if (loc) locationSet.add(loc);
    }

    return {
      companies: [...companySet].sort().slice(0, 10),
      locations: [...locationSet].sort().slice(0, 10),
      industries: [...industrySet].sort().slice(0, 10),
      tags: [...tagSet].sort().slice(0, 12),
      sources: [...sourceSet].sort().slice(0, 10),
      titles: [...titleSet].sort().slice(0, 8),
    };
  }, [people, companies]);

  const baseFiltered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const jt = filters.jobTitles.trim().toLowerCase();
    const co = filters.company.trim().toLowerCase();
    const loc = filters.location.trim().toLowerCase();
    const ind = filters.industryKeywords.trim().toLowerCase();

    return people.filter((p) => {
      if (q) {
        const hay = [p.fullName, p.email, p.jobTitle, p.company, p.location, p.industry, p.source, p.tags.join(' ')].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (jt && !p.jobTitle.toLowerCase().includes(jt)) return false;
      if (co && !p.company.toLowerCase().includes(co)) return false;
      if (loc && !p.location.toLowerCase().includes(loc)) return false;
      if (ind) {
        const hay = [p.industry, p.tags.join(' '), p.source, p.company].join(' ').toLowerCase();
        if (!hay.includes(ind)) return false;
      }
      if (filters.emailStatus && p.emailStatus !== filters.emailStatus) return false;
      if (filters.employees.length > 0 && !filters.employees.includes(p.employees)) return false;
      if (filters.tags.length > 0 && !filters.tags.some((t) => p.tags.includes(t))) return false;
      if (filters.sources.length > 0 && !filters.sources.includes(p.source)) return false;
      return true;
    });
  }, [people, filters]);

  const tabCounts = useMemo(() => {
    let saved = 0;
    for (const p of baseFiltered) {
      if (isPersonSaved(p)) saved += 1;
    }
    return {
      total: baseFiltered.length,
      net_new: baseFiltered.length - saved,
      saved,
    };
  }, [baseFiltered]);

  const filteredPeople = useMemo(() => {
    const list = baseFiltered.filter((p) => {
      if (filters.tab === 'saved') return isPersonSaved(p);
      if (filters.tab === 'net_new') return !isPersonSaved(p);
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'name_desc':
          return b.fullName.localeCompare(a.fullName);
        case 'company_asc':
          return (a.company || 'zzz').localeCompare(b.company || 'zzz') || a.fullName.localeCompare(b.fullName);
        case 'newest':
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        case 'active':
          return (b.lastActivityAt || '').localeCompare(a.lastActivityAt || '');
        case 'name_asc':
        default:
          return a.fullName.localeCompare(b.fullName);
      }
    });
    return sorted;
  }, [baseFiltered, filters.tab, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPeople.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = useMemo(
    () => filteredPeople.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [filteredPeople, safePage, pageSize],
  );

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.query.trim()) n += 1;
    if (filters.jobTitles.trim()) n += 1;
    if (filters.company.trim()) n += 1;
    if (filters.location.trim()) n += 1;
    if (filters.industryKeywords.trim()) n += 1;
    if (filters.emailStatus) n += 1;
    n += filters.employees.length + filters.tags.length + filters.sources.length;
    return n;
  }, [filters]);

  const tregPayload = useMemo(() => buildTregApolloParams(filters), [filters]);

  const toggleAccordion = (key: string) =>
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));

  const updateFilter = <K extends keyof PeopleFilters>(key: K, value: PeopleFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };

  const toggleArrayFilter = (key: 'employees' | 'tags' | 'sources', value: string) => {
    setFilters((prev) => {
      const curr = prev[key];
      const next = curr.includes(value) ? curr.filter((x) => x !== value) : [...curr, value];
      return { ...prev, [key]: next };
    });
    setPage(0);
  };

  const clearAllFilters = () => {
    setFilters((prev) => ({ ...EMPTY_FILTERS, tab: prev.tab }));
    setAiPromptText('');
    setPage(0);
  };

  const toggleSavedPerson = async (person: EnrichedPerson) => {
    const currentlySaved = isPersonSaved(person);
    setSavingId(person.id);
    const mutateLocal = (addSaved: boolean) => {
      setContacts((prev) =>
        prev.map((c) => {
          if (c.id !== person.id) return c;
          const tags = parseTags(c.tags);
          const nextTags = addSaved
            ? Array.from(new Set([...tags, 'saved']))
            : tags.filter((t) => t.toLowerCase() !== 'saved');
          return { ...c, tags: nextTags };
        }),
      );
    };
    mutateLocal(!currentlySaved);
    try {
      await api.post('/api/contacts/' + encodeURIComponent(person.id) + '/tags', currentlySaved ? { remove: ['saved'] } : { add: ['saved'] });
      toast(currentlySaved ? 'Removed "' + person.fullName + '" from Saved' : 'Saved "' + person.fullName + '" in PostgreSQL');
    } catch (err) {
      mutateLocal(currentlySaved);
      toast(err instanceof Error ? err.message : 'Failed to update saved state');
    } finally {
      setSavingId(null);
    }
  };

  const applyBulkTag = async (rawTag: string, label?: string) => {
    const tag = rawTag.trim();
    const ids = [...selectedIds];
    if (!tag || ids.length === 0) return;
    setBulkBusy(true);
    try {
      await api.post('/api/contacts/bulk', { ids, action: 'add_tag', tag });
      setContacts((prev) =>
        prev.map((c) => {
          if (!selectedIds.has(c.id)) return c;
          const tags = parseTags(c.tags);
          return tags.includes(tag) ? c : { ...c, tags: [...tags, tag] };
        }),
      );
      toast(label || 'Applied tag "' + tag + '" to ' + ids.length + ' people');
      setBulkTagInput('');
      setBulkTagOpen(false);
      setSelectedIds(new Set());
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to update selected people');
    } finally {
      setBulkBusy(false);
    }
  };

  const markSelectedSaved = () => void applyBulkTag('saved', 'Saved ' + selectedIds.size + ' people to PostgreSQL');

  const exportCsv = (rows: EnrichedPerson[]) => {
    if (!rows.length) {
      toast('No people to export');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    downloadPeopleCsv('artemis-people-' + stamp + '.csv', buildPeopleCsv(rows));
    toast('Exported ' + rows.length + ' people to CSV');
  };

  const saveCurrentSearch = () => {
    const label =
      filters.query.trim() ||
      filters.jobTitles.trim() ||
      filters.industryKeywords.trim() ||
      filters.company.trim() ||
      filters.location.trim() ||
      'Search ' + (savedSearches.length + 1);
    const entry: SavedSearch = {
      id: 'srch_' + Date.now(),
      name: label,
      filters: { ...filters },
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...savedSearches].slice(0, 12);
    setSavedSearches(next);
    try {
      localStorage.setItem('af.apollo_people.searches.' + locationId, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    toast('Saved search "' + label + '"');
  };

  const deleteSavedSearch = (id: string) => {
    const next = savedSearches.filter((s) => s.id !== id);
    setSavedSearches(next);
    try {
      localStorage.setItem('af.apollo_people.searches.' + locationId, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const applyAiPrompt = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    const next = parsePeopleAiPrompt(text, filters);
    setFilters(next);
    if (next.jobTitles) setOpenAccordions((p) => ({ ...p, job_titles: true }));
    if (next.company) setOpenAccordions((p) => ({ ...p, company_name: true }));
    if (next.location) setOpenAccordions((p) => ({ ...p, person_contact_hq_location: true }));
    if (next.industryKeywords) setOpenAccordions((p) => ({ ...p, industry_keywords: true }));
    if (next.employees.length) {
      setShowMoreFilters(true);
      setOpenAccordions((p) => ({ ...p, num_employees: true }));
    }
    if (people.length > 0) setViewMode('default');
    setPage(0);
    toast('Applied AI prompt criteria to filters');
  };

  const runTregPeopleSearch = async () => {
    setTregPanelOpen(true);
    setTregRunning(true);
    try {
      const res = await api.post<any>('/api/treg/call', {
        endpoint: 'treg.people.search',
        params: tregPayload,
      });
      const rows = extractTregPeople(res?.data);
      setTregStatus({
        kind: 'ok',
        message: 'Treg returned ' + rows.length + ' people.',
        results: rows,
      });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      const code = apiErr?.data?.code;
      if (apiErr?.status === 503 || code === 'provider_execution_disabled') {
        setTregStatus({
          kind: 'blocked',
          message:
            'Live paid provider calls are disabled (£0 spend) — showing mapped Treg Apollo.io payload ready to run once enabled.',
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

  const saveTregPersonToCrm = async (item: TregPersonResult) => {
    try {
      const parts = item.name.trim().split(/\s+/);
      await api.post('/api/contacts', {
        first_name: item.first_name || parts[0] || item.name,
        last_name: item.last_name || parts.slice(1).join(' ') || '',
        email: item.email || undefined,
        company: item.company || undefined,
        source: 'Treg Apollo.io',
        tags: ['saved', 'treg-apollo'],
        custom: {
          ...(item.title ? { job_title: item.title } : {}),
          ...(item.linkedin_url ? { linkedin_url: item.linkedin_url } : {}),
        },
      });
      toast('Saved "' + item.name + '" to CRM');
      await reloadPeopleData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to save person to CRM');
    }
  };

  const submitCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importCsvText.trim()) return;
    setImportingCsv(true);
    try {
      const res = await api.post<{ created?: number; updated?: number; skipped?: number }>('/api/contacts/import', {
        csv: importCsvText,
        tags: importCsvTags.trim() || undefined,
      });
      toast('Imported people: ' + (res.created ?? 0) + ' created, ' + (res.updated ?? 0) + ' updated');
      setImportModalOpen(false);
      await reloadPeopleData();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'CSV import failed');
    } finally {
      setImportingCsv(false);
    }
  };

  const copyText = (val: string, label: string) => {
    if (!val) return;
    navigator.clipboard?.writeText(val).then(
      () => toast(label + ' copied'),
      () => toast(val),
    );
  };

  const allOnPageSelected = pageRows.length > 0 && pageRows.every((r) => selectedIds.has(r.id));
  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        for (const r of pageRows) next.delete(r.id);
      } else {
        for (const r of pageRows) next.add(r.id);
      }
      return next;
    });
  };

  const showEmptyPromptStage = !loading && (people.length === 0 || viewMode === 'ai_prompt');
  const demoProjectTarget = useMemo(
    () => session?.locations?.find((l) => l.name === 'Northern Light Digital') || session?.locations?.find((l) => l.id !== locationId),
    [session?.locations, locationId],
  );

  return (
    <div className="ap-people-root" ref={rootRef} data-cy="people-page-v2" data-testid="apollo-people-page">
      <header className="ap-header">
        <div className="ap-header-left">
          <h1 className="ap-title">Find people</h1>
          <span className="ap-treg-pill" title="Non-billable Treg connector status (ALLOW_PAID_PROVIDER_CALLS=false)">
            <span className={'ap-treg-dot' + (tregInfo.ready ? '' : ' offline')} />
            {tregInfo.label}
          </span>
        </div>

        <div className="ap-header-actions">
          <Link
            to="/app/crm-people"
            className="ap-btn ap-btn-tertiary"
            label="Open the preserved Open Mercato CRM People view"
          >
            <span>Open Mercato People</span>
            <Ico.External />
          </Link>

          <Link to="/app/crm-people/create" className="ap-btn ap-btn-secondary" label="Create new person">
            + New person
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
                <button type="button" className="ap-menu-item" onClick={() => { setOpenMenu(null); navigate('/app/crm-people/create'); }}>
                  <span>+ New person</span>
                </button>
                <button type="button" className="ap-menu-item" onClick={() => { setOpenMenu(null); navigate('/app/crm-people'); }}>
                  <span>Open Mercato People</span>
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
          <span style={{ color: 'var(--ap-sand-50)', display: 'inline-flex' }}><Ico.Search /></span>
          <input
            type="text"
            placeholder="Search people"
            aria-label="Search people"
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
              className={'ap-btn ap-btn-ai' + (aiPromptOpen || tregPanelOpen || viewMode === 'ai_prompt' || openMenu === 'ai' ? ' active' : '')}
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
                    if (people.length === 0) setViewMode('ai_prompt');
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
                    void runTregPeopleSearch();
                  }}
                >
                  <span>Run Treg Apollo.io search</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="ap-btn ap-btn-secondary"
            data-testid="treg-people-search-btn"
            onClick={() => void runTregPeopleSearch()}
          >
            <Ico.Sparkle />
            <span>Search via Treg (Apollo.io)</span>
          </button>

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
              data-cy="people-finder-sort-button"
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
                  ['company_asc', 'Company (A–Z)'],
                  ['newest', 'Newest first'],
                  ['active', 'Recently active'],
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
                  ['jobTitle', 'Job title'],
                  ['company', 'Company'],
                  ['email', 'Email'],
                  ['phone', 'Phone'],
                  ['location', 'Location'],
                  ['employees', '# Employees'],
                  ['industry', 'Industry & Tags'],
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
                <div className="ap-menu-section" style={{ paddingLeft: 0 }}>Treg Apollo.io query preview (£0)</div>
                <pre className="ap-code-preview">{JSON.stringify(tregPayload, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="ap-split">
        {showFilters && (
          <aside className="ap-filters" role="region" aria-label="Filters">
            <div className="ap-filters-tabs-wrap">
              <div className="ap-seg-tabs" role="radiogroup" aria-label="Prospecting filter tabs">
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
              <div className="ap-accordion" data-sieve-name="job_titles">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.job_titles} onClick={() => toggleAccordion('job_titles')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Medal /></span>
                    <span>Job Titles</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.jobTitles && <span className="ap-active-dot">1</span>}
                    {openAccordions.job_titles ? <Ico.ChevronUp /> : <Ico.ChevronDown />}
                  </span>
                </button>
                {openAccordions.job_titles && (
                  <div className="ap-accordion-body">
                    <input type="text" className="ap-filter-input" placeholder="e.g. Founder, LinkedIn, Director" value={filters.jobTitles} onChange={(e) => updateFilter('jobTitles', e.target.value)} />
                    {facets.titles.length > 0 && (
                      <div className="ap-chip-list">
                        {facets.titles.map((t) => (
                          <button key={t} type="button" className={'ap-chip' + (filters.jobTitles.toLowerCase() === t.toLowerCase() ? ' selected' : '')} onClick={() => updateFilter('jobTitles', filters.jobTitles === t ? '' : t)}>{t}</button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="ap-accordion" data-sieve-name="lookalike_people">
                <button type="button" className="ap-accordion-header locked" aria-expanded={!!openAccordions.lookalike_people} onClick={() => toggleAccordion('lookalike_people')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.User /></span>
                    <span>People Lookalikes</span>
                  </span>
                  <span className="ap-accordion-right"><Ico.Lock /></span>
                </button>
                {openAccordions.lookalike_people && (
                  <div className="ap-accordion-body">
                    <div className="ap-locked-note">Activates automatically once live Treg Apollo.io prospecting calls are enabled in Data Providers. Currently in local £0 mode.</div>
                  </div>
                )}
              </div>

              <div className="ap-accordion" data-sieve-name="company_name">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.company_name} onClick={() => toggleAccordion('company_name')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Company /></span>
                    <span>Company</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.company && <span className="ap-active-dot">1</span>}
                    {openAccordions.company_name ? <Ico.ChevronUp /> : <Ico.ChevronDown />}
                  </span>
                </button>
                {openAccordions.company_name && (
                  <div className="ap-accordion-body">
                    <input type="text" className="ap-filter-input" placeholder="Filter by company name" value={filters.company} onChange={(e) => updateFilter('company', e.target.value)} />
                    {facets.companies.length > 0 && (
                      <div className="ap-chip-list">
                        {facets.companies.map((c) => (
                          <button key={c} type="button" className={'ap-chip' + (filters.company.toLowerCase() === c.toLowerCase() ? ' selected' : '')} onClick={() => updateFilter('company', filters.company === c ? '' : c)}>{c}</button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="ap-accordion" data-sieve-name="person_contact_hq_location">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.person_contact_hq_location} onClick={() => toggleAccordion('person_contact_hq_location')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Location /></span>
                    <span>Location</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.location && <span className="ap-active-dot">1</span>}
                    {openAccordions.person_contact_hq_location ? <Ico.ChevronUp /> : <Ico.ChevronDown />}
                  </span>
                </button>
                {openAccordions.person_contact_hq_location && (
                  <div className="ap-accordion-body">
                    <input type="text" className="ap-filter-input" placeholder="City, region or country" value={filters.location} onChange={(e) => updateFilter('location', e.target.value)} />
                    {facets.locations.length > 0 && (
                      <div className="ap-chip-list">
                        {facets.locations.map((l) => (
                          <button key={l} type="button" className={'ap-chip' + (filters.location.toLowerCase() === l.toLowerCase() ? ' selected' : '')} onClick={() => updateFilter('location', filters.location === l ? '' : l)}>{l}</button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="ap-accordion" data-sieve-name="industry_and_keyword">
                <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.industry_and_keyword} onClick={() => toggleAccordion('industry_and_keyword')}>
                  <span className="ap-accordion-left">
                    <span className="ap-accordion-icon"><Ico.Industry /></span>
                    <span>Industry &amp; Keywords</span>
                  </span>
                  <span className="ap-accordion-right">
                    {filters.industryKeywords && <span className="ap-active-dot">1</span>}
                    {openAccordions.industry_and_keyword ? <Ico.ChevronUp /> : <Ico.ChevronDown />}
                  </span>
                </button>
                {openAccordions.industry_and_keyword && (
                  <div className="ap-accordion-body">
                    <input type="text" className="ap-filter-input" placeholder="e.g. Trades, Services, Legal" value={filters.industryKeywords} onChange={(e) => updateFilter('industryKeywords', e.target.value)} />
                    {facets.industries.length > 0 && (
                      <div className="ap-chip-list">
                        {facets.industries.map((ind) => (
                          <button key={ind} type="button" className={'ap-chip' + (filters.industryKeywords.toLowerCase() === ind.toLowerCase() ? ' selected' : '')} onClick={() => updateFilter('industryKeywords', filters.industryKeywords === ind ? '' : ind)}>{ind}</button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {showMoreFilters && (
                <>
                  <div className="ap-accordion" data-sieve-name="email_status">
                    <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.email_status} onClick={() => toggleAccordion('email_status')}>
                      <span className="ap-accordion-left">
                        <span className="ap-accordion-icon"><Ico.Mail /></span>
                        <span>Email Status</span>
                      </span>
                      <span className="ap-accordion-right">
                        {filters.emailStatus && <span className="ap-active-dot">1</span>}
                        {openAccordions.email_status ? <Ico.ChevronUp /> : <Ico.ChevronDown />}
                      </span>
                    </button>
                    {openAccordions.email_status && (
                      <div className="ap-accordion-body">
                        <div className="ap-chip-list">
                          {([
                            ['verified', 'Verified / Has email'],
                            ['missing', 'Missing email'],
                            ['dnd', 'Do Not Disturb'],
                          ] as const).map(([val, label]) => (
                            <button key={val} type="button" className={'ap-chip' + (filters.emailStatus === val ? ' selected' : '')} onClick={() => updateFilter('emailStatus', filters.emailStatus === val ? '' : val)}>{label}</button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="ap-accordion" data-sieve-name="employees">
                    <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.employees} onClick={() => toggleAccordion('employees')}>
                      <span className="ap-accordion-left">
                        <span className="ap-accordion-icon"><Ico.Users /></span>
                        <span># Employees</span>
                      </span>
                      <span className="ap-accordion-right">
                        {filters.employees.length > 0 && <span className="ap-active-dot">{filters.employees.length}</span>}
                        {openAccordions.employees ? <Ico.ChevronUp /> : <Ico.ChevronDown />}
                      </span>
                    </button>
                    {openAccordions.employees && (
                      <div className="ap-accordion-body">
                        <div className="ap-chip-list">
                          {EMPLOYEE_RANGES.map((rng) => (
                            <button key={rng} type="button" className={'ap-chip' + (filters.employees.includes(rng) ? ' selected' : '')} onClick={() => toggleArrayFilter('employees', rng)}>{rng}</button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="ap-accordion" data-sieve-name="lists_tags">
                    <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.lists_tags} onClick={() => toggleAccordion('lists_tags')}>
                      <span className="ap-accordion-left">
                        <span className="ap-accordion-icon"><Ico.Tag /></span>
                        <span>Lists &amp; Tags</span>
                      </span>
                      <span className="ap-accordion-right">
                        {filters.tags.length > 0 && <span className="ap-active-dot">{filters.tags.length}</span>}
                        {openAccordions.lists_tags ? <Ico.ChevronUp /> : <Ico.ChevronDown />}
                      </span>
                    </button>
                    {openAccordions.lists_tags && (
                      <div className="ap-accordion-body">
                        {facets.tags.length > 0 ? (
                          <div className="ap-chip-list">
                            {facets.tags.map((tg) => (
                              <button key={tg} type="button" className={'ap-chip' + (filters.tags.includes(tg) ? ' selected' : '')} onClick={() => toggleArrayFilter('tags', tg)}>{tg}</button>
                            ))}
                          </div>
                        ) : (
                          <span className="ap-subtext">No tags on contacts in this project</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="ap-accordion" data-sieve-name="source">
                    <button type="button" className="ap-accordion-header" aria-expanded={!!openAccordions.source} onClick={() => toggleAccordion('source')}>
                      <span className="ap-accordion-left">
                        <span className="ap-accordion-icon"><Ico.Sparkle /></span>
                        <span>Lead Source</span>
                      </span>
                      <span className="ap-accordion-right">
                        {filters.sources.length > 0 && <span className="ap-active-dot">{filters.sources.length}</span>}
                        {openAccordions.source ? <Ico.ChevronUp /> : <Ico.ChevronDown />}
                      </span>
                    </button>
                    {openAccordions.source && (
                      <div className="ap-accordion-body">
                        <div className="ap-chip-list">
                          {facets.sources.map((src) => (
                            <button key={src} type="button" className={'ap-chip' + (filters.sources.includes(src) ? ' selected' : '')} onClick={() => toggleArrayFilter('sources', src)}>{src}</button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="ap-filters-footer">
              <button type="button" data-cy="clear-filters" className="ap-btn ap-btn-tertiary ap-btn-sm" disabled={activeFilterCount === 0} onClick={clearAllFilters}>
                Clear all
              </button>
              <button type="button" className="ap-btn ap-btn-secondary ap-btn-sm" onClick={() => setShowMoreFilters((v) => !v)}>
                {showMoreFilters ? 'Show fewer filters' : 'View 60+ Filters'}
              </button>
            </div>
          </aside>
        )}

        <section className="ap-stage" data-finder-shell-view="true">
          {tregPanelOpen && (
            <div className="ap-treg-panel" data-testid="treg-people-search-panel">
              <div className="ap-treg-panel-head">
                <div className="ap-treg-panel-title">
                  <Ico.Sparkle />
                  <span>Treg Apollo.io People Search (treg.people.search)</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="ap-btn ap-btn-primary ap-btn-sm"
                    disabled={tregRunning}
                    onClick={() => void runTregPeopleSearch()}
                  >
                    {tregRunning ? 'Searching…' : 'Run Treg search (£0 guard)'}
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
              <pre className="ap-code-preview">{JSON.stringify({ endpoint: 'treg.people.search', params: tregPayload }, null, 2)}</pre>
              {tregStatus.results.length > 0 && (
                <div className="ap-treg-results">
                  {tregStatus.results.map((item, idx) => (
                    <div key={item.email || item.name + idx} className="ap-treg-card">
                      <div className="ap-treg-card-title">{item.name}</div>
                      <div className="ap-treg-card-sub">
                        {[item.title, item.company, item.location, item.email].filter(Boolean).join(' · ') || 'No profile details'}
                      </div>
                      <div>
                        <button type="button" className="ap-btn ap-btn-secondary ap-btn-sm" onClick={() => void saveTregPersonToCrm(item)}>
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
                <span className="ap-subtext">Loading people for {currentLocationName}…</span>
              </div>
            </div>
          ) : loadError ? (
            <div className="ap-empty-stage">
              <div className="ap-empty-center">
                <p style={{ color: '#b91c1c', margin: 0 }}>{loadError}</p>
              </div>
            </div>
          ) : showEmptyPromptStage ? (
            <div className="ap-empty-stage" data-testid="apollo-people-empty-state">
              <div className="ap-empty-center">
                <h2 className="ap-empty-heading">
                  Hey {firstName}, tell us who you&apos;re looking for?
                </h2>

                <div className="ap-prompt-card">
                  <div className="ap-prompt-input-row">
                    <span style={{ color: 'var(--ap-iris-70)', paddingTop: 4, display: 'inline-flex' }}><Ico.Sparkle /></span>
                    <textarea
                      rows={1}
                      className="ap-prompt-textarea"
                      aria-label={'Hey ' + firstName + ', tell us who you are looking for?'}
                      placeholder="e.g. Founders in Berlin at Services companies, or type a name / keyword…"
                      value={aiPromptText}
                      onChange={(e) => setAiPromptText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          applyAiPrompt(aiPromptText);
                        }
                      }}
                    />
                    <button type="button" className="ap-btn ap-btn-primary ap-btn-sm" disabled={!aiPromptText.trim()} onClick={() => applyAiPrompt(aiPromptText)}>
                      Apply
                    </button>
                  </div>

                  <div className="ap-prompt-footer">
                    <span className="ap-prompt-subtext">Suggested criteria to include in your prompt</span>
                    <div className="ap-badge-group">
                      {SUGGESTED_CRITERIA.map((c) => (
                        <button
                          key={c.label}
                          type="button"
                          className="ap-criteria-badge"
                          onClick={() => {
                            setShowFilters(true);
                            if (c.filterKey === 'employees') setShowMoreFilters(true);
                            setOpenAccordions((p) => ({ ...p, [c.filterKey]: true }));
                            setAiPromptText((prev) => (prev ? prev + ' ' + c.hint : c.hint));
                          }}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {people.length === 0 ? (
                  <div className="ap-workspace-hint">
                    <span>
                      <strong>{currentLocationName}</strong> has 0 CRM contacts right now. Switch to a demo project or add a person to populate the table.
                    </span>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {demoProjectTarget && (
                        <button type="button" className="ap-btn ap-btn-secondary ap-btn-sm" onClick={() => session?.switchLocation?.(demoProjectTarget.id, 'find-people')}>
                          Switch to {demoProjectTarget.name}
                        </button>
                      )}
                      <Link to="/app/crm-people" className="ap-btn ap-btn-tertiary ap-btn-sm">Open Mercato People</Link>
                    </div>
                  </div>
                ) : (
                  <div className="ap-workspace-hint">
                    <span>Showing AI Prompt view · <strong>{people.length}</strong> people loaded in {currentLocationName}.</span>
                    <button type="button" className="ap-btn ap-btn-secondary ap-btn-sm" onClick={() => setViewMode('default')}>
                      Back to People table
                    </button>
                  </div>
                )}
              </div>

              <div className="ap-unlock-banner">
                <div className="ap-unlock-left">
                  <Ico.Lock />
                  <span>Unlock advanced filters via Treg:</span>
                  <div className="ap-unlock-items">
                    <span className="ap-unlock-item"><Ico.Dollar /> Revenue</span>
                    <span className="ap-unlock-item"><Ico.Dollar /> Funding</span>
                    <span className="ap-unlock-item"><Ico.Company /> Company Lookalikes</span>
                  </div>
                </div>
                <Link to="/app/data-providers" className="ap-btn ap-btn-primary ap-btn-sm">Data Providers</Link>
              </div>
            </div>
          ) : (
            <>
              {aiPromptOpen && (
                <div className="ap-ai-bar">
                  <span style={{ color: 'var(--ap-iris-70)', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 }}>
                    <Ico.Sparkle /> AI Filter
                  </span>
                  <input
                    type="text"
                    placeholder="Describe who you're looking for (e.g. 'in Berlin', 'at Canal Hotel', 'Trades')…"
                    value={aiPromptText}
                    onChange={(e) => setAiPromptText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') applyAiPrompt(aiPromptText); }}
                  />
                  <button type="button" className="ap-btn ap-btn-primary ap-btn-sm" onClick={() => applyAiPrompt(aiPromptText)}>Apply criteria</button>
                  <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={() => setAiPromptOpen(false)}>Close</button>
                </div>
              )}

              {activeFilterCount > 0 && (
                <div className="ap-active-bar" data-testid="active-filters-bar">
                  <span style={{ color: 'var(--ap-sand-60)' }}>Active filters:</span>
                  {filters.query && <span className="ap-active-pill">Search: {filters.query}<button type="button" onClick={() => updateFilter('query', '')}>×</button></span>}
                  {filters.jobTitles && <span className="ap-active-pill">Title: {filters.jobTitles}<button type="button" onClick={() => updateFilter('jobTitles', '')}>×</button></span>}
                  {filters.company && <span className="ap-active-pill">Company: {filters.company}<button type="button" onClick={() => updateFilter('company', '')}>×</button></span>}
                  {filters.location && <span className="ap-active-pill">Location: {filters.location}<button type="button" onClick={() => updateFilter('location', '')}>×</button></span>}
                  {filters.industryKeywords && <span className="ap-active-pill">Industry: {filters.industryKeywords}<button type="button" onClick={() => updateFilter('industryKeywords', '')}>×</button></span>}
                  {filters.emailStatus && <span className="ap-active-pill">Email: {filters.emailStatus}<button type="button" onClick={() => updateFilter('emailStatus', '')}>×</button></span>}
                  {filters.employees.map((e) => <span key={e} className="ap-active-pill">Employees: {e}<button type="button" onClick={() => toggleArrayFilter('employees', e)}>×</button></span>)}
                  {filters.tags.map((tg) => <span key={tg} className="ap-active-pill">Tag: {tg}<button type="button" onClick={() => toggleArrayFilter('tags', tg)}>×</button></span>)}
                  {filters.sources.map((src) => <span key={src} className="ap-active-pill">Source: {src}<button type="button" onClick={() => toggleArrayFilter('sources', src)}>×</button></span>)}
                  <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={clearAllFilters}>Clear all</button>
                </div>
              )}

              {selectedIds.size > 0 && (
                <div className="ap-bulk-bar" data-testid="people-bulk-bar">
                  <span>{selectedIds.size} selected</span>
                  <button type="button" className="ap-btn ap-btn-secondary ap-btn-sm" disabled={bulkBusy} onClick={markSelectedSaved}>
                    Save selected
                  </button>
                  <button
                    type="button"
                    className="ap-btn ap-btn-secondary ap-btn-sm"
                    disabled={bulkBusy}
                    onClick={() => setBulkTagOpen((v) => !v)}
                  >
                    Add to list / tag
                  </button>
                  {bulkTagOpen && (
                    <form
                      className="ap-popover-inline"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void applyBulkTag(bulkTagInput);
                      }}
                    >
                      <input
                        type="text"
                        placeholder="Tag or list name…"
                        aria-label="Tag or list name"
                        value={bulkTagInput}
                        onChange={(e) => setBulkTagInput(e.target.value)}
                      />
                      <button type="submit" className="ap-btn ap-btn-primary ap-btn-sm" disabled={bulkBusy || !bulkTagInput.trim()}>
                        Apply
                      </button>
                    </form>
                  )}
                  <button
                    type="button"
                    className="ap-btn ap-btn-secondary ap-btn-sm"
                    onClick={() => exportCsv(filteredPeople.filter((p) => selectedIds.has(p.id)))}
                  >
                    Export CSV
                  </button>
                  <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={() => { setSelectedIds(new Set()); setBulkTagOpen(false); }}>
                    Clear selection
                  </button>
                </div>
              )}

              <div className="ap-table-wrap">
                <table className="ap-table" data-testid="apollo-people-table">
                  <thead>
                    <tr>
                      <th style={{ width: 38 }}>
                        <input type="checkbox" aria-label="Select all on page" checked={allOnPageSelected} onChange={toggleSelectAllOnPage} />
                      </th>
                      <th>Name</th>
                      {visibleCols.jobTitle && <th>Job Title</th>}
                      {visibleCols.company && <th>Company</th>}
                      {visibleCols.email && <th>Email</th>}
                      {visibleCols.phone && <th>Phone</th>}
                      {visibleCols.location && <th>Location</th>}
                      {visibleCols.employees && <th># Employees</th>}
                      {visibleCols.industry && <th>Industry &amp; Tags</th>}
                      <th style={{ width: 84 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.length === 0 ? (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--ap-sand-60)' }}>
                          No people match the current filters.{' '}
                          <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={clearAllFilters}>Clear all filters</button>
                        </td>
                      </tr>
                    ) : (
                      pageRows.map((p) => {
                        const checked = selectedIds.has(p.id);
                        const saved = isPersonSaved(p);
                        return (
                          <tr key={p.id} className={checked ? 'selected' : ''} style={viewMode === 'compact' ? { fontSize: 12 } : undefined}>
                            <td>
                              <input
                                type="checkbox"
                                aria-label={'Select ' + p.fullName}
                                checked={checked}
                                onChange={() => {
                                  setSelectedIds((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(p.id)) next.delete(p.id);
                                    else next.add(p.id);
                                    return next;
                                  });
                                }}
                              />
                            </td>
                            <td>
                              <div className="ap-cell-name">
                                <span className="ap-avatar">{p.initials}</span>
                                <div style={{ minWidth: 0 }}>
                                  <button type="button" className="ap-person-link" onClick={() => navigate('/app/crm-people/' + p.id)}>
                                    {p.fullName}
                                  </button>
                                  {p.source && <div className="ap-subtext">{p.source}</div>}
                                </div>
                              </div>
                            </td>
                            {visibleCols.jobTitle && (
                              <td>
                                <span style={{ color: p.jobTitle === '—' ? 'var(--ap-sand-40)' : 'var(--ap-sand-90)' }}>{p.jobTitle}</span>
                              </td>
                            )}
                            {visibleCols.company && (
                              <td>
                                {p.company ? (
                                  <div className="ap-company-cell">
                                    <span className="ap-company-badge">{p.company.slice(0, 2).toUpperCase()}</span>
                                    <div style={{ minWidth: 0 }}>
                                      <div style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.company}</div>
                                      {p.companyDomain && <div className="ap-subtext">{p.companyDomain}</div>}
                                    </div>
                                  </div>
                                ) : (
                                  <span style={{ color: 'var(--ap-sand-40)' }}>—</span>
                                )}
                              </td>
                            )}
                            {visibleCols.email && (
                              <td>
                                {p.email ? (
                                  <button type="button" className="ap-email-btn" title="Click to copy email" onClick={() => copyText(p.email, 'Email')}>
                                    {p.emailStatus === 'verified' && <span className="ap-verified-dot" />}
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.email}</span>
                                  </button>
                                ) : (
                                  <span style={{ color: 'var(--ap-sand-40)' }}>—</span>
                                )}
                              </td>
                            )}
                            {visibleCols.phone && (
                              <td>
                                {p.phone ? (
                                  <button type="button" className="ap-email-btn" title="Click to copy phone" onClick={() => copyText(p.phone, 'Phone')}>{p.phone}</button>
                                ) : (
                                  <span style={{ color: 'var(--ap-sand-40)' }}>—</span>
                                )}
                              </td>
                            )}
                            {visibleCols.location && <td>{p.location || <span style={{ color: 'var(--ap-sand-40)' }}>—</span>}</td>}
                            {visibleCols.employees && <td>{p.employees || <span style={{ color: 'var(--ap-sand-40)' }}>—</span>}</td>}
                            {visibleCols.industry && (
                              <td>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                  {p.industry && <span className="ap-tag-pill industry">{p.industry}</span>}
                                  {p.tags.map((tg) => <span key={tg} className="ap-tag-pill">{tg}</span>)}
                                  {!p.industry && p.tags.length === 0 && <span style={{ color: 'var(--ap-sand-40)' }}>—</span>}
                                </div>
                              </td>
                            )}
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <button type="button" className={'ap-star-btn' + (saved ? ' saved' : '')} disabled={savingId === p.id} title={saved ? 'Saved in PostgreSQL (click to unsave)' : 'Save person to PostgreSQL'} aria-label={saved ? 'Remove from Saved' : 'Save person'} onClick={() => void toggleSavedPerson(p)}>
                                  <Ico.Star filled={saved} />
                                </button>
                                <Link to={'/app/crm-people/' + p.id} className="ap-btn ap-btn-tertiary ap-btn-sm">View</Link>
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
                  Showing <strong>{filteredPeople.length === 0 ? 0 : safePage * pageSize + 1}–{Math.min((safePage + 1) * pageSize, filteredPeople.length)}</strong> of <strong>{filteredPeople.length}</strong> people in {currentLocationName}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button type="button" className="ap-btn ap-btn-tertiary ap-btn-sm" onClick={() => exportCsv(filteredPeople)}>Export CSV</button>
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
        <div className="ap-modal-backdrop" role="dialog" aria-modal="true" aria-label="Import people CSV">
          <form className="ap-modal" onSubmit={(e) => void submitCsvImport(e)}>
            <div className="ap-modal-head">
              <h3 className="ap-modal-title">Import people from CSV</h3>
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
            <input
              type="text"
              className="ap-filter-input"
              placeholder="Optional tags to apply (comma-separated, e.g. outbound, q1)"
              value={importCsvTags}
              onChange={(e) => setImportCsvTags(e.target.value)}
            />
            <textarea value={importCsvText} onChange={(e) => setImportCsvText(e.target.value)} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="ap-btn ap-btn-secondary" onClick={() => setImportModalOpen(false)}>Cancel</button>
              <button type="submit" className="ap-btn ap-btn-primary" disabled={importingCsv}>
                {importingCsv ? 'Importing…' : 'Import CSV'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
