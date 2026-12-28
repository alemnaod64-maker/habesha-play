import { expect, it } from 'vitest';
import { LANGS, TEXT, type Lang } from '../src/i18n/text';
it('has every text in every language', () => { const keys = Object.keys(TEXT.en).sort(); for (const l of LANGS) { expect(Object.keys(TEXT[l.id as Lang]).sort()).toEqual(keys); for (const v of Object.values(TEXT[l.id])) expect(v.trim()).not.toBe(''); } });
it('writes Tigrinya and Amharic in Ethiopic script', () => { for (const l of ['ti', 'am'] as const) for (const [k, v] of Object.entries(TEXT[l])) expect(v, k).toMatch(/[\u1200-\u137f]/); });
