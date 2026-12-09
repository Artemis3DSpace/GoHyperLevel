import type { Tour } from '../types';

/** Anzeigen: Meta and Google campaigns created and managed from HyperLevel. */
export const ADS_TOURS: Tour[] = [
  {
    id: 'ads',
    title: 'Anzeigen: Meta & Google',
    summary: 'Kampagnen for Facebook, Instagram and Google direkt in HyperLevel anlegen, check, steuern – alles startet pausiert, Geld fließt only after deiner Bestätigung.',
    icon: 'ads',
    group: 'marketing',
    perm: 'campaigns',
    minutes: 8,
    routes: ['ads'],
    keywords: 'anzeigen werbung ads meta facebook instagram google ads kampagne budget zielgruppe lookalike lead ads sofortformular regel pausieren freigabe customer match performance max',
    learned: ['Meta and Google with the eigenen Login verbinden and the Werbekonto wählen', 'a Kampagne in Assistenten bauen, check and pausiert anlegen', 'Aktivieren and Budget ändern nur with Bestätigung – Agent and MCP fragen nur to', 'Zielgruppen from Smart Lists, Lead-Formulare and Regeln wie „pausieren for to hohem CPL“'],
    docs: { label: 'Anzeigen-Manager', file: 'ads-manager' },
    steps: [
      { title: 'Ads', route: 'ads', target: 'nav-ads', text: 'here legst du Kampagnen for **Meta** (Facebook & Instagram) and **Google Ads** to and steuerst sie. the Zahlen kommen from the Werbebericht, Leads landen as Kontakte in CRM.' },
      { title: 'Konten verbinden', route: 'ads/connections', target: 'ads-connect-meta', optional: true, missing: 'the Verbindungen gehören to the Settings – dafür braucht dein Login dieses Recht.', text: 'with „with Meta verbinden“ meldest du dich for Facebook to and wählst Werbekonto, Seite and Pixel. the Passwort sieht HyperLevel never; the Zugang is vor the Ablauf automatisch verlängert.' },
      { title: 'Google Ads', target: 'ads-connect-google', optional: true, text: 'Google läuft over the Google-App and the Developer-Token the Agentur. Du meldest dich to and wählst the Kundenkonto.' },
      { title: 'Tageslimit', target: 'ads-limit', optional: true, text: 'Kein Budget darf over the Tageslimit liegen – schützt vor Tippfehlern and übereifrigen KI-Agenten. Passe es to dein Budget to.' },
      { title: 'Agentur-Zugänge', target: 'ads-agency', admin: true, optional: true, missing: 'Dieser Kasten is nur for the Agentur visible.', text: 'Einmal pro Installation: Meta-App (ID and Secret), Google-Ads-Developer-Token and optional the Verwaltungskonto. Danach verbindet jeder Sub-Account nur still per Login.' },
      { title: 'Deine Kampagnen', route: 'ads', target: 'ads-table', optional: true, missing: 'Noch keine Kampagne – legen wir gleich eine an.', text: 'Status, Budget, Ausgaben, Klicks, Leads in CRM and Kosten pro Lead je Kampagne. Pausieren geht immediately; Aktivieren and Budget ändern fragen vorher after.' },
      { title: 'New campaign', target: 'ads-new', text: 'the Assistent führt in fünf Schritten: Ziel, Budget, Zielgruppe, Anzeige, check. until to Schluss is nichts for Meta or Google angelegt.' },
      { title: 'the fünf Schritte', route: 'ads/new', target: 'ads-steps', text: 'Ziel (Leads, Besucher, Conversions, Reichweite), Budget and Zeitraum, Zielgruppe, Anzeige with Link to your Funnel (UTM kommt automatisch dazu) and to Schluss the check.' },
      { title: 'Ziel and Plattform', target: 'ads-step-goal', optional: true, text: 'Wähle Plattform and Ziel. for Meta gibt es for Leads the Sofortformular direkt in Facebook/Instagram, for Google the Suchnetzwerk or Performance Max.' },
      { title: 'KI-Texte and Bilder', target: 'ads-ai', optional: true, missing: 'the Texte findest du in vierten Schritt „Anzeige“ – dort gibt es also KI-suggestions and Bilder from Mediathek and KI-Studio.', text: 'in Schritt „Anzeige“ schlägt the KI Texte vor (Zeichenlimits beachtet), Bilder kommen from the Mediathek or frisch from the KI-Studio.' },
      { title: 'check and pausiert anlegen', target: 'ads-publish', optional: true, missing: 'the Knopf erscheint in letzten Schritt „check & anlegen“.', text: 'the check zeigt alle Settings, the Anzeige and the Ziel-Adresse with UTM. „Pausiert anlegen“ creates alles pausiert – es is nichts ausgegeben.' },
      { title: 'Approvals', route: 'ads', target: 'ads-approvals', optional: true, missing: 'Gerade is nichts freizugeben. Fragt a API-Schlüssel, MCP-Client or the KI-Agent a Aktivieren or a Budgeländerung to, erscheint es here.', text: 'Automatisierungen geben never selbst Geld from: Sie fragen to, and du entscheidest here – with Protokolleintrag, who es angefragt and who es freigegeben has.' },
      { title: 'Zielgruppen aus Smart Lists', route: 'ads/audiences', target: 'ads-audience-new', optional: true, text: 'Mach from a Smart List a Kundenliste for Meta or Google. Übertragen are nur SHA-256-Hashes, Abgemeldete bleiben draußen. for Meta entstehen daraus Lookalikes.' },
      { title: 'Leads aus Lead-Anzeigen', route: 'ads/leads', target: 'ads-leads-enable', optional: true, text: 'Schalte the Lead-Import a: Every Antwort is a Kontakt with Tags and Notiz and startet Automationen („Neuer Lead from Anzeige“). a Abruf alle 10 Minuten fängt verpasste Webhooks on.' },
      { title: 'Rules', route: 'ads/rules', target: 'ads-rule-new', optional: true, text: 'Beispiel: „Pausieren, wenn the Kosten pro Lead over 25 € liegen.“ Regeln check alle 30 Minuten and können nur pausieren or melden – never aktivieren or Budget erhöhen.' },
    ],
  },
];
