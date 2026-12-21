/**
 * Artemis Fusion — reusable Treg **data** capability registry.
 *
 * One connector, many capabilities: instead of integrating each data provider by hand, these are
 * Treg's *routed* endpoints (`treg.<area>.<capability>`), each backed by "best of N providers" with
 * automatic fallback and a per-call cost cap in Treg itself. The caller sends `X-Treg-Meta`
 * (customer + feature) and `X-Treg-Route-Max-Cost`; Treg picks the provider and returns attribution.
 *
 * Scope is deliberately **data only** (prospecting, email, company intelligence, SEO/AEO, website
 * research, social and advertising intelligence). Treg's AI image/video/voice/music generation is
 * explicitly out of scope: those stay on the existing BYOK providers (OpenRouter, ElevenLabs,
 * fal.ai, kie.ai, Replicate, Stability, Runway, Luma, Deepgram, Cartesia).
 *
 * Provider counts and prices live in the live catalogue (`/catalog/search`) — do not hardcode them.
 */

/** Paid provider execution is explicitly opt-in (Artemis Fusion default: off). Mirrors fusion-gtm's gate. */
export const tregExecutionEnabled = (): boolean => /^(1|true|yes)$/i.test(String(process.env.ALLOW_PAID_PROVIDER_CALLS ?? '').trim());

export type TregCapabilityArea =
  | 'prospecting'
  | 'email'
  | 'company'
  | 'seo'
  | 'web'
  | 'social'
  | 'ads';

export interface TregCapability {
  /** Treg routed endpoint id, e.g. `treg.people.email.find`. */
  endpoint: string;
  area: TregCapabilityArea;
  label: string;
  /** Short hint for the assistant/workflow UI. */
  hint: string;
  /** Free-text example input keys (documentation only). */
  inputs: string;
}

/** Grouped for UI/assistant listings; order is the priority order. */
export const TREG_CAPABILITY_AREAS: { key: TregCapabilityArea; label: string }[] = [
  { key: 'prospecting', label: 'B2B prospecting' },
  { key: 'email', label: 'Email discovery & verification' },
  { key: 'company', label: 'Company intelligence & buying signals' },
  { key: 'seo', label: 'SEO / AEO' },
  { key: 'web', label: 'Website research' },
  { key: 'social', label: 'Social intelligence' },
  { key: 'ads', label: 'Advertising intelligence' },
];

export const TREG_CAPABILITIES: TregCapability[] = [
  // B2B prospecting
  { endpoint: 'treg.people.search', area: 'prospecting', label: 'Find people', hint: 'Job title, employer, location or a free-text description.', inputs: 'query, title, company_domain, location, limit' },
  { endpoint: 'treg.companies.search', area: 'prospecting', label: 'Find companies', hint: 'Industry, country, size, technology or a free-text description.', inputs: 'query, country, industry, size, limit' },
  // Email discovery & verification
  { endpoint: 'treg.people.email.find', area: 'email', label: 'Find work email', hint: 'Name + company, or a LinkedIn profile.', inputs: 'full_name, domain, linkedin_url' },
  { endpoint: 'treg.people.email.find.personal', area: 'email', label: 'Find personal email', hint: 'From a LinkedIn URL or work email.', inputs: 'linkedin_url, email' },
  { endpoint: 'treg.people.email.verify', area: 'email', label: 'Verify email', hint: 'Deliverability, catch-all and risk signals.', inputs: 'email' },
  { endpoint: 'treg.people.phone.find', area: 'email', label: 'Find phone', hint: 'Work/personal phone for a person.', inputs: 'linkedin_url, full_name, domain' },
  // Company intelligence & buying signals
  { endpoint: 'treg.companies.enrich', area: 'company', label: 'Enrich company', hint: 'Firmographics, funding, tech stack from a domain.', inputs: 'domain, name, linkedin_url' },
  { endpoint: 'treg.people.enrich', area: 'company', label: 'Enrich person', hint: 'Full profile from email, LinkedIn or name+domain.', inputs: 'email, linkedin_url, full_name, domain' },
  { endpoint: 'treg.companies.news', area: 'company', label: 'Company news', hint: 'Recent news/events by domain (sentiment, funding, hires).', inputs: 'domain, from, limit' },
  { endpoint: 'treg.companies.jobs', area: 'company', label: 'Hiring signals', hint: 'Open roles / hiring activity by company.', inputs: 'domain, company' },
  { endpoint: 'treg.companies.jobs.search', area: 'company', label: 'Job search', hint: 'Find job postings by keyword/company.', inputs: 'query, company, location' },
  { endpoint: 'treg.companies.similar', area: 'company', label: 'Similar companies', hint: 'Lookalikes from a seed domain.', inputs: 'domain, limit' },
  // SEO / AEO
  { endpoint: 'treg.google.serp.organic', area: 'seo', label: 'Google organic results', hint: 'SERP rows for a keyword.', inputs: 'query, location, language' },
  { endpoint: 'treg.google.serp.news', area: 'seo', label: 'Google News', hint: 'News results for a keyword.', inputs: 'query' },
  { endpoint: 'treg.google.keywords.volume', area: 'seo', label: 'Keyword volume', hint: 'Search volume for keywords.', inputs: 'keywords, location' },
  { endpoint: 'treg.google.keywords.trends', area: 'seo', label: 'Keyword trends', hint: 'Interest over time.', inputs: 'keywords, timeframe' },
  { endpoint: 'treg.web.backlinks.summary', area: 'seo', label: 'Backlink summary', hint: 'Backlink profile summary for a domain.', inputs: 'domain' },
  { endpoint: 'treg.web.backlinks.list', area: 'seo', label: 'Backlinks', hint: 'Backlinks pointing at a domain/page.', inputs: 'domain, page, limit' },
  { endpoint: 'treg.web.url.metrics', area: 'seo', label: 'URL authority', hint: 'Authority/link metrics for a URL or domain.', inputs: 'url' },
  { endpoint: 'treg.web.anchors.list', area: 'seo', label: 'Anchor texts', hint: 'Anchor texts of a domain’s backlinks.', inputs: 'domain, limit' },
  { endpoint: 'treg.ai-search.chatgpt.scrape', area: 'seo', label: 'AI-search (ChatGPT) view', hint: 'How ChatGPT answers a query — AEO visibility.', inputs: 'query' },
  { endpoint: 'treg.ai-search.gemini.scrape', area: 'seo', label: 'AI-search (Gemini) view', hint: 'How Gemini answers a query — AEO visibility.', inputs: 'query' },
  // Website research
  { endpoint: 'treg.web.search', area: 'web', label: 'Web search', hint: 'Open-web search rows.', inputs: 'query, limit' },
  { endpoint: 'treg.web.extract', area: 'web', label: 'Extract page', hint: 'Clean content from one web page.', inputs: 'url' },
  { endpoint: 'treg.web.extract.structured', area: 'web', label: 'Extract structured', hint: 'Typed JSON from a page given a schema.', inputs: 'url, schema' },
  { endpoint: 'treg.web.crawl', area: 'web', label: 'Crawl site', hint: 'Crawl a site, clean page content.', inputs: 'url, max_pages' },
  // Social intelligence
  { endpoint: 'treg.linkedin.user.profile', area: 'social', label: 'LinkedIn profile', hint: 'Person profile from LinkedIn.', inputs: 'linkedin_url' },
  { endpoint: 'treg.linkedin.company.posts', area: 'social', label: 'LinkedIn company posts', hint: 'Recent posts of a company page.', inputs: 'company_url, limit' },
  { endpoint: 'treg.x.search.posts', area: 'social', label: 'X search', hint: 'Search X posts.', inputs: 'query, limit' },
  { endpoint: 'treg.x.user.posts', area: 'social', label: 'X user posts', hint: 'Recent posts of an X user.', inputs: 'username, limit' },
  { endpoint: 'treg.youtube.search.videos', area: 'social', label: 'YouTube search', hint: 'Search YouTube videos.', inputs: 'query, limit' },
  { endpoint: 'treg.youtube.channel.videos', area: 'social', label: 'YouTube channel videos', hint: 'Videos on a channel.', inputs: 'channel, limit' },
  { endpoint: 'treg.instagram.user.posts', area: 'social', label: 'Instagram user posts', hint: 'Recent posts of an account.', inputs: 'username, limit' },
  { endpoint: 'treg.tiktok.video.detail', area: 'social', label: 'TikTok video detail', hint: 'One TikTok video’s data.', inputs: 'url' },
  // Advertising intelligence
  { endpoint: 'treg.meta-ads.library.search', area: 'ads', label: 'Meta Ad Library search', hint: 'Ads matching a keyword in the Meta Ad Library.', inputs: 'query, country, limit' },
  { endpoint: 'treg.meta-ads.library.advertiser', area: 'ads', label: 'Meta advertiser ads', hint: 'Ads one Facebook page is running.', inputs: 'page_id, country' },
];

/** GoHyperLevel permission area a capability needs (admins bypass; null = no specific area). */
export function requiredPermission(area: TregCapabilityArea): string | null {
  switch (area) {
    case 'prospecting':
    case 'email':
    case 'company':
      return 'contacts';
    case 'seo':
    case 'web':
      return 'funnels';
    case 'social':
      return 'social';
    case 'ads':
      return 'campaigns';
    default:
      return null;
  }
}

const BY_ENDPOINT = new Map(TREG_CAPABILITIES.map((c) => [c.endpoint, c]));

export const isTregCapability = (endpoint: string): boolean => BY_ENDPOINT.has(endpoint);
export const tregCapability = (endpoint: string): TregCapability | undefined => BY_ENDPOINT.get(endpoint);

/** Capabilities for a workflow/assistant listing, optionally filtered by area. */
export function listTregCapabilities(area?: string): TregCapability[] {
  return area ? TREG_CAPABILITIES.filter((c) => c.area === area) : TREG_CAPABILITIES;
}
