import { asyncMap } from '../core/async.js';
import type { Module } from '../core/app.js';
import { bad, type Ctx } from '../core/http.js';
import { moneyDe, semicolonCsv } from '../services/bo-common.js';
import { buildExtf, encodeCp1252, parseExtf, EXTF_FIELDS } from '../services/acc-datev.js';
import { datevBeleglinks, datevDocumentsArchive } from '../services/acc-datev-docs.js';
import { chartMap, cleanDate, getEntry, getSettings, requireEnabled, todayYmd, trail, type EntryRow } from '../services/acc-ledger.js';
import { bwa, cleanRange, euer, fiscalYearStart, openItems, susa, ustva } from '../services/acc-reports.js';
import { actor } from './accounting.js';

/** Reports (EÜR, SuSa, BWA, USt-Voranmeldung overview, open items) and the exports for the tax advisor (DATEV, documents). */

const money = moneyDe;
const csv = semicolonCsv;
const file = (name: string, type: string, body: string | Buffer) => ({ __raw: true as const, status: 200, headers: { 'content-type': type, 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store' }, body });

export const reportsModule: Module = {
  name: 'accounting-reports',
  register(app) {
    const { db, router } = app;

    // Downloads the automatic export log (security module) does not recognise by their path.
    const exported = async (ctx: Ctx, what: string, summary: string) => (await app.services.audit?.({ ctx, action: `export:accounting/${what}`, route: `GET /api/accounting/${what}`, summary }));

    /** The current year in the sub-account's time zone: the default report period (on 1 January at 00:30 in Berlin it is the new year already). */
    const localYear = async (loc: string) => Number((await todayYmd(app, loc)).slice(0, 4));
    const range = async (q: URLSearchParams, loc: string) => {
      const year = q.get('year');
      if (year) {
        if (!/^\d{4}$/.test(year)) throw bad('Year not valid');
        return { from: `${year}-01-01`, to: `${year}-12-31` };
      }
      return cleanRange(q.get('from'), q.get('to'), (await localYear(loc)));
    };

    router.get('/api/accounting/reports/susa', 'location', async (ctx) => {
      await requireEnabled(app, ctx.locationId);
      const r = (await range(ctx.query, ctx.locationId));
      const out = (await susa(app, ctx.locationId, r.from, r.to));
      if (ctx.query.get('format') === 'csv') {
        await exported(ctx, 'reports/susa', `${r.from} bis ${r.to}`);
        return file(`SuSa_${r.from}_${r.to}.csv`, 'text/csv; charset=utf-8', csv([['Account', 'Bezeichnung', 'Anfangssaldo', 'Soll', 'Haben', 'Endsaldo'], ...out.rows.map((x) => [x.account, x.name, money(x.opening_cents), money(x.debit_cents), money(x.credit_cents), money(x.closing_cents)])]));
      }
      return out;
    });
    router.get('/api/accounting/reports/bwa', 'location', async (ctx) => {
      await requireEnabled(app, ctx.locationId);
      const r = (await range(ctx.query, ctx.locationId));
      return bwa(app, ctx.locationId, r.from, r.to, { months: ctx.query.get('months') === '1' });
    });
    router.get('/api/accounting/reports/euer', 'location', async (ctx) => {
      await requireEnabled(app, ctx.locationId);
      const r = (await range(ctx.query, ctx.locationId));
      return euer(app, ctx.locationId, r.from, r.to);
    });
    router.get('/api/accounting/reports/ustva', 'location', async (ctx) => {
      await requireEnabled(app, ctx.locationId);
      return ustva(app, ctx.locationId, String(ctx.query.get('period') ?? ''));
    });
    router.get('/api/accounting/reports/open-items', 'location', async (ctx) => {
      await requireEnabled(app, ctx.locationId);
      const type = ctx.query.get('type') === 'payable' ? 'payable' : 'receivable';
      const asof = ctx.query.get('asof') ? cleanDate(ctx.query.get('asof'), 'Stichtag') : (await todayYmd(app, ctx.locationId));
      return (await openItems(app, ctx.locationId, type, asof));
    });

    // The journal as a spreadsheet (one row per line).
    router.get('/api/accounting/reports/journal.csv', 'location', async (ctx) => {
      await requireEnabled(app, ctx.locationId);
      const r = (await range(ctx.query, ctx.locationId));
      const chart = (await chartMap(app, ctx.locationId));
      const rows = (await db.all<any>(
        `SELECT e.number, e.date, e.doc_date, e.doc_ref, e.text, e.party_name, e.source, l.account, l.side, l.cents, l.tax_code
         FROM acc_entries e JOIN acc_lines l ON l.entry_id = e.id WHERE e.location_id = ? AND e.date >= ? AND e.date <= ? ORDER BY e.seq, l.line_no`,
        ctx.locationId, r.from, r.to,
      ));
      return file(
        `Buchungsjournal_${r.from}_${r.to}.csv`,
        'text/csv; charset=utf-8',
        csv([['Nr', 'Buchungsdatum', 'Belegdatum', 'Belegnummer', 'Text', 'Partner', 'Quelle', 'Account', 'Kontoname', 'Soll', 'Haben', 'Tax code'], ...rows.map((x) => [x.number, x.date, x.doc_date, x.doc_ref, x.text, x.party_name, x.source, x.account, chart.get(x.account)?.name ?? '', x.side === 'S' ? money(x.cents) : '', x.side === 'H' ? money(x.cents) : '', x.tax_code])]),
      );
    });

    // --- DATEV --------------------------------------------------------------------------------------------------
    const entriesIn = async (loc: string, from: string, to: string): Promise<EntryRow[]> =>
      (await asyncMap((await db.all<{ id: string }>('SELECT id FROM acc_entries WHERE location_id = ? AND date >= ? AND date <= ? ORDER BY seq', loc, from, to)), async (r) => (await getEntry(app, loc, r.id))!)).filter(Boolean);

    const datevCheck = async (loc: string, from: string, to: string) => {
      const s = (await getSettings(app, loc));
      const warnings: string[] = [];
      if (!s.datev.berater || !s.datev.mandant) warnings.push('Adviser number and client number are missing (Settings → DATEV) – without them DATEV will reject the import.');
      const unlocked = (await db.get<{ n: number }>(
        `SELECT COUNT(DISTINCT e.period) AS n FROM acc_entries e WHERE e.location_id = ? AND e.date >= ? AND e.date <= ? AND NOT EXISTS (SELECT 1 FROM acc_periods p WHERE p.location_id = e.location_id AND p.period = e.period AND p.locked_at IS NOT NULL)`,
        loc, from, to,
      ))?.n ?? 0;
      if (unlocked) warnings.push(unlocked === 1 ? '1 month in the period is not locked yet.' : `${unlocked} months in the period are not locked yet.`);
      const inbox = (await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM acc_receipts WHERE location_id = ? AND status IN ('inbox', 'review')`, loc))?.n ?? 0;
      if (inbox) warnings.push(inbox === 1 ? '1 receipt in the inbox is not booked yet.' : `${inbox} receipts in the inbox are not booked yet.`);
      const bank = (await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM acc_bank_txns WHERE location_id = ? AND status IN ('open', 'matched') AND booking_date >= ? AND booking_date <= ?`, loc, from, to))?.n ?? 0;
      if (bank) warnings.push(bank === 1 ? '1 bank transaction in the period is not booked yet.' : `${bank} bank transactions in the period are not booked yet.`);
      return { settings: s, warnings };
    };

    router.get('/api/accounting/datev/preview', 'location', async (ctx) => {
      await requireEnabled(app, ctx.locationId);
      const r = cleanRange(ctx.query.get('from'), ctx.query.get('to'), (await localYear(ctx.locationId)));
      const { warnings } = (await datevCheck(ctx.locationId, r.from, r.to));
      const entries = (await entriesIn(ctx.locationId, r.from, r.to));
      return { ...r, entries: entries.length, rows: entries.reduce((n, e) => n + e.postings.length, 0), warnings, format: 'EXTF 700, booking batch (category 21, version 13), Windows-1252' };
    });

    router.get('/api/accounting/datev/export', 'location', async (ctx) => {
      const settings = (await requireEnabled(app, ctx.locationId));
      const r = cleanRange(ctx.query.get('from'), ctx.query.get('to'), (await localYear(ctx.locationId)));
      if (!settings.datev.berater || !settings.datev.mandant) throw bad('Please enter the adviser and client numbers first (Accounting → Settings → DATEV)');
      const entries = (await entriesIn(ctx.locationId, r.from, r.to));
      if (!entries.length) throw bad('There are no bookings in this period');
      const built = buildExtf({
        entries,
        chart: (await chartMap(app, ctx.locationId)),
        standard: settings.standard,
        berater: settings.datev.berater,
        mandant: settings.datev.mandant,
        accountLength: settings.datev.account_length,
        fyStart: fiscalYearStart(r.from, settings.fy_start_month),
        from: r.from,
        to: r.to,
        name: settings.datev.name,
        // Beleglink (BEDI GUID) to the documents ZIP below; beleglink=0 leaves the column empty
        ...(ctx.query.get('beleglink') === '0' ? {} : { beleglink: await datevBeleglinks(app, ctx.locationId) }),
      });
      // Sanity check before the file leaves: every data row has exactly the 125 fields.
      const rows = parseExtf(built.text);
      if (rows.slice(2).some((x) => x.length !== EXTF_FIELDS)) throw new Error('Internal error: Line length in the DATEV export');
      const a = actor(ctx);
      await trail(app, ctx.locationId, a, 'datev.export', null, `${r.from} bis ${r.to}: ${entries.length} Buchungen, ${built.rows} Zeilen`);
      return file(`EXTF_Buchungsstapel_${r.from}_${r.to}.csv`, 'text/csv; charset=windows-1252', encodeCp1252(built.text));
    });

    // Documents of the booked receipts and invoices in a period: a ZIP with DATEV's document.xml, the files and an index
    // (booking ↔ file ↔ hash ↔ GUID). index=0 leaves the index out (Belegtransfer only needs document.xml and the files),
    // process=archive sends the documents as archive documents (processID 2) instead of "buchungsrelevant".
    router.get('/api/accounting/datev/documents', 'location', async (ctx) => {
      await requireEnabled(app, ctx.locationId);
      const r = cleanRange(ctx.query.get('from'), ctx.query.get('to'), (await localYear(ctx.locationId)));
      const out = (await datevDocumentsArchive(app, ctx.locationId, r.from, r.to, { index: ctx.query.get('index') !== '0', process: ctx.query.get('process') === 'archive' ? 2 : 1 }));
      await exported(ctx, 'datev/documents', `${r.from} bis ${r.to}`);
      await trail(app, ctx.locationId, actor(ctx), 'datev.documents', null, `${r.from} bis ${r.to}: ${out.documents} Belege${out.missing ? `, ${out.missing} Dateien fehlen` : ''}`);
      return file(`Belege_${r.from}_${r.to}.zip`, 'application/zip', out.zip);
    });
  },
};
