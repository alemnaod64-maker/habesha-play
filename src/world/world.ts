/** What the player can stand on and bump into. Independent of what is drawn. */
import { CHUNK, buildChunk, placedNear, chunkExists, chunkKey, chunkOf, type Chunk } from './chunks';
import { pushOut, reach, type Collider } from './colliders';
import { FLOOR, houseFloor } from './layout';
import { height, keepIn } from './terrain';

const NEAR = 14;
/** Ground or house floor, without furniture. */
export function surface(x: number, z: number) {
  const f = Math.abs(x) < 100 && Math.abs(z) < 100 ? houseFloor(x, z) : null;
  return f ? Math.max(height(x, z), height(f.house.x, f.house.z) + FLOOR) : height(x, z);
}
export class World {
  /** Things that move: closed doors and villagers. Refreshed by the game. */
  moving: Collider[] = [];
  private cache = new Map<string, Chunk>();
  private near: Collider[] = [];
  private nx = Infinity;
  private nz = Infinity;

  private chunk(cx: number, cz: number) {
    const k = chunkKey(cx, cz);
    let c = this.cache.get(k);
    if (!c) {
      c = buildChunk(cx, cz);
      if (this.cache.size > 24) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(k, c);
    }
    return c;
  }
  collidersNear(x: number, z: number): readonly Collider[] {
    if (Math.hypot(x - this.nx, z - this.nz) > 4) {
      this.nx = x; this.nz = z;
      const close = (c: Collider) => Math.hypot(c.x - x, c.z - z) < NEAR + reach(c);
      this.near = placedNear(x).filter(close);
      for (let cx = chunkOf(x - NEAR); cx <= Math.floor((x + NEAR) / CHUNK); cx++)
        for (let cz = chunkOf(z - NEAR); cz <= Math.floor((z + NEAR) / CHUNK); cz++)
          if (chunkExists(cx, cz)) this.near.push(...this.chunk(cx, cz).colliders.filter(close));
    }
    return this.near;
  }
  /** Highest surface a foot at this height can rest on. */
  ground(x: number, z: number, feet: number, step = 0.35) {
    let g = height(x, z);
    const floor = surface(x, z); if (feet >= floor - step) g = floor;
    for (const c of this.collidersNear(x, z)) if (!c.roof && c.top > g && feet >= c.top - step && pushOut(c, x, z, 0.02)) g = c.top;
    return g;
  }
  /** Moves a circle out of everything solid at its height. Returns the corrected position. */
  resolve(x: number, z: number, feet: number, tall: number, r: number, step = 0.35): { x: number; z: number; hit: boolean } {
    let hit = false;
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const list of [this.collidersNear(x, z), this.moving]) for (const c of list) {
        if (c.roof || feet >= c.top - step || feet + tall <= c.base) continue;
        const p = pushOut(c, x, z, r);
        if (p) { x += p[0]; z += p[1]; hit = moved = true; }
      }
      if (!moved) break;
    }
    const k = keepIn(x, z); if (k.x !== x || k.z !== z) { hit = true; x = k.x; z = k.z; }
    return { x, z, hit };
  }
  /** Lowest roof above a point, or Infinity. */
  ceiling(x: number, z: number) { let y = Infinity; for (const c of this.collidersNear(x, z)) if (c.roof && c.base < y && pushOut(c, x, z, 0)) y = c.base; return y; }
  /** True when a point is inside something the camera should not pass through. */
  blocksCamera(x: number, y: number, z: number) {
    if (y < height(x, z) + 0.25) return true;
    for (const list of [this.collidersNear(x, z), this.moving]) for (const c of list) if (c.camera && y < c.top + 0.3 && y > c.base - 0.12 && pushOut(c, x, z, 0.25)) return true;
    return false;
  }
}
