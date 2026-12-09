import type { Tour } from '../types';

/** SEPA without a payment provider: mandates, collection runs, returns and transfer files (web/src/pages/Sepa.tsx, SepaRuns.tsx). */
export const SEPA_TOURS: Tour[] = [
  {
    id: 'sepa',
    title: 'SEPA: Lastschrift ohne Zahlungsanbieter',
    summary: 'Mandate einholen, offene invoices per Lastschrift einziehen, Rücklastschriften erfassen and Überweisungsdateien for Lieferanten erzeugen.',
    icon: 'bank',
    group: 'revenue',
    perm: 'payments',
    minutes: 7,
    routes: ['sepa'],
    keywords: 'sepa lastschrift mandat gläubiger-id vorabankündigung pain.008 pain.001 rücklastschrift überweisung bankeinzug einzug',
    learned: [
      'Gläubiger-ID and Vorlauf the Vorabankündigung einstellen',
      'Mandate on Papier erfassen or online with Nachweis einholen',
      'Einen Lastschrift-Lauf with Vorschau anlegen, einreichen and the file hochladen',
      'Bezahlte and zurückgegebene Lastschriften eintragen – the invoice folgt',
      'a Überweisungsdatei for Eingangsrechnungen erzeugen',
    ],
    docs: { label: 'SEPA', file: 'sepa' },
    steps: [
      { title: 'SEPA', route: 'sepa', target: 'nav-sepa', text: 'here ziehst du offene invoices **per Lastschrift** a – with your eigenen Mandat, without Stripe. HyperLevel schreibt the file, the du in Online-Banking upload; zur Bank verbindet es sich never.' },
      { title: 'Overview', target: 'sepa-stats', text: 'Aktive Mandate, what gerade einziehbar is, what for the Bank liegt and wie viele Lastschriften zuletzt zurückkamen.' },
      { title: 'Settings zuerst', target: 'tab-settings', kind: 'click', do: 'Klicke on **Settings**.', text: 'without Gläubiger-ID geht no Lastschrift.' },
      { title: 'Gläubiger-ID and Konto', target: 'sepa-creditor', text: 'the **Gläubiger-ID** gibt es kostenlos for the Bundesbank; HyperLevel prüft ihre Prüfziffern. the Konto kommt from the Rechnungs-Einstellungen, wenn du here keins einträgst.' },
      { title: 'Advance notice', target: 'sepa-lead', text: 'Standard are **14 days** vor the Einzug. Kürzer (mindestens 1 Tag) geht nur, wenn es in Mandat steht – HyperLevel schreibt the Frist deshalb in the Mandatstext.' },
      { title: 'Mandate', target: 'tab-mandates', kind: 'click', do: 'Klicke auf **Mandate**.', text: 'Jede Lastschrift braucht ein Mandat des Kontoinhabers.' },
      { title: 'Online-Mandat', target: 'sepa-new-online', text: 'the Person bekommt einen Link, liest the Mandatstext and trägt ihr Konto selbst a. Gespeichert are Zeitpunkt, IP-Netz, Browser-Fingerabdruck and the checksum des Textes.' },
      { title: 'Papier-Mandat', target: 'sepa-new-paper', text: 'Liegt ein unterschriebenes Mandat vor, erfasst du es hier. Die Mandatsreferenz muss genau der auf dem Papier entsprechen.' },
      { title: 'Einzug', target: 'tab-collect', kind: 'click', do: 'Klicke auf **Einzug**.', text: 'Hier entsteht ein Lastschrift-Lauf.' },
      { title: 'invoices wählen', target: 'sepa-collect', optional: true, missing: 'still no einziehbare invoice: Sie erscheinen, sobald a invoice locked and offen is and the Kontakt a aktives Mandat has.', text: 'Festgeschriebene, offene Rechnungen von Kontakten mit Mandat. **FRST** ist die erste Lastschrift eines Mandats, danach **RCUR**.' },
      { title: 'Vorschau and date', target: 'sepa-preview', optional: true, text: 'date, Blöcke je Sequenztyp and Summen. the Lauf schickt the Vorabankündigungen; eingereicht is später under **Läufe** – dort lädst du the file herunter and enter bezahlte and zurückgegebene Lastschriften a.' },
      { title: 'Bank transfers', target: 'tab-transfers', kind: 'click', do: 'Klicke on **Überweisungen**.', text: 'also the Weg zurück: a Überweisungsdatei for gebuchte Eingangsrechnungen or a Auszahlungsliste – hochladen, freigeben, fertig.' },
    ],
  },
];
