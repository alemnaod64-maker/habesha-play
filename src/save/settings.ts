import { cleanBindings, DEFAULT_KEYS, type Bindings } from '../input/bindings';
import type { Lang } from '../i18n/text';
import type { Quality } from '../render/quality';
export interface Settings { lang: Lang; quality: Quality | 'auto'; volume: number; sensitivity: number; invert: boolean; leftHand: boolean; buttonSize: number; showFps: boolean; keys: Bindings }
const KEY = 'habesha-play.settings';
export const DEFAULTS: Settings = { lang: 'ti', quality: 'auto', volume: 0.7, sensitivity: 1, invert: false, leftHand: false, buttonSize: 1, showFps: false, keys: DEFAULT_KEYS };
export function cleanSettings(v: unknown): Settings {
  const o = (v ?? {}) as Partial<Settings>, n = (x: unknown, d: number, a: number, b: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d);
  return {
    lang: o.lang === 'en' || o.lang === 'am' ? o.lang : 'ti', quality: ['LOW', 'MEDIUM', 'HIGH', 'FALLBACK_2D'].includes(o.quality as string) ? o.quality! : 'auto', volume: n(o.volume, 0.7, 0, 1), sensitivity: n(o.sensitivity, 1, 0.3, 2.5), buttonSize: n(o.buttonSize, 1, 0.8, 1.4),
    invert: o.invert === true, leftHand: o.leftHand === true, showFps: o.showFps === true, keys: cleanBindings(o.keys),
  };
}
export function loadSettings(): Settings { try { return cleanSettings(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return { ...DEFAULTS }; } }
export function storeSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* Settings then last until the page closes. */ } }
