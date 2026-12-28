/**
 * Guards the six confirmed English localisation regressions (2026-12-10).
 * Fails if mangled overlay values or German source chrome for those routes return.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const FORBIDDEN_FRAGMENTS = [
  'Invoicesentwürfe',
  'Zusonmenführungen',
  'Conversationsleitfäden',
  'Still no Aufträge',
  'trägt this Addresses',
  'Kürzer as deine Phone-Voicemail',
  'here eintragen – er will be verschlüsselt',
  'Steuerschuldner ist der Empfänger',
  'innergemeinschaftlmeen',
  'Zinsen and ähnliche Aufwendungen',
];

describe('localisation regression routes (Batch 1 core)', () => {
  it('Calls / Project / Objects / Canvas / Knowledge base chrome is UK English at source', () => {
    const calls = read('web/src/pages/Calls.tsx');
    expect(calls).toContain("['log', 'Call list', false]");
    expect(calls).toContain("['numbers', 'Numbers', true]");
    expect(calls).not.toMatch(/\['log', 'Anrufliste'/);
    expect(calls).toContain('No calls yet. Calls to your Twilio number');

    const project = read('web/src/pages/Project.tsx');
    expect(project).toContain('Open tasks');
    expect(project).toContain('AI sessions');
    expect(project).not.toContain('Claude sessions');
    expect(project).not.toMatch(/Aufgaben offen|Claude-Sitzungen|überfällig/);

    const docs = read('web/src/pages/Docs.tsx');
    expect(docs).toContain('Reports & documents');
    expect(docs).not.toContain('Reports & artefacts');
    expect(docs).toContain('+ File');
    expect(docs).not.toMatch(/Berichte & Artefakte|\+ Ablegen/);

    const objects = read('web/src/pages/Objects.tsx');
    expect(objects).toContain('+ Object');
    expect(objects).toContain('Standard object');
    expect(objects).not.toMatch(/\+ Objekt|Standard-Objekt|Neues Objekt/);

    const canvas = read('web/src/canvas/CanvasPage.tsx');
    expect(canvas).toContain('Draw with AI');
    expect(canvas).not.toMatch(/Zeichnen lassen|Neues Board/);

    const kb = read('web/src/pages/KnowledgeBase.tsx');
    expect(kb).toContain('+ Article');
    expect(kb).toContain('Helpful');
    expect(kb).not.toMatch(/\+ Artikel|Hilfreich|Hilfe-Center \(not öffentlich\)/);

    const hq = read('server/services/hq-template.ts');
    expect(hq).toContain("project: 'CEO routines'");
    expect(hq).toContain('Morning round (15 min): inbox, SLA tickets, tasks, trial phases');
    expect(hq).not.toMatch(/CEO-Routinen|Morgenrunde \(15 Min\.\)/);
  });
});


describe('localisation regression routes (Batch 2 marketing)', () => {
  it('Ads / Attribution / Quizzes / Community / Lead scoring / Video studio chrome is UK English', () => {
    const ads = read('web/src/pages/AdsManager.tsx');
    expect(ads).toContain("['audiences', 'Audiences']");
    expect(ads).toContain("['connections', 'Connections']");
    expect(ads).not.toMatch(/Zielgruppen|Lead-Formulare/);

    const attr = read('web/src/pages/Attribution.tsx');
    expect(attr).toContain("['ads', 'Ads: CPL & ROAS']");

    const qz = read('web/src/pages/Quizzes.tsx');
    expect(qz).toContain("['quizzes', 'Quizzes']");
    expect(qz).toContain("['certificates', 'Certificates']");

    const com = read('web/src/pages/Community.tsx');
    expect(com).toContain("['groups', 'Groups']");
    expect(com).toContain('+ New group');

    const ls = read('web/src/pages/LeadScoring.tsx');
    expect(ls).toContain('Create first scoring model');
    expect(ls).not.toMatch(/Erstes Scoring-Modell/);

    const vs = read('web/src/pages/VideoStudio.tsx');
    expect(vs).toContain('Connect OpenShorts');
    expect(vs).toContain('Turn long videos into AI-picked shorts');
  });
});

describe('localisation regression routes (P1)', () => {
  it('source files for trash / workshop / telephony / import / billing use UK English chrome', () => {
    const trash = read('web/src/undo/shared.ts');
    expect(trash).toContain("invoice: { name: 'Invoice drafts'");
    expect(trash).toContain("contact_merge: { name: 'Merges'");
    expect(trash).toContain("call_script: { name: 'Call scripts'");

    const wk = read('web/src/werkstatt/Werkstatt.tsx');
    expect(wk).toContain('No builds yet. Describe what you want');
    expect(wk).not.toMatch(/Noch keine Aufträge/);

    const calls = read('web/src/pages/Calls.tsx');
    expect(calls).toContain('“Connect” writes these addresses onto the number');
    expect(calls).toContain('Keep this shorter than your phone voicemail');
    expect(calls).toContain('Maximum length (seconds)');

    const hs = read('web/src/pages/HubSpotImport.tsx');
    expect(hs).toContain('Enter the token (pat-…) here');

    const inv = read('web/src/pages/InvoiceSettings.tsx');
    expect(inv).toContain('Required for reverse charge and intra-community supplies');
    expect(inv).toContain('Finalised invoices and their e-invoice XML or PDF are archived immutably');
    expect(inv).not.toMatch(/Steuerschuldner ist der Empfänger/);
  });

  it('tax mode and chart labels are English for billing/accounting chrome', () => {
    const tax = read('server/services/invoice-model.ts');
    expect(tax).toContain('Reverse charge (recipient is liable for the tax)');
    expect(tax).not.toMatch(/Steuerschuldner ist der Empfänger/);

    const chart = read('server/services/acc-chart.ts');
    expect(chart).toContain("E('6300', 'Other operating expenses'");
    expect(chart).toContain("revenue19: 'Revenue 19%'");
  });

  it('overlay does not reintroduce known mangled values for regression keys', () => {
    const map = JSON.parse(read('web/src/i18n/overlay-map.json')) as Record<string, string>;
    const supp = JSON.parse(read('web/src/i18n/overlay-supplement.json')) as Record<string, string>;
    for (const table of [map, supp]) {
      for (const val of Object.values(table)) {
        for (const bad of FORBIDDEN_FRAGMENTS) {
          expect(val.includes(bad), `overlay value contains ${bad}`).toBe(false);
        }
      }
    }
    expect(map['Rechnungsentwürfe']).toBe('Invoice drafts');
    expect(map['Zusammenführungen']).toBe('Merges');
    expect(map['Noch keine Aufträge. Beschreibe, was du dir wünschst – die KI schlägt einen Plan vor und baut ihn nach deiner Bestätigung.']).toBe(
      'No builds yet. Describe what you want – the AI proposes a plan and builds it after you confirm.',
    );
  });
});

describe('localisation regression routes (owner-approved Academy)', () => {
  /** OWNER APPROVED /app/academy — must not regress to German handover/tour chrome or Start→Home overlay. */
  it('Academy handover, handbook EN, and academy catalog stay UK English', () => {
    const ho = read('web/src/tour/handover.tsx');
    expect(ho).toContain("label: 'Stripe (online payments)'");
    expect(ho).toContain("label: 'Google reviews / Business Profile'");
    expect(ho).toContain("label: 'Moving over from HubSpot'");
    expect(ho).toContain("off('No move from HubSpot')");
    expect(ho).toContain('Handover status');
    expect(ho).toContain('Open items');
    expect(ho).toContain('This sub-account');
    expect(ho).not.toMatch(/Online-Zahlung|Google-Bewertungen|Kein Umzug aus HubSpot|Offene Punkte|Dieser Sub-Account/);

    const hb = read('web/src/tour/handbook.en.ts');
    expect(hb).toContain("'Workshop: Bringing your ideas to life': 'Workshop: Bringing your ideas to life'");
    expect(hb).not.toMatch(/'Workshop: Bringing your ideas to life': 'Werkstatt:/);

    const ac = read('web/src/i18n/en/academy.ts');
    expect(ac).toContain("Start: 'Start'");
    expect(ac).toContain("Starten: 'Start'");

    const page = read('web/src/pages/Academy.tsx');
    expect(page).toContain("t('Starten')");

    const tel = read('server/modules/telephony.ts');
    expect(tel).toContain("!numbers.length && 'Twilio number'");
    expect(tel).toContain("!forward.length && 'Forwarding number (your phone)'");
    expect(tel).not.toContain("!numbers.length && 'Twilio-Nummer'");
    expect(tel).not.toContain("!forward.length && 'Weiterleitungsnummer (dein Handy)'");
  });

  it('overlay maps Academy Werkstatt title to Workshop and does not map Start→Home', () => {
    const map = JSON.parse(read('web/src/i18n/overlay-map.json')) as Record<string, string>;
    const supp = JSON.parse(read('web/src/i18n/overlay-supplement.json')) as Record<string, string>;
    expect(map['Werkstatt: Wünsche bauen lassen']).toBe('Workshop: have wishes built');
    expect(supp['Werkstatt: Wünsche bauen lassen']).toBe('Workshop: have wishes built');
    // JSX English overlay would turn tour “Start” into “Home” if this key returned.
    expect(map['Start']).not.toBe('Home');
    expect(supp['Start']).toBeUndefined();
  });
});

describe('localisation regression routes (owner-approved Accounting)', () => {
  /** OWNER APPROVED /app/accounting (receipts tab reviewed) — disclaimer + receipts chrome must stay UK English. */
  it('Accounting receipts chrome and compact disclaimer stay UK English', () => {
    const bo = read('web/src/pages/boCommon.tsx');
    expect(bo).toContain('Light accounting – preparation for the tax adviser. Not certified software, no GoBD certification, no ELSTER.');
    expect(bo).not.toContain('Buchhaltung light – preparation for the tax adviser. No zertifizierte Software');

    const acc = read('web/src/pages/Accounting.tsx');
    expect(acc).toContain('or a German e-invoice (XRechnung / ZUGFeRD)');
    expect(acc).toContain('<th>Supplier</th>');
    expect(acc).toContain('<th>Invoice</th>');
    expect(acc).toContain('<th>Date</th>');
    expect(acc).toContain('<th className="num">Gross</th>');
    expect(acc).toContain('<th>Account</th>');
    expect(acc).toContain('<th>Received</th>');
    expect(acc).toContain('Discard');
    expect(acc).toMatch(/data-tour="acc-book"[\s\S]*?>\s*Book\s*</);
    expect(acc).toContain('View original');
    expect(acc).toContain('Re-read');
    expect(acc).toContain('label="Net (€)"');
    expect(acc).toContain('label="VAT (€)"');
    expect(acc).toContain('label="Gross (€)"');
    expect(acc).toContain('Supplier credit note');
    expect(acc).not.toMatch(/<th>Lieferant<\/th>|<th>Rechnung<\/th>|Gutschrift des Lieferanten/);
    expect(acc).not.toContain('>Verwerfen<');

    // Bookings / entries tab
    expect(acc).toContain('placeholder="Text, document, number"');
    expect(acc).toContain('<th>Debit / Credit</th>');
    expect(acc).toContain("<th>No.</th>");
    expect(acc).toContain('<th>Document</th>');
    expect(acc).toContain("l.side === 'S' ? 'Dr' : 'Cr'");
    expect(acc).toContain('label="Document number"');
    expect(acc).toContain('<th>Debit</th>');
    expect(acc).toContain('<th>Credit</th>');
    expect(acc).toContain('+ Row');
    expect(acc).not.toMatch(/Text, Beleg, Nummer|Soll \/ Haben|<th>Beleg<\/th>|<th>Soll<\/th>|<th>Haben<\/th>|\+ Zeile|Belegnummer|Stornieren|ohne Steuer/);
  });

  it('demo bookkeeping cost labels in seed are UK English', () => {
    const seed = read('server/services/demo-seed-more.ts');
    expect(seed).toContain("'Workshop and warehouse rent'");
    expect(seed).toContain("'Wholesale materials'");
    expect(seed).toContain("'Trade software'");
    expect(seed).toContain("'Business and vehicle insurance'");
    expect(seed).not.toMatch(/Miete Werkstatt und Lager|Material Grosshandel|Handwerkersoftware|Betriebs- und Kfz-Versicherung/);
  });

  it('Accounting bank tab chrome stays UK English', () => {
    const bank = read('web/src/pages/AccountingBankSync.tsx');
    expect(bank).toContain('Connect bank account');
    expect(bank).toContain('Agency access');
    expect(bank).toContain('Fetch transactions automatically instead of uploading files');
    expect(bank).not.toMatch(/Bankkonto verbinden|Agentur-Zugang|Umsätze automatisch abrufen statt Dateien/);

    const more = read('web/src/pages/AccountingMore.tsx');
    expect(more).toContain('Import bank statement');
    expect(more).toContain('Rematch');
    expect(more).toContain("ignored: ['Ignored', 'gray']");
    expect(more).toContain('`To do${list.data');
    expect(more).toContain('<th>Counterparty and purpose</th>');
    expect(more).toContain('<th>Match</th>');
    expect(more).not.toMatch(/Kontoauszug importieren|Neu zuordnen|Ignoriert|Zu erledigen|Gegenpartei und Zweck/);
  });

  it('Accounting reports tab chrome stays UK English', () => {
    const more = read('web/src/pages/AccountingMore.tsx');
    expect(more).toContain("['ustva', 'VAT advance return']");
    expect(more).toContain("['susa', 'Trial balance']");
    expect(more).toContain("['bwa', 'Management report']");
    expect(more).toContain("['open', 'Open items']");
    expect(more).toContain("'Operating income'");
    expect(more).toContain("'Total operating income'");
    expect(more).toContain("'Collected output VAT'");
    expect(more).toContain("'Operating expenses'");
    expect(more).toContain('Profit / Loss');
    expect(more).toContain('excluding tax items');
    expect(more).not.toMatch(/USt-Voranmeldung|Offene Posten|Betriebseinnahmen|Betriebsausgaben|Vereinnahmte Umsatzsteuer|Gewinn \/ Verlust|ohne Steuerposten|Gezahlte Vorsteuer/);

    const reports = read('server/services/acc-reports.ts');
    expect(reports).toContain("method: 'Cash basis (§ 11 EStG)'");
    expect(reports).toContain('Supplies and other services at 19 %');
    expect(reports).not.toMatch(/Zufluss-\/Abflussprinzip|Lieferungen und sonstige Leistungen zu 19 %|Ist-Versteuerung \(nach vereinnahmten/);
  });

  it('Accounting export and lock tab chrome stays UK English', () => {
    const more = read('web/src/pages/AccountingMore.tsx');
    expect(more).toContain('bookings,');
    expect(more).toContain('Booking batch (EXTF, CSV)');
    expect(more).toContain('Receipts (ZIP with document.xml)');
    expect(more).toContain('<h2>Period lock</h2>');
    expect(more).toContain('of 12 months in');
    expect(more).toContain("toLocaleDateString('en-GB', { month: 'short' })");
    expect(more).not.toMatch(/Buchungsstapel \(EXTF|Belege \(ZIP mit|Festschreibung|von 12 Monaten|Bitte zuerst Berater/);

    const mod = read('server/modules/accounting-reports.ts');
    expect(mod).toContain('Adviser number and client number are missing');
    expect(mod).toContain('months in the period are not locked yet');
    expect(mod).toContain("format: 'EXTF 700, booking batch (category 21, version 13), Windows-1252'");
    expect(mod).not.toMatch(/Beraternummer und Mandantennummer fehlen|noch nicht festgeschrieben|Buchungsstapel \(Kategorie/);
  });

  it('Accounting accounts tab chrome stays UK English', () => {
    const more = read('web/src/pages/AccountingMore.tsx');
    expect(more).toContain("asset: 'Assets'");
    expect(more).toContain("liability: 'Liabilities'");
    expect(more).toContain("equity: 'Equity'");
    expect(more).toContain("income: 'Income'");
    expect(more).toContain('placeholder="Number or name"');
    expect(more).toContain('<th>Account</th>');
    expect(more).toContain('>Bookings</th>');
    expect(more).toContain('Create account');
    expect(more).toContain('Account number (4–8 digits)');
    expect(more).not.toMatch(/Aktiva|Passiva|Eigenkapital|Ertrag|Nummer or Name|<th>Konto<\/th>|Buchungen<\/th>|Konto anlegen|Kontonummer/);

    const chart = read('server/services/acc-chart.ts');
    expect(chart).toContain("'Trade receivables'");
    expect(chart).toContain("'Trade payables'");
    expect(chart).toContain("'Other operating income'");
    expect(chart).not.toMatch(/Receivableen|Liabilityen|Sonstige betriebliche|aus Lieferungen/);
  });

  it('Accounting settings tab chrome stays UK English', () => {
    const more = read('web/src/pages/AccountingMore.tsx');
    expect(more).toContain('<h2>VAT and financial year</h2>');
    expect(more).toContain("'Standard taxation'");
    expect(more).toContain("'Accrual (by invoice date)'");
    expect(more).toContain("'Cash (on payment)'");
    expect(more).toContain('Accrual: by invoice date. Cash: only on payment.');
    expect(more).toContain('<h2>Automatic booking</h2>');
    expect(more).toContain('Payments on invoices (bank or Stripe clearing account)');
    expect(more).toContain('<h2>Important accounts</h2>');
    expect(more).toContain('label="Adviser number"');
    expect(more).toContain('label="Client number"');
    expect(more).toContain('<h2>Receipt inbox</h2>');
    expect(more).toContain('data-tour="acc-save"');
    expect(more).toMatch(/>\s*Save\s*</);
    expect(more).not.toMatch(/Umsatzsteuer und Wirtschaftsjahr|Regelbesteuerung|Versteuerung|Automatisch buchen|Wichtige Konten|Beraternummer|Mandantennummer|Belegeingang|Speichern|Soll accrual|Ist cash|Soll: by invoice|Ist: only/);

    const mod = read('server/modules/accounting.ts');
    expect(mod).toContain('VAT timing: use soll or ist');
    expect(mod).toContain('Adviser number: digits only');
    expect(mod).not.toMatch(/Versteuerung: soll oder ist|Beraternummer: nur Ziffern|Wirtschaftsjahr: Beginn/);

    const chart = read('server/services/acc-chart.ts');
    expect(chart).toContain("vat_rc_in: 'Input VAT under § 13b VAT Act (UStG)'");
    expect(chart).not.toMatch(/vat_rc_in: 'Input VAT § 13b UStG'/);

    const vat = read('server/services/acc-vat.ts');
    expect(vat).toContain("label: 'Output VAT 19 %'");
    expect(vat).toContain("label: 'No tax'");
    expect(vat).not.toMatch(/ohne Steuer|Umsatzsteuer 19 %|Vorsteuer 19 %|keine USt\)/);
  });

  it('Ads manager page chrome stays UK English', () => {
    const ads = read('web/src/pages/AdsManager.tsx');
    expect(ads).toContain('Create and manage Meta and Google campaigns');
    expect(ads).toContain('Connect ad account');
    expect(ads).toContain('Connect Meta Ads or Google Ads to create and manage campaigns here.');
    expect(ads).toContain('<th>Campaign</th>');
    expect(ads).toContain('>Spend</th>');
    expect(ads).toContain('Enable campaign?');
    expect(ads).not.toMatch(/Werbekonto verbinden|Verbinde Meta Ads oder|Kampagnen for Meta|Freigaben \(|Pausieren|Aktivieren|Löschen|Abbrechen|Budget geändert/);
  });

  it('Ads audiences tab chrome stays UK English', () => {
    const aud = read('web/src/pages/AdsAudiences.tsx');
    expect(aud).toContain('Your contacts as a customer list on Meta');
    expect(aud).toContain('+ Audience');
    expect(aud).toContain('<th>Audience</th>');
    expect(aud).toContain('>Transferred</th>');
    expect(aud).toContain('Meta needs at least 100 matching people');
    expect(aud).toContain('Audience from smart list');
    expect(aud).toContain('Create lookalike');
    expect(aud).not.toMatch(/\+ Zielgruppe|Deine Kontakte als Kundenliste|<th>Zielgruppe<\/th>|Übertragen<\/th>|Lookalike erstellen|Jetzt übertragen|Ich bestätige:/);
  });

  it('Ads lead forms tab chrome stays UK English', () => {
    const aud = read('web/src/pages/AdsAudiences.tsx');
    expect(aud).toContain('Leads from Meta Lead Ads');
    expect(aud).toContain('Import off');
    expect(aud).toContain('Import on');
    expect(aud).toContain('<h2 style={{ margin: 0 }}>Instant forms</h2>');
    expect(aud).toContain('No forms from HyperLevel yet');
    expect(aud).toContain('New instant form');
    expect(aud).toContain('Create on Meta');
    expect(aud).not.toMatch(/Leads aus Meta-Lead-Anzeigen|Import aus|Sofortformulare|Noch keine Formulare von HyperLevel|Neues Sofortformular|Bei Meta anlegen|Zuletzt importierte Leads/);
  });

  it('Ads rules tab chrome stays UK English', () => {
    const rules = read('web/src/pages/AdsRules.tsx');
    expect(rules).toContain('Rules for running campaigns');
    expect(rules).toContain('Dry run');
    expect(rules).toContain('+ Rule');
    expect(rules).toContain('No rules yet.');
    expect(rules).toContain('Cost per lead');
    expect(rules).toContain('Pause campaign');
    expect(rules).toContain('Rule is enabled');
    expect(rules).not.toMatch(/Regeln für laufende Kampagnen|Probelauf|\+ Regel|Noch keine Regeln\.|Kosten pro Lead|Kampagne pausieren|Regel ist eingeschaltet|Ausgaben|Verlauf/);
  });

  it('Ads connections tab chrome stays UK English', () => {
    const conn = read('web/src/pages/AdsConnect.tsx');
    expect(conn).toContain('Connect with Meta');
    expect(conn).toContain('also Lead forms (Lead Ads)');
    expect(conn).toContain('<h2>Daily limit</h2>');
    expect(conn).toContain('Maximum daily budget (€)');
    expect(conn).toContain('Agency: access for all sub-accounts');
    expect(conn).toContain('Manager account ID (MCC, optional)');
    expect(conn).toContain('Renew verification token');
    expect(conn).not.toMatch(/Mit Meta verbinden|Tageslimit|Höchstes Tagesbudget|Agentur: Zugänge|Verwaltungskonto-ID|Verifizierungs-Token erneuern|Sofortformulare anlegen|Melde dich mit deinem Facebook-Login/);
  });

  it('Affiliates commissions tab chrome stays UK English', () => {
    const aff = read('web/src/pages/Affiliates.tsx');
    expect(aff).toContain('+ Credit / correction');
    expect(aff).toContain('No commissions in this view.');
    expect(aff).toContain('>Commission</th>');
    expect(aff).toContain('<th>Customer / document</th>');
    expect(aff).toContain('title="Credit / correction"');
    expect(aff).toContain("paid: ['paid out', 'green']");
    expect(aff).not.toMatch(/\+ Gutschrift \/ Korrektur|Keine Provisionen in dieser Ansicht\.|<th>Kunde \/ Beleg<\/th>|Gutschrift or Korrektur|Provision stornieren\?|paid: \['ausgezahlt'/);
  });

  it('Affiliates list tab chrome stays UK English', () => {
    const aff = read('web/src/pages/Affiliates.tsx');
    expect(aff).toContain('Active affiliates');
    expect(aff).toContain('Open commission');
    expect(aff).toContain('<th className="num">Clicks</th>');
    expect(aff).toContain('<th className="num">Open</th>');
    expect(aff).toContain('<th className="num">Approved</th>');
    expect(aff).toContain('<th className="num">Paid out</th>');
    expect(aff).toContain("'New affiliate'");
    expect(aff).toContain('Send login link');
    expect(aff).not.toMatch(/Aktive Affiliates|Provision offen|warten auf Freigabe|alle freigeschaltet|<th className="num">Klicks<\/th>|<th className="num">Offen<\/th>|<th className="num">Freigegeben<\/th>|<th className="num">Ausgezahlt<\/th>|Affiliate anlegen|Freischalten|Login-Link senden/);
  });

  it('Affiliates programmes tab chrome stays UK English', () => {
    const aff = read('web/src/pages/Affiliates.tsx');
    expect(aff).toContain('<Badge>paused</Badge>');
    expect(aff).toMatch(/btn small secondary[\s\S]*?>\s*Edit\s*</);
    expect(aff).toContain('Percent of net revenue');
    expect(aff).toContain('Fixed amount per sale');
    expect(aff).toContain('Cookie lifetime (days)');
    expect(aff).toContain('Hold period (days)');
    expect(aff).toContain('Approve new sign-ups immediately');
    expect(aff).toContain('Terms (on the sign-up page)');
    expect(aff).not.toMatch(/pausiert|Bearbeiten|Prozent vom Nettoumsatz|Festbetrag je Verkauf|Cookie-Laufzeit|Haltefrist|Neue Anmeldungen sofort freischalten|Bedingungen \(auf der Anmeldeseite\)|letzte Klick|erste Klick/);
  });

  it('Affiliates payouts tab chrome stays UK English', () => {
    const aff = read('web/src/pages/Affiliates.tsx');
    expect(aff).toContain('CSV (open)');
    expect(aff).toContain('SEPA file (open)');
    expect(aff).toContain('<th>Created</th>');
    expect(aff).toContain('<th>Payment reference</th>');
    expect(aff).toContain('>Amount</th>');
    expect(aff).toContain('Details missing');
    expect(aff).toContain('Marked as paid out');
    expect(aff).not.toMatch(/CSV \(offen\)|SEPA-Datei \(offen\)|<th>Erstellt<\/th>|<th>Verwendungszweck<\/th>|<th className="num">Betrag<\/th>|Daten fehlen|Als ausgezahlt markiert|>Ausgezahlt<\/button>/);
  });

  it('Agency deals chrome stays UK English', () => {
    const src = read('web/src/pages/AgencyLists.tsx');
    expect(src).toContain('placeholder="Deal, email, company…"');
    expect(src).toContain('<Empty>No deals.</Empty>');
    expect(src).toContain('more in the pipeline');
    expect(src).toContain("['open', 'Open']");
    expect(src).toContain("['won', 'Won']");
    expect(src).toContain("['lost', 'Lost']");
    expect(src).not.toMatch(/Deal, E-Mail, Firma|Keine Deals\.|weitere in der Pipeline/);
  });


  it('Agency AI providers chrome stays UK English', () => {
    const conn = read('web/src/pages/AiConnections.tsx');
    const gal = read('web/src/pages/AiGallery.tsx');
    const effort = read('web/src/pages/AiEffort.tsx');
    const filters = read('web/src/pages/ai-gallery-filter.ts');
    expect(conn).toContain('Bring your own key: connect each model with your own key');
    expect(conn).toContain('Add a provider');
    expect(conn).toContain('Which model for what?');
    expect(conn).toContain('Edit connection');
    expect(gal).toContain('Sign in with ChatGPT');
    expect(gal).toContain('Connect with Claude');
    expect(gal).toContain('Subscription sign-in');
    expect(gal).toContain('Recommended');
    expect(effort).toContain('Thinking level');
    expect(filters).toContain("['fast', 'fast']");
    expect(filters).toContain("['sub', 'Subscription sign-in']");
    expect(conn).not.toMatch(/Verbinde jedes Modell|Anbieter hinzufügen|Connection bearbeiten|Erweitert \(Anmeldung/);
    expect(gal).not.toMatch(/Mit ChatGPT anmelden|Mit Claude verbinden|Abo-Anmeldung|Empfohlen|>günstig<|>schnell<|>lokal</);
    expect(effort).not.toMatch(/>Denkstufe</);
  });
  it('Agency partner links chrome stays UK English', () => {
    const src = read('web/src/pages/PartnerLinks.tsx');
    const refs = read('server/modules/referrals.ts');
    expect(src).toContain('Partner links');
    expect(src).toContain('<th>Provider</th>');
    expect(src).toContain('<th>Own link</th>');
    expect(src).toContain('<th>Target now</th>');
    expect(src).toContain('Partner links saved');
    expect(src).toMatch(/>\s*Save\s*</);
    expect(src).toMatch(/>\s*Discard\s*</);
    expect(src).toMatch(/>\s*All\s*</);
    expect(src).toContain('clicks in total');
    expect(refs).toContain("'AI models'");
    expect(refs).toContain("'SMS & telephony'");
    expect(refs).toContain("'Productivity'");
    expect(src).not.toMatch(/Partner-Links<|>Anbieter<|>Eigener Link<|>Ziel jetzt|Klicks gesamt|>Speichern<|>Verwerfen|>Alle</);
    expect(refs).not.toMatch(/'KI-Modelle'|'KI-Medien'|'Produktivität'|'SMS & Telefonie'/);
  });


  it('Agency API & MCP chrome stays UK English', () => {
    const src = read('web/src/pages/AgencyPlatform.tsx');
    expect(src).toContain("['write', 'Read & write']");
    expect(src).toContain("['read', 'Read only']");
    expect(src).toContain("'write'");
    expect(src).toMatch(/>\s*Revoke\s*</);
    expect(src).toContain('Claude Desktop / others (claude_desktop_config.json)');
    expect(src).toContain('last {k.last_used_at');
    expect(src).toContain("'never'");
    expect(src).not.toMatch(/Lesen & schreiben|>schreiben<|>Widerrufen<|>zuletzt |'nie'|Claude Desktop \/ andere/);
  });


  it('Agency MCP servers chrome stays UK English', () => {
    const src = read('web/src/pages/McpServers.tsx');
    const presets = read('server/services/mcp-presets.ts');
    expect(src).toContain('+ Custom server');
    expect(src).toContain('<h2>Templates</h2>');
    expect(src).toContain('Guide ↗');
    expect(src).toContain("none: ['No sign-in', 'gray']");
    expect(src).toContain('tools granted');
    expect(src).toContain('Save grants');
    expect(src).toContain('Recent calls');
    expect(presets).toContain("name: 'AnythingMCP (self-hosted)'");
    expect(presets).toContain("name: 'GitHub (official MCP server)'");
    expect(src).not.toMatch(/\+ Eigener Server|<h2>Vorlagen<\/h2>|Anleitung ↗|ohne Anmeldung|Werkzeuge frei|Freigaben speichern|Letzte Aufrufe/);
    expect(presets).not.toMatch(/selbst gehostet|offizieller MCP-Server|Cloudflare-Dokumentation ohne Anmeldung/);
  });


  it('Agency AI tools chrome stays UK English', () => {
    const src = read('web/src/pages/AiTools.tsx');
    const prov = read('web/src/pages/AiProvider.tsx');
    expect(src).toContain("['other', 'Other AI tool']");
    expect(src).toContain('Codex (CLI, IDE extension)');
    expect(src).toContain('Create agency key');
    expect(src).toContain('<h2>Test connection</h2>');
    expect(src).toContain('No app connected via OAuth yet.');
    expect(src).toContain('read & write');
    expect(prov).toContain('AI provider (default for all sub-accounts)');
    expect(prov).toMatch(/>\s*Save\s*</);
    expect(prov).toContain('Test OpenAI');
    expect(src).not.toMatch(/Anderes KI-Werkzeug|IDE-Erweiterung|Connection testen|Agency-Create key|Noe App per OAuth|lesen & schreiben/);
    expect(prov).not.toMatch(/KI-Anbieter \(Standard für alle|>Speichern<|>OpenAI testen</);
  });

  it('Agency Bugs & wishes (feedback) chrome stays UK English', () => {
    const src = read('web/src/pages/FeedbackAdmin.tsx');
    const status = read('server/services/feedback.ts');
    expect(src).toContain('<h2>Support area for bug reports</h2>');
    expect(src).toContain('Set up now');
    expect(src).toContain('Open reports');
    expect(src).toContain('<th>Title</th>');
    expect(src).toContain('<th>Votes / occurrences</th>');
    expect(src).toContain('<th>Last seen</th>');
    expect(src).toContain('No open reports.');
    expect(src).toContain('Automatically capture unexpected server errors');
    expect(src).toContain('Connected AI assistants can triage these reports and wishes');
    expect(status).toContain("neu: 'New'");
    expect(status).toContain("['idea', 'Idea']");
    expect(status).toContain("['planned', 'Planned']");
    expect(src).not.toMatch(/Offene Meldungen|Jetzt einrichten|Keine offenen Meldungen|Stimmen \/ Vorkommen|<th>Titel<\/th>|<th>Zuletzt<\/th>|triagieren per MCP|SLA aus dem Helpdesk|Melder werden dort/);
    expect(status).not.toMatch(/neu: 'Neu'|bestaetigt: 'Bestätigt'|\['idea', 'Idee'\]|\['planned', 'Geplant'\]/);
  });


  it('Agency System chrome stays UK English', () => {
    const src = read('web/src/pages/SystemHealth.tsx');
    const ops = read('web/src/pages/OpsPanel.tsx');
    const checks = read('server/services/ops-alerts.ts');
    const mod = read('server/modules/ops-alerts.ts');
    expect(src).toContain('<h3>Slowest routes</h3>');
    expect(src).toContain('<th>Requests</th>');
    expect(src).toContain('<h3>Database queries</h3>');
    expect(src).toContain('Query timing is off.');
    expect(src).toContain('utilisation');
    expect(src).toContain('Uptime');
    expect(ops).toContain("t('When')");
    expect(checks).toContain('Only ${pct}% free');
    expect(checks).toContain("'Local backup'");
    expect(mod).toContain("'Responding'");
    expect(mod).toContain("'Disk space almost full'");
    expect(mod).toContain('[Resolved]');
    expect(src).not.toMatch(/Langsamste Routen|<th>Anfragen<\/th>|Datenbank-Abfragen|Auslastung|Laufzeit|Zuletzt ms|Abfrage-Messung/);
    expect(checks).not.toMatch(/Nur noch|Lokales Backup|Freier Speicher nicht messbar/);
    expect(mod).not.toMatch(/Antwortet|Speicherplatz fast voll|\[Behoben\]|Test-Alarm/);
  });


  it('Agency module tab chrome stays UK English', () => {
    const agency = read('web/src/pages/Agency.tsx');
    const docs = read('web/src/pages/Docs.tsx');
    const project = read('web/src/pages/Project.tsx');
    const cloud = read('web/src/pages/CloudConsole.tsx');
    expect(agency).toContain("['projects', 'Projects']");
    expect(agency).toContain("['contacts', 'Contacts']");
    expect(agency).toContain("['deals', 'Deals']");
    expect(agency).toContain("['tasks', 'Tasks']");
    expect(agency).toContain("['docs', 'Documents']");
    expect(agency).toContain("['clients', 'Customers']");
    expect(agency).toContain("['saas', 'SaaS']");
    expect(agency).toContain("['snapshots', 'Snapshots']");
    expect(agency).toContain("['switch-over', 'Switch over']");
    expect(agency).toContain("['domains', 'Domains']");
    expect(agency).toContain("['branding', 'White label']");
    expect(agency).toContain("['login', 'Sign-in']");
    expect(agency).toContain("['integrations', 'Integrations']");
    expect(agency).toContain("['partner-links', 'Partner links']");
    expect(agency).toContain("['api', 'API & MCP']");
    expect(agency).toContain("['mcp-servers', 'MCP servers']");
    expect(agency).toContain("['ai-tools', 'AI tools']");
    expect(agency).toContain("['ai-providers', 'AI providers (BYOK)']");
    expect(agency).toContain("['feedback', 'Bugs & wishes']");
    expect(agency).toContain("['audit', 'Log']");
    expect(agency).toContain("['system', 'System']");
    expect(docs).toContain('Open session');
    expect(docs).toContain('Back to inbox');
    expect(project).toContain('No projects yet.');
    expect(cloud).toContain("['legal', 'Legal']");
    expect(cloud).toContain("['signups', 'Sign-ups']");
    expect(cloud).toContain('No clients found.');
    expect(cloud).toContain('Plan gifted');
    expect(agency).not.toMatch(/\['docs', 'Dokumente'\]|\['clients', 'Kunden'\]|\['branding', 'White-Label'\]|\['login', 'Anmeldung'\]|\['audit', 'Protokoll'\]/);
    expect(docs).not.toMatch(/Sitzung öffnen|Zurück in the Eingang/);
    expect(project).not.toMatch(/Noch keine Projekte/);
    expect(cloud).not.toMatch(/Rechtliches|Anmeldungen|Missbrauch|Warteliste|Preisseite|Keine Clients gefunden|Tarif geschenkt/);
  });


  it('Agency Log (audit) chrome stays UK English', () => {
    const src = read('web/src/pages/AgencyPlatform.tsx');
    expect(src).toContain('Search (action, person, text)…');
    expect(src).toContain('All channels');
    expect(src).toContain('<th>When</th>');
    expect(src).toContain('<th>Who</th>');
    expect(src).toContain('<th>What</th>');
    expect(src).toContain('<th>Project</th>');
    expect(src).toContain('<th>How</th>');
    expect(src).toContain("session: ['Sign-in', 'gray']");
    expect(src).toContain("mcp: ['MCP / AI', 'purple']");
    expect(src).not.toMatch(/Suchen \(Aktion|Alle Wege|<th>Wann<\/th>|<th>Wer<\/th>|<th>Was<\/th>|<th>Projekt<\/th>|<th>Wie<\/th>/);
  });

});


describe('localisation regression routes (owner-approved AI agents)', () => {
  /** OWNER APPROVED /app/agents (+ templates, approvals, connect, bridge, models, tests, usage). */
  it('AI agents module chrome stays UK English', () => {
    const page = read('web/src/agent/AgentsPage.tsx');
    const editor = read('web/src/agent/AgentEditor.tsx');
    const templates = read('server/services/agent-templates.ts');
    const agent = read('server/modules/agent.ts');

    expect(page).toContain("['agents', 'Agents']");
    expect(page).toContain("['templates', 'Templates']");
    expect(page).toContain("['approvals', 'Approvals']");
    expect(page).toContain("['connect', 'In ChatGPT & Claude']");
    expect(page).toContain("['bridge', 'With your subscription']");
    expect(page).toContain("['models', 'Models']");
    expect(page).toContain("['usage', 'Usage']");
    expect(page).toContain('<Plus size={15} /> New agent');
    expect(page).toContain('Create with AI');
    expect(page).toContain('From template');
    expect(page).toContain('<Upload size={15} /> Import');
    expect(page).toContain('title="AI agents"');
    expect(page).toContain('HyperLevel as a tool in ChatGPT or Claude (recommended)');
    expect(page).toContain('With your own subscription (local bridge)');
    expect(page).toContain('AI agent this month');
    expect(page).toContain('<th>When</th>');
    expect(page).toContain('<th>Channel</th>');
    expect(page).not.toMatch(/Neuer Agent|Mit KI erstellen|Aus Vorlage|<Upload size=\{15\} \/> Importieren|\['agents', 'Agenten'\]|\['usage', 'Nutzung'\]|\['models', 'Modelle'\]|KI-Agent diesen Monat|<th>Wann<\/th>|<th>Weg<\/th>/);

    expect(editor).toContain("'New AI agent'");
    expect(editor).toContain('Cancel');
    expect(editor).toContain('Save');
    expect(editor).toContain("['tools', 'Model & tools']");
    expect(editor).toContain("['safety', 'Safety']");
    expect(editor).toContain("['knowledge', 'Knowledge']");
    expect(editor).toContain('label="Role (short)"');
    expect(editor).toContain('label="Starter prompts"');
    expect(editor).toContain('+ Schedule');
    expect(editor).toContain('Auto-reply in the inbox');
    expect(editor).not.toMatch(/Neuer KI-Agent|>Abbrechen<|>Speichern<|\['tools', 'Modell & Werkzeuge'\]|\['safety', 'Sicherheit'\]|Startfragen|\+ Zeitplan|Auto-Antwort im Posteingang/);

    expect(templates).toContain("name: 'Sales assistant'");
    expect(templates).toContain("name: 'Support agent'");
    expect(templates).toContain("name: 'Data cleaner'");
    expect(templates).not.toMatch(/name: 'Vertriebs-Assistent'|name: 'Support-Agent'|name: 'Daten-Aufräumer'/);

    expect(agent).toContain("'What matters today?'");
    expect(agent).toContain("'Deleted agent'");
    expect(agent).toContain('AI agent (on behalf of');
    expect(agent).not.toMatch(/'Was ist heute wichtig\?'|'Gelöschter Agent'|`KI-Agent \(im Auftrag von/);
  });
});


describe('localisation regression routes (owner-approved AI Studio)', () => {
  /** OWNER APPROVED /app/ai-studio */
  it('AI Studio chrome stays UK English', () => {
    const page = read('web/src/pages/AiStudio.tsx');
    const pub = read('web/src/pages/AiStudioPublish.tsx');
    const cat = read('web/src/i18n/en/aistudio.ts');
    const mod = read('server/modules/ai-studio.ts');
    const svc = read('server/services/ai-studio.ts');
    const publish = read('server/modules/ai-studio-publish.ts');

    expect(page).toContain("t('AI Studio')");
    expect(page).toContain("t('New project')");
    expect(page).toContain("t('Build apps and websites in a chat – with your own AI provider.')");
    expect(page).toContain("t('No projects yet. Start with an example:')");
    expect(page).toContain("t('Export ZIP')");
    expect(page).toContain("t('Publish')");
    expect(page).not.toMatch(/t\('Neues Projekt'\)|t\('ZIP exportieren'\)|t\('Veröffentlichen'\)|t\('Noch keine Projekte/);

    expect(pub).toContain("t('Connect your Claude, OpenAI or OpenRouter key')");
    expect(pub).toContain("t('Go to AI providers')");
    expect(pub).toContain("title: 'Landing page'");
    expect(pub).toContain("title: 'Booking widget'");
    expect(pub).toContain("title: 'Calculator app'");
    expect(pub).not.toMatch(/title: 'Landingpage'|title: 'Buchungs-Widget'|title: 'Rechner-App'|Zu den KI-Anbietern|Verbinde deinen Claude/);

    expect(cat).toContain("'Neues Projekt': 'New project'");
    expect(cat).toContain("Veröffentlichen: 'Publish'");
    expect(cat).toContain("'Zu den KI-Anbietern': 'Go to AI providers'");

    expect(mod).toContain("notFound('Project not found')");
    expect(mod).toContain('At most 50 projects per sub-account.');
    expect(mod).toContain('No text model connected');
    expect(mod).not.toMatch(/Projekt nicht gefunden|Höchstens 50 Projekte|Kein Text-Modell verbunden/);

    expect(svc).toContain('Invalid file path:');
    expect(svc).toContain('File not found:');
    expect(svc).not.toMatch(/Ungültiger Dateipfad|`Datei nicht gefunden|text: 'Datei nicht gefunden/);

    expect(publish).toContain('This address is already taken.');
    expect(publish).toContain('Project not found');
    expect(publish).not.toMatch(/Diese Adresse ist schon vergeben|Projekt nicht gefunden|Build fehlgeschlagen/);
  });
});


describe('localisation regression routes (owner-approved Composio apps)', () => {
  /** OWNER APPROVED /app/apps/composio */
  it('Composio apps chrome stays UK English', () => {
    const src = read('web/src/pages/Composio.tsx');
    const mod = read('server/modules/composio.ts');

    expect(src).toContain("['composio', 'Composio apps']");
    expect(src).toContain("['ai', 'AI & MCP']");
    expect(src).toContain("pending: ['connecting', 'blue']");
    expect(src).toContain("expired: ['expired – reconnect', 'yellow']");
    expect(src).toContain('not set up');
    expect(src).toContain('Connected apps');
    expect(src).toContain('Test connection');
    expect(src).toContain('<Icon name="refresh" size={13} /> Refresh');
    expect(src).toContain('No app connected yet – search below and “Connect”.');
    expect(src).toContain('Composio connects 250+ apps with managed sign-in');
    expect(src).not.toMatch(/wird verbunden|abgelaufen – neu verbinden|nicht eingerichtet|Verbundene Apps|Verbindung testen|Aktualisieren|Noch keine App verbunden|\\['ai', 'KI & MCP'\\]/);

    expect(mod).toContain('Composio is not set up yet');
    expect(mod).toContain('The Composio API key does not look right');
    expect(mod).toContain('Connection failed');
    expect(mod).toContain('Not signed in');
    expect(mod).not.toMatch(/Composio ist noch nicht eingerichtet|Der Composio-API-Schlüssel sieht nicht richtig|Verbinden fehlgeschlagen|Nicht angemeldet/);
  });
});

describe('localisation regression routes (owner-approved Direct connections)', () => {
  /** OWNER APPROVED /app/apps/direct */
  it('Direct connections chrome stays UK English', () => {
    const src = read('web/src/pages/Connectors.tsx');
    const kit = read('server/services/app-kit.ts');
    const sheets = read('server/modules/connector-sheets.ts');
    const treg = read('server/modules/connector-treg.ts');
    const work = read('server/modules/connector-apps-work.ts');
    const biz = read('server/modules/connector-apps-biz.ts');

    expect(src).toContain('data-tour="apps-direct"');
    expect(src).toContain('Google Sheets connected');
    expect(src).toContain("not set up");
    expect(src).toContain('Test failed');
    expect(src).toContain('Test connection');
    expect(src).toMatch(/>\s*Save\s*</);
    expect(src).toMatch(/>\s*Remove\s*</);
    expect(src).toContain('Connect with Google');
    expect(src).toContain('OAuth app missing');
    expect(src).toContain('Apps → Direct connections');
    expect(src).not.toMatch(/Direkt-Verbindungen|nicht eingerichtet|Test fehlgeschlagen|Verbindung testen|>Speichern<|>Entfernen<|>Mit Google verbinden|OAuth-App fehlt|Google Tabellen verbunden/);

    expect(kit).toContain("label: 'Nango integration (OAuth instead of token)'");
    expect(kit).toContain("placeholder: 'e.g. trello'");
    expect(kit).not.toMatch(/Nango-Integration \(OAuth statt Token\)|z\. B\. trello/);

    expect(work).toContain("label: 'Bot token'");
    expect(work).toContain("label: 'Default channel'");
    expect(work).toContain("steps: ['Slack: message in channel']");
    expect(work).not.toMatch(/label: 'Bot-Token'|label: 'Standardkanal'|steps: \['Slack: Nachricht in Kanal'\]/);

    expect(biz).toContain("label: 'Default audience (ID)'");
    expect(biz).toContain("label: 'Shop address'");
    expect(biz).toContain("label: 'Client secret'");
    expect(biz).toContain("steps: ['Shopify: create discount code', 'Shopify: fetch order']");
    expect(biz).not.toMatch(/label: 'Standard-Audience \(ID\)'|label: 'Shop-Adresse'|label: 'Client-Secret'|Shopify: Rabattcode erstellen/);

    expect(sheets).toContain("messagePage('Connection failed'");
    expect(sheets).toContain('Please allow access to Google Sheets when connecting.');
    expect(sheets).not.toMatch(/Verbinden fehlgeschlagen|Bitte beim Verbinden den Zugriff auf Google Tabellen/);

    expect(treg).toContain('platform entries (catalogue)');
    expect(treg).toContain('Treg base URL missing');
    expect(treg).not.toMatch(/Plattform-Einträge \(Katalog\)|Treg-Basis-URL fehlt/);
  });
});

describe('localisation regression routes (owner-approved Nango apps)', () => {
  /** OWNER APPROVED /app/apps/nango */
  it('Nango apps chrome stays UK English', () => {
    const src = read('web/src/pages/Nango.tsx');
    const mod = read('server/modules/nango.ts');

    expect(src).toContain('data-tour="apps-nango-status"');
    expect(src).toContain('<Badge tone="green">set up</Badge>');
    expect(src).toContain('<Badge>not set up</Badge>');
    expect(src).toContain('Enter Nango once under Agency → Integrations → Set-up.');
    expect(src).toContain('Connected via Nango');
    expect(src).toContain('Integrations in Nango');
    expect(src).toContain('Permissions for AI & MCP');
    expect(src).toContain('Save grants');
    expect(src).toContain('Recent calls');
    expect(src).toContain('Sign-in in progress:');
    expect(src).toContain('Connect failed');
    expect(src).not.toMatch(/eingerichtet|nicht eingerichtet|Connect fehlgeschlagen|Anmeldung läuft|Connected über Nango|Integrationen in Nango|Freigaben speichern|Letzte Aufrufe|Trag Nango einmal/);

    expect(mod).toContain("Nango is not set up yet – Agency → Integrations → Set-up → Nango.");
    expect(mod).toContain('Sign-in expired or invalid – please reconnect.');
    expect(mod).toContain("title: 'API call via Nango'");
    expect(mod).not.toMatch(/Nango ist noch nicht eingerichtet|Anmeldung abgelaufen oder ungültig|API-Aufruf über Nango/);
  });
});

describe('localisation regression routes (owner-approved Apps hub)', () => {
  /** OWNER APPROVED /app/apps (+ events, ai tabs); books; mcp */
  it('Apps hub tabs and catalogue chrome stay UK English', () => {
    const hub = read('web/src/pages/Composio.tsx');
    const cat = read('web/src/pages/Integrations.tsx');

    expect(hub).toContain("['catalog', 'Catalogue']");
    expect(hub).toContain("['composio', 'Composio apps']");
    expect(hub).toContain("['events', 'App events']");
    expect(hub).toContain("['ai', 'AI & MCP']");
    expect(hub).toContain("['direct', 'Direct connections']");
    expect(hub).toContain("['books', 'Accounting']");
    expect(hub).toContain("['nango', 'Nango']");
    expect(hub).toContain("['mcp', 'MCP servers']");
    expect(hub).toContain('data-tour="apps-events"');
    expect(hub).toContain('+ App event');
    expect(hub).toContain('Subscribe to app event');
    expect(hub).toContain('data-tour="apps-ai-allow"');
    expect(hub).toContain('Permissions for AI & MCP');
    expect(hub).toContain('Grants saved');
    expect(hub).toContain('MCP: Claude & Codex across all apps');
    expect(hub).not.toMatch(/\['catalog', 'Katalog'\]|\['events', 'App-Ereignisse'\]|\['ai', 'KI & MCP'\]|\+ App-Ereignis|Freigaben gespeichert|Berechtigungen für KI/);

    expect(cat).toContain("ok: ['Set up', 'green']");
    expect(cat).toContain('Go to setup');
    expect(cat).toContain('Credentials');
    expect(cat).not.toMatch(/Integrations-Katalog|Agentur → Integrationen → Katalog|Zur Einrichtung|Zugangsdaten/);
  });

  it('Accounting sync (books) chrome stays UK English', () => {
    const src = read('web/src/pages/BooksSync.tsx');
    const mod = read('server/modules/books-sync.ts');

    expect(src).toContain('data-tour="books-sync"');
    expect(src).toContain('not connected');
    expect(src).toContain('Test connection');
    expect(src).toContain('Reconcile payments');
    expect(src).toContain('Transfer older invoices');
    expect(src).toContain('Transfers');
    expect(src).toContain('API docs');
    expect(src).toContain('Connect ${def.name}');
    expect(src).toContain('Save & test');
    expect(src).toContain('Connection OK');
    expect(src).not.toMatch(/nicht verbunden|Verbindung testen|Zahlungen abgleichen|Ältere Rechnungen|Übertragungen|API-Doku|verbinden<|>Speichern & testen|Abbrechen|Protokoll/);

    expect(mod).toContain('Please choose Lexware Office or sevDesk');
    expect(mod).toContain('API key missing');
    expect(mod).not.toMatch(/Bitte Lexware Office oder sevDesk wählen|API-Schlüssel fehlt|Verbindung getrennt/);
  });

  it('Apps MCP servers chrome stays UK English', () => {
    const src = read('web/src/pages/McpServers.tsx');
    expect(src).toContain('+ Custom server');
    expect(src).toContain('<h2>Templates</h2>');
    expect(src).toContain('Guide ↗');
    expect(src).toContain('Save grants');
    expect(src).toContain('Recent calls');
    expect(src).not.toMatch(/\+ Eigener Server|<h2>Vorlagen<\/h2>|Anleitung ↗|Freigaben speichern|Letzte Aufrufe/);
  });
});

describe('localisation regression routes (owner-approved Attribution)', () => {
  /** OWNER APPROVED /app/attribution (+ report, ads, settings tabs) */
  it('Attribution report / ads / settings chrome stays UK English', () => {
    const attr = read('web/src/pages/Attribution.tsx');
    const ads = read('web/src/pages/Ads.tsx');
    const gconv = read('web/src/pages/AdsConversions.tsx');
    const mod = read('server/modules/attribution.ts');
    const adsMod = read('server/modules/ads.ts');
    const adsConv = read('server/modules/ads-conversions.ts');
    const gconvSvc = read('server/services/ads-gconv.ts');
    const tour = read('web/src/tour/content/marketing.ts');

    expect(attr).toContain('PageHead title="Attribution"');
    expect(attr).toContain("['report', 'Report']");
    expect(attr).toContain("['ads', 'Ads: CPL & ROAS']");
    expect(attr).toContain("['settings', 'Tracking & ad accounts']");
    expect(attr).toContain('<h2>Tracking</h2>');
    expect(attr).toContain('Capture origin');
    expect(attr).toContain('Cookie lifetime (days)');
    expect(attr).toContain('Other websites (WordPress & Co.)');
    expect(attr).toContain('New leads');
    expect(attr).toContain('Won deals');
    expect(attr).toContain('Paying customers');
    expect(attr).toMatch(/>\s*Save\s*</);
    expect(attr).not.toMatch(/Zuordnung|Werbekonten|Herkunft erfassen|Cookie-Laufzeit|Andere Websites|Neue Leads|Gewonnene Deals|Zahlende Kunden|>Speichern</);

    expect(ads).toContain('>7 days<');
    expect(ads).toContain('>30 days<');
    expect(ads).toContain('>Year<');
    expect(ads).toContain('Spend per day');
    expect(ads).toContain('Connect ad account');
    expect(ads).toContain('Test connection');
    expect(ads).toContain('Fetch 30 days');
    expect(ads).toContain('Sent conversions');
    expect(ads).toContain('Leads (platform)');
    expect(ads).not.toMatch(/>7 Tage<|>30 Tage<|>Jahr<|>Verbindung testen|>30 Tage abrufen|>Trennen<|>Gesendete Conversions|Leads \(Plattform\)/);

    expect(gconv).toContain('Google Ads: Offline conversions');
    expect(gconv).toContain('Dry run (validate_only)');
    expect(gconv).toContain('Upload now');
    expect(gconv).toContain('Upload conversions automatically');
    expect(gconv).not.toMatch(/Offline-Conversions|Prüflauf|Jetzt hochladen|Conversions automatisch hochladen/);

    expect(mod).toContain("title: 'Attribution: leads & revenue by source'");
    expect(mod).toContain("'Won deals', 'Deal value (EUR)', 'Customers', 'Revenue (EUR)'");
    expect(mod).toContain("banner_text: 'We remember with our own cookie");
    expect(mod).not.toMatch(/Gewonnene Deals|Deal-Wert \(EUR\)|Umsatz \(EUR\)|Banner-Text|Zuordnung: Leads/);

    expect(adsMod).toContain('Conversions API needs the Pixel/Dataset ID');
    expect(adsMod).toContain('No ad account connected yet');
    expect(adsMod).not.toMatch(/Für die Conversions API fehlt|Noch kein Werbekonto verbunden/);

    expect(adsConv).toContain('Google Ads is not connected (Ads → Connections)');
    expect(adsConv).toContain('No consent (marketing) – not uploaded');
    expect(adsConv).not.toMatch(/Google Ads ist nicht verbunden|Keine Einwilligung \(Marketing\)/);

    expect(gconvSvc).toContain("deal_won: 'Deal won'");
    expect(gconvSvc).toContain("form_submitted: 'Form submitted'");
    expect(gconvSvc).toContain("booking: 'Appointment booked'");
    expect(gconvSvc).toContain("invoice_paid: 'Invoice paid'");
    expect(gconvSvc).not.toMatch(/Deal gewonnen|Formular abgeschickt|Termin gebucht|Rechnung bezahlt/);

    expect(tour).toContain("title: 'Attribution & advertising'");
    expect(tour).toContain("Click **Ads: CPL & ROAS**.");
    expect(tour).toContain("Click **Tracking & ad accounts**.");
    expect(tour).not.toMatch(/Attribution & Werbung|Klicke auf \*\*Werbung|Tracking & Werbekonten/);
  });
});

describe('localisation regression routes (owner-approved Boards)', () => {
  /** OWNER APPROVED /app/boards (+ Templates tab /app/boards/vorlagen) */
  it('Boards list and Templates gallery chrome stays UK English', () => {
    const list = read('web/src/boards/BoardList.tsx');
    const tpl = read('web/src/boards/Templates.tsx');
    const save = read('web/src/boards/TemplateSave.tsx');
    const nav = read('web/src/boards/Nav.tsx');
    const shelf = read('web/src/boards/Shelf.tsx');
    const tour = read('web/src/tour/content/boards.ts');
    const mod = read('server/modules/boards-templates.ts');
    const svc = read('server/services/boards-templates.ts');

    expect(list).toContain("['boards', 'My boards']");
    expect(list).toContain("['vorlagen', 'Templates']");
    expect(list).toContain('New board');
    expect(list).toContain('Your first board');
    expect(list).not.toMatch(/Meine Boards|Vorlagen|>Neues Board</);

    expect(tpl).toContain('Search templates');
    expect(tpl).toContain('Import template');
    expect(tpl).toContain('Starters');
    expect(tpl).toContain('My templates');
    expect(tpl).toContain('Create board from this');
    expect(tpl).toContain('Remove from Marketplace');
    expect(tpl).toContain('I have read this and want to install the template.');
    expect(tpl).not.toMatch(/Vorlage importieren|Meine Vorlagen|Zum Starten|Board daraus anlegen|Aus dem Marktplatz nehmen|Löschen|Exportieren|Wer sieht es\?|Nur ich|Das Team|Keine Vorlage passt/);

    expect(save).toContain('Save as template');
    expect(save).toContain('Publish in Marketplace');
    expect(save).toContain('<h4 className="bd-h4">Review</h4>');
    expect(save).toContain("['projekte', 'Projects']");
    expect(save).not.toMatch(/Als Vorlage speichern|Im Marktplatz veröffentlichen|<h4 className="bd-h4">Prüfung<\/h4>|Projekte|Abbrechen|Wer darf sie benutzen/);

    expect(nav).toContain('Templates');
    expect(nav).not.toMatch(/>\s*Vorlagen\s*</);

    expect(shelf).toContain('Board templates');
    expect(shelf).toContain('View all');
    expect(shelf).not.toMatch(/Board-Vorlagen|Alle ansehen|installiert/);

    expect(tour).toContain("title: 'Living Boards: your workspace, the way you want it'");
    expect(tour).toContain("title: 'Templates'");
    expect(tour).not.toMatch(/dein Arbeitsplatz, wie du ihn willst|Vorlagen and – wenn jemand/);

    expect(mod).toContain("Template not found");
    expect(mod).toContain('Only admins can publish in');
    expect(mod).not.toMatch(/Vorlage nicht gefunden|Nur Admins veröffentlichen/);

    expect(svc).toContain("The board has no widgets.");
    expect(svc).toContain("Reads data from");
    expect(svc).not.toMatch(/Das Board hat keine Widgets|Liest Daten aus|Hat Schnellaktions-Knöpfe/);
  });
});


describe('localisation regression routes (owner-approved Profit calculator)', () => {
  /** OWNER APPROVED /app/calc — Inputs/Results, presets, matrix, draft migration. */
  it('Profit calculator chrome, presets, and matrix hints stay UK English', () => {
    const page = read('web/src/pages/Calc.tsx');
    const inputs = read('web/src/pages/CalcInputs.tsx');
    const results = read('web/src/pages/CalcResults.tsx');
    const presets = read('server/services/calc-presets.ts');
    const engine = read('server/services/calc-engine.ts');
    const appearance = read('server/services/appearance-model.ts');
    const widgets = read('server/services/boards-widgets-core.ts');
    const tour = read('web/src/tour/content/calc.ts');

    expect(page).toContain('title="Profit calculator"');
    expect(page).toContain("Auftrag: 'Job'");
    expect(page).toContain("'durchschnittlicher Auftragswert (brutto)': 'average job value (gross)'");
    expect(page).toContain("Überweisung: 'Bank transfer'");
    expect(page).toContain('function migrateCalcDraft');
    expect(page).not.toMatch(/title="Gewinnrechner"|Durchschnittlicher Auftragswert/);

    expect(inputs).not.toMatch(/Auftrag|einmalig|Überweisung|Kartenzahlung|Einheit/);
    expect(results).toContain(".replace(/\\beinmalig\\b/gi, 'one-off')");
    expect(results).toContain(".replace(/\\/Einheit\\b/g, '/unit')");

    expect(presets).toContain("name: 'Job'");
    expect(presets).toContain("note: 'average job value (gross)'");
    expect(presets).toContain("label: 'Bank transfer'");
    expect(presets).toContain("label: 'Card payment'");
    expect(presets).not.toMatch(/name: 'Auftrag'|Auftragswert \(brutto\)|Überweisung|Kartenzahlung|einmalig/);

    expect(engine).toContain('one-off');
    expect(engine).toContain('/unit');
    expect(engine).not.toMatch(/einmalig|\/Einheit/);

    expect(appearance).toContain("['calc', 'Profit calculator']");
    expect(appearance).not.toMatch(/\['calc', 'Gewinnrechner'\]/);

    expect(widgets).toContain("label: 'Profit calculator'");
    expect(widgets).not.toMatch(/Gewinnrechner/);

    expect(tour).toContain("title: 'Profit calculator'");
    expect(tour).not.toMatch(/Gewinnrechner/);
  });
});


describe('localisation regression routes (owner-approved Calendar)', () => {
  /** OWNER APPROVED /app/calendars — list, routing forms, team editor chrome. */
  it('Calendar routing forms and team editor chrome stay UK English', () => {
    const page = read('web/src/pages/Calendars.tsx');
    const team = read('web/src/pages/TeamCalendarEditor.tsx');
    const mod = read('server/modules/teamcal.ts');
    const tour = read('web/src/tour/content/teamtools.ts');
    const slugSql = read('scripts/localisation/englishise-calendar-slugs-demo.sql');

    expect(page).toContain("t('Routing forms')");
    expect(page).toContain("t('Calendars ({n})'");
    expect(page).not.toMatch(/Routing-Formulare|Kalender \(/);

    expect(team).toContain('+ Routing form');
    expect(team).toContain('No routing form yet.');
    expect(team).toContain('How can we help?');
    expect(team).toContain("['single', 'Single'");
    expect(team).toContain('Team settings saved');
    expect(team).not.toMatch(/Routing-Formular|Wobei können wir helfen|Noch kein Routing|Einzeln|Team-Einstellungen gespeichert/);

    expect(mod).toContain("'How can we help?'");
    expect(mod).toContain('calendar not found');
    expect(mod).not.toMatch(/Wobei können wir helfen|Kalender nicht gefunden|Mindestens eine Antwortmöglichkeit/);

    expect(tour).toContain("title: 'Team calendars: round robin, questions, payment, video'");
    expect(tour).not.toMatch(/Team-Kalender: Round Robin|Routing-Formulare nutzen/);

    expect(slugSql).toContain("slug = 'on-site-appointment'");
    expect(slugSql).toContain("slug = 'free-intro-call'");
  });
});

describe('localisation regression routes (owner-approved Calls)', () => {
  /** OWNER APPROVED /app/calls — call list, dialler, conversations/intel, guidelines/scripts, phone menu/IVR, numbers (+ settings). */
  it('Calls module chrome stays UK English', () => {
    const shell = read('web/src/pages/Calls.tsx');
    const dialer = read('web/src/pages/CallsDialer.tsx');
    const intel = read('web/src/pages/CallsIntel.tsx');
    const scripts = read('web/src/pages/CallScripts.tsx');
    const flows = read('web/src/pages/CallsFlows.tsx');
    const routing = read('web/src/pages/CallsRouting.tsx');
    const numbers = read('web/src/pages/CallsNumbers.tsx');
    const scorecards = read('web/src/pages/CallsScorecards.tsx');
    const tour = read('web/src/tour/content/calls.ts');
    const routeLabels = read('server/modules/telephony-numbers.ts');
    const nodeLabels = read('server/services/ivr.ts');

    expect(shell).toContain("['log', 'Call list', false]");
    expect(shell).toContain("['dialer', 'Power dialler'");
    expect(shell).toContain("['intel', 'Conversations'");
    expect(shell).toContain("['scripts', 'Guidelines'");
    expect(shell).toContain("['ivr', 'Phone menu'");
    expect(shell).toContain("['numbers', 'Numbers'");
    expect(shell).toContain('Load numbers from Twilio');
    expect(shell).toContain('Greeting & voicemail');
    expect(shell).toContain('Test call to my phone');
    expect(shell).not.toMatch(/Anrufliste|Gespräche'|Leitfäden|Telefonmenü'|Nummern von Twilio|Ansage & Voicemail|Testanruf an mein Handy/);

    expect(dialer).toContain('Call lists');
    expect(dialer).toContain('No call list yet');
    expect(dialer).not.toMatch(/Anruf-Listen|Noch keine Anruf-Liste/);

    expect(intel).toContain('Analysed (30 days)');
    expect(intel).toContain('Team talk share');
    expect(intel).toContain('Any sentiment');
    expect(intel).toContain('Nothing analysed yet');
    expect(intel).not.toMatch(/Ausgewertet \(30|Redeanteil Mitarbeiter|Jede Stimmung/);

    expect(scripts).toContain("t('applies everywhere')");
    expect(scripts).toContain("t('Script')");
    expect(scripts).not.toMatch(/gilt überall|Leitfaden erscheinen|Noch kein Leitfaden/);

    expect(flows).toContain('Phone menus');
    expect(flows).toContain('Groups & queues');
    expect(flows).toContain('No phone menu yet');
    expect(flows).not.toMatch(/Noch kein Telefonmenü|Neues Menü|Gruppen & Warteschlangen/);

    expect(routing).toContain('Ring groups and queues');
    expect(routing).toContain('Public holidays count as closed');
    expect(routing).not.toMatch(/Gesetzliche Feiertage gelten|Neuer Zeitplan/);

    expect(numbers).toContain('Phone numbers');
    expect(numbers).toContain('Buy number');
    expect(numbers).toContain('Calls by source');
    expect(numbers).not.toMatch(/Rufnummern|Nummer kaufen|Anrufe nach Quelle/);

    expect(scorecards).toContain('AI pre-score');
    expect(scorecards).toContain('Overall comment');
    expect(scorecards).not.toMatch(/KI bewertet vor|Gesamtkommentar/);

    expect(tour).toContain("title: 'Phone menu, schedules and queues'");
    expect(tour).toContain("title: 'Buy numbers, assign them and calls by source'");
    expect(tour).toContain("title: 'Analyse conversations: summary, tasks, scorecards'");
    expect(tour).not.toMatch(/Telefonmenü, Zeitpläne and Warteschlangen|Nummern kaufen, zuordnen and Anrufe/);

    expect(routeLabels).toContain("ivr: 'Phone menu (IVR)'");
    expect(routeLabels).toContain("group: 'Ring group or queue'");
    expect(routeLabels).not.toMatch(/Telefonmenü \(IVR\)|Ruf-Gruppe oder Warteschlange/);

    expect(nodeLabels).toContain("menu: 'Menu (key selection)'");
    expect(nodeLabels).toContain("label: 'Main menu'");
    expect(nodeLabels).not.toMatch(/Menü \(Tastenauswahl\)|label: 'Hauptmenü'/);
  });
});

describe('localisation regression routes (owner-approved Comment to DM)', () => {
  /** OWNER APPROVED /app/comment-dm — rules, test, Meta connection, recent matches, rule dialog. */
  it('Comment to DM chrome, policy notes and status badges stay UK English', () => {
    const page = read('web/src/pages/CommentDm.tsx');
    const kit = read('web/src/pages/CreatorKit.tsx');
    const service = read('server/services/igcomments.ts');
    const mod = read('server/modules/igcomments.ts');
    const tour = read('web/src/tour/content/creator.ts');

    expect(page).toContain('Comment to DM');
    expect(page).toContain('Matches (7 days)');
    expect(page).toContain('Direct messages sent');
    expect(page).toContain('Throttled (limit)');
    expect(page).toContain('Facebook page');
    expect(page).toContain('Write a sample comment – nothing is sent.');
    expect(page).toContain('The direct message needs text, a link or buttons.');
    expect(page).not.toMatch(/Treffer \(7 Tage\)|Direktnachrichten gesendet|Gebremst \(Limit\)|Facebook-Seite|Schreib einen Beispielkommentar|Abbrechen|Speichern|Löschen|Einschalten|Direktnachricht|Stichwort/);

    expect(kit).toContain("failed: ['failed', 'red']");
    expect(kit).toContain("rate_limited: ['throttled', 'yellow']");
    expect(kit).not.toMatch(/gescheitert|gebremst|Zugang aktiv/);

    expect(service).toContain('One private reply per comment');
    expect(service).toContain("'Open Now'");
    expect(service).not.toMatch(/Eine private Antwort|Jetzt öffnen|Direktnachricht braucht|Story-Antworten gibt es nur/);

    expect(mod).toContain("label: 'Comment keyword matched (Instagram/Facebook)'");
    expect(mod).toContain('Page subscribed: comments (feed) and messages');
    expect(mod).not.toMatch(/Kommentar-Stichwort getroffen|Seite abonniert:|Regel nicht gefunden|Meta ist nicht eingerichtet/);

    expect(tour).toContain("title: 'Comment to DM on Instagram and Facebook'");
    expect(tour).not.toMatch(/Kommentar-zu-DM on Instagram|Stichwort in Kommentar/);
  });
});

describe('localisation regression routes (owner-approved Canvas)', () => {
  /** OWNER APPROVED /app/canvas — board list, editor chrome, AI draw, CRM/insert/share/help dialogs, XR 3D preview. */
  it('Canvas module chrome, CRM insert dialog and XR preview stay UK English', () => {
    const page = read('web/src/canvas/CanvasPage.tsx');
    const editor = read('web/src/canvas/Editor.tsx');
    const panels = read('web/src/canvas/panels.tsx');
    const crm = read('web/src/canvas/dialogs-crm.tsx');
    const insert = read('web/src/canvas/dialogs-insert.tsx');
    const share = read('web/src/canvas/dialogs-share.tsx');
    const help = read('web/src/canvas/dialogs-help.tsx');
    const ai = read('web/src/canvas/ai.tsx');
    const model = read('server/services/canvas-model.ts');
    const templates = read('server/services/canvas-templates.ts');
    const xrBtn = read('web/src/xr/XrButton.tsx');
    const xrViewer = read('web/src/xr/XrViewer.tsx');
    const spatial = read('web/src/xr/SpatialCard.tsx');
    const overlay = read('web/src/i18n/overlay-map.json');
    const overlaySup = read('web/src/i18n/overlay-supplement.json');
    const seed = read('server/services/demo-seed-more.ts');

    expect(page).toContain('Draw with AI');
    expect(page).not.toMatch(/Zeichnen lassen|Neues Board|CRM-Karte/);

    expect(editor).toContain('title="Minimap"');
    expect(editor).toContain('Draw with AI');
    expect(editor).not.toMatch(/Übersichtskarte|Zeichnen lassen|3D-Vorschau/);

    expect(panels).toContain("['clean', 'Clean']");
    expect(panels).toContain("['sketch', 'Hand-drawn']");
    expect(panels).not.toMatch(/Sauber|Handgezeichnet|Handskizze/);

    expect(crm).toContain('Insert live CRM card');
    expect(crm).toContain('Search ${CARD_LABELS[kind].toLowerCase()}…');
    expect(crm).toContain('Create new contact from the note title');
    expect(crm).toContain('Add ${n} deals');
    expect(crm).not.toMatch(/CRM-Karte einfügen|suchen …|Neuen Kontakt|Deals anlegen/);

    expect(insert).toContain('Hand-drawn');
    expect(share).not.toMatch(/Freigeben|Link kopieren|Öffentlich/);
    expect(help).toContain("['K', 'Draw with AI']");

    expect(ai).toContain('Draw with AI');
    expect(ai).not.toMatch(/Zeichnen lassen|Aufräumen/);

    expect(model).toContain("appointment: 'Appointment'");
    expect(model).toContain('CRM card: card {kind, id} is missing');
    expect(model).not.toMatch(/CRM-Karte:|Termin'|Kontakt'/);

    expect(templates).not.toMatch(/Vorlage|Einfügen|Löschen\?/);

    expect(xrBtn).toContain('3D preview');
    expect(xrBtn).not.toMatch(/3D-Vorschau|In XR öffnen(?!")/);
    expect(xrViewer).toContain('Allow microphone');
    expect(xrViewer).toContain('3D preview');
    expect(xrViewer).not.toMatch(/Mikrofon erlauben|Mikrofon ist erlaubt/);

    expect(spatial).toContain('Spatial mode');
    expect(spatial).toContain('Open workspace');
    expect(spatial).not.toMatch(/Raum-Modus|Arbeitsfläche öffnen|Dieses Gerät|möglich/);

    expect(overlay).toContain('"Übersichtskarte": "Minimap"');
    expect(overlay).not.toContain('"Übersichtskarte": "Genel Harita"');
    expect(overlaySup).toContain('"Übersichtskarte": "Minimap"');
    expect(overlaySup).not.toContain('"Übersichtskarte": "Genel Harita"');

    expect(seed).toContain("title: 'Book on-site appointment'");
    expect(seed).not.toMatch(/Vor-Ort-Book appointment|Vor-Ort-Appointment|Baustellenbesprechung/);
  });
});

describe('localisation regression routes (owner-approved Campaigns)', () => {
  /** OWNER APPROVED /app/campaigns — Campaigns, Segments, Template gallery, Templates, Deliverability, Trigger links. */
  it('Campaigns module chrome and gallery catalogs stay UK English', () => {
    const shell = read('web/src/pages/Campaigns.tsx');
    const gallery = read('web/src/pages/EmailGallery.tsx');
    const deliverability = read('web/src/pages/Deliverability.tsx');
    const tools = read('web/src/pages/DeliverabilityTools.tsx');
    const cats = read('server/services/mk-gallery.ts');
    const galleryA = read('server/services/mk-gallery-a.ts');
    const warmup = read('server/services/mk-warmup.ts');
    const reputation = read('server/services/mk-reputation.ts');
    const kit = read('server/services/mk-gallery-kit.ts');

    expect(shell).toContain("['gallery', 'Template gallery']");
    expect(shell).toContain("['deliverability', 'Deliverability']");
    expect(shell).toContain("['links', 'Trigger links']");
    expect(shell).not.toMatch(/Vorlagengalerie|Zustellbarkeit|Trigger-Links/);

    expect(gallery).toContain("t('{n} ready-made templates'");
    expect(gallery).toContain("t('Search, e.g. discount, webinar, reminder, Easter …')");
    expect(gallery).not.toMatch(/ready-made German templates|Rabatt, Webinar, Mahnung/);

    expect(deliverability).toContain("t('Reputation')");
    expect(tools).toContain("t('Also tag the contacts with “inactive”')");
    expect(tools).not.toMatch(/inaktiv/);

    expect(cats).toContain("label: 'Offer & discount'");
    expect(cats).toContain("label: 'Holidays & season'");
    expect(cats).toContain("label: 'Trades & services'");
    expect(cats).not.toMatch(/Angebot & Rabatt|Feiertage & Saison|Handwerk & Dienstleistung|Willkommen'/);

    expect(galleryA).toContain("name: 'Classic newsletter'");
    expect(galleryA).toContain("name: 'Discount promotion'");
    expect(galleryA).not.toMatch(/Klassischer Newsletter|Rabattaktion|Willkommensgeschenk/);

    expect(warmup).toContain("label: 'Gentle (about 6 weeks)'");
    expect(warmup).toContain("label: 'Standard (about 4 weeks)'");
    expect(warmup).toContain("label: 'Brisk (about 2.5 weeks)'");
    expect(warmup).not.toMatch(/Behutsam|Zügig|Mails am Tag/);

    expect(reputation).toContain("few: 'too little data'");
    expect(reputation).toContain("label: 'Spam complaints'");
    expect(reputation).not.toMatch(/zu wenig Daten|Spam-Beschwerden|in Ordnung/);

    expect(kit).toContain('Your code');
    expect(kit).not.toMatch(/Dein Code/);
  });
});

describe('localisation regression routes (owner-approved Community)', () => {
  /** OWNER APPROVED /app/community — groups list, group tabs, join/growth/engage/import/messages/stats. */
  it('Community chrome, group tabs and join/growth/engage strings stay UK English', () => {
    const page = read('web/src/pages/Community.tsx');
    const join = read('web/src/pages/CommunityJoin.tsx');
    const growth = read('web/src/pages/CommunityGrowth.tsx');
    const engage = read('web/src/pages/CommunityEngage.tsx');
    const messages = read('web/src/pages/CommunityMessages.tsx');
    const stats = read('web/src/pages/CommunityStats.tsx');
    const parts = read('web/src/pages/CommunityParts.tsx');
    const imp = read('web/src/pages/CommunityImport.tsx');
    const mod = read('server/modules/community.ts');
    const tour = read('web/src/tour/content/sites.ts');

    expect(page).toContain('title="Community"');
    expect(page).toContain("['groups', 'Groups']");
    expect(page).toContain("['events', 'Events']");
    expect(page).toContain('Upcoming');
    expect(page).toContain('Past');
    expect(page).toContain('+ New group');
    expect(page).toContain('General, Introductions and Announcements');
    expect(page).not.toMatch(/Kommend|Vergangen|Neue Gruppe|Allgemein|Vorstellungsrunde|Ankündigungen|Mitgliederbereich|Beiträge|Speichern|Löschen/);

    expect(join).toContain('Join via the Community page');
    expect(join).toContain("['requests', `Requests");
    expect(join).toContain('Discount codes');
    expect(join).not.toMatch(/Anfragen|Rabattcodes|Freigeben|Ablehnen|Jetzt umstellen|Noch keine/);

    expect(growth).toContain('Partner programme');
    expect(growth).toContain('Placeholders:');
    expect(growth).toContain('Welcome message');
    expect(growth).not.toMatch(/Partner-Programm|Platzhalter|Willkommensnachricht|Glocke|Absender/);

    expect(engage).toContain('Perks & unlocks');
    expect(engage).toContain('Live calls');
    expect(engage).toContain('Award points manually');
    expect(engage).not.toMatch(/Vorteile & Freischaltungen|Live-Calls|Punkte von Hand|Rangliste jeden Monat|Aufzeichnung/);

    expect(messages).toContain('Conversations with the team');
    expect(messages).toContain('Assign role');
    expect(messages).toContain('Live calls run over Jitsi');
    expect(messages).not.toMatch(/Neue Nachricht|Rolle vergeben|Online jetzt|Installieren|embeinken|Live-Calls laufen|mapndienste|shortcunstalliert/);

    expect(stats).toContain('Trial → paid');
    expect(stats).toContain('Active today');
    expect(stats).not.toMatch(/Testphase → Abo|Aktiv heute|Zeitraum:|gegangen|umgewandelt/);

    expect(parts).toContain("awaiting_payment: 'Awaiting payment'");
    expect(parts).toContain("trialing: 'Trial'");
    expect(parts).not.toMatch(/Wartet auf Zahlung|Testphase|mindestens 2 Zeichen/);

    expect(imp).toContain('Import and export');
    expect(imp).toContain('Go to import');
    expect(imp).not.toMatch(/Importieren \/ Exportieren|Zum Import|CSV thereren|Beiträge importieren/);

    expect(mod).toContain("['General', '💬', 0]");
    expect(mod).toContain("['Introductions', '👋', 0]");
    expect(mod).toContain("['Announcements', '📣', 1]");
    expect(mod).not.toMatch(/\['Allgemein'|\['Vorstellungsrunde'|\['Ankündigungen'/);

    expect(tour).toContain('Starts with the channels General, Introductions and Announcements');
    expect(tour).not.toMatch(/Allgemein, Vorstellungsrunde|Ankündigungen/);
  });
});

describe('localisation regression routes (owner-approved Companies)', () => {
  /** OWNER APPROVED /app/companies — list, detail, settings, merge, CSV import, companies tour. */
  it('Companies list, detail chrome, catalog and tour stay UK English', () => {
    const page = read('web/src/pages/Companies.tsx');
    const catalog = read('web/src/i18n/en/companies.ts');
    const tour = read('web/src/tour/content/data.ts');
    const mod = read('server/modules/companies.ts');

    expect(page).toContain("t('Companies')");
    expect(page).toContain("t('Filters')");
    expect(page).toContain("t('New company')");
    expect(page).toContain("t('Merge companies')");
    expect(page).toContain("t('Company settings')");
    expect(page).toContain("Kontakt: 'Contact'");
    expect(page).toContain("t(SOURCE_LABEL[co.source] ?? co.source)");
    expect(page).not.toMatch(/Neue Firma|Firmen-Einstellungen|Zusammenführen|Firma löschen|Erste Firma anlegen|Branche|Zuständig|Speichern|Löschen/);

    expect(catalog).toContain("Companies: 'Companies'");
    expect(catalog).toContain("Filters: 'Filters'");
    expect(catalog).toContain("'Merge companies': 'Merge companies'");
    expect(catalog).not.toMatch(/Firmen: 'Firmen'|Filter: 'Filter'|Zusammenführen: 'Zusammenführen'/);

    expect(tour).toContain("id: 'companies'");
    expect(tour).toContain('Company list with views, automatic matching by email domain');
    expect(tour).toContain('Merge duplicate companies');
    expect(tour).not.toMatch(/Firmenliste with Ansichten|Doppelte Firmen|primäre Firma|Zusammenführen/);

    expect(mod).toContain("source: 'Contact'");
    expect(mod).toContain("source: 'Email domain'");
    expect(mod).toContain('Company created (');
    expect(mod).not.toMatch(/source: 'Kontakt'|source: 'E-Mail-Domain'|Firma angelegt|Firma nicht gefunden/);
  });
});

describe('localisation regression routes (owner-approved Contacts)', () => {
  /** OWNER APPROVED /app/contacts — list, detail tabs, CSV import consent, associations, tour. */
  it('Contacts list, import consent, consent tab and tour stay UK English', () => {
    const page = read('web/src/pages/Contacts.tsx');
    const kit = read('web/src/pages/ConsentKit.tsx');
    const consent = read('web/src/pages/ConsentContact.tsx');
    const catalog = read('web/src/i18n/en/contacts.ts');
    const tour = read('web/src/tour/content/crm.ts');
    const model = read('server/services/consent-model.ts');

    expect(page).toContain("t('Contacts')");
    expect(page).toContain("t('Import contacts (CSV)')");
    expect(page).toContain("t('Tag')");
    expect(page).toContain("t('Add')");
    expect(page).toContain("one: '{n} contact'");
    expect(page).not.toMatch(/t\('Day'\)|t\('Home'\)|\{n\} Kontakt|Neuer Kontakt|Kontakte importieren|Einwilligung der Kontakte/);

    expect(kit).toContain('Contact consent');
    expect(kit).toContain('What do you know about their consent?');
    expect(kit).toContain('Existing list – no proof (status “unknown”, source note only)');
    expect(kit).toContain('Source of the list');
    expect(kit).not.toMatch(/Einwilligung der Kontakte|Was weißt du|Altbestand – kein Nachweis|Herkunft der Liste/);

    expect(consent).toContain('Record consent');
    expect(consent).toContain('Record withdrawal');
    expect(consent).toContain('History & proof');
    expect(consent).toContain('confirmed consents only');
    expect(consent).not.toMatch(/Einwilligung erfassen|Widerruf erfassen|Verlauf & Nachweis|nur bestätigte Einwilligungen/);

    expect(catalog).toContain("Contacts: 'Contacts'");
    expect(catalog).toContain("'Import contacts (CSV)': 'Import contacts (CSV)'");

    expect(tour).toContain("id: 'contacts'");
    expect(tour).toContain('Manage contacts');
    expect(tour).toContain('Import CSV files (including GoHighLevel exports)');
    expect(tour).not.toMatch(/Kontakte verwalten|Das Herz des CRMs|Kontakte import/);

    expect(model).toContain("granted: 'Consent given'");
    expect(model).toContain("legacy: 'Existing list (no proof)'");
    expect(model).toContain("reason: 'Do not disturb (DND) on'");
    expect(model).not.toMatch(/Einwilligung erteilt|Altbestand \(ohne Nachweis\)|Nicht stören \(DND\) aktiv/);
  });
});

describe('localisation regression routes (owner-approved Contracts)', () => {
  /** OWNER APPROVED /app/contracts — list, templates, editor, send modal, signing pages, tour. */
  it('Contracts list, editor, seed template and tour stay UK English', () => {
    const page = read('web/src/pages/Contracts.tsx');
    const tour = read('web/src/tour/content/revenue.ts');
    const seed = read('server/services/demo-seed.ts');
    const mod = read('server/modules/contracts.ts');

    expect(page).toContain('title="Contracts"');
    expect(page).toContain("['contract', 'Contracts']");
    expect(page).toContain("['template', 'Templates']");
    expect(page).toContain('<th>Title</th>');
    expect(page).toContain('<th>Customer</th>');
    expect(page).toContain('Signer (contact)');
    expect(page).toContain('Link to sign');
    expect(page).toContain('Please sign: {{contract.title}}');
    expect(page).toMatch(/>\s*Create\s*</);
    expect(page).toMatch(/>\s*Send\s*</);
    expect(page).toMatch(/>\s*View\s*</);
    expect(page).not.toMatch(/<th>Titel<\/th>|<th>Kunde<\/th>|Unterzeichner \(Kontakt\)|Link zum Unterschreiben|Bitte unterschreiben|Anlegen|Senden|Ansehen|Nachricht \(/);

    expect(tour).toContain("id: 'contracts'");
    expect(tour).toContain('Sign contracts online');
    expect(tour).toContain('Contract templates with placeholders');
    expect(tour).not.toMatch(/Verträge online unterschreiben|Vertragsvorlagen mit Platzhaltern|Neuer Vertrag/);

    expect(seed).toContain("title: 'Service agreement'");
    expect(seed).toContain('Between {{location.name}} and {{contact.first_name}}');
    expect(seed).toContain('As described in the proposal.');
    expect(seed).not.toMatch(/Dienstleistungsvertrag|Zwischen \{\{location\.name\}\}|Wie im Angebot beschrieben/);

    expect(mod).toContain("['Sent', when(c.sent_at)]");
    expect(mod).toContain('Please sign.');
    expect(mod).toContain('I have read the contract and agree');
    expect(mod).not.toMatch(/\['Gesendet'|Bitte unterschreiben\.|Ich habe den Vertrag gelesen|Verbindlich unterschreiben/);
  });
});

describe('localisation regression routes (owner-approved Conversations)', () => {
  /** OWNER APPROVED /app/conversations — list, views, Team & rules (incl. Availability), status/timeline, mailbox bar, Meta composer. */
  it('Conversations list, Team inbox settings, status labels and tours stay UK English', () => {
    const settings = read('web/src/pages/TeamInboxSettings.tsx');
    const kit = read('web/src/pages/TeamInboxKit.tsx');
    const mail = read('web/src/pages/Mailboxes.tsx');
    const model = read('server/services/teaminbox-model.ts');
    const store = read('server/services/teaminbox-store.ts');
    const tour = read('web/src/tour/content/crm.ts');
    const teamTour = read('web/src/tour/content/teamtools.ts');

    expect(settings).toContain('title="Team inbox"');
    expect(settings).toContain("['people', 'Availability']");
    expect(settings).toContain('Working hours');
    expect(settings).toContain('Save working hours');
    expect(settings).toContain("'Available'");
    expect(settings).toContain('(me)');
    expect(settings).toMatch(/>\s*Today\s*</);
    expect(settings).toMatch(/>\s*Tomorrow\s*</);
    expect(settings).toMatch(/>\s*Log\s*</);
    expect(settings).not.toMatch(/Arbeitszeiten|Erreichbar|Abwesend bis|\(ich\)|>Heute<|>Morgen<|>Eintragen<|>Entfernen|feste Arbeitszeiten/);

    expect(kit).toContain("open: 'Open'");
    expect(kit).toContain("waiting: 'Waiting'");
    expect(kit).toContain("closed: 'Done'");
    expect(kit).toContain("high: 'High'");
    expect(kit).not.toMatch(/open: 'Offen'|waiting: 'Wartet'|closed: 'Erledigt'|high: 'Up'|Notiz gespeichert – \{n\} Person benachrichtigt/);

    expect(mail).toContain("inbox: 'Inbox'");
    expect(mail).not.toMatch(/inbox: 'Posteingang'/);

    expect(model).toContain("open: 'Open'");
    expect(model).toContain("waiting: 'Waiting for contact'");
    expect(model).toContain("closed: 'Done'");
    expect(model).toContain("mine: 'Assigned to me'");
    expect(model).not.toMatch(/open: 'Offen'|waiting: 'Wartet auf Kontakt'|closed: 'Erledigt'|mine: 'Mir zugewiesen'/);

    expect(store).toContain('Status: ${STATUS_LABEL[conv.inbox_status]} → ${STATUS_LABEL[status]}');
    expect(store).toContain('Snoozed until');
    expect(store).toContain('Priority:');
    expect(store).not.toMatch(/Zurückgestellt bis|Priorität:|Zurückstellen aufgehoben/);

    expect(tour).toContain("id: 'conversations'");
    expect(tour).toContain('One inbox for everything');
    expect(tour).toContain('Filter conversations (new, starred, drafts, channel)');
    expect(teamTour).toContain("id: 'team-inbox'");
    expect(teamTour).toContain('Team inbox: assign, snooze, note');
    expect(tour).not.toMatch(/Team & Regeln|Team-Posteingang|Ein Posteingang für alles/);
    expect(teamTour).not.toMatch(/Team-Posteingang: zuweisen|Zurückstellen|interne Notiz/);
  });
});

describe('localisation regression routes (owner-approved Courses)', () => {
  /** OWNER APPROVED /app/courses (+ detail tabs, learning paths, members’ area, portal). */
  it('Courses list, editor chrome, portal and AI/server defaults stay UK English', () => {
    const courses = read('web/src/pages/Courses.tsx');
    const tabs = read('web/src/pages/CourseTabs.tsx');
    const portal = read('server/modules/portal.ts');
    const mod = read('server/modules/courses.ts');
    const svc = read('server/services/courses.ts');
    const ai = read('server/modules/course-ai.ts');
    const seed = read('server/services/demo-seed-content.ts');
    const pathSeed = read('server/services/demo-seed-depth.ts');

    expect(courses).toContain("tag: 'tag'");
    expect(courses).toContain("t('Draft')");
    expect(courses).not.toMatch(/\(Entwurf\)|tag: 'Day'|tag: 'Tag'/);

    expect(tabs).toContain("one: '{n} published review'");
    expect(tabs).not.toMatch(/veröffentlichte Bewertung/);

    expect(portal).toContain('Sign in with your email address');
    expect(portal).toContain('Email address');
    expect(portal).toContain('you@example.com');
    expect(portal).toContain('members’ area');
    expect(portal).not.toMatch(/Melde dich mit deiner E-Mail|E-Mail-Adresse|du@beispiel\.de|Mitgliederbereich|Jetzt anmelden|E-Mail unterwegs|Schau in dein Postfach/);

    expect(mod).toContain("'Module 1'");
    expect(mod).toContain('members’ area');
    expect(mod).toContain('Course not found');
    expect(mod).toContain('Grant course access');
    expect(mod).not.toMatch(/Kurs nicht gefunden|'Modul 1'|Begrüßung|Mitgliederbereich nicht|Diese Adresse ist schon vergeben/);

    expect(svc).toContain('Your access to “{{course.title}}”');
    expect(svc).toContain("manual: 'manual'");
    expect(svc).toContain("source: 'Courses'");
    expect(svc).not.toMatch(/manual: 'manuell'|source: 'Kurse'|Dein Zugang zu/);

    expect(ai).toContain('Language: English (UK)');
    expect(ai).toContain('Topic:');
    expect(ai).not.toMatch(/Sprache: Deutsch|`Thema:|Zielgruppe:/);

    expect(seed).toContain('Understanding photovoltaics');
    expect(seed).toContain('What converts the modules');
    expect(seed).not.toMatch(/Photovoltaik verstehen|Gleichstrom|Wechselstrom/);

    expect(pathSeed).toContain('complete programme');
    expect(pathSeed).toContain('All courses in a sensible order');
    expect(pathSeed).not.toMatch(/Komplettprogramm|sinnvollen Reihenfolge/);
  });
});

describe('localisation regression routes (owner-approved Dashboard)', () => {
  /** OWNER APPROVED /app/dashboard (welcome tour, chrome, History). */
  it('Dashboard welcome tour and reading-dashboard tour stay UK English', () => {
    const start = read('web/src/tour/content/start.ts');
    const crm = read('web/src/tour/content/crm.ts');
    const dash = read('web/src/pages/Dashboard.tsx');
    const onboarding = read('web/src/i18n/en/onboarding.ts');
    const overlay = read('web/src/i18n/overlay-map.json');

    expect(start).toContain("title: 'Finding your way around'");
    expect(start).toContain("I’ll show you in five minutes how {brand} is put together");
    expect(start).toContain("title: 'The Academy & the practice firm'");
    expect(start).not.toMatch(/So findest du dich zurecht|Ich zeige dir in fünf|aufgebaut is|Wednutes|brond|poffieren/);

    expect(crm).toContain("title: 'Reading the dashboard'");
    expect(crm).toContain('Everything at a glance');
    expect(crm).not.toMatch(/Dashboard lesen|Alles auf einen Blick|Kennzahlen, new Kontakte/);

    expect(dash).toContain("one: '{n} review'");
    expect(dash).toContain("one: '{n} open task'");
    expect(dash).not.toMatch(/\{n\} Bewertung|\{n\} offene Aufgabe/);

    expect(onboarding).toContain("'In 10 Minuten startklar – Academy starten': 'Ready in 10 minutes – start the Academy'");
    expect(overlay).toContain("I’ll show you in five minutes how {brand} is put together");
    expect(overlay).not.toMatch(/Me zeige dir in fünf Wednutes|pointing togebaut is/);
    expect(overlay).not.toMatch(/"History":\s*"The history"/);

    const undo = read('web/src/undo/Undo.tsx');
    expect(undo).toContain("t('History')");
    expect(undo).toContain("t('Changes stay in history for {days} days");
    expect(undo).not.toMatch(/Änderungen bleiben|Suchen: Aufgabe|Ältere zeigen|Zum Papierkorb|Seitdem geändert|Trotzdem wiederherstellen/);
  });
});

describe('localisation regression routes (Form fields English)', () => {
  /** Protect blank-form defaults, public renderer chrome, and template-use settings. */
  it('new forms and public form chrome stay UK English at source', () => {
    const forms = read('server/modules/forms.ts');
    const render = read('server/services/form-render.ts');
    const library = read('server/modules/form-library.ts');
    const nav = read('server/assets/forms/nav.js');
    const sites = read('server/services/site-templates.ts');
    expect(forms).toContain("label: 'First name'");
    expect(forms).toContain("label: 'Last name'");
    expect(forms).toContain("label: 'Email'");
    expect(forms).toContain("label: 'Phone'");
    expect(forms).toContain("label: 'Message'");
    expect(forms).toContain("label: 'I agree to the processing of my data in line with the privacy notice.'");
    expect(forms).toContain("submit_text: 'Submit'");
    expect(forms).toContain("thank_you: 'Thank you! We will get back to you shortly.'");
    expect(forms).not.toMatch(/label: 'Vorname'|label: 'Nachname'|label: 'E-Mail'|label: 'Telefon'|label: 'Nachricht'|submit_text: 'Absenden'|Ich stimme der Verarbeitung/);
    expect(render).toContain("s.submit_text || 'Submit'");
    expect(render).toContain("s.thank_you || 'Thank you! We will get back to you shortly.'");
    expect(render).toContain("multi ? (tf ? 'OK' : 'Next')");
    expect(render).not.toMatch(/Absenden|Danke! Wir melden uns|Los geht|Zurück|Weiter'|Fortschritt|Bitte JavaScript/);
    expect(library).toContain("submit_text: 'Submit'");
    expect(library).not.toContain("submit_text: 'Absenden'");
    expect(nav).toContain("CFG.submit||'Submit'");
    expect(nav).toContain("'Question ':'Page '");
    expect(nav).not.toMatch(/Absenden|Frage |Seite |'Weiter'/);
    expect(sites).toContain("field('f1', 'text', 'First name', 'first_name', true)");
    expect(sites).toContain("'I agree to the processing of my data in line with the privacy notice.'");
    expect(sites).not.toMatch(/'Vorname'|'Nachname'|Datenschutzerklärung|Jetzt kostenlos|Nachricht senden/);
  });
});

describe('localisation regression routes (Funnels & websites English)', () => {
  /** Owner-approved /app/funnels: templates, slugs, tabs, analytics sources, no Accessibility tab. */
  it('owner-approved Funnels & websites chrome stays UK English at source', () => {
    const funnels = read('server/modules/funnels.ts');
    const cats = read('server/services/site-templates.ts');
    const kit = read('server/services/site-templates-kit.ts');
    const sites = read('server/services/site-templates-sites.ts');
    const funnelTpls = read('server/services/site-templates-funnels.ts');
    const render = read('server/services/site-render.ts');
    const blocks = read('server/services/site-blocks.ts');
    const seo = read('server/services/site-seo.ts');
    const ai = read('server/services/site-ai.ts');
    const legal = read('server/modules/legal-pages.ts');
    const a11yMod = read('server/modules/site-a11y.ts');
    const a11yUi = read('web/src/pages/site/A11y.tsx');

    expect(funnels).toContain("heading: 'Your free guide to get started'");
    expect(funnels).toContain("name: 'Thank you'");
    expect(funnels).toContain("slug: 'thank-you'");
    expect(funnels).toContain("slug: 'imprint'");
    expect(funnels).toContain("slug: 'appointment'");
    expect(funnels).toContain("slug: 'privacy'");
    expect(funnels).toContain("name: 'Imprint'");
    expect(funnels).not.toMatch(/slug: 'danke'|slug: 'impressum'|slug: 'anmeldung'|slug: 'termin'|slug: 'datenschutz'|Dein gratis|Jetzt gratis/);

    expect(cats).toContain("'Services'");
    expect(cats).toContain("'Trades & local'");
    expect(cats).toContain("'Lead funnel'");
    expect(cats).not.toMatch(/Dienstleistung|Handwerk & Lokal|Persönlich'|Lead-Funnel/);

    expect(kit).toContain("title = 'Frequently asked questions'");
    expect(kit).toContain("name: 'Imprint'");
    expect(kit).toContain("slug: 'privacy'");
    expect(kit).not.toMatch(/Häufige Fragen|name: 'Impressum'|slug: 'datenschutz'/);

    expect(sites).toContain("category: 'Services'");
    expect(funnelTpls).toContain("category: 'Lead funnel'");
    expect(funnelTpls).toContain("slug: 'sign-in'");
    expect(sites + funnelTpls).not.toMatch(/category: 'Dienstleistung'|category: 'Persönlich'|category: 'Lead-Funnel'|slug: 'anmeldung'/);

    expect(render).toContain('Skip to content');
    expect(render).toContain('aria-label="Menu"');
    expect(render).not.toMatch(/Zum Inhalt springen|aria-label="Menü"|Hauptnavigation/);

    expect(blocks).toContain('Choose a form');
    expect(blocks).toContain('Image missing');
    expect(blocks).not.toMatch(/Formular wählen|Bild fehlt|Video-URL fehlt|Enddatum fehlt|Terminbuchung/);

    expect(seo).toContain("label: 'Local business'");
    expect(seo).toContain('No page title.');
    expect(seo).not.toMatch(/Lokales Unternehmen|Kein Seitentitel|Keine Meta-Beschreibung/);

    expect(ai).toContain("label: 'Make shorter'");
    expect(ai).toContain("label: 'Add FAQ'");
    expect(ai).not.toMatch(/label: 'Kürzer machen'|label: 'FAQ hinzufügen'|label: 'In Du-Form umschreiben'/);

    expect(legal).toContain("impressum: 'imprint'");
    expect(legal).toContain("datenschutz: 'privacy'");
    expect(legal).toContain('[Imprint]');
    expect(legal).toContain('[Privacy]');

    const depth = read('server/services/demo-seed-depth.ts');
    const demo = read('server/services/demo-seed-content.ts');
    const analytics = read('web/src/pages/site/Analytics.tsx');
    const attr = read('server/services/attribution.ts');
    expect(depth).toContain("'google (Search)'");
    expect(depth).toContain("'referral'");
    expect(depth).toContain("'direct'");
    expect(depth).not.toMatch(/google \(Suche\)|'direkt'|'empfehlung'/);
    expect(demo).toContain("name: 'Sign-in'");
    expect(demo).toContain("slug: 'sign-in'");
    expect(demo).toContain("Webinar: Solar for homeowners");
    expect(demo).not.toMatch(/slug: 'anmeldung'|name: 'Anmeldung'|Solar fuer Hausbesitzer|Mehr Anfragen ueber Google|Fit trotz Buerojob/);
    expect(analytics).toContain('empfehlung: \'referral\'');
    expect(attr).toContain("v === 'empfehlung' ? 'referral'");
    expect(attr).not.toMatch(/'\(direkt\)'|'\(keins\)'|'\(unbekannt\)'/);

    const funnelsUi = read('web/src/pages/Funnels.tsx');
    expect(funnelsUi).toContain("t('Funnels & websites')");
    expect(funnelsUi).toContain("t('Statistics')");
    expect(funnelsUi).toContain("t('SEO & access')");
    expect(funnelsUi).toContain("t('Settings & domain')");
    expect(funnelsUi).not.toMatch(/A11yTab|\['a11y'|t\('Accessibility'\)|tab === 'a11y'|Funnels & Websites|Statistik|Einstellungen & Domain/);
    expect(a11yUi).not.toMatch(/export function A11yTab|Accessibility statement|View draft/);
    expect(a11yMod).not.toMatch(/a11y\/statement|statementDoc|There is no accessibility statement/);
  });
});


describe('localisation regression routes (owner-approved Gift cards)', () => {
  /** OWNER APPROVED /app/gift-cards (+ loyalty panel, issue/redeem APIs, pay/store gift chrome). */
  it('owner-approved Gift cards chrome stays UK English at source', () => {
    const ui = read('web/src/pages/GiftCards.tsx');
    const loyalty = read('web/src/pages/Loyalty.tsx');
    const modLoyalty = read('server/modules/loyalty.ts');
    const svc = read('server/services/giftcards.ts');
    const mod = read('server/modules/giftcards.ts');
    const payMod = read('server/modules/pay-registry.ts');
    const paySvc = read('server/services/pay-registry.ts');
    const storePub = read('server/modules/store-public.ts');
    const appearance = read('server/services/appearance-model.ts');
    const model = read('server/services/store-model.ts');

    expect(ui).toContain("t('Gift cards')");
    expect(ui).toContain("t('Issue gift card')");
    expect(ui).toContain("t('Outstanding balance')");
    expect(ui).toContain("t('Correct balance')");
    expect(ui).toContain('§ 3 (15) UStG');
    expect(ui).not.toMatch(/\bGutscheine\b|Guthaben korrigieren|'Ausgegeben'|'Eingelöst'/);

    expect(loyalty).toContain("t('Loyalty points')");
    expect(loyalty).toContain("t('Loyalty programme on')");
    expect(loyalty).toContain("t('Gift card')");
    expect(loyalty).not.toMatch(/\bTreuepunkte\b|\bTreueprogramm\b|t\('Gutschein'\)|\bPrämien\b|\bSilber\b/);
    expect(modLoyalty).toContain("name: 'Silver'");
    expect(modLoyalty).not.toMatch(/name: 'Silber'|Treuepunkte gutgeschrieben|Gratis/);

    expect(svc).toContain("'The gift card balance is not enough'");
    expect(svc).toContain("'This gift card code does not exist'");
    expect(svc).toContain('Your ${value} gift card from ${shop}');
    expect(svc).not.toMatch(/Gutscheincode|Guthaben des Gutscheins|gesperrt|abgelaufen|Dein .* Gutschein/);

    expect(mod).toContain("issue: 'Issued'");
    expect(mod).toContain("method: 'Gift card'");
    expect(mod).toContain("'gift_cards (recipient)'");
    expect(mod).toContain('The gift card ledger is immutable');
    expect(mod).not.toMatch(/Ausgegeben|Gutschein nicht gefunden|method: 'Gutschein'|gift_cards \(Empfänger\)|unveränderbar/);

    expect(payMod).toContain('Pay with gift card');
    expect(payMod).toContain('Gift card code');
    expect(payMod).toContain('Redeem gift card');
    expect(payMod).not.toMatch(/Mit Gutschein bezahlen|Gutscheincode|Gutschein einlösen|>Einlösen</);

    expect(paySvc).toContain("'Gift card'");
    expect(paySvc).toContain("'Gift cards are not available'");
    expect(paySvc).not.toMatch(/'Gutschein'|Gutscheine sind nicht verfügbar/);

    expect(storePub).toContain('Gift card code');
    expect(storePub).toContain('of which by gift card');
    expect(storePub).toContain('Gift card, VAT-free at purchase');
    expect(storePub).not.toMatch(/Gutscheincode|davon mit Gutschein|Gutschein, umsatzsteuerfrei/);

    expect(appearance).toContain("['gift-cards', 'Gift cards']");
    expect(appearance).not.toMatch(/\['gift-cards', 'Gutscheine'\]/);
    expect(model).toContain('Multi-purpose gift card');
    expect(model).toContain('§ 3 (15) UStG');
    expect(model).not.toMatch(/Mehrzweck-Gutschein|§ 3 Abs\. 15 UStG/);
  });
});

describe('localisation regression routes (Form templates English)', () => {
  /** Protect form template gallery names, descriptions, categories and feature chips. */
  it('form template catalogue stays UK English at source', () => {
    const templates = read('server/services/form-templates.ts');
    expect(templates).toContain("name: 'Contact form'");
    expect(templates).toContain("name: 'Lead qualification'");
    expect(templates).toContain("name: 'Customer survey with NPS'");
    expect(templates).toContain("name: 'Job application'");
    expect(templates).toContain("name: 'Event registration'");
    expect(templates).toContain("name: 'Quiz with results'");
    expect(templates).toContain("category: 'General'");
    expect(templates).toContain("category: 'Sales'");
    expect(templates).toContain("category: 'Trades & services'");
    expect(templates).toContain("out.push('One question after another')");
    expect(templates).toContain("out.push('Points & scoring')");
    expect(templates).toContain("t('text', 'First name'");
    expect(templates).not.toMatch(/name: 'Kontaktformular'|name: 'Lead-Qualifizierung'|name: 'Kundenumfrage mit NPS'|name: 'Bewerbung'|name: 'Event-Anmeldung'|name: 'Quiz mit Auswertung'|category: 'Allgemein'|category: 'Vertrieb'|category: 'Handwerk & Dienstleistung'|out\.push\('Sprünge'\)|out\.push\('Punkte & Auswertung'\)|t\('text', 'Vorname'/);
  });
});

describe('localisation regression routes (Collections English)', () => {
  /** Protect /app/collections (legacy /app/dunning redirect) + billing portal + default templates (await OWNER APPROVED). */
  it('Collections admin chrome, defaults and billing portal stay UK English', () => {
    const page = read('web/src/pages/Collections.tsx');
    const main = read('web/src/main.tsx');
    const shell = read('web/src/i18n/en/shell.ts');
    const model = read('server/services/dunning-model.ts');
    const billing = read('server/modules/dunning-billing.ts');
    const pdf = read('server/services/dunning-pdf.ts');

    expect(main).toContain("['collections', 'push', 'Collections', 'payments']");
    expect(main).toContain('collections: [Collections]');
    expect(main).toContain("import('./pages/Collections')");
    expect(shell).toContain("Mahnwesen: 'Collections'");
    expect(page).toContain('title="Collections"');
    expect(page).toContain('/app/collections');
    expect(page).toContain('Retry payment now');
    expect(page).toContain('Billing management link');
    expect(page).toContain('Create link');
    expect(page).toContain('Pause allowed');
    expect(page).toContain('Minimum gap between notices (days)');
    expect(page).toContain('Base rate (% p. a.)');
    expect(page).toContain('Reminder hold');
    expect(page).not.toMatch(/Jetzt erneut einziehen|Link erzeugen|Per E-Mail senden|Verlauf|Pausieren erlaubt|Mindestabstand|Basiszinssatz|Aufschlag Verbraucher|Kunde gilt als|nicht zugeordnet|Wieder bezahlt|Stand:|Zahlungserinnerung|noch keine|Mahnstopp|title=\"Dunning\"/);

    expect(model).toContain("label: 'Payment reminder'");
    expect(model).toContain("label: '1st dunning notice'");
    expect(model).toContain('Your payment for');
    expect(model).toContain("Zahlungserinnerung: 'Payment reminder'");
    expect(model).toContain("'noch keine': 'None yet'");
    expect(model).not.toMatch(/label: 'Zahlungserinnerung'|label: '1\. Mahnung'|Deine Zahlung für|Viele Grüße\\n/);

    expect(billing).toContain('Subscription &amp; invoices');
    expect(billing).toContain('Thank you! Your new payment method is saved');
    expect(billing).toContain('Update payment method now');
    expect(billing).not.toMatch(/Abo &amp; Rechnungen|Zahlungsmethode jetzt aktualisieren|Dein Abo ist pausiert|Link abgelaufen/);

    expect(pdf).toContain('Late fees from earlier notices');
    expect(pdf).toContain('Please transfer the amount by');
    expect(pdf).toContain('Invoice ${i.reference.number}');
    expect(pdf).not.toMatch(/Mahngebühren früherer Schreiben|Bitte überweisen Sie|Gesamtforderung|Rechnung \$\{i\.reference\.number\}/);
  });
});

describe('localisation regression routes (owner-approved Reports)', () => {
  /** OWNER APPROVED /app/reports (+ /new builder, library, templates, schedules, dashboard view). */
  it('Reports tabs, builder default name and template catalog stay UK English', () => {
    const reports = read('web/src/pages/Reports.tsx');
    const builder = read('web/src/pages/ReportBuilder.tsx');
    const catalog = read('web/src/i18n/en/reports.ts');
    const templates = read('server/services/report-templates.ts');

    expect(reports).toContain("['new', 'Create report', 'vizBar']");
    expect(reports).toContain("['library', 'Library', 'library']");
    expect(reports).toContain("['templates', 'Templates', 'layers']");
    expect(reports).toContain("['schedules', 'Schedules', 'schedule']");
    expect(reports).toContain("t('Reports')");
    expect(reports).not.toMatch(/'Bericht erstellen'|'Bibliothek'|'Vorlagen'|'Zeitpläne'|'\+ Bericht'/);

    expect(builder).toContain("useState('My dashboard')");
    expect(builder).not.toMatch(/Mein Dashboard/);

    expect(catalog).toContain("Vertrieb: 'Sales'");
    expect(catalog).toContain("'Create report': 'Create report'");
    expect(catalog).toContain("'My dashboard': 'My dashboard'");
    expect(catalog).not.toMatch(/Mein Dashboard/);

    expect(templates).toContain("name: 'Vertrieb'");
    expect(templates).toContain("name: 'Marketing'");
    // Template DE ids must remain catalog keys; UI translates via t(tpl.name)
    expect(catalog).toContain("Aktivität: 'Activity'");
    expect(catalog).toContain("Termine: 'Appointments'");
  });
});

describe('localisation regression routes (Batch 1 Sales, Products, Inventory, Invoices, Payment Plans, SEPA, Profitability)', () => {
  it('Sales, Quotes, Quotas, Duplicates, Access, Products, Inventory, Invoices, Payment Plans, SEPA and Profitability stay UK English', () => {
    const sales = read('web/src/pages/Sales.tsx');
    expect(sales).toContain("['sequences', 'Sequences']");
    expect(sales).toContain("['quotes', 'Quotes']");
    expect(sales).toContain("['quotas', 'Quotas & leaderboard']");
    expect(sales).toContain("['duplicates', 'Duplicates']");
    expect(sales).toContain("['access', 'Access & teams']");

    const salesKit = read('web/src/pages/SalesKit.tsx');
    expect(salesKit).toContain('Product from catalogue');
    expect(salesKit).toContain('Custom {label.toLowerCase()}');
    expect(salesKit).not.toMatch(/Freie |Produkt aus dem Katalog|Vorausgewählt/);

    const dupes = read('web/src/pages/SalesDupes.tsx');
    expect(dupes).toContain('countChip(n, k)');
    const dupeMod = read('server/modules/contact-duplicates.ts');
    expect(dupeMod).toContain('“Do not disturb” from the second contact applies');

    const boCommon = read('web/src/pages/boCommon.tsx');
    expect(boCommon).toContain("placeholder={rest.placeholder ?? '0.00'}");
    expect(boCommon).not.toMatch(/replace\('\.', ','\)/);

    const invPage = read('web/src/pages/Inventory.tsx');
    expect(invPage).toContain("['stock', 'Stock']");
    expect(invPage).toContain("['counts', 'Stocktake']");
    expect(invPage).not.toMatch(/Shortcuts|knapp|Buchen/);

    const invStock = read('server/services/inv-stock.ts');
    expect(invStock).toContain("method: 'Moving average cost'");
    expect(invStock).toContain("receipt: 'Goods receipt'");

    const payments = read('web/src/pages/Payments.tsx');
    expect(payments).toContain("t('Quote')");
    expect(payments).toContain('docTitleText(i.doc_title)');
    expect(payments).not.toContain("t('Offer')");

    const paymentsMod = read('server/modules/payments.ts');
    expect(paymentsMod).toContain('corresponds to the invoice date');
    expect(paymentsMod).toContain("messagePage('Not found', 'This document does not exist.')");
    expect(paymentsMod).not.toContain('Entwurf angelegt');

    const invoicePdf = read('server/services/invoice-pdf.ts');
    expect(invoicePdf).toContain('Payment details');
    expect(invoicePdf).toContain("'DRAFT'");
    expect(invoicePdf).not.toContain('Zahlungsinformationen');

    const quotePage = read('server/services/quote-page.ts');
    expect(quotePage).toContain('Optional – add if desired');
    expect(quotePage).not.toContain('nach Wunsch dazunehmen');
    const quoteEngine = read('server/services/quote-engine.ts');
    expect(quoteEngine).toContain('Quote ${q.number}');

    const sepaPage = read('web/src/pages/Sepa.tsx');
    expect(sepaPage).toContain("' · Link expired'");
    expect(sepaPage).toContain("'recurring'");
    expect(sepaPage).not.toContain('wiederkehrend');
    const sepaPublic = read('server/modules/sepa-public.ts');
    expect(sepaPublic).toContain('SEPA Direct Debit mandate');
    expect(sepaPublic).not.toContain('Kontoinhaber');

    const invLegal = read('web/src/pages/InvoiceLegal.tsx');
    expect(invLegal).toContain("open: ['Open', 'yellow']");
    expect(invLegal).toContain("DOC_TITLE_EN");
    expect(invLegal).not.toMatch(/toFixed\(2\)\.replace\('\.', ','\)/);

    const invoicingMod = read('server/modules/invoicing.ts');
    expect(invoicingMod).toContain('Sender: tax number or VAT ID is missing');

    const stripe = read('web/src/pages/Stripe.tsx');
    expect(stripe).toContain('Online payment');
    expect(stripe).toContain('Configure buy link');
    expect(stripe).not.toMatch(/Online-Zahlung|Kauf-Link einstellen/);

    const buyOffers = read('web/src/pages/BuyOffers.tsx');
    expect(buyOffers).toContain('Order bump');
    expect(buyOffers).toContain('Discount codes');
    expect(buyOffers).not.toMatch(/Rabattcodes|kein Order-Bump/);

    const sepaRuns = read('web/src/pages/SepaRuns.tsx');
    expect(sepaRuns).toContain("join('/')");
    const creatorKit = read('web/src/pages/CreatorKit.tsx');
    expect(creatorKit).not.toMatch(/euroText =.*replace\('\.', ','\)/);
    expect(creatorKit).not.toContain('Fehler ${r.status}');

    const pmBudget = read('web/src/pages/PmBudget.tsx');
    expect(pmBudget).not.toContain("'0,00'");
  });

  it('Batch 2 workspace, operations and service routes use UK English chrome at source', () => {
    const office = read('web/src/pages/Office.tsx');
    expect(office).toContain("t('Office')");
    expect(office).toContain("t('New spreadsheet')");
    expect(office).toContain("t('Spreadsheet')");
    expect(office).not.toMatch(/Neue Tabelle|Neues Dokument|t\('Table'\)/);
    const officeFile = read('web/src/pages/OfficeFile.tsx');
    expect(officeFile).toContain("t('Newly created')");

    const hr = read('web/src/pages/Hr.tsx');
    expect(hr).toContain("['employees', 'Members']");
    expect(hr).toContain("['holidays', 'Public holidays']");
    expect(hr).not.toMatch(/Mitarbeiter:innen|Feiertage|Abwesenheiten/);

    const pmTime = read('web/src/pages/PmTime.tsx');
    expect(pmTime).toContain("t('Time tracking')");
    expect(pmTime).toContain("t('Bill {name}'");
    expect(pmTime).not.toMatch(/Zeiterfassung|Stundenzettel/);

    const trash = read('web/src/pages/Trash.tsx');
    expect(trash).toContain('title="Trash"');
    expect(trash).not.toMatch(/title="Papierkorb"|endgültig löschen/);

    const tickets = read('web/src/pages/Tickets.tsx');
    expect(tickets).toContain("hoch: ['High', 'yellow']");
    expect(tickets).toContain("['auslastung', t('Workload')]");
    expect(tickets).not.toMatch(/hoch: \['Up'|Neues Ticket|Erledigt|Wartet auf Kunde/);
    const hdSettings = read('web/src/pages/HelpdeskSettings.tsx');
    expect(hdSettings).toContain("['hoch', 'High']");
    expect(hdSettings).not.toContain("['hoch', 'Up']");

    const reviews = read('web/src/pages/Reviews.tsx');
    expect(reviews).toContain('title="Reviews"');
    expect(reviews).toContain('label="Replies"');
    expect(reviews).toContain('title="Request a review"');
    expect(reviews).not.toMatch(/Bewertungen|Bewertung anfragen/);
    const googleReviews = read('web/src/pages/GoogleReviews.tsx');
    expect(googleReviews).toContain('label="Google rating"');
    expect(read('web/src/i18n/overlay-map.json')).not.toContain('"Reply": "Replying"');
    expect(read('web/src/i18n/overlay-supplement.json')).not.toContain('"Reply": "Replying"');

    const chat = read('web/src/pages/TeamChat.tsx');
    expect(chat).toContain("t('New channel')");
    expect(chat).toContain("t('Participants')");
    expect(chat).not.toMatch(/Neuer Kanal|Studierende|Students/);

    const textures = read('web/src/xr/engine/textures.ts');
    expect(textures).toContain("'No data.'");
    expect(textures).not.toContain("'Keine Daten.'");
  });
});

describe('localisation regression (static fallback, boot-error and offline screens)', () => {
  const GERMAN_FALLBACK = [
    'Die App konnte nicht starten',
    'Die Oberfläche wurde nicht geladen',
    'Keine Fehlermeldung',
    'Neu laden',
    'Offline-Daten löschen',
    'Wird gelöscht',
    'Gelöscht – die App lädt neu',
    'Unbekannter Fehler',
    'Datei nicht geladen',
    'Unbehandelt:',
    'Blockiert (',
    'App-Start fehlgeschlagen',
    'Darstellungsfehler',
    'Das ging gerade nicht',
    'lang="de"',
  ];
  const surfaces = [
    'web/index.html',
    'web/public/boot-guard.js',
    'web/public/sw.js',
    'web/public/theme-boot.js',
    'web/public/a2ui-renderer.js',
    'web/src/boot.tsx',
    'web/src/lazy.tsx',
  ];
  it('source fallback, boot-guard, offline and error-boundary surfaces contain no German copy', () => {
    for (const file of surfaces) {
      // Comments are never rendered; only check code and markup that can reach the screen.
      const src = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/<!--[\s\S]*?-->/g, '');
      for (const g of GERMAN_FALLBACK) expect(src, `${file} contains “${g}”`).not.toContain(g);
    }
    expect(read('web/index.html')).toContain('<html lang="en">');
    const guard = read('web/public/boot-guard.js');
    for (const en of ['The app could not start', 'The interface failed to load.', 'No error message — an application file did not arrive or was blocked.', "'Reload'", "'Clear offline data'"]) expect(guard).toContain(en);
  });
  it('built dist-web shell and boot guard are English (when a build exists)', () => {
    if (!existsSync(resolve(root, 'dist-web/index.html'))) return;
    expect(read('dist-web/index.html')).toContain('<html lang="en">');
    for (const file of ['dist-web/index.html', 'dist-web/boot-guard.js', 'dist-web/sw.js']) {
      if (!existsSync(resolve(root, file))) continue;
      const src = read(file);
      for (const g of GERMAN_FALLBACK) expect(src, `${file} contains “${g}”`).not.toContain(g);
    }
    expect(read('dist-web/boot-guard.js')).toContain('The app could not start');
  });
});
