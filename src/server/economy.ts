/** The player's account as the server last told it. The game never changes an amount itself. */
import type { BusinessState } from '../city/shop';
import type { HomeState } from '../city/home';
import type { WorkState } from '../city/work';
import type { Answer, Door } from './door';
import type { AreaId } from '../towns/kit';

export type Crop = 'barley' | 'sorghum' | 'teff' | 'coffee';
export const CROPS: readonly Crop[] = ['barley', 'sorghum', 'teff', 'coffee'];
export type Season = 'kremti' | 'qewi' | 'hagay' | 'tsdya';
export interface Plot { n: number; state: 'rough' | 'ready' | 'growing'; crop: Crop | null; planted: number | null; ripe: number | null; need: number; watered: number }
export interface CarsState { catalog: { id: string; price: number; tank: number }[]; garage: { id: number; vehicle: string; fuel: number; stolen: boolean }[]; wanted: number | null; stars?: number | null; fine: number; repaint: number; jobs: { n: number; from: string; to: string; metres: number; pay: number; started: boolean; done: boolean }[] }
/** Friends are known by their code only. */
export interface Social { code: string; friends: { code: string; name: string; level: number; xp: number; wins: number }[]; asked: string[]; incoming: { code: string; name: string }[] }
export interface GameEvent { id: string; coins: number; xp: number; days: number; start: string; open: boolean; claimed: boolean }
export interface Order { n: number; item: string; qty: number; town: string; pay: number; done: boolean }
/** What the server says about trips and trade. */
export interface Travel { fares: Record<string, number>; cargo: number; cargoMax: number; wares: Record<string, { home: string; cost: number; here: number | null }>; album: string[]; trade: Record<string, number> }
export interface Job { n: number; kind: 'deliver' | 'carry' | 'find' | 'harvest'; data: { item?: Crop; qty?: number; to?: string; from?: string; spot?: number; for?: string }; coins: number; xp: number; progress: number; started: boolean; done: boolean }
export interface Account { food?: { n: number; to: string; metres: number; pay: number; started: boolean; done: boolean }[]; email?: string | null; name: string; coins: number; xp: number; level: number; water: number; jar: number; given: number; now: number; season: Season; items: Record<string, number>; plots: Plot[]; prices: Record<Crop, number>; missions: Job[]; paidWins: number; town: AreaId; travel?: Travel; social?: Social; events?: GameEvent[]; orders?: Order[]; bike?: number | null; cars?: CarsState; casino?: { min: number; max: number; limit: number; lost: number; fee: number; cap: number; paid: number }; cityPrices: Record<Crop, number>; work: WorkState; home: HomeState; business: BusinessState }
export interface Catalog { items: Record<string, { kind: string; price: number; once: boolean }>; crops: Record<Crop, { minutes: number; yield: number; waterings: number }>; plots: number[]; wins: number[] }
export interface Rank { players: { place: number; name: string; level: number; total: number; me: boolean }[]; me: number; count: number; villages: { id: string; name: [string, string, string]; people: number; total: number; week: number; crops: number; service: number; seed: number }[] }
export interface Entry { coins: number; xp: number; kind: string; ref: string; balance: number; at: number }
export interface Purse { /** none: no account yet. */ status: 'none' | 'ready' | 'away'; busy: boolean; me: Account | null; catalog: Catalog | null; error: string | null }
export interface Slot { get(): string | null; set(v: string | null): void }

const SLOT = 'habesha-play.account';
export const browserSlot: Slot = { get: () => { try { return localStorage.getItem(SLOT); } catch { return null; } }, set: (v) => { try { if (v) localStorage.setItem(SLOT, v); else localStorage.removeItem(SLOT); } catch { /* Storage is blocked. The code still works until the page closes. */ } } };
export const tidyCode = (v: string) => v.toLowerCase().replace(/[^0-9a-f]/g, '');
export const showCode = (v: string) => v.match(/.{1,6}/g)?.join('-') ?? '';

export class Economy {
  purse: Purse; private token: string | null; private ahead = 0; private at = 0; private line: Promise<unknown> = Promise.resolve();
  constructor(private door: Door, private slot: Slot, private changed: (p: Purse) => void, private id: () => string = () => crypto.randomUUID()) { const t = slot.get(); this.token = t && /^[0-9a-f]{36}$/.test(t) ? t : null; this.purse = { status: this.token ? 'away' : 'none', busy: false, me: null, catalog: null, error: null }; }
  get code() { return this.token; }
  get me() { return this.purse.me; }
  /** Server time, so a wrong clock on the phone changes nothing. */
  now() { return Date.now() + this.ahead; }
  private set(p: Partial<Purse>) { this.purse = { ...this.purse, ...p }; this.changed(this.purse); }
  /** Requests wait for each other. A lost connection is tried once more with the same key. */
  private ask(action: string, body: object = {}, token = this.token, pass?: string): Promise<Answer> {
    const key = this.id(), go = async (): Promise<Answer> => {
      this.set({ busy: true, error: null }); let a: Answer;
      try { a = await this.door({ action, token, key, body, pass }); } catch { try { await new Promise((k) => setTimeout(k, 700)); a = action === 'join' ? { error: 'offline' } : await this.door({ action, token, key, body, pass }); } catch { a = { error: 'offline' }; } }
      const me = a.state as Account | undefined; if (me) { this.ahead = me.now - Date.now(); this.at = Date.now(); }
      const lost = a.error === 'who'; this.set({ busy: false, error: a.error ?? null, ...(me ? { me, status: 'ready' as const } : {}), ...(a.catalog ? { catalog: a.catalog as Catalog } : {}), ...(a.error === 'offline' || a.error === 'page' ? { status: this.token ? ('away' as const) : ('none' as const) } : {}), ...(lost ? { status: 'none' as const, me: null } : {}) });
      return a;
    };
    const next = this.line.then(go, go); this.line = next; return next;
  }
  private keep(t: string | null) { this.token = t; this.slot.set(t); }
  async join(name: string) { const a = await this.ask('join', { name }, null); if (a.token) { this.keep(a.token); this.set({ status: 'ready' }); } return a; }
  /** Opens an account on this device with its code. Gives back the saved game kept with it. */
  async enter(code: string) { const t = tidyCode(code); if (t.length !== 36) { this.set({ error: 'who' }); return { error: 'who' } as Answer; } const a = await this.ask('load', {}, t); if (!a.error) { this.keep(t); this.set({ status: 'ready' }); } return a; }
  connect() { return this.token ? this.ask('state') : Promise.resolve({ error: 'who' } as Answer); }
  /** Prices move and days end, so an old answer is asked for again. */
  fresh() { if (this.token && !this.purse.busy && (Date.now() - this.at > 60000 || this.purse.status !== 'ready')) void this.connect(); }
  do(action: string, body: object = {}) { return this.token ? this.ask(action, body) : Promise.resolve({ error: 'who' } as Answer); }
  /** Signs in with a checked email. A new email needs a name and opens a new account. */
  async emailLogin(pass: string, name?: string) { const a = await this.ask('emailLogin', name ? { name } : {}, null, pass); if (a.token) { this.keep(a.token); this.set({ status: 'ready' }); } return a; }
  emailLink(pass: string) { return this.ask('emailLink', {}, this.token, pass); }
  async erase() { const a = await this.ask('erase'); if (!a.error) { this.keep(null); this.set({ status: 'none', me: null }); } return a; }
  has(item: string) { return this.purse.me?.items[item] ?? 0; }
  plot(n: number) { return this.purse.me?.plots.find((p) => p.n === n) ?? null; }
}
/** From 0 when sown to 1 when ripe. */
export const growth = (p: Plot, now: number) => (p.state === 'growing' ? Math.min(1, Math.max(0, (now - p.planted!) / (p.ripe! - p.planted!))) : 0);
/** Whether the field can take water now. Waterings are spread over the growing time. */
export const thirsty = (p: Plot, now: number) => p.state === 'growing' && p.watered < p.need && growth(p, now) < 1 && growth(p, now) >= p.watered / (p.need + 1);
