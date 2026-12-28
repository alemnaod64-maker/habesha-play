/** The player's own room in Asmara, and the way to get there. Prices and conditions are decided by the server. */
import type { Collider } from '../world/colliders';
import type { Account } from '../server/economy';
import type { Line } from '../village/dialogue';
import { DOOR_C, KERB, WALL_C, roomOf, within } from './plan';

export type RoomId = 'small' | 'large' | 'flat';
export const ROOM_IDS: readonly RoomId[] = ['small', 'large', 'flat'];
export interface HomeState { lives: 'village' | 'asmara'; letter: boolean; given: number; worked: number; rested: boolean; moved: boolean; room: RoomId | null; until: number | null; rooms: Record<RoomId, { price: number; xp: number; pay: number }>; residents: number }
/** What the elder and the server ask for. The server uses the same numbers. */
export const NEED = { given: 40, level: 2, worked: 3 } as const;

const b = roomOf('home'), at = (right: number, front: number) => within(b, right, front);
/** The back wall of the room stands in front of the real back wall; the small room also has a wall on the right. */
export const BACK = -1.7, SIDE = 2.3;
export const MY_DOOR = { ...at(0, b.d / 2 - WALL_C / 2), rot: b.rot }, MY_BED = at(-4.5, 1.1), WAKE = { ...at(-3.6, 2.2), h: b.rot };
/** Large pieces: right, front, half width, half depth, height. The same in every kind of room, so nobody bumps into something unseen. */
export const PIECES = { bed: [-5.45, -0.55, 1.05, 0.68, 0.6], chest: [-2.3, -1.3, 0.62, 0.3, 0.95], table: [-4.4, 4.35, 0.6, 0.4, 0.76] } as const;
export const MORE = { stove: [4.7, -1.3, 1.3, 0.32, 0.9], dining: [4.5, 2.9, 0.62, 0.62, 0.76], seat: [6.25, 0.7, 0.42, 0.95, 0.5] } as const;
type Piece = readonly [number, number, number, number, number];
const block = ([r, f, hw, hd, top]: Piece): Collider => ({ kind: 'box', ...at(r, f), hw, hd, rot: b.rot, base: -1, top: KERB + top });
export const HOME_COLLIDERS: readonly Collider[] = [...Object.values(PIECES), ...Object.values(MORE)].map(block).concat([['pension', 0.8, 1.6, 0.3, 1.2], ['office', 0.62, 0.4, 0.25, 1.6]].flatMap(([r, x, f, hw, hd]) => { const o = roomOf(r as 'office'); return [-1, 1].map((s): Collider => ({ kind: 'box', ...within(o, s * (o.w / 2 - +x), +f), hw: +hw, hd: +hd, rot: o.rot, base: -1, top: KERB + 0.5 })); })).concat({ kind: 'box', ...at(0, BACK), hw: b.w / 2, hd: 0.1, rot: b.rot, base: -1, top: 4, camera: true });
export const SMALL_WALL: Collider = { kind: 'box', ...at(SIDE, 2), hw: 0.1, hd: 4, rot: b.rot, base: -1, top: 4, camera: true };
export const LOCKED: Collider = { kind: 'box', x: MY_DOOR.x, z: MY_DOOR.z, hw: DOOR_C / 2, hd: 0.09, rot: b.rot, base: -1, top: 3, camera: true };
export const housed = (h: HomeState | undefined, now: number) => !!h?.room && !!h.until && h.until > now;
export const daysLeft = (h: HomeState, now: number) => Math.max(0, ((h.until ?? 0) - now) / 86400000);

export interface Step { id: 'help' | 'level' | 'letter' | 'work' | 'rent' | 'move'; have: number; want: number; done: boolean; mark: string }
/** The six steps from the village to a life in the city, in order. */
export function steps(me: Account, now: number): Step[] {
  const h = me.home, s = (id: Step['id'], have: number, want: number, mark: string, done = have >= want): Step => ({ id, have: Math.min(have, want), want, done, mark });
  return [s('help', h.given, NEED.given, 'market', h.letter || h.given >= NEED.given), s('level', me.level, NEED.level, 'market', h.letter || me.level >= NEED.level), s('letter', +h.letter, 1, 'daero'), s('work', h.worked, NEED.worked, 'jobcentre'), s('rent', +housed(h, now), 1, 'pension'), s('move', +(h.lives === 'asmara'), 1, 'pension')];
}

/** Office work: each letter goes into one tray. The server holds the same list; a test compares them. */
export const TRAYS = ['harnet', 'nakfa', 'sematat', 'bus'] as const;
export type Tray = (typeof TRAYS)[number];
export const POST: Record<string, Tray> = { impero: 'harnet', cathedral: 'harnet', opera: 'harnet', bar: 'harnet', grocer: 'harnet', semhar: 'nakfa', kitchen: 'nakfa', jobcentre: 'nakfa', tagliero: 'sematat', tesfay: 'bus', letebrhan: 'bus', osman: 'bus' };
export const TRAY: Record<Tray, Line> = { harnet: ['Harnet Avenue', 'ጎደና ሓርነት', 'ሐርነት መንገድ'], nakfa: ['Nakfa Street', 'ጎደና ናቕፋ', 'ናቅፋ መንገድ'], sematat: ['Sematat Avenue', 'ጎደና ሰማእታት', 'ሰማእታት መንገድ'], bus: ['Bus to Adi Felema', 'ኣውቶቡስ ናብ ዓዲ ፈለማ', 'አውቶቡስ ወደ ዓዲ ፈለማ'] };
