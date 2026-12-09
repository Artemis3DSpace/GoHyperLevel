/**
 * The integrations catalogue (Agentur → Integrationen → Katalog, Sub-Account → Apps): every
 * built-in integration with category, where it is set up and a short guide. Live status comes
 * from the module's probes, which read the existing status endpoints.
 */

export type CatalogStatus = 'ok' | 'partial' | 'missing' | 'info' | 'unavailable';

export interface CatalogEntry {
  key: string;
  name: string;
  category: string;
  /** Icon name of the web app's icon map. */
  icon: string;
  description: string;
  /** location = per sub-account, agency = once for the agency, both = agency app + per sub-account connection */
  scope: 'location' | 'agency' | 'both';
  /** Where it is set up inside the app (route below /app/). */
  setup?: { location?: string; agency?: string };
  /** What the user enters, and where. */
  credentials: string;
  guide?: string[];
  docs?: string;
}

export const CATEGORIES = ['Payments', 'Communication', 'Calendar & Google', 'AI', 'Marketing', 'Productivity', 'Data', 'Automation', 'Migration'] as const;

export const CATALOG: CatalogEntry[] = [
  { key: 'stripe', name: 'Stripe', category: 'Payments', icon: 'card', scope: 'location', setup: { location: 'settings/stripe' }, description: 'Pay invoices online, payment links, subscriptions, order bumps and upsells.', credentials: 'Secret key (sk_…/rk_…) and webhook secret (whsec_…) per sub-account under Settings → Stripe.', docs: 'docs/stripe.md' },
  { key: 'twilio', name: 'Twilio', category: 'Communication', icon: 'phone', scope: 'location', setup: { location: 'settings/telephony' }, description: 'SMS, telephony, browser phone and AI phone agent.', credentials: 'Account SID, auth token and number under Settings → Telephony (SMS under Email & SMS).', docs: 'docs/self-hosting.md#telephony-twilio' },
  { key: 'meta', name: 'Meta: WhatsApp, Messenger, Instagram', category: 'Communication', icon: 'whatsapp', scope: 'location', setup: { location: 'settings/channels' }, description: 'WhatsApp Business, Facebook Messenger and Instagram Direct in the inbox.', credentials: 'App secret, WhatsApp token + phone-number ID or page token under Settings → Channels.', docs: 'docs/meta-channels.md' },
  { key: 'email', name: 'Email (SMTP) & mailboxes (IMAP)', category: 'Communication', icon: 'email', scope: 'both', setup: { location: 'settings/messaging', agency: 'agency/integrations' }, description: 'Send via your own SMTP server; mailbox sync via IMAP (inbox, sent, drafts).', credentials: 'SMTP server, user, password under Settings → Email & SMS; IMAP mailboxes under Agency → Integrations → Setup.' },
  { key: 'google_microsoft', name: 'Google & Microsoft (OAuth)', category: 'Calendar & Google', icon: 'calendars', scope: 'both', setup: { agency: 'agency/integrations', location: 'settings/account' }, description: 'Two-way sync with Google Calendar and Outlook per login; foundation for Google Business Profile.', credentials: 'Client ID and client secret of your OAuth app under Agency → Integrations → Setup; connect per login under Settings → My account.', docs: 'docs/self-hosting.md#connect-google--microsoft-oauth' },
  { key: 'google_business', name: 'Google Business Profile', category: 'Calendar & Google', icon: 'place', scope: 'location', setup: { location: 'settings/reviews' }, description: 'All reviews with replies, reply directly, publish Google posts.', credentials: 'Connect with Google and choose a location under Settings → Reviews (needs the agency OAuth app).', docs: 'docs/self-hosting.md#google-reviews' },
  { key: 'anthropic', name: 'Anthropic (Claude)', category: 'AI', icon: 'claude', scope: 'location', setup: { location: 'settings/ai' }, description: 'AI assistant in the inbox, chat bot, AI copy in workflows and the AI phone agent.', credentials: 'Anthropic API key (sk-ant-…) under Settings → AI assistant (or one for the whole server).', docs: 'docs/ai-assistant.md' },
  { key: 'mcp', name: 'MCP server (Claude & Co.)', category: 'AI', icon: 'bot', scope: 'both', setup: { agency: 'agency/api', location: 'settings/api' }, description: 'Claude, Cursor & Co. manage projects, contacts, deals and inbox via /mcp.', credentials: 'Agency key (pghla_…) under Agency → API & MCP or sub-account key (pghl_…).', docs: 'docs/api.md#mcp-server', guide: ['Agency → API & MCP → “Create key” (read or write).', 'In Claude Code: claude mcp add --transport http ghl https://<your-domain>/mcp --header "Authorization: Bearer pghla_…"', 'In Claude Desktop/claude.ai: connector with URL https://<your-domain>/mcp and the key as Bearer token.'] },
  { key: 'norman', name: 'Norman (accounting via MCP)', category: 'Productivity', icon: 'invoices', scope: 'agency', setup: { agency: 'agency/api' }, description: 'Norman reads invoices via the MCP server and links them to accounting.', credentials: 'Agency key under Agency → API & MCP; in Norman enter MCP server https://<your-domain>/mcp.', guide: ['Agency → API & MCP: create key “Norman” (write, so links can be saved).', 'In Norman add MCP server URL https://<your-domain>/mcp with the key as Bearer token.', 'Norman uses ghl_list_invoices and ghl_link_invoice; linked invoices show the “Norman” badge.'] },
  { key: 'todoist', name: 'Todoist', category: 'Productivity', icon: 'todo', scope: 'agency', setup: { agency: 'agency/integrations' }, description: 'Sync tasks across all sub-accounts in both directions.', credentials: 'Personal API token (Todoist → Settings → Integrations → Developer) under Agency → Integrations → Setup.', docs: 'docs/todoist.md' },
  { key: 'postiz', name: 'Postiz (Social Planner)', category: 'Marketing', icon: 'social', scope: 'agency', setup: { agency: 'agency/integrations' }, description: 'Publishes Social Planner posts to X, LinkedIn, Instagram & Co.', credentials: 'Address and public API key of your Postiz instance under Agency → Integrations → Setup.', docs: 'docs/self-hosting.md#social-planner-postiz' },
  { key: 'ads', name: 'Ad accounts (Meta & Google Ads)', category: 'Marketing', icon: 'attribution', scope: 'location', setup: { location: 'attribution/settings' }, description: 'Spend, clicks and leads per campaign; CPL and ROAS with attribution.', credentials: 'Meta: ad account ID + token; Google: customer ID, developer token, OAuth client + refresh token under Attribution → Tracking & ad accounts.', docs: 'docs/growth.md#ad-reports-meta-ads--google-ads' },
  { key: 'supabase', name: 'Supabase mirror', category: 'Data', icon: 'layers', scope: 'agency', setup: { agency: 'agency/integrations' }, description: 'Continuously mirror projects, contacts, deals, tasks and invoices into your own Supabase.', credentials: 'Project URL and service-role key under Agency → Integrations → Setup.', docs: 'docs/self-hosting.md#supabase-mirror' },
  {
    key: 'zapier',
    name: 'Zapier',
    category: 'Automation',
    icon: 'trigger',
    scope: 'location',
    setup: { location: 'settings/api' },
    description: 'Ready-made Zapier app in the repo (integrations/zapier): instant triggers via REST hook, actions and searches.',
    credentials: 'API key (pghl_…) under Settings → API & webhooks; when connecting in Zapier enter address + key.',
    docs: 'docs/integrations.md#zapier',
    guide: ['Once (agency): in repo folder integrations/zapier run “npm install”, then “zapier login” and “zapier push” – the app stays private in your Zapier account.', 'Invite members: “zapier users:add <email>” or invite link from the Zapier Developer Portal.', 'In the Zap choose app “HyperLevel”, enter address (https://<your-domain>) and API key.', 'Triggers such as “New contact” or “Deal won” subscribe themselves (REST hook) – they appear below in the delivery log.'],
  },
  {
    key: 'make',
    name: 'Make',
    category: 'Automation',
    icon: 'workflows',
    scope: 'location',
    setup: { location: 'settings/api' },
    description: 'Custom Make app as JSON in the repo (integrations/make): connection, instant triggers, actions, searches.',
    credentials: 'API key (pghl_…) under Settings → API & webhooks; enter it in Make when creating the connection.',
    docs: 'docs/integrations.md#make',
    guide: ['In Make: Custom Apps → “Create a new app”, name “HyperLevel”.', 'Copy Base, Connection, Webhooks, Modules and RPCs from integrations/make/ into the matching tabs (README in the folder).', 'In the scenario choose module “New event (instant)” – Make registers the webhook itself.'],
  },
  {
    key: 'n8n',
    name: 'n8n',
    category: 'Automation',
    icon: 'braces',
    scope: 'location',
    setup: { location: 'settings/api' },
    description: 'Importable workflow templates (integrations/n8n) with HTTP Request and Webhook nodes.',
    credentials: 'In n8n a “Header Auth” credential: name Authorization, value “Bearer pghl_…”.',
    docs: 'docs/integrations.md#n8n',
    guide: ['In n8n: Workflows → “Import from File” and choose a template from integrations/n8n.', 'Create Header Auth credential (Authorization: Bearer pghl_…) and select it in the HTTP Request nodes.', 'Set BASE_URL in the nodes to your domain; run the subscription workflow once.'],
  },
  {
    key: 'rest_hooks',
    name: 'REST hooks & API',
    category: 'Automation',
    icon: 'webhook',
    scope: 'location',
    setup: { location: 'settings/api' },
    description: 'Subscribe to events (signed, with retries and log), actions via REST, OpenAPI description.',
    credentials: 'API key (pghl_…) under Settings → API & webhooks.',
    docs: 'docs/integrations.md#rest-hooks',
    guide: ['POST /api/hooks with {"target_url": "https://…", "event": "contact.created"} subscribes; DELETE /api/hooks/<id> unsubscribes.', 'Verify signature: x-pghl-signature = sha256(secret + body); the secret is in the response.', 'All endpoints: /api/docs.html or /api/openapi.json.'],
  },
  {
    key: 'inbound_webhooks',
    name: 'Inbound webhooks',
    category: 'Automation',
    icon: 'send',
    scope: 'location',
    setup: { location: 'workflows' },
    description: 'Trigger “Receive webhook”: accept any JSON, map fields, start a workflow.',
    credentials: 'None – the secret URL is in the workflow; optional HMAC signature.',
    docs: 'docs/integrations.md#inbound-webhooks',
    guide: ['Create a workflow, choose trigger “Receive webhook” and save.', 'Enter the URL in the sending tool and send a test request.', 'Map fields from the received test data to contact fields, activate the workflow.'],
  },
  {
    key: 'hubspot',
    name: 'HubSpot import',
    category: 'Migration',
    icon: 'download',
    scope: 'location',
    setup: { location: 'settings/import' },
    description: 'Import owners, contacts, companies, deals with pipelines, notes, tasks, activities, tickets and lists.',
    credentials: 'Token from a HubSpot private app (pat-…) under Settings → Import; stored encrypted.',
    docs: 'docs/integrations.md#hubspot-import',
    guide: ['In HubSpot: Settings → Integrations → Private Apps → “Create private app”.', 'Scopes: crm.objects.contacts/companies/deals/owners.read, crm.schemas.contacts.read, crm.lists.read, tickets, sales-email-read.', 'Enter token under Settings → Import, run a dry run, then import (repeatable).'],
  },
  { key: 'ghl', name: 'GoHighLevel import', category: 'Migration', icon: 'download', scope: 'location', setup: { location: 'settings/import' }, description: 'Contacts, fields, tags, pipelines, opportunities, calendars and appointments from GHL.', credentials: 'Private integration token (pit-…) of the GHL sub-account under Settings → Import (not stored).' },
];

export interface ProbeResult {
  status: CatalogStatus;
  detail: string;
}

/** Agency view of a per-sub-account integration: "3 of 5 sub-accounts". */
export function aggregate(results: ProbeResult[]): ProbeResult {
  const real = results.filter((r) => r.status !== 'unavailable');
  if (!real.length) return results[0] ?? { status: 'unavailable', detail: 'Module not installed' };
  const ok = real.filter((r) => r.status === 'ok').length;
  const partial = real.filter((r) => r.status === 'partial').length;
  const info = real.every((r) => r.status === 'info');
  if (info) return real[0];
  const detail = `${ok} of ${real.length} sub-account${real.length === 1 ? '' : 's'} set up${partial ? `, ${partial} incomplete` : ''}`;
  return { status: ok ? 'ok' : partial ? 'partial' : 'missing', detail };
}
