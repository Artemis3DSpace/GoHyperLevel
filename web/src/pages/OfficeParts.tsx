import { FileSpreadsheet, FileText, FileType, Presentation } from 'lucide-react';
import { useT, type TFn } from '../i18n';
import { people, usePresence } from '../presence/store';
import { OFFICE_KINDS, type OfficeKind, type OfficeStatus } from './office-kit';

/** Small pieces shared by the Office list and the file view: labels, icons, who has a file open, the setup note. */

export const kindLabels = (t: TFn): Record<OfficeKind, string> => ({ docx: t('Documents'), xlsx: t('Spreadsheets'), pptx: t('Presentations'), pdf: t('PDF') });
export const kindOne = (t: TFn): Record<OfficeKind, string> => ({ docx: t('Document'), xlsx: t('Spreadsheet'), pptx: t('Presentation'), pdf: t('PDF') });

export function KindIcon({ kind, size = 18 }: { kind: OfficeKind; size?: number }) {
  const Ico = { docx: FileText, xlsx: FileSpreadsheet, pptx: Presentation, pdf: FileType }[kind] ?? FileText;
  return <Ico size={size} className={`of-ico of-${kind}`} aria-hidden="true" />;
}

/** Who has a file open right now (app-wide presence: their page is /office/<id>). */
export function useOpenBy(fileId?: string) {
  const { peers } = usePresence();
  return people(peers.filter((p) => !!p.page && (fileId ? p.page === `/office/${fileId}` || p.page.startsWith(`/office/${fileId}/`) : p.page.startsWith('/office/'))));
}

export function Faces({ list, label }: { list: { id: string; name: string; color: string }[]; label: string }) {
  if (!list.length) return null;
  return (
    <span className="of-faces" title={label} aria-label={label}>
      {list.slice(0, 4).map((p) => (
        <span key={p.id} className="of-face" style={{ background: p.color }} aria-hidden="true">
          {p.name.slice(0, 1).toUpperCase()}
        </span>
      ))}
    </span>
  );
}

export function SetupNote({ status }: { status: OfficeStatus }) {
  const t = useT('office');
  const editors = OFFICE_KINDS.filter((k) => status.editors[k]).length;
  const engines = OFFICE_KINDS.filter((k) => status.engines[k]).length;
  if (editors === 4 && engines === 4) return null;
  return (
    <div className="of-note" role="note" data-tour="office-setup">
      {editors < 4 && (
        <p>
          <strong>{editors === 0 ? t('Editor not installed') : t('Not all editors installed')}</strong> – {t('You can still create, upload and download files and let the AI agent edit them. To edit in the browser, the agency puts the editors on the server (PGHL_OFFICE_DIR, see docs/office.md).')}
        </p>
      )}
      {engines < 4 && <p className="muted small">{t('Without the Office engine (PGHL_OFFICE_BIN_DIR) the AI agent only reads plain text and cannot edit or export to PDF.')}</p>}
    </div>
  );
}

