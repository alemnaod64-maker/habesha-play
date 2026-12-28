import { describe, expect, it } from 'vitest';
import { CHUNK, ChunkStream, buildChunk, chunkKey, wantedChunks, type Chunk } from '../src/world/chunks';
import { PLACES, lineage, locationAt, place } from '../src/world/registry';
import { groundColor, height } from '../src/world/terrain';

describe('registry', () => {
  it('has unique ids, valid parents and names in three languages', () => {
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
    for (const p of PLACES) { if (p.parent) expect(place(p.parent), p.id).toBeDefined(); for (const l of ['en', 'ti', 'am'] as const) expect(p.name[l].length).toBeGreaterThan(1); }
  });
  it('follows country, zoba, subregion, settlement, district, location', () =>
    expect(lineage('daero').map((p) => p.kind)).toEqual(['country', 'zoba', 'subregion', 'village', 'district', 'location']));
  it('never gives an invented place real coordinates', () => { for (const p of PLACES) if (p.reality === 'fictional') expect(p.geo).toBeUndefined(); });
  it('lists the ten cities; Asmara and the nine towns of Stage 10 are playable', () => {
    const c = PLACES.filter((p) => p.kind === 'city'); expect(c).toHaveLength(10); expect(c.every((p) => p.geo)).toBe(true); expect(c.filter((p) => p.playable)).toHaveLength(10); expect(PLACES.filter((p) => p.kind === 'village' && p.reality === 'fictional').map((p) => p.id).sort()).toEqual(['adi-felema', 'geza-awlie', 'hilat-dom']);
  });
  it('finds locations by position', () => { expect(locationAt(1, 2)?.id).toBe('daero'); expect(locationAt(300, 300)).toBeUndefined(); });
});
describe('terrain and streaming', () => {
  it('is repeatable and has no jumps between neighbouring points', () => {
    for (let i = 0; i < 400; i++) { const x = (i * 37) % 800 - 400, z = (i * 91) % 800 - 400; expect(height(x, z)).toBe(height(x, z)); expect(Math.abs(height(x, z) - height(x + 0.05, z))).toBeLessThan(0.4); for (const c of groundColor(x, z, 0.3)) expect(c).toBeGreaterThanOrEqual(0); }
  });
  it('builds the same square every time', () => expect(buildChunk(2, -3)).toEqual(buildChunk(2, -3)));
  it('keeps plants inside their square', () => { for (const p of buildChunk(-4, 1).plants) { expect(Math.floor(p.x / CHUNK)).toBe(-4); expect(Math.floor(p.z / CHUNK)).toBe(1); } });
  it('loads the nearest first, respects the budget and frees what is far away', () => {
    const live = new Set<string>(), log: Chunk[] = [];
    const s = new ChunkStream({ load: (c) => { live.add(chunkKey(c.cx, c.cz)); log.push(c); }, unload: (c) => { expect(live.delete(chunkKey(c.cx, c.cz))).toBe(true); } }, 2);
    s.update(0, 0, 1); expect(live.size).toBe(1); expect(log[0]).toMatchObject({ cx: 0, cz: 0 });
    while (!s.ready(0, 0)) s.update(0, 0, 3);
    const full = live.size; let most = 0;
    for (let x = 0; x <= 400; x += 4) { s.update(x, 0, 2); most = Math.max(most, live.size); }
    expect(most).toBeLessThan(full * 1.9); expect(live.has(chunkKey(0, 0))).toBe(false);
    s.clear(); expect(live.size).toBe(0);
  });
  it('asks for nothing outside the world', () => { for (const w of wantedChunks(500, 500, 3)) { expect(w.cx).toBeLessThan(8); expect(w.cz).toBeLessThan(8); } });
});
