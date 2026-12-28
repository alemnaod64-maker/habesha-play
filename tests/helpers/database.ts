/** Starts a real, empty Postgres on this computer, with the same migrations as the live server. */
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BIN = ['/usr/lib/postgresql/17/bin', '/usr/lib/postgresql/16/bin'].find((d) => existsSync(d));
export const hasPostgres = !!BIN;
export interface Answer { ok?: Record<string, any>; error?: string; state?: any; token?: string; [k: string]: any }
export function startDatabase(port: number) {
  const dir = mkdtempSync(join(tmpdir(), 'hp-')), root = process.getuid?.() === 0; if (root) { execFileSync('chown', ['postgres', dir]); } else chmodSync(dir, 0o700);
  const run = (bin: string, args: string[]) => { const r = root ? spawnSync('runuser', ['-u', 'postgres', '--', join(BIN!, bin), ...args], { cwd: '/tmp', stdio: 'ignore' }) : spawnSync(join(BIN!, bin), args, { stdio: 'ignore' }); if (r.status) throw new Error(`${bin} failed`); };
  run('initdb', ['-D', join(dir, 'd'), '-U', 'postgres', '-A', 'trust', '--no-sync', '-E', 'UTF8', '--locale=C']); run('pg_ctl', ['-D', join(dir, 'd'), '-o', `-p ${port} -k ${dir} -c fsync=off -c listen_addresses=''`, '-l', join(dir, 'log'), '-w', 'start']);
  const sql = (q: string, role?: string) => { const r = spawnSync('psql', ['-h', dir, '-p', String(port), '-U', 'postgres', '-qAt', '-v', 'ON_ERROR_STOP=1'], { input: (role ? `set role ${role};` : '') + q, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };
  sql('create role anon; create role authenticated;'); const from = join(process.cwd(), 'server/migrations'); for (const f of readdirSync(from).sort()) sql(readFileSync(join(from, f), 'utf8'));
  const quote = (v: unknown) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
  /** Calls the game's only door in the same way as the internet does: as the role `anon`. */
  const call = (action: string, token: string | null | undefined, body: object, key: string | null) => `select public.hp(${quote(action)}, ${quote(token)}, ${quote(key)}::uuid, ${quote(JSON.stringify(body))}::jsonb);`;
  const hp = (action: string, token?: string | null, body: object = {}, key: string | null = crypto.randomUUID()): Answer => JSON.parse(sql(call(action, token, body, key), 'anon'));
  /** Does not wait, so several requests really run at the same time. */
  const together = (action: string, token: string, body: object) => new Promise<Answer>((done, fail) => { execFile('psql', ['-h', dir, '-p', String(port), '-U', 'postgres', '-qAt', '-c', 'set role anon', '-c', call(action, token, body, crypto.randomUUID())], (e, text) => (e ? fail(e) : done(JSON.parse(text)))); });
  return { sql, hp, together, stop() { try { run('pg_ctl', ['-D', join(dir, 'd'), '-m', 'immediate', 'stop']); } finally { rmSync(dir, { recursive: true, force: true }); } } };
}
