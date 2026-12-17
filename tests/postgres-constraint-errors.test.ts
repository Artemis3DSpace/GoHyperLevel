import { expect, it } from 'vitest';
import { constraintError } from '../server/core/http.js';
import { PostgresOperationError } from '../server/core/postgres.js';

it('maps PostgreSQL constraint SQLSTATEs without exposing database details', () => {
  for (const [code, status] of [['23505', 409], ['23502', 400], ['23503', 400], ['23514', 400], ['23P01', 409]] as const) {
    const error = new PostgresOperationError({ code, detail: 'sensitive user input' });
    const result = constraintError(error);
    expect(result?.status).toBe(status);
    expect(result?.message).not.toContain('sensitive user input');
  }
  const guard = constraintError(new PostgresOperationError({ code: 'P1001', detail: 'untrusted text' }));
  expect(guard?.status).toBe(409);
  expect(guard?.message).toContain('Buchhaltung');
  expect(guard?.message).not.toContain('untrusted text');
  expect(constraintError(new PostgresOperationError({ code: 'P1999' }))).toBeUndefined();
  expect(constraintError(new PostgresOperationError({ code: '42P01' }))).toBeUndefined();
});
