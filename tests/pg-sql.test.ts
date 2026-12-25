import { describe, expect, it } from 'vitest';
import { translateSqlToPostgres } from '../server/core/pg-sql.js';

describe('translateSqlToPostgres', () => {
  it('binds unquoted ? and /*pghl-bind*/? while ignoring literals and comments', () => {
    const res = translateSqlToPostgres(
      `SELECT '?' AS q, id FROM contacts WHERE email = ? AND note != '/*pghl-bind*/?' -- ?\n AND status = /*pghl-bind*/?`,
    );
    expect(res.paramCount).toBe(2);
    expect(res.text).toBe(
      `SELECT '?' AS q, id FROM contacts WHERE email = $1 AND note != '/*pghl-bind*/?' -- ?\n AND status = $2`,
    );
  });

  it('rewrites INSERT OR IGNORE, json_each, LIKE, IFNULL, COLLATE NOCASE', () => {
    const res = translateSqlToPostgres(
      `INSERT OR IGNORE INTO tags (id, name) SELECT value, ? FROM json_each(?) WHERE value LIKE ? AND IFNULL(value, '') != '' ORDER BY value COLLATE NOCASE`,
    );
    expect(res.paramCount).toBe(3);
    expect(res.text).toBe(
      `INSERT INTO tags (id, name) SELECT value, $1 FROM pghl_json_each($2) WHERE value ILIKE $3 AND COALESCE(value, '') != '' ORDER BY value  ON CONFLICT DO NOTHING`,
    );
  });

  it('does not double-add ON CONFLICT when already present', () => {
    const res = translateSqlToPostgres(`INSERT OR IGNORE INTO t (id) VALUES (?) ON CONFLICT (id) DO NOTHING`);
    expect(res.text).toBe(`INSERT INTO t (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`);
  });

  it('preserves json_set with json(?) helper', () => {
    const res = translateSqlToPostgres(`UPDATE calendars SET settings = json_set(settings, '$.a', json(?)) WHERE id = ?`);
    expect(res.text).toBe(`UPDATE calendars SET settings = json_set(settings, '$.a', pghl_json($1)) WHERE id = $2`);
  });

  it('rewrites SQLite IS ? and IS NOT ? to IS NOT DISTINCT FROM / IS DISTINCT FROM', () => {
    const res = translateSqlToPostgres(`SELECT * FROM wiki_pages WHERE parent_id IS ? AND archived_by IS NOT ? AND deleted_at IS NOT NULL`);
    expect(res.paramCount).toBe(2);
    expect(res.text).toBe(`SELECT * FROM wiki_pages WHERE parent_id IS NOT DISTINCT FROM $1 AND archived_by IS DISTINCT FROM $2 AND deleted_at IS NOT NULL`);
  });

  it('rewrites scalar 2+-arg MAX/MIN to GREATEST/LEAST and numeric json_extract comparisons cleanly', () => {
    expect(translateSqlToPostgres(`SELECT MAX(0, total_cents - paid_cents), MAX(position), MIN(a, b), MIN(created_at) FROM invoices`).text).toBe(
      `SELECT GREATEST(0, total_cents - paid_cents), MAX(position), LEAST(a, b), MIN(created_at) FROM invoices`,
    );
    const numJson = translateSqlToPostgres(
      `SELECT COALESCE(SUM(json_extract(postings, '$[0].amount_cents')), 0) FROM acc_entries WHERE json_extract(data, '$.enabled') = 1 AND COALESCE(json_extract(settings, '$.reminder_hours'), 0) > 0 AND COALESCE(json_extract(custom, ?), '') != ''`,
    );
    expect(numJson.paramCount).toBe(1);
    expect(numJson.text).toBe(
      `SELECT COALESCE(SUM(pghl_json_num(json_extract(postings, '$[0].amount_cents'))), 0) FROM acc_entries WHERE pghl_json_num(json_extract(data, '$.enabled')) = 1 AND COALESCE(pghl_json_num(json_extract(settings, '$.reminder_hours')), 0) > 0 AND COALESCE(json_extract(custom, $1), '') != ''`,
    );
  });
});
