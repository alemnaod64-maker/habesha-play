import { describe, expect, it } from 'vitest';
import sql from '../server/migrations/008_social.sql?raw';
import { S, S_KIND, S_TROUBLE } from '../src/i18n/social';

const full = (l: readonly string[]) => l.length === 3 && l.every((x) => x.trim().length > 0);
describe('words for friends, days and the bicycle', () => {
  it('exist in three languages', () => { for (const [k, v] of Object.entries({ ...S, ...S_TROUBLE, ...S_KIND })) expect(full(v as string[]), k).toBe(true); });
  it('name every event that the server knows', () => { for (const m of sql.matchAll(/\('([a-z]+)', \d+, \d+, \d, 15, 20\)/g)) expect(S[m[1] as 'meskel'], m[1]).toBeDefined(); });
  it('has a message for every refusal the server can give to these actions', () => { for (const code of ['noCode', 'self', 'tooMany', 'notToday', 'rented']) expect(S_TROUBLE[code], code).toBeDefined(); for (const m of sql.matchAll(/play\.stop\('([a-zA-Z]+)'\)/g)) expect(['noCode', 'self', 'already', 'tooMany', 'bad', 'notToday', 'notHere', 'rented', 'missing', 'coins']).toContain(m[1]); });
});
