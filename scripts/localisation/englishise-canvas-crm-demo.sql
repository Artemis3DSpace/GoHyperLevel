-- Englishise application-owned Canvas CRM card demo titles (appointments + deals).
-- Does not commit the database; run against demo-data/pghl.db when refreshing demo content.
-- Aligns live “Insert live CRM card” picker rows with UK English chrome.

UPDATE appointments SET title = REPLACE(title, 'Vor-Ort-Appointment', 'On-site appointment') WHERE title LIKE '%Vor-Ort-Appointment%';
UPDATE appointments SET title = REPLACE(title, 'Vor-Ort-Termin', 'On-site appointment') WHERE title LIKE '%Vor-Ort-Termin%';
UPDATE appointments SET title = REPLACE(title, 'Ago-Ort-Appointment', 'On-site appointment') WHERE title LIKE '%Ago-Ort-Appointment%';
UPDATE appointments SET title = 'On-site appointment' || substr(title, length('Vor-Ort') + 1)
  WHERE title LIKE 'Vor-Ort – %' OR title LIKE 'Vor-Ort - %';
UPDATE appointments SET title = REPLACE(title, 'Baustellenbesprechung', 'Site meeting') WHERE title LIKE '%Baustellenbesprechung%';
UPDATE appointments SET title = REPLACE(title, 'New build Lindenstraße', 'Linden Street new build') WHERE title LIKE '%Lindenstraße%';
UPDATE appointments SET title = REPLACE(title, 'Lindenstrasse', 'Linden Street') WHERE title LIKE '%Lindenstrasse%';
UPDATE appointments SET title = 'Roast planning' WHERE title = 'Röstplanung';
UPDATE appointments SET title = 'Weekly standing meeting – Hotel Am Channel'
  WHERE title LIKE '%Jour-fixe%' OR title LIKE 'weeks-Jour-fixe%';

UPDATE appointment_series SET title = REPLACE(title, 'Vor-Ort-Appointment', 'On-site appointment') WHERE title LIKE '%Vor-Ort%';
UPDATE appointment_series SET title = REPLACE(title, 'Baustellenbesprechung', 'Site meeting') WHERE title LIKE '%Baustellen%';
UPDATE appointment_series SET title = REPLACE(title, 'New build Lindenstraße', 'Linden Street new build') WHERE title LIKE '%Lindenstraße%';
UPDATE appointment_series SET title = 'Roast planning' WHERE title = 'Röstplanung';
UPDATE appointment_series SET title = 'Weekly standing meeting – Hotel Am Channel' WHERE title LIKE '%Jour-fixe%';

UPDATE opportunities SET name = REPLACE(name, 'Elektroinstallation New build', 'Electrical install new build') WHERE name LIKE '%Elektroinstallation New build%';
UPDATE opportunities SET name = REPLACE(name, 'Elektroinstallation Neubau', 'Electrical install new build') WHERE name LIKE '%Elektroinstallation Neubau%';
UPDATE opportunities SET name = REPLACE(name, 'Neubau', 'new build') WHERE name LIKE '%Neubau%';
