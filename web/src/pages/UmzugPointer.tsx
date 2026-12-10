import { Link } from '../ui';

/** A small card on the Settings tabs that points to the switch-over assistant and the delivery check (both are lazy pages of their own). */
export function UmzugPointer({ kind }: { kind: 'umzug' | 'deliverability' }) {
  return kind === 'umzug' ? (
    <div className="card notice-card" data-tour="umzug-pointer">
      <strong>Switching from Mailchimp, Klaviyo, Zendesk, Salesforce, monday.com, Notion, Typeform, Calendly, sevDesk or another tool?</strong>
      <p className="muted">The switch-over assistant brings contacts, deals, tickets, projects, wiki pages, forms, appointments and more via key or export file — with preview, dry run and undo.</p>
      <Link to="settings/switch-over" className="btn secondary">
        Open switch-over assistant
      </Link>
    </div>
  ) : (
    <div className="card notice-card" data-tour="deliverability-pointer">
      <strong>Are your emails arriving?</strong>
      <p className="muted">Check SPF, DKIM and DMARC for your sender domain and copy any missing DNS records.</p>
      <Link to="settings/deliverability" className="btn secondary">
        Check email deliverability
      </Link>
    </div>
  );
}
