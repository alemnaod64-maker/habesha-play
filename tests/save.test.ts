import { emptyTallies } from '../src/games/record';
import { ANIMALS, fresh } from '../src/animals/animal';
import { describe, expect, it } from 'vitest';
import { SAVE_VERSION, SaveService, newGame, parseSave, type SaveStore } from '../src/save/save';
import { DEFAULT_KEYS, actionFor, cleanBindings, rebind } from '../src/input/bindings';

const memory = (): SaveStore & { data: Map<string, string> } => { const data = new Map<string, string>(); return { data, read: (k) => data.get(k) ?? null, write: (k, v) => void data.set(k, v) }; };
describe('saving', () => {
  it('returns exactly what was saved, with a new service, as after a restart', () => {
    const m = memory(), g = { ...newGame({ name: 'Selam', presentation: 'woman', skin: 4, trim: 2 }), position: { x: 12.5, z: -40.25, h: 1.5 }, stamina: 0.4, hour: 17.5, discovered: ['daero', 'spring'], met: ['tesfay'], learned: ['jebena'], marker: 'coffee', hay: 2, riding: 'bula' as const, animals: { bula: { ...fresh(ANIMALS[0]), owned: true, trust: 0.7, ridden: 321 } }, playSeconds: 99, savedAt: 5 };
    expect(new SaveService(m).save(g)).toBe(true); expect(new SaveService(m).load()).toEqual(g);
  });
  it('uses the backup when the main save is damaged', () => {
    const m = memory(), s = new SaveService(m); s.save({ ...newGame(), playSeconds: 1 }); s.save({ ...newGame(), playSeconds: 2 });
    m.data.set('habesha-play.save', '{"version":2,"posi'); expect(s.load()?.playSeconds).toBe(1);
  });
  it('does not replace a good backup with a damaged save', () => {
    const m = memory(), s = new SaveService(m); s.save({ ...newGame(), playSeconds: 1 }); s.save({ ...newGame(), playSeconds: 2 }); m.data.set('habesha-play.save', 'broken'); s.save({ ...newGame(), playSeconds: 3 });
    expect(parseSave(m.data.get('habesha-play.save.backup')!)?.playSeconds).toBe(1);
  });
  it('upgrades version 1 saves', () => { const g = parseSave(JSON.stringify({ version: 1, position: { x: 3, z: 4, h: 0 }, look: { name: 'Naod' } })); expect(g).toMatchObject({ version: SAVE_VERSION, position: { x: 3, z: 4 }, look: { name: 'Naod' }, playSeconds: 0 }); });
  it('upgrades Stage 1 saves without losing anything', () => { const old = { version: 2, savedAt: 9, look: { name: 'Naod', presentation: 'man', skin: 3, trim: 1 }, origin: 'adi-felema', scene: 'adi-felema', position: { x: 60, z: 26, h: 1 }, stamina: 0.5, hour: 12, discovered: ['spring'], playSeconds: 300 }; expect(parseSave(JSON.stringify(old))).toEqual({ ...old, version: SAVE_VERSION, met: [], learned: [], marker: null, animals: {}, hay: 0, riding: null, games: emptyTallies(), matches: [] }); });
  it('rejects or repairs bad values', () => {
    for (const t of [null, '', 'null', '[]', '{"version":99}', '{"version":2,"position":{"x":"a","z":0}}']) expect(parseSave(t)).toBeNull();
    const g = parseSave(JSON.stringify({ ...newGame(), position: { x: 1e9, z: 0, h: 0 }, discovered: ['nowhere', 'daero', 'daero', 3], look: { name: '<b>x</b>'.repeat(9), skin: 400 } }))!;
    expect(g.position.x).toBe(440); expect(g.discovered).toEqual(['daero']); expect(g.look.name).not.toMatch(/[<>]/); expect(g.look.skin).toBe(5);
  });
  it('reports a failed write instead of throwing', () => { const s = new SaveService({ read: () => null, write: () => { throw new Error('full'); } }); expect(s.save(newGame())).toBe(false); expect(s.ok).toBe(false); });
  it('stores no coins or XP on the device', () => expect(JSON.stringify(newGame())).not.toMatch(/coin|xp|money/i));
});
describe('key settings', () => {
  it('swaps when a key is already used', () => { const b = rebind(DEFAULT_KEYS, 'jump', 'KeyE'); expect(b.jump).toBe('KeyE'); expect(b.interact).toBe('Space'); expect(actionFor(b, 'Space')).toBe('interact'); expect(actionFor(b, 'ArrowUp')).toBe('forward'); });
  it('ignores damaged settings', () => { expect(cleanBindings({ jump: 'KeyW' })).toEqual(DEFAULT_KEYS); expect(cleanBindings(null)).toEqual(DEFAULT_KEYS); });
});
