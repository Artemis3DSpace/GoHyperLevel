import { useState } from 'react';
import { api, d } from '../api';
import { Badge, Check, Field, Modal, Select, Spinner, Textarea, act } from '../ui';
import { Sub, fileHref } from './CommunityParts';
import { readCsvFile } from '../csv-file';

/**
 * Community → members → Import / Export: move members in from a CSV list (also Skool's export) with a dry run first,
 * move posts in as Markdown files, and take members and posts out again. Server side: modules/community-import.ts.
 */

const FIELD_LABEL: Record<string, string> = { email: 'Email', name: 'Name', first_name: 'First name', last_name: 'Last name', joined: 'Member since', tier: 'Stage', points: 'Points', tags: 'Tags', phone: 'Phone' };
const STATE: Record<string, [string, 'green' | 'blue' | 'red' | 'gray']> = { new: ['New', 'green'], contact_exists: ['Contact known', 'blue'], member_exists: ['Already a member', 'gray'], invalid: ['Invalid', 'red'], duplicate: ['Duplicate', 'gray'] };

export function ImportModal({ group, onClose, onDone }: { group: any; onClose: () => void; onDone: () => void }) {
  const [tab, setTab] = useState('members');
  return (
    <Modal title="Import and export" onClose={onClose} wide>
      <div className="cma" data-tour="community-import">
        <Sub
          value={tab}
          onChange={setTab}
          tabs={[
            ['members', 'Import members'],
            ['posts', 'Importing posts...'],
            ['export', 'Export'],
            ['skool', 'Umzug von Skool'],
          ]}
        />
        {tab === 'members' && <Members group={group} onDone={onDone} />}
        {tab === 'posts' && <Posts group={group} onDone={onDone} />}
        {tab === 'export' && <Export group={group} />}
        {tab === 'skool' && <SkoolGuide onStart={() => setTab('members')} />}
      </div>
    </Modal>
  );
}

function Members({ group, onDone }: { group: any; onDone: () => void }) {
  const [csv, setCsv] = useState('');
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [tierMap, setTierMap] = useState<Record<string, string>>({});
  const [dateOrder, setDateOrder] = useState('auto');
  const [opt, setOpt] = useState({ send_mail: false, trigger_workflows: false, import_points: true, grant_tier_access: true, confirm_rights: false });
  const [plan, setPlan] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const body = () => ({ csv, mapping: Object.fromEntries(Object.entries(mapping).filter(([, v]) => v)), tier_map: Object.fromEntries(Object.entries(tierMap).filter(([, v]) => v)), date_order: dateOrder });
  const check = async () => {
    setBusy(true);
    const p = await act(() => api.post<any>(`/api/community/groups/${group.id}/import/members/preview`, body()));
    setBusy(false);
    if (p) setPlan(p);
  };
  const go = async () => {
    setBusy(true);
    const r = await act(() => api.post<any>(`/api/community/groups/${group.id}/import/members`, { ...body(), ...opt }));
    setBusy(false);
    if (r) {
      setResult(r);
      onDone();
    }
  };
  if (result)
    return (
      <div className="cma-note info" role="status">
        <strong>Done.</strong> {result.created} newly created, {result.updated} known contacts added, {result.skipped} skipped
        {result.points ? `, ${result.points} starting points granted` : ''}
        {result.mails ? `, ${result.mails} emails sent` : ''}. People can sign in straight away with their email address.
      </div>
    );
  const onFile = async (el: HTMLInputElement) => {
    const f = el.files?.[0];
    if (f) (setCsv(await readCsvFile(f)), setPlan(null));
  };
  const headers: string[] = plan?.header ?? [];
  return (
    <>
      <div className="cma-drop">
        <p style={{ marginTop: 0 }}>
          <strong>CSV file with your members</strong>
          <br />
          <span className="muted small">Columns such as name or first/last name, email, member since, tier – we recognise the names ourselves (including English, alch Skool-Export).</span>
        </p>
        <input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => onFile(e.target)} aria-label="Choose CSV file" />
      </div>
      <Field label="… or paste it here">
        <Textarea rows={4} value={csv} onChange={(v) => (setCsv(v), setPlan(null))} placeholder={'Name,Email,Joined\nAnna Muster,anna@example.de,2023-03-14'} />
      </Field>
      <div className="cma-actions" style={{ marginTop: 0 }}>
        <button className="btn" disabled={!csv.trim() || busy} onClick={check}>
          {busy ? 'Checking …' : 'Check (nothing will be saved)'}
        </button>
        {plan && (
          <div style={{ width: 230 }}>
            <Select value={dateOrder} onChange={(v) => (setDateOrder(v), setPlan(null))} options={[['auto', 'Datum: automatisch erkennen'], ['dmy', 'Datum: Tag/Monat/Jahr'], ['mdy', 'Datum: Monat/Tag/Jahr']]} />
          </div>
        )}
      </div>
      {plan && (
        <>
          {plan.warnings.map((w: string) => (
            <div key={w} className="cma-note">
              {w}
            </div>
          ))}
          <div className="cma-chips">
            <Badge tone="green">{plan.counts.new} neu</Badge>
            <Badge tone="blue">{plan.counts.contact_exists} contacts known</Badge>
            <Badge>{plan.counts.member_exists} already members</Badge>
            <Badge tone={plan.counts.invalid ? 'red' : 'gray'}>{plan.counts.invalid} invalid</Badge>
            <Badge>{plan.counts.duplicate} duplicates</Badge>
          </div>
          <h4 style={{ margin: '4px 0 0' }}>Zuordnung der Spalten</h4>
          <div className="cma-two">
            {['email', 'name', 'first_name', 'last_name', 'joined', 'tier', 'points'].map((f) => (
              <Field key={f} label={FIELD_LABEL[f]}>
                <Select
                  value={mapping[f] ?? plan.columns[f] ?? ''}
                  onChange={(v) => {
                    setMapping({ ...mapping, [f]: v });
                    setPlan(null);
                  }}
                  placeholder="not present"
                  options={headers.map((h) => [h, h])}
                />
              </Field>
            ))}
          </div>
          {plan.unmatched_tiers.length > 0 && plan.tiers.length > 0 && (
            <>
              <h4 style={{ margin: '4px 0 0' }}>Map tiers</h4>
              <p className="muted small" style={{ margin: 0 }}>
                These names from the file are not a tier of yours. Choose which tier they map to – otherwise they land in the first free tier.
              </p>
              <div className="cma-two">
                {plan.unmatched_tiers.map((n: string) => (
                  <Field key={n} label={`“${n}” →`}>
                    <Select value={tierMap[n] ?? ''} onChange={(v) => (setTierMap({ ...tierMap, [n]: v }), setPlan(null))} placeholder="Default tier" options={plan.tiers.map((t: any) => [t.id, t.name])} />
                  </Field>
                ))}
              </div>
            </>
          )}
          <div className="table-wrap" style={{ maxHeight: 280, overflow: 'auto' }}>
            <table className="t cma-table">
              <thead>
                <tr>
                  <th>Zeile</th>
                  <th>Name</th>
                  <th>E-Mail</th>
                  <th>Seit</th>
                  <th>Tier</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {plan.items.slice(0, 60).map((i: any) => (
                  <tr key={i.line}>
                    <td>{i.line}</td>
                    <td>{i.name || '–'}</td>
                    <td>{i.email}</td>
                    <td>{i.joined_at ? d(i.joined_at) : '–'}</td>
                    <td>{plan.tiers.find((t: any) => t.id === i.tier_id)?.name ?? '–'}</td>
                    <td>
                      <Badge tone={STATE[i.state][1]}>{STATE[i.state][0]}</Badge>
                      {i.reason && <div className="muted small">{i.reason}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {plan.truncated || plan.items.length > 60 ? <p className="muted small">Gezeigt werden die ersten 60 von {plan.counts.total} Zeilen – Probleme stehen zuerst.</p> : null}
          <h4 style={{ margin: '4px 0 0' }}>Optionen</h4>
          <Check checked={opt.import_points} onChange={(v) => setOpt({ ...opt, import_points: v })} label="Import points from the file as starting balance" />
          <Check checked={opt.grant_tier_access} onChange={(v) => setOpt({ ...opt, grant_tier_access: v })} label="Unlock the tier’s courses" />
          <Check checked={opt.send_mail} onChange={(v) => setOpt({ ...opt, send_mail: v })} label="Send each person an email with the Community link" />
          <Check checked={opt.trigger_workflows} onChange={(v) => setOpt({ ...opt, trigger_workflows: v })} label="Start workflows for new contacts (otherwise the import stays quiet)" />
          <Check checked={opt.confirm_rights} onChange={(v) => setOpt({ ...opt, confirm_rights: v })} label="I may contact and store these people (e.g. because they joined my Community themselves)." />
          <div className="cma-actions">
            <button className="btn" disabled={!opt.confirm_rights || busy || (plan.counts.new + plan.counts.contact_exists === 0)} onClick={go}>
              {busy ? 'Importing…' : `Import ${plan.counts.new + plan.counts.contact_exists} people`}
            </button>
          </div>
        </>
      )}
      {busy && !plan && <Spinner />}
    </>
  );
}

function Posts({ group, onDone }: { group: any; onDone: () => void }) {
  const [files, setFiles] = useState<{ name: string; content: string }[]>([]);
  const [channel, setChannel] = useState('');
  const [keep, setKeep] = useState(true);
  const [plan, setPlan] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const body = () => ({ files, channel_id: channel || undefined, keep_dates: keep });
  const onFiles = async (el: HTMLInputElement) => {
    const list = Array.from(el.files ?? []).slice(0, 500);
    setFiles(await Promise.all(list.map(async (f) => ({ name: f.name, content: await f.text() }))));
    setPlan(null);
  };
  if (result) return <div className="cma-note info">Done: {result.created} posts imported, {result.skipped} skipped (duplicates or problems).</div>;
  return (
    <>
      <p className="muted" style={{ margin: 0 }}>
        Each Markdown file (.md) becomes a post. Title and date sit at the top between two <code>---</code> lines: <code>title</code>, <code>date</code> (2024-05-01), <code>author</code> (a member’s email), <code>channel</code>, <code>pinned</code>. Without a title, the first heading is used. Posts appear with the original date, without notifications and without points.
      </p>
      <div className="cma-drop">
        <input type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" multiple onChange={(e) => onFiles(e.target)} aria-label="Choose Markdown files" />
        <p className="muted small" style={{ marginBottom: 0 }}>
          {files.length ? `${files.length} files selected` : 'up to 500 files, at most 120 KB each'}
        </p>
      </div>
      <div className="cma-two">
        <Field label="Default channel">
          <Select value={channel} onChange={(v) => (setChannel(v), setPlan(null))} placeholder="First free channel" options={(group.channels ?? []).map((c: any) => [c.id, c.name])} />
        </Field>
        <Check checked={keep} onChange={(v) => (setKeep(v), setPlan(null))} label="Use date from the file" />
      </div>
      <div className="cma-actions" style={{ marginTop: 0 }}>
        <button className="btn" disabled={!files.length} onClick={async () => setPlan(await act(() => api.post<any>(`/api/community/groups/${group.id}/import/posts/preview`, body())))}>
          Check (nothing is saved)
        </button>
      </div>
      {plan && (
        <>
          <div className="table-wrap" style={{ maxHeight: 280, overflow: 'auto' }}>
            <table className="t cma-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Titel</th>
                  <th>Channel</th>
                  <th>Datum</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {plan.items.map((i: any) => (
                  <tr key={i.file}>
                    <td>{i.file}</td>
                    <td>{i.title || '–'}</td>
                    <td>{i.channel_name}</td>
                    <td>{d(i.created_at)}</td>
                    <td>{i.problem ? <Badge tone="red">{i.problem}</Badge> : i.warnings.map((w: string) => <div key={w} className="muted small">{w}</div>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="cma-actions">
            <button
              className="btn"
              disabled={!plan.ok}
              onClick={async () => {
                const r = await act(() => api.post<any>(`/api/community/groups/${group.id}/import/posts`, body()));
                if (r) (setResult(r), onDone());
              }}
            >
              Import {plan.ok} posts
            </button>
          </div>
        </>
      )}
    </>
  );
}

function Export({ group }: { group: any }) {
  return (
    <div className="cma-grid">
      <section className="cma-sec">
        <h3>Members</h3>
        <p className="lead">CSV with first name, last name, email, join date, tier, level, points and status – for backup or a move.</p>
        <a className="btn" href={fileHref(`/api/community/groups/${group.id}/export/members.csv`)}>
          Download members as CSV
        </a>
      </section>
      <section className="cma-sec">
        <h3>Posts</h3>
        <p className="lead">JSON with all posts including comments, author, channel and date.</p>
        <a className="btn" href={fileHref(`/api/community/groups/${group.id}/export/posts.json`)}>
          Download posts as JSON
        </a>
      </section>
    </div>
  );
}

function SkoolGuide({ onStart }: { onStart: () => void }) {
  return (
    <div className="prose">
      <p style={{ marginTop: 0 }}>
        Skool has no public API. The only path is Skool’s member-list export – this is how the move works:
      </p>
      <ol>
        <li>
          In Skool as group admin: open <strong>Settings → Members</strong> (admin area) and export the member list as <strong>CSV</strong>. Skool emails you the file or downloads it.
        </li>
        <li>
          Here under <strong>Import members</strong> choose the file. Names, email addresses and join dates are recognised; with <strong>Check</strong> you see a preview before importing.
        </li>
        <li>Map Skool tiers to your tiers and decide whether members get an email with the link.</li>
        <li>
          Posts you want to keep: copy them as Markdown files (one per post, with <code>title</code> and <code>date</code> at the top) and import them under <strong>Import posts</strong>.
        </li>
        <li>Paying members set up their subscription with you again – send them the invite link from the join page. Payment data cannot be migrated from Skool.</li>
      </ol>
      <p className="muted small">Exact labels in Skool change from time to time – the steps with screenshot tips are also in docs/community.md.</p>
      <button className="btn" onClick={onStart}>
        Go to import
      </button>
    </div>
  );
}
