export type Action = 'forward' | 'back' | 'left' | 'right' | 'run' | 'jump' | 'interact' | 'care' | 'menu';
export type Bindings = Record<Action, string>;
export const ACTIONS: readonly Action[] = ['forward', 'back', 'left', 'right', 'run', 'jump', 'interact', 'care', 'menu'];
export const DEFAULT_KEYS: Bindings = { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft', jump: 'Space', interact: 'KeyE', care: 'KeyC', menu: 'Escape' };
/** Arrow keys always work too, whatever the player chooses. */
export const FIXED: Partial<Record<string, Action>> = { ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right', ShiftRight: 'run' };

/** Sets a key. If another action used it, the two swap, so no action is ever left without a key. */
export function rebind(b: Bindings, action: Action, code: string): Bindings {
  const next = { ...b }, taken = ACTIONS.find((a) => a !== action && b[a] === code);
  if (taken) next[taken] = b[action];
  next[action] = code;
  return next;
}
export function actionFor(b: Bindings, code: string): Action | undefined { return ACTIONS.find((a) => b[a] === code) ?? FIXED[code]; }
export function cleanBindings(v: unknown): Bindings {
  const o = (v ?? {}) as Partial<Bindings>, out = { ...DEFAULT_KEYS };
  for (const a of ACTIONS) if (typeof o[a] === 'string' && /^\w{2,24}$/.test(o[a]!)) out[a] = o[a]!;
  // Older settings have no care key. Pick a free one instead of resetting the others.
  if (!o.care) out.care = ['KeyC', 'KeyF', 'KeyV', 'KeyX'].find((k) => !ACTIONS.some((a) => a !== 'care' && out[a] === k))!;
  return new Set(Object.values(out)).size === ACTIONS.length ? out : { ...DEFAULT_KEYS };
}
export const keyName = (code: string) => code.replace(/^Key|^Digit/, '').replace(/^Arrow/, '').replace(/(Left|Right)$/, (m) => (code.startsWith('Arrow') ? m : ''));
