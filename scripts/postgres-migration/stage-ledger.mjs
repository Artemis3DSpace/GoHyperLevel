import { randomUUID } from 'node:crypto';
import { copyFileSync, renameSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

// Keep the original ledger intact unless every record succeeds. A failed staged
// copy is retained for diagnosis, as are the transformation reports.
export function stageLedger(ledgerPath, recordAll) {
  const staged = join(dirname(ledgerPath), `.${basename(ledgerPath)}.${randomUUID()}.staged`);
  copyFileSync(ledgerPath, staged);
  recordAll(staged);
  renameSync(staged, ledgerPath);
}
