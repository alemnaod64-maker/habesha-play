/** Solid shapes. Each has a top, so low walls and rocks can be jumped on. */
export type Collider =
  | { kind: 'circle'; x: number; z: number; r: number; base: number; top: number; camera?: boolean; roof?: boolean }
  | { kind: 'box'; x: number; z: number; hw: number; hd: number; rot: number; base: number; top: number; camera?: boolean; roof?: boolean };

export const reach = (c: Collider) => (c.kind === 'circle' ? c.r : Math.hypot(c.hw, c.hd));

/** Push needed to move a circle out of a shape, or null when they do not touch. */
export function pushOut(c: Collider, x: number, z: number, r: number): [number, number] | null {
  const dx = x - c.x, dz = z - c.z;
  if (c.kind === 'circle') {
    const d = Math.hypot(dx, dz), gap = c.r + r - d;
    if (gap <= 0) return null;
    return d > 1e-6 ? [(dx / d) * gap, (dz / d) * gap] : [gap, 0];
  }
  const s = Math.sin(c.rot), k = Math.cos(c.rot), lx = dx * k - dz * s, lz = dx * s + dz * k;
  const nx = Math.max(-c.hw, Math.min(c.hw, lx)), nz = Math.max(-c.hd, Math.min(c.hd, lz));
  let px = lx - nx, pz = lz - nz;
  const d = Math.hypot(px, pz);
  if (d >= r) return null;
  if (d > 1e-6) { const g = (r - d) / d; px *= g; pz *= g; }
  else if (c.hw - Math.abs(lx) < c.hd - Math.abs(lz)) { px = (lx < 0 ? -1 : 1) * (c.hw - Math.abs(lx) + r); pz = 0; }
  else { px = 0; pz = (lz < 0 ? -1 : 1) * (c.hd - Math.abs(lz) + r); }
  return [px * k + pz * s, -px * s + pz * k];
}
