/** Way-finding for police cars: straight when nothing is in the way, otherwise along the street grid. */
import { CX, STREETS } from '../city/plan';
import type { World } from '../world/world';

export interface Pt { x: number; z: number }
const EAST = STREETS.filter((s) => s.along === 'x'), NORTH = STREETS.filter((s) => s.along === 'z');
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
/** Can a car drive from a to b in a straight line? Only fixed things count. */
export function clearWay(a: Pt, b: Pt, world: World, feet: number) {
  const n = Math.ceil(dist(a, b) / 1.2), moving = world.moving; world.moving = [];
  let free = true; for (let i = 1; i <= n && free; i++) free = !world.resolve(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, feet, 1.3, 1.05, 0.3).hit;
  world.moving = moving; return free;
}
/** The nearest point on the middle of a street, and the street it is on. */
function onStreet(p: Pt) {
  let best = { x: p.x, z: p.z, s: STREETS[0] }, bd = 1e9;
  for (const s of STREETS) {
    const q = s.along === 'x' ? { x: Math.max(CX + s.a, Math.min(CX + s.b, p.x)), z: s.at } : { x: CX + s.at, z: Math.max(s.a, Math.min(s.b, p.z)) }, d = dist(p, q);
    if (d < bd) { bd = d; best = { ...q, s }; }
  }
  return best;
}
/** Points to drive through, the target last. */
export function route(from: Pt, to: Pt): Pt[] {
  const a = onStreet(from), b = onStreet(to);
  const nodes: Pt[] = [a, b], links: [number, number][][] = [[], []];
  const lines = new Map<string, number[]>([[a.s.id, [0]]]); lines.set(b.s.id, [...(lines.get(b.s.id) ?? []), 1]);
  for (const e of EAST) for (const n of NORTH) {
    const x = CX + n.at, z = e.at; if (n.at < e.a || n.at > e.b || z < n.a || z > n.b) continue;
    const i = nodes.push({ x, z }) - 1; links.push([]); for (const id of [e.id, n.id]) lines.set(id, [...(lines.get(id) ?? []), i]);
  }
  for (const s of STREETS) {
    const on = (lines.get(s.id) ?? []).sort((i, j) => (s.along === 'x' ? nodes[i].x - nodes[j].x : nodes[i].z - nodes[j].z));
    for (let k = 1; k < on.length; k++) { const i = on[k - 1], j = on[k], d = dist(nodes[i], nodes[j]); links[i].push([j, d]); links[j].push([i, d]); }
  }
  const cost = nodes.map(() => Infinity), back = nodes.map(() => -1), done = new Set<number>(); cost[0] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < nodes.length; i++) if (!done.has(i) && cost[i] < Infinity && (u < 0 || cost[i] < cost[u])) u = i;
    if (u < 0 || u === 1) break; done.add(u);
    for (const [v, d] of links[u]) if (cost[u] + d < cost[v]) { cost[v] = cost[u] + d; back[v] = u; }
  }
  const path: Pt[] = [to]; for (let i = 1; i >= 0; i = back[i]) path.unshift(nodes[i]); return path;
}
