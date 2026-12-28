export type Quality = 'LOW' | 'MEDIUM' | 'HIGH' | 'FALLBACK_2D';
export const QUALITIES: readonly Quality[] = ['LOW', 'MEDIUM', 'HIGH', 'FALLBACK_2D'];
export interface Preset { pixelRatio: number; shadow: number; chunkRadius: number; grass: number; people: number; leaves: number; fps: number; textures: number; antialias: boolean }
export const PRESETS: Record<Exclude<Quality, 'FALLBACK_2D'>, Preset> = {
  LOW: { pixelRatio: 0.8, shadow: 0, chunkRadius: 2, grass: 0, people: 5, leaves: 0.55, fps: 30, textures: 256, antialias: false },
  MEDIUM: { pixelRatio: 1.15, shadow: 1024, chunkRadius: 3, grass: 2600, people: 9, leaves: 0.8, fps: 60, textures: 512, antialias: true },
  HIGH: { pixelRatio: 1.75, shadow: 2048, chunkRadius: 4, grass: 6500, people: 12, leaves: 1, fps: 60, textures: 512, antialias: true },
};
export function guessQuality(): Quality {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4, touch = matchMedia('(pointer: coarse)').matches;
  if (memory <= 3 || (navigator.hardwareConcurrency ?? 4) <= 4) return 'LOW';
  return touch ? 'MEDIUM' : 'HIGH';
}
