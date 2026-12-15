/** Small pieces shared by the "Consent & legal" pages. */

export const LEGAL_NOTE =
  'Not legal advice – please review before use. All texts and defaults here are general compliance templates (e.g. GDPR and international e-privacy rules) and must be adapted to your applicable local laws and reviewed by a qualified legal adviser or data-protection officer.';

export function LegalNotice() {
  return (
    <p className="card legal-note" data-tour="consent-notice">
      <strong>{LEGAL_NOTE}</strong>
    </p>
  );
}

/** Workflow steps (Email / SMS): a service message (invoice, appointment, confirmation) is not advertising and ignores the send rule. */
export function ServiceMessageFlag({ step, set }: { step: object; set: (patch: Record<string, unknown>) => void }) {
  return (
    <label className="check" data-tour="wf-service-flag">
      <input type="checkbox" checked={(step as { purpose?: string }).purpose === 'transactional'} onChange={(e) => set({ purpose: e.target.checked ? 'transactional' : undefined })} /> Service message (not advertising) – delivered even without marketing consent and marked as such
    </label>
  );
}

export interface ImportConsent {
  consent: 'legacy' | 'confirmed' | 'doi';
  consent_note: string;
  source_label: string;
}
export const IMPORT_CONSENT_DEFAULT: ImportConsent = { consent: 'legacy', consent_note: '', source_label: '' };

/** CSV import: what is known about the consent of the people in the file (recorded in the consent ledger). */
export function ImportConsentFields({ value, onChange }: { value: ImportConsent; onChange: (v: ImportConsent) => void }) {
  const set = (patch: Partial<ImportConsent>) => onChange({ ...value, ...patch });
  return (
    <fieldset className="card" style={{ margin: '10px 0' }} data-tour="import-consent">
      <legend className="small">Contact consent</legend>
      <label className="field">
        <span>What do you know about their consent?</span>
        <select value={value.consent} onChange={(e) => set({ consent: e.target.value as ImportConsent['consent'] })}>
          <option value="legacy">Existing list – no proof (status “unknown”, source note only)</option>
          <option value="confirmed">I already hold verifiable proof of consent</option>
          <option value="doi">Confirm via double opt-in (each person gets a confirmation email)</option>
        </select>
      </label>
      <label className="field">
        <span>Source of the list</span>
        <input value={value.source_label} onChange={(e) => set({ source_label: e.target.value })} placeholder="e.g. Trade-fair list 2026 or export from the old CRM" />
      </label>
      {value.consent !== 'doi' && (
        <label className="field">
          <span>{value.consent === 'confirmed' ? 'How was consent given? (required for the record)' : 'Note (optional)'}</span>
          <input
            value={value.consent_note}
            onChange={(e) => set({ consent_note: e.target.value })}
            placeholder={value.consent === 'confirmed' ? 'e.g. Sign-up form on the old website, double opt-in in the previous system' : ''}
          />
        </label>
      )}
      {value.consent === 'confirmed' && (
        <small className="muted">Only choose this if you can prove it – the note appears on each contact’s consent record. Without proof, choose “Existing list”.</small>
      )}
      {value.consent === 'doi' && (
        <small className="muted">Note: A confirmation email to addresses with no prior contact can still count as unsolicited marketing. Use this only when you have a lawful basis.</small>
      )}
    </fieldset>
  );
}
