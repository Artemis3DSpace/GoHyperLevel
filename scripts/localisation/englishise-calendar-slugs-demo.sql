-- Englishise application-owned calendar booking URL slugs in local demo DB.
-- Aligns /book/<slug> with English calendar names (seed already uses EN names).
-- Does not commit the database; run against demo-data/pghl.db when refreshing demo content.
-- Also rewrites funnel page calendar_slug references (including partially mangled DE leftovers).

UPDATE calendars SET slug = 'on-site-appointment' WHERE slug IN ('vor-ort-termin', 'ago-ort-termin') OR name = 'On-site appointment';
UPDATE calendars SET slug = 'free-intro-call' WHERE slug IN ('kostenloses-erstgesprach', 'freees-erstgesprach') OR name = 'Free intro call';
UPDATE calendars SET slug = 'initial-assessment-60-min' WHERE slug = 'erstbefund-60-min' OR name = 'Initial assessment (60 min)';
UPDATE calendars SET slug = 'physiotherapy-45-min' WHERE slug = 'physiotherapie-45-min' OR name = 'Physiotherapy (45 min)';
UPDATE calendars SET slug = 'product-demo' WHERE slug = 'produkt-demo' OR name = 'Product demo';
UPDATE calendars SET slug = 'strategy-call' WHERE slug = 'strategie-call' OR name = 'Strategy call';
UPDATE calendars SET slug = 'barista-course' WHERE slug = 'barista-kurs' OR name = 'Barista course';

UPDATE funnel_pages SET blocks = REPLACE(blocks, '"calendar_slug":"vor-ort-termin"', '"calendar_slug":"on-site-appointment"') WHERE blocks LIKE '%vor-ort-termin%';
UPDATE funnel_pages SET blocks = REPLACE(blocks, '"calendar_slug":"ago-ort-termin"', '"calendar_slug":"on-site-appointment"') WHERE blocks LIKE '%ago-ort-termin%';
UPDATE funnel_pages SET blocks = REPLACE(blocks, '"calendar_slug":"kostenloses-erstgesprach"', '"calendar_slug":"free-intro-call"') WHERE blocks LIKE '%kostenloses-erstgesprach%';
UPDATE funnel_pages SET blocks = REPLACE(blocks, '"calendar_slug":"freees-erstgesprach"', '"calendar_slug":"free-intro-call"') WHERE blocks LIKE '%freees-erstgesprach%';
UPDATE funnel_pages SET blocks = REPLACE(blocks, '"calendar_slug":"erstbefund-60-min"', '"calendar_slug":"initial-assessment-60-min"') WHERE blocks LIKE '%erstbefund-60-min%';
UPDATE funnel_pages SET blocks = REPLACE(blocks, '"calendar_slug":"physiotherapie-45-min"', '"calendar_slug":"physiotherapy-45-min"') WHERE blocks LIKE '%physiotherapie-45-min%';
UPDATE funnel_pages SET blocks = REPLACE(blocks, '"calendar_slug":"produkt-demo"', '"calendar_slug":"product-demo"') WHERE blocks LIKE '%produkt-demo%';
UPDATE funnel_pages SET blocks = REPLACE(blocks, '"calendar_slug":"strategie-call"', '"calendar_slug":"strategy-call"') WHERE blocks LIKE '%strategie-call%';
UPDATE funnel_pages SET blocks = REPLACE(blocks, '"calendar_slug":"barista-kurs"', '"calendar_slug":"barista-course"') WHERE blocks LIKE '%barista-kurs%';
