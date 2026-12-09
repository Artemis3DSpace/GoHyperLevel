/**
 * Evaluated inside the app page to extract residual German visible text.
 * Used by the agent browser CDP crawl (no Playwright install required).
 */
(() => {
  const GERMAN =
    /[äöüÄÖÜß]|\b(der|die|das|und|für|nicht|oder|mit|ohne|Einstellungen|Speichern|Löschen|Abbrechen|Aufgabe|Rechnung|Kampagne|Willkommen|Fehler|Agentur|Kunden|Vorlage|Suchen|Bearbeiten|Anlegen|Zurück|Weiter|Überspringen|Kapitel|Fertig|Automatik|Überweisung|Bitte|Hinzufügen)\b/i;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const hits = [];
  let n;
  while ((n = walker.nextNode())) {
    const t = (n.textContent || '').replace(/\s+/g, ' ').trim();
    if (t.length < 2 || t.length > 200) continue;
    const p = n.parentElement;
    if (!p || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(p.tagName)) continue;
    if (GERMAN.test(t)) {
      hits.push(t);
      if (hits.length >= 25) break;
    }
  }
  return {
    route: location.pathname,
    title: document.title,
    hitCount: hits.length,
    hits,
  };
})();
