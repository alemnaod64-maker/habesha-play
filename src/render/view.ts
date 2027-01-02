import type { Football } from '../games/football';
import type { Animal } from '../animals/animal';
import type { Player } from '../player/player';
import type { World } from '../world/world';
import type { ChunkStream } from '../world/chunks';
import type { Villager } from '../village/villager';
import type { Car } from '../city/traffic';
import type { RoomId } from '../city/home';
import type { TradeId } from '../city/shop';
import type { Load } from '../city/work';
import type { Crop } from '../server/economy';
import type { Look } from '../save/save';

export interface ShopLook { trade: TradeId; shelves: number; decor: number; full: number }
/** What the farm looks like now. `none` is a field nobody has taken. */
export interface FarmFrame { plots: { state: 'none' | 'rough' | 'ready' | 'growing'; crop: Crop | null; grow: number; wet: boolean }[]; /** The animal that carries the sack. */ cargo: Animal | null; lost: { x: number; z: number } | null; /** What the player carries for work. */ load: Load | 'dish' | null; /** How the player's room in Asmara is furnished. */ room: RoomId; /** The player's shop: what it sells, how big and nice it is, and how full from 0 to 4. */ shop: ShopLook | null }
export interface Frame { player: Player; at: { x: number; y: number; z: number; h: number }; yaw: number; pitch: number; zoom: number; hour: number; time: number; dt: number; title: boolean; villagers: readonly Villager[]; /** 0 is closed, 1 is open. */ doors: ReadonlyMap<string, number>; talking: Villager | null; marker: { x: number; z: number } | null; animals: readonly Animal[]; riding: Animal | null; /** 0 on the ground beside the animal, 1 in the saddle. */ seat: number; beside: { x: number; z: number } | null; match: Football | null; farm: FarmFrame; cars: readonly { kind: Car['kind']; tint: string; x: number; z: number; h: number; roll: number }[]; /** The player sits in a car: the walker is hidden. */ driving?: boolean }
export interface Stats { calls: number; triangles: number; geometries: number; textures: number; chunks: number }
/** Anything that can show the game. The simulation never depends on which one is used. */
export interface View {
  readonly stream: ChunkStream | null;
  resize(w: number, h: number): void;
  setLook(l: Look): void;
  render(f: Frame): void;
  /** The point on the ground under a place on the screen, if this view can tell. */
  pick?(sx: number, sy: number, y: number): { x: number; z: number } | null;
  /** Which of these cars is under a finger on the screen, by its body and not by the ground behind it. */
  touch?(sx: number, sy: number, y: number, cars: readonly { x: number; z: number }[]): number;
  stats(): Stats;
  dispose(): void;
}
export type ViewDeps = { canvas: HTMLCanvasElement; world: World; look: Look };
