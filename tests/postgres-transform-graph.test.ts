import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const python = process.env.PGHL_SQLGLOT_PYTHON;
describe.skipIf(!python)('symbol-aware transformation graph', () => {
  it('propagates through an imported constant alias and can roll back', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pghl-transform-graph-'));
    const root = join(dir, 'server'), core = join(root, 'core'); mkdirSync(core, { recursive:true });
    const project = join(dir, 'tsconfig.json'), report = join(dir, 'batch.json');
    const service = join(root, 'service.ts'), caller = join(root, 'caller.ts');
    const before = "import { Db } from './core/db.js';\nexport function lookup(db: Db, id: string): string | undefined { return db.get('SELECT id FROM items WHERE id = ?', id)?.id; }\n";
    const callerBefore = "import { Db } from './core/db.js';\nimport { lookup } from './service.js';\nconst alias = lookup;\nexport function caller(db: Db, id: string): string | undefined { return alias(db, id); }\n";
    writeFileSync(project, JSON.stringify({ compilerOptions:{ target:'ES2022', module:'ESNext', moduleResolution:'Bundler', strict:true, noEmit:true, types:[] }, include:['server/**/*.ts'] }));
    writeFileSync(join(core, 'db.ts'), "export class Db { get(_sql: string, ..._args: string[]): { id: string } | undefined { return undefined; } }\n");
    writeFileSync(service, before); writeFileSync(caller, callerBefore);
    const run = (args: string[]) => spawnSync(process.execPath, ['scripts/postgres-migration/transform.mjs', ...args], { encoding:'utf8', env:process.env, timeout:60000 });
    const generated = run(['--mode','dry-run','--project',project,'--file',service,'--function','lookup','--report',report]);
    expect(generated.status, generated.stderr).toBe(0);
    const batch = JSON.parse(readFileSync(report, 'utf8'));
    expect(batch.functionsMadeAsync).toBe(2);
    expect(batch.crossFileCallsUpdated).toBe(1);
    expect(run(['--mode','apply','--report',report,'--source-root',root]).status).toBe(0);
    const checked = run(['--mode','validate','--report',report]);
    expect(checked.status, checked.stdout + checked.stderr).toBe(0);
    expect(readFileSync(caller, 'utf8')).toContain('await alias(');
    expect(run(['--mode','rollback','--report',report,'--source-root',root]).status).toBe(0);
    expect(readFileSync(service, 'utf8')).toBe(before);
    expect(readFileSync(caller, 'utf8')).toBe(callerBefore);
    const unsafeCaller = "import { lookup } from './service.js';\nconst alias = lookup;\nexport const callbacks = [alias];\n";
    writeFileSync(caller, unsafeCaller);
    const refused = run(['--mode','dry-run','--project',project,'--file',service,'--function','lookup','--report',join(dir,'unsafe.json')]);
    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain('UNRESOLVED_FUNCTION_REFERENCE');
    expect(readFileSync(caller, 'utf8')).toBe(unsafeCaller);
  }, 120000);
  it.each([
    ['arrow', "import { Db } from './core/db.js';\nexport const read = async (db: Db, id: string): Promise<string | undefined> => db.get('SELECT id FROM items WHERE id = ?', id)?.id;\n"],
    ['method', "import { Db } from './core/db.js';\nexport class Service { async read(db: Db, id: string): Promise<string | undefined> { return db.get('SELECT id FROM items WHERE id = ?', id)?.id; } }\n"],
  ])('transforms an already-async %s without changing its interface', (_kind, before) => {
    const dir = mkdtempSync(join(tmpdir(), 'pghl-transform-method-'));
    const root = join(dir, 'server'), core = join(root, 'core'); mkdirSync(core, {recursive:true});
    const project = join(dir, 'tsconfig.json'), service = join(root, 'service.ts'), report = join(dir, 'batch.json');
    writeFileSync(project, JSON.stringify({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'Bundler',strict:true,noEmit:true,types:[]},include:['server/**/*.ts']}));
    writeFileSync(join(core, 'db.ts'), "export class Db { get(_sql: string, ..._args: string[]): { id: string } | undefined { return undefined; } }\n");
    writeFileSync(service, before);
    const run = (args: string[]) => spawnSync(process.execPath, ['scripts/postgres-migration/transform.mjs', ...args], {encoding:'utf8', env:process.env, timeout:60000});
    const result = run(['--mode','dry-run','--project',project,'--file',service,'--function','read','--report',report]);
    expect(result.status, result.stderr).toBe(0);
    expect(run(['--mode','apply','--report',report,'--source-root',root]).status).toBe(0);
    const checked = run(['--mode','validate','--report',report]);
    expect(checked.status, checked.stdout + checked.stderr).toBe(0);
    expect(run(['--mode','rollback','--report',report,'--source-root',root]).status).toBe(0);
    expect(readFileSync(service, 'utf8')).toBe(before);
  }, 120000);

  it('propagates into a recognised asynchronous router handler but rejects other callbacks', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pghl-transform-route-'));
    const root = join(dir, 'server'), core = join(root, 'core'); mkdirSync(core, {recursive:true});
    const project = join(dir, 'tsconfig.json'), service = join(root, 'service.ts'), caller = join(root, 'caller.ts'), report = join(dir, 'batch.json');
    writeFileSync(project, JSON.stringify({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'Bundler',strict:true,noEmit:true,types:[]},include:['server/**/*.ts']}));
    writeFileSync(join(core, 'db.ts'), "export class Db { get(_sql: string, ..._args: string[]): { id: string } | undefined { return undefined; } }\n");
    writeFileSync(join(core, 'http.ts'), "export class Router { get(_path: string, _auth: string, _handler: () => unknown | Promise<unknown>): void {} }\n");
    const before = "import { Db } from './core/db.js';\nexport function read(db: Db): string | undefined { return db.get('SELECT id FROM items WHERE id = ?', 'one')?.id; }\n";
    writeFileSync(service, before);
    writeFileSync(caller, "import { Db } from './core/db.js';\nimport { Router } from './core/http.js';\nimport { read } from './service.js';\nexport function register(router: Router, db: Db) { router.get('/test', 'user', () => read(db)); }\n");
    const run = (args: string[]) => spawnSync(process.execPath, ['scripts/postgres-migration/transform.mjs', ...args], {encoding:'utf8', env:process.env, timeout:60000});
    const result = run(['--mode','dry-run','--project',project,'--file',service,'--function','read','--report',report]);
    expect(result.status, result.stderr).toBe(0);
    expect(run(['--mode','apply','--report',report,'--source-root',root]).status).toBe(0);
    expect(readFileSync(caller, 'utf8')).toContain('async () => (await read(db))');
    const checked = run(['--mode','validate','--report',report]);
    expect(checked.status, checked.stdout + checked.stderr).toBe(0);
    expect(run(['--mode','rollback','--report',report,'--source-root',root]).status).toBe(0);
    writeFileSync(caller, "import { Db } from './core/db.js';\nimport { read } from './service.js';\nexport function run(db: Db) { return [1].map(() => read(db)); }\n");
    const refused = run(['--mode','dry-run','--project',project,'--file',service,'--function','read','--report',join(dir,'unsafe.json')]);
    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain('UNSUPPORTED_FUNCTION_BOUNDARY');
  }, 120000);

});
