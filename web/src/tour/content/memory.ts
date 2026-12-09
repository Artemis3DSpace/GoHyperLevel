import type { Tour } from '../types';

/** Wissensgedächtnis (Cognee): the agency connects the server, each sub-account decides what it shares, asks and remembers. */
export const MEMORY_TOURS: Tour[] = [
  {
    id: 'cognee-memory',
    title: 'Knowledge memory (Cognee)',
    summary: 'Einen Wissensgraph from Wiki, Notizen, Tickets & Co. befragen – nur with the, what dein Sub-Account ausdrücklich freigibt, with Schwärzung and Löschung.',
    icon: 'sparkles',
    group: 'settings',
    perm: 'settings',
    minutes: 5,
    routes: ['settings/memory', 'agency/integrations'],
    keywords: 'cognee gedächtnis wissensgraph knowledge graph memory rag wiki ki agent mcp datenschutz dsgvo schwärzen freigabe datasets',
    learned: ['what a Sub-Account teilt – and dass es standardmäßig nichts is', 'Datentypen freigeben, Schwärzung and „Daten in Cognee delete“ nutzen', 'the Gedächtnis befragen and Quellen öffnen', 'the Status and the Protokoll lesen'],
    docs: { label: 'Knowledge memory (Cognee)', file: 'cognee' },
    steps: [
      { title: 'Agency server', route: 'agency/integrations/setup', target: 'cognee-agency', admin: true, text: 'the Agentur trägt here Adresse and Zugang ihres selbst gehosteten Cognee-Servers a – am besten a eigener Cognee-Nutzer for HyperLevel. the Passwort is verschlüsselt gespeichert and never wieder angezeigt.' },
      { title: 'Test connection', target: 'cognee-test', admin: true, optional: true, missing: 'only Adresse and Zugang speichern.', text: 'the Test prüft Erreichbarkeit, Zugriffskontrolle (ENABLE_BACKEND_ACCESS_CONTROL), Anmeldung and the Dataset-Liste – and sagt, wo es hakt. without Zugriffskontrolle sendet HyperLevel nichts.' },
      { title: 'Alle Sub-Accounts im Blick', target: 'cognee-overview', admin: true, optional: true, missing: 'Erscheint, sobald die Verbindung steht.', text: 'who teilt what, wie viele entries, letzter Abgleich, error. Du kannst ausschalten, Daten in Cognee delete and einem Sub-Account einen eigenen Cognee-Zugang geben.' },
      { title: 'the Gedächtnis dieses Sub-Accounts', route: 'settings/memory', target: 'cognee-intro', text: 'Standard is from. only wenn du einschaltest and Datentypen wählst, is etwas übertragen – in eigene Datasets dieses Sub-Accounts, never in the a anderen.' },
      { title: 'What is being shared', target: 'cognee-types', text: 'Nur the Wiki is vorausgewählt. Notizen, Tickets, Kursinhalte, Gespräche and Kontakte schaltest du einzeln a; personenbezogene Typen are markiert. E-Mails, Telefonnummern and IBANs lassen sich vor the Senden schwärzen.' },
      { title: 'Save', target: 'cognee-save', text: 'only „Speichern“ ändert the Freigaben. Beendest du a Freigabe, bietet HyperLevel to, the already übertragenen Daten in Cognee to delete.' },
      { title: 'Ask about memory', target: 'cognee-ask', optional: true, missing: 'Erscheint, sobald the Agentur Cognee set up and du the Gedächtnis eingeschaltet hast.', text: 'Stelle a Frage in einem Satz. Du bekommst kurze Textstellen with Quelle and Link. „Antwort formulieren“ lässt zusätzlich the Modell des Cognee-Servers antworten.' },
      { title: 'Status and Protokoll', target: 'cognee-status', text: 'Zustand je Datentyp, Anzahl, letzter Abgleich, error and a Warnung, falls the Server no Zugriffskontrolle has. Darunter the letzten Vorgänge – nur Anzahlen, never Inhalte.' },
      { title: 'Gemerkte Hinweise', target: 'cognee-memories', optional: true, missing: 'Dazu „Gemerkte Hinweise (manuell)“ freigeben.', text: 'Kurze Hinweise, the du ausdrücklich merken lässt – also the KI-Agent can the. Sie liegen zusätzlich in HyperLevel and lassen sich here delete, then verschwinden sie also in Cognee.' },
    ],
  },
];
