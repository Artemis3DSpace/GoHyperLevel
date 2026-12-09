import type { Tour } from '../types';

/** Gewinnrechner: what is left at which price and how many customers, after costs, fees and taxes. */
export const CALC_TOURS: Tour[] = [
  {
    id: 'calc',
    title: 'Gewinnrechner: what bleibt übrig?',
    summary: 'Preise, Kundenzahl, Kosten and Steuern eintragen and immediately sehen, what after allem übrig bleibt – with Tabelle, Break-even, Prognose and Szenarien.',
    icon: 'calculator',
    group: 'revenue',
    perm: 'payments',
    minutes: 8,
    routes: ['calc'],
    keywords: 'gewinnrechner preis preismodell staffel standort gewinn marge break-even kundenwert ltv cac steuer umsatzsteuer kleinunternehmer gmbh einkommensteuer gewerbesteuer szenario prognose kalkulation rechner',
    learned: ['a Vorlage laden and Preise, Kunden, Kosten and Steuern on the eigenen Fall einstellen', 'the Tabelle lesen: Kundenzahl × Preis, wahlweise Umsatz, EBIT, Nettogewinn or Marge', 'Break-even, Kundenwert, Prognose and the wichtigsten Hebel verstehen', 'Szenarien speichern, vergleichen and the Agenten rechnen lassen'],
    docs: { label: 'Profit calculator', file: 'gewinnrechner' },
    steps: [
      { title: 'Profit calculator', route: 'calc', target: 'nav-calc', text: 'here rechnest du, what for einem Preis and a Kundenzahl **after allen Kosten, Gebühren and Steuern** übrig bleibt – bevor du etwas festlegst. Es is a Schätzung, no Steuerberatung.' },
      { title: 'Mit einer Vorlage starten', target: 'calc-presets', text: 'Sechs Vorlagen zeigen typische Modelle: HyperLevel Staffel, Standort-Modell, SaaS pro Nutzer, Agentur-Retainer, Kurs/Community and Handwerk. Alle Zahlen are Beispiele – du ersetzt sie durch deine.' },
      { title: 'Preismodell', target: 'calc-pricing', optional: true, missing: 'the Feld „Preismodell“ steckt in the Spalte „Eingaben“ – on the phone over „Eingaben“ oben.', text: 'Pro Tarif: Grundpreis, inklusive Einheiten (Standorte, Plätze, Accounts), Stufenpreis je weitere Einheit and a Deckel. Mehrere Tarife with „Anteil the Kunden“ bilden Teamgrößen-Staffeln or Agentur-Stufen ab.' },
      { title: 'Customers', target: 'calc-customers', optional: true, text: 'Zahl the Kunden, Kündigungsquote, Anteil Geschäfts- and EU-Kunden and – genauer as a Durchschnitt – the Verteilung the Standorte je Kunde. the Wachstum füttert the Prognose.' },
      { title: 'Variable Kosten', target: 'calc-costs', optional: true, text: 'Zahlungsgebühren (Standard: Stripe 1,5 % + 0,25 €), Hosting, KI, E-Mail/SMS, Support-Zeit, Partner-Provision and App-Store-Gebühren. Sie steigen with jedem Kunden.' },
      { title: 'Steuern', target: 'calc-tax', optional: true, text: 'Rechtsform wählen: Einkommensteuer with Soli, Kirchensteuer and Gewerbesteuer – or GmbH with Körperschaftsteuer. the Tarifwerte are visible and änderbar. **Schätzung, no Steuerberatung.**' },
      { title: 'Response', target: 'calc-headline', text: 'Oben steht the Antwort in einem Satz, darunter the Kennzahlen: Umsatz, after variablen Kosten, EBIT, Nettogewinn, Break-even, laufender Umsatz, Kundenwert and Amortisation.' },
      { title: 'Table', target: 'calc-matrix', text: 'Every Zeile is a Kundenzahl, jede Spalte a Preis. Grün heißt Gewinn, Rot Verlust. a click on a Feld zeigt darunter the komplette invoice for genau diese Kombination.' },
      { title: 'Kennzahl wählen', target: 'calc-metric', text: 'the Tabelle zeigt wahlweise Umsatz, after variablen Kosten, EBIT, Nettogewinn after Steuern or the Marge – pro month or pro Jahr.' },
      { title: 'Wasserfall', target: 'calc-waterfall', optional: true, text: 'Von the Kundenzahlung until to Nettogewinn: Umsatzsteuer, Gebühren, variable Kosten, Fixkosten, Kundengewinnung and Steuern nehmen Schritt for Schritt etwas weg.' },
      { title: 'Hebel', target: 'tab-levers', kind: 'click', do: 'Klicke auf **Hebel**.', text: 'Welche Stellschraube bewegt the Gewinn am meisten – the Preis, the Kündigungen or the Fixkosten?' },
      { title: 'Was am meisten bewegt', target: 'calc-tornado', optional: true, text: 'Every Balken zeigt, wie sich the Nettogewinn pro Jahr ändert, wenn dieser a Wert um 20 % kleiner or größer is. Oben stehen the Hebel with the größten Wirkung.' },
      { title: 'Prognose', target: 'tab-projection', kind: 'click', do: 'Klicke auf **Prognose**.', text: 'here siehst du Kunden, current Umsatz and Gewinn over 12, 24 and 36 Monate with Neukunden and Kündigungen – and the month, ab the the Geschäft insgesamt in Plus is.' },
      { title: 'Szenarien speichern', target: 'calc-save', text: 'Speichere the invoice as Szenario, to Beispiel „Standort-Modell, 300 Kunden“. under „Szenarien“ vergleichst du until to sechs nebeneinander; „CSV“ exportiert the Tabelle for Excel.' },
      { title: 'Der Agent rechnet mit', target: 'calc-agent', optional: true, text: 'the HyperLevel Agent and externe KI-Clients nutzen denselben Rechner: „what bleibt for 300 Kunden übrig?“ or „Ab wie vielen Kunden bin ich in Plus?“ – with Annahmen and the Hinweis on the Schätzung.' },
    ],
  },
];
