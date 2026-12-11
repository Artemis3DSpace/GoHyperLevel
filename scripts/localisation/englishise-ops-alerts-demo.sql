-- Englishise application-owned ops alert chrome in local demo DB (Agency → System).
-- Does not commit the database; run against demo-data/pghl.db when refreshing demo content.

UPDATE ops_alerts
SET sent = REPLACE(
  sent,
  'nur protokolliert – im Absender-Sub-Account ist kein E-Mail-Versand eingerichtet',
  'logged only – no e-mail sending set up in the sender sub-account'
)
WHERE sent LIKE '%protokolliert%' OR sent LIKE '%Absender%';

UPDATE ops_alerts SET title = 'Database not responding' WHERE title = 'Datenbank antwortet nicht';
UPDATE ops_alerts SET title = 'Disk space almost full' WHERE title = 'Speicherplatz fast voll';
UPDATE ops_alerts SET title = 'Backup too old' WHERE title = 'Backup zu alt';
UPDATE ops_alerts SET title = 'Many server errors' WHERE title = 'Viele Serverfehler';
UPDATE ops_alerts SET title = REPLACE(title, ' – behoben', ' – resolved') WHERE title LIKE '%behoben%';
UPDATE ops_alerts SET title = REPLACE(title, ' (weiterhin)', ' (still active)') WHERE title LIKE '%weiterhin%';
UPDATE ops_alerts SET title = 'Test alert' WHERE title = 'Test-Alarm';
