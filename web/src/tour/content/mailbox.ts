import type { Tour } from '../types';

/** Native mailboxes: Gmail and Outlook / Microsoft 365 over their official APIs. */
export const MAILBOX_TOURS: Tour[] = [
  {
    id: 'mailbox-sync',
    title: 'Postfach verbinden: Gmail & Outlook',
    summary: 'Gmail or Outlook direkt verbinden: Mails in Posteingang, from HyperLevel in selben Thread antworten, archivieren, Labels, Entwürfe and geplantes Senden.',
    icon: 'email',
    group: 'settings',
    perm: 'settings',
    minutes: 5,
    routes: ['settings/messaging'],
    keywords: 'postfach gmail outlook microsoft 365 google mail verbinden oauth imap smtp posteingang archiv label entwurf thread antworten shared mailbox gemeinsames postfach push',
    learned: ['a Gmail- or Outlook-Postfach without Passwörter verbinden', 'Wählen, welche Ordner/Labels and wie viele days abgeglichen are', 'in Posteingang after Postfach filtern, archivieren, labeln and in Thread antworten', 'Workflow-E-Mails over the Postfach senden and Push einrichten'],
    docs: { label: 'Postfach-Sync', file: 'mailbox-sync' },
    steps: [
      { title: 'Postfach verbinden', route: 'settings/messaging', target: 'mailbox-card', text: 'here verbindest du a Gmail- or Outlook-Postfach over the offiziellen Schnittstellen – kein IMAP-Passwort, kein SMTP. Voraussetzung: the Agentur has the Google-/Microsoft-App eingetragen.' },
      { title: 'Select provider', target: 'mailbox-provider', text: 'Gmail / Google Workspace or Outlook / Microsoft 365. for Outlook kannst du zusätzlich a gemeinsames Postfach (Shared Mailbox) angeben, on the dein Konto Zugriff has.' },
      { title: 'for wen and wie weit', target: 'mailbox-connect', text: 'a Postfach des Sub-Accounts gehört the ganzen Team. a persönliches nutzt nur du – Regeln legen fest, welche Mails in welchen Sub-Account kommen. Zugriff: Vollzugriff, nur lesen or nur senden.' },
      { title: 'the verbundenen Postfächer', target: 'mailbox-list', optional: true, missing: 'still kein Postfach connected – after the Verbinden erscheint es here with Status, letztem Abgleich and Push.', text: 'Status, letzter Abgleich and Anzahl the Nachrichten. the erste Import läuft in Hintergrund; „Jetzt abgleichen“ stößt einen Abgleich to, „Neu verbinden“ erscheint, wenn the Zugriff entzogen wurde.' },
      { title: 'Settings je Postfach', target: 'mailbox-edit', optional: true, missing: 'the Settings gibt es, sobald a Postfach connected is.', text: 'Name, Signatur, Abgleich-Zeitraum, Ordner and Labels, Absender-Filter and – for persönlichen Postfächern – the Regeln, welche Mail in welchen Sub-Account kommt.' },
      { title: 'Period', target: 'mailbox-window', optional: true, missing: 'First, open "Settings" in a mailbox.', text: 'So viele days zurück is beim ersten Mal gelesen (30 until 365). Danach holt HyperLevel nur still Änderungen – for Gmail over the Verlauf, for Outlook over Delta-Abfragen.' },
      { title: 'Ordner and Labels', target: 'mailbox-folders', optional: true, missing: 'First, open "Settings" in a mailbox.', text: 'Wähle, welche Gmail-Labels or. Outlook-Ordner abgeglichen are. Standard: Posteingang, Gesendet and Entwürfe. Spam and Papierkorb kommen never ins CRM.' },
      { title: 'Track opens and clicks', target: 'mailbox-tracking', optional: true, missing: 'First, open "Settings" in a mailbox.', text: 'Standard: from – persönliche 1:1-Mails are not verfolgt. Eingeschaltet bekommen Mails from HyperLevel a Zählpixel and umgeleitete Links (the can a Einwilligung the Empfänger erfordern). Apple Mail, Bild-Proxys and Sicherheits-Scanner are erkannt and not as Öffnung or click gezählt.' },
      { title: 'E-Mails des Sub-Accounts darüber senden', target: 'mailbox-transport', optional: true, missing: 'Wähle oben beim E-Mail-Versand the Anbieter „Verbundenes Postfach“.', text: 'with the Anbieter „Verbundenes Postfach“ gehen also Automationen, Kampagnen and Nachrichten from the Posteingang over dieses Postfach and stehen dort under „Gesendet“.' },
      { title: 'Im Posteingang filtern', route: 'conversations', target: 'inbox-mailbox', optional: true, missing: 'Der Filter erscheint, sobald ein Postfach verbunden ist.', perm: 'conversations', text: 'Wähle a Postfach and einen Ordner (Posteingang, Archiv, Gesendet, Entwürfe). Ordner- and Label-Marken zeigen in the Liste, wo a Konversation liegt.' },
      { title: 'Archivieren, Labels, Antworten', target: 'inbox-mail-actions', optional: true, missing: 'Öffne a Konversation with Postfach-Mail.', perm: 'conversations', text: 'Archivieren and Labels gelten in beide Richtungen, ebenso gelesen/ungelesen and Stern. „Per Postfach antworten“ schickt the Antwort in selben Thread – with Signatur, Anhängen, Entwurf or geplantem Senden.' },
      { title: 'Push in Sekunden', route: 'agency/integrations/setup', target: 'mailbox-agency', admin: true, optional: true, missing: 'Die Push-Karte steht unter Agentur → Integrationen → Einrichtung.', text: 'without Push fragt HyperLevel alle 3 Minuten after. with einem Pub/Sub-Thema (Gmail) or. a öffentlichen https-Adresse (Outlook) erscheinen new Mails in Sekunden.' },
    ],
  },
];
