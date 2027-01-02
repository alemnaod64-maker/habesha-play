/** Connects simulation, view, input, sound and saving. The interface reads `snapshot` and calls the methods. */
import { clamp, damp, lerp, turnTo } from './core/math';
import { ANIMALS, LOOSE, PRACTICE, GIFT_TRUST, makeAnimals, practice, type Animal, type AnimalId } from './animals/animal';
import { Football } from './games/football';
import { emptyTallies, record, type GameId, type Level, type Match, type Tallies } from './games/record';
import { GAME_TEXT } from './games/text';
import { rng } from './core/math';
import { GameAudio } from './audio/audio';
import { Input } from './input/input';
import type { Key } from './i18n/text';
import { Player } from './player/player';
import { PRESETS, guessQuality, type Quality } from './render/quality';
import { View2D } from './render/view2d';
import type { Stats, View } from './render/view';
import { View3D } from './render/view3d';
import { HAY_MAX, SaveService, browserStore, cleanLook, newGame, parseSave, type Look, type SaveGame } from './save/save';
import { loadSettings, storeSettings, type Settings } from './save/settings';
import { TALK, THING_TEXT, say, type PersonId, type Topic } from './village/dialogue';
import { markName, markSpot } from './village/marks';
import { CITY_AREA, Nav } from './village/nav';
import { cityRoom, CITY_ARRIVE, CITY_BENCHES, CITY_STOP, isCity } from './city/plan';
import { extra, isExtra, isWalker, makeCitizens } from './city/people';
import { ARRIVE as TOWN_ARRIVE, areaOf, centerOf, isTown, town as townOf, townArea, type AreaId, type TownId } from './towns/kit';
import { isTrader, makeTownFolk } from './towns/people';
import { T } from './i18n/towns';
import { defOf } from './towns/kit';
import { CITY_SPOTS } from './city/spots';
import { GREETINGS } from './city/talk';
import { makeTraffic, type Car } from './city/traffic';
import type { Shop } from './village/farm';
import { DINING, DOORSTEPS, PICKUPS, QUESTS, SEAT, workPlace, type Career, type Offer, type Quest, type QuestStep, type Sale, type Table, type WorkState } from './city/work';
import { DISH, J, LOAD } from './i18n/work';
import { LOCKED, MY_BED, MY_DOOR, SMALL_WALL, WAKE, housed, type RoomId } from './city/home';
import { H } from './i18n/home';
import { BEHIND, QUEUE, SHOP_DOOR, SHOP_LOCKED, furniture, isOpen, working, type TradeId, type Wish } from './city/shop';
import { B } from './i18n/business';
import type { Line } from './village/dialogue';
import { BUS_ARRIVE, BUS_STOP, DOORS, SPOTS, doorCollider, type Thing } from './village/objects';
import { makeVillagers, type Villager } from './village/villager';
import { BENCHES, FIELD, SPRING, TROUGH, type Bench } from './world/layout';
import { locationAt, place } from './world/registry';
import { World } from './world/world';
import { door } from './server/door';
import type { Answer } from './server/door';
import { Economy, browserSlot, growth, type Purse } from './server/economy';
import { E, TROUBLE } from './i18n/economy';
import { Cars, steerOf, type Ctx } from './cars/session';
import { PARKED, CASINO, DEALER, FOOD, FOOD_SPOTS, RELEASE, type Parked as ParkedSpot } from './cars/cars';
import { C } from './i18n/cars';
import { COUNTERS, DROPS, LOST, PLOT, PLOTS, SACK, SELLER } from './village/farm';
import type { FarmFrame } from './render/view';

export type Phase = 'title' | 'play' | 'paused' | 'talk' | 'board' | 'travel';
/** What the player is reading: a villager's words or a thing. `line` is a topic number or the greeting. */
export type Panel = { kind: 'person'; id: PersonId; line: 'first' | 'again' | number } | { kind: 'thing'; id: Thing } | { kind: 'animal'; id: AnimalId } | { kind: 'plot'; n: number } | { kind: 'shop'; goods: Shop } | { kind: 'bus' } | { kind: 'trader' } | { kind: 'dealer' } | { kind: 'food' } | { kind: 'casino' } | { kind: 'caught'; fine: number } | { kind: 'sign'; id: string } | { kind: 'dish' } | { kind: 'till' } | { kind: 'post' } | { kind: 'counter' };
/** A shift at Rahwa's kitchen, in Gebre's shop or in the office of the job centre. */
export interface Shift { id: string; career: 'waiter' | 'assistant' | 'clerk'; tables: Table[]; sales: Sale[]; mail: { to: string }[]; i: number; stage: 'ask' | 'fetch' | 'serve'; hand: string | null; answers: unknown[] }
export interface Action { key: Key; name: string }
export interface Notice { id: number; key: Key; /** Words that replace the text of `key`. */ text?: string; placeId?: string; note?: string }
export interface Snapshot { phase: Phase; /** Where the bus is going while the travel screen shows, or sleeping, or moving in. */ travel: AreaId | 'sleep' | 'move' | null; /** The account, as the server last told it. */ purse: Purse; /** The shift that is running. */ shift: Shift | null; /** How often the load was shaken. */ shaken: number; /** Customers in the player's own shop, served one after the other. */ serving: { id: string; orders: Wish[]; i: number; answers: Wish[] } | null; /** What somebody just said about a mission. */ words: Line | null; hasSave: boolean; look: Look; settings: Settings; quality: Quality; action: Action | null; panel: Panel | null; met: readonly string[]; learned: readonly string[]; marker: string | null; clock: string; /** Animal close enough to care for. */ care: AnimalId | null; riding: AnimalId | null; hay: number; /** Changes when an animal's condition should be shown again. */ tick: number; /** Game table that is open. */ board: GameId | null; games: Tallies; /** Football score line while a match runs. */ football: { score: [number, number]; time: number; say: 'ready' | 'goal' | 'saved' | null; over: Match | null; level: Level } | null; stamina: number; tired: boolean; sprinting: boolean; placeId: string; discovered: readonly string[]; notice: Notice | null; saveOk: boolean; fps: number; stats: Stats | null }
/** Where to look for somebody who has a part in a mission. */
export const PERSON_PLACE: Partial<Record<PersonId, string>> = { mussie: 'station', akberet: 'bar', semhar: 'jobcentre', helen: 'impero', amanuel: 'harnet', fatuma: 'citymarket', idris: 'market', weyni: 'pension', gebre: 'grocer', letebrhan: 'coffee', robel: 'myshop' };
const STEP = 1 / 60, MINUTES_PER_DAY = 32;
type Target = { kind: 'drive'; id: number } | { kind: 'steal'; spot: ParkedSpot } | { kind: 'dealer' } | { kind: 'food' } | { kind: 'casino' } | { kind: 'exitCar' } | { kind: 'talk'; v: Villager } | { kind: 'look'; thing: Thing } | { kind: 'drink' } | { kind: 'hay' } | { kind: 'play'; game: GameId } | { kind: 'door'; id: string } | { kind: 'sit'; b: Bench } | { kind: 'stand' } | { kind: 'ride'; a: Animal } | { kind: 'getOff' } | { kind: 'plot'; n: number } | { kind: 'shop'; goods: Shop } | { kind: 'load' } | { kind: 'lost' } | { kind: 'bus' } | { kind: 'trader' } | { kind: 'sign'; id: string } | { kind: 'greet'; v: Villager } | { kind: 'collect' } | { kind: 'handover' } | { kind: 'askTable' } | { kind: 'takeDish' } | { kind: 'serve' } | { kind: 'bed' } | { kind: 'roomDoor' } | { kind: 'shopDoor' };

export class Game {
  readonly world = new World(); readonly input: Input; readonly audio = new GameAudio(); readonly saves = new SaveService(browserStore);
  readonly nav = new Nav(); private villageFolk: Villager[]; private cityFolk: Villager[] = []; private townFolk: Villager[] = []; private townNavs = new Map<TownId, Nav>(); private streets: Nav | null = null; cars: Car[] = []; readonly doors = new Map([...DOORS.map((d): [string, number] => [d.id, 1]), ['myroom', 0], ['myshop', 0]]); private shut = new Set<string>(); private talkTo: Villager | null = null; animals: Animal[]; riding: Animal | null = null; private seat = 0; private leaving = false; private beside: { x: number; z: number } | null = null; private field = new World(); private wide: Nav | null = null; private hasPractice = false; match: Football | null = null; private seed = 0; private started = 0; private beforeMatch = { x: 0, z: 0, h: 0 }; private zoomWas = 4.6;
  readonly rides = new Cars(); readonly eco: Economy; private cargo: Animal | null = null; private paid: Promise<string | null> | null = null; private kept = 0; private sending = false;
  player: Player; view!: View; snapshot: Snapshot; yaw = 0; pitch = 0.2; zoom = 5.6;
  private canvas!: HTMLCanvasElement; private save: SaveGame; private prev: { x: number; y: number; z: number; h: number }; private last = 0; private left = 0; private time = 0; private idleLook = 9; private listeners = new Set<() => void>(); private raf = 0; private sinceUi = 0; private sinceSave = 0; private frames = 0; private frameTime = 0; private slow = 0; private noticeId = 0; private noticeLeft = 0; private queue: Omit<Notice, 'id'>[] = []; private air = 0; private off: (() => void)[] = []; private seen = 0;

  constructor(private host: HTMLElement) {
    const settings = loadSettings(), stored = this.saves.load(); this.save = stored ?? newGame();
    this.player = new Player(this.world, this.save.position); this.player.stamina = this.save.stamina; this.prev = this.at(); this.yaw = this.player.h; this.villageFolk = makeVillagers(this.save.hour); this.populate(); this.animals = makeAnimals(this.save.animals); this.hasPractice = practice(this.animals) >= PRACTICE; this.remount();
    this.eco = new Economy(door, browserSlot, (purse) => this.set({ purse }));
    this.snapshot = { phase: 'title', travel: null, shift: null, serving: null, shaken: 0, words: null, purse: this.eco.purse, hasSave: !!stored, look: this.save.look, settings, quality: 'LOW', action: null, panel: null, met: this.save.met, learned: this.save.learned, marker: this.save.marker, clock: '', care: null, riding: this.riding?.who.id ?? null, hay: this.save.hay, tick: 0, board: null, games: this.save.games, football: null, stamina: 1, tired: false, sprinting: false, placeId: 'adi-felema', discovered: this.save.discovered, notice: null, saveOk: true, fps: 0, stats: null };
    this.input = new Input(host, () => this.snapshot.settings.keys); this.audio.setVolume(settings.volume);
    const q = new URLSearchParams(location.search).get('quality') as Quality | null; this.setView(q && (q === 'FALLBACK_2D' || q in PRESETS) ? q : settings.quality === 'auto' ? guessQuality() : settings.quality);
    const hide = () => { const h = document.hidden; this.audio.pause(h); if (h) { this.input.clear(); this.store(); } else this.last = 0; }, leave = () => this.store(), size = () => this.resize();
    document.addEventListener('visibilitychange', hide); addEventListener('pagehide', leave); const ro = new ResizeObserver(size); ro.observe(host);
    this.off = [() => document.removeEventListener('visibilitychange', hide), () => removeEventListener('pagehide', leave), () => ro.disconnect()];
    this.raf = requestAnimationFrame(this.tick);
  }
  get inCity() { return isCity(this.player.x); }
  /** The village, Asmara or one of the towns. */
  get area(): AreaId { return areaOf(this.player.x); }
  get inTown() { return isTown(this.player.x); }
  /** The people around the player: villagers in the village, citizens in the city. */
  get villagers(): Villager[] { return this.inCity ? this.cityFolk : this.inTown ? this.townFolk : this.villageFolk; }
  /** Fills the place where the player is now with its people. */
  private populate() { if (this.inTown) { const id = this.area as TownId; if (!this.townNavs.has(id)) { if (this.townNavs.size > 1) this.townNavs.delete(this.townNavs.keys().next().value!); this.townNavs.set(id, new Nav(0.3, townArea(id))); } this.townFolk = makeTownFolk(id, this.save.hour); this.cityFolk = []; this.cars = []; } else if (this.inCity) { this.streets ??= new Nav(0.3, CITY_AREA); this.cityFolk = makeCitizens(this.save.hour, this.robel); this.cars = makeTraffic(); } else { this.villageFolk = makeVillagers(this.save.hour); this.cityFolk = []; this.cars = []; } }
  /** The grid people walk on in the place where the player is. */
  private get walkNav() { return this.inCity ? this.streets! : this.inTown ? this.townNavs.get(this.area as TownId)! : this.nav; }
  subscribe = (f: () => void) => { this.listeners.add(f); return () => void this.listeners.delete(f); };
  get = () => this.snapshot;
  private set(p: Partial<Snapshot>) { this.snapshot = { ...this.snapshot, ...p }; for (const f of this.listeners) f(); }
  private at() { const { x, y, z, h } = this.player; return { x, y, z, h }; }

  /** Swaps the picture without touching the game. A canvas cannot change between 3D and 2D, so each view gets its own. */
  private setView(q: Quality) {
    this.view?.dispose(); this.canvas?.remove();
    const make = () => { this.canvas = document.createElement('canvas'); this.canvas.className = 'world'; this.host.prepend(this.canvas); return { canvas: this.canvas, world: this.world, look: this.snapshot.look }; };
    if (q !== 'FALLBACK_2D') {
      const d = make();
      try { this.view = new View3D(d, PRESETS[q], () => setTimeout(() => { this.notify('lost3d'); this.setView('FALLBACK_2D'); })); }
      catch (e) { console.warn('3D could not start', e); this.canvas.remove(); q = 'FALLBACK_2D'; this.notify('no3d'); }
    }
    if (q === 'FALLBACK_2D') this.view = new View2D(make());
    this.slow = 0; this.set({ quality: q }); this.resize();
  }
  private resize() { this.view.resize(this.host.clientWidth, this.host.clientHeight); }
  notify(key: Key, placeId?: string, note?: string) { this.queue.push({ key, placeId, note }); }

  begin(fresh: boolean) {
    if (fresh) { const look = this.snapshot.look; this.save = newGame(look); this.player = new Player(this.world, this.save.position); this.populate(); this.shut.clear(); this.animals = makeAnimals(); this.riding = null; this.cargo = null; this.hasPractice = false; this.set({ discovered: [], met: [], learned: [], marker: null, riding: null, hay: 0, games: emptyTallies() }); }
    this.prev = this.at(); this.yaw = this.player.h; this.pitch = 0.16; this.idleLook = 9; this.audio.start(); this.input.clear(); this.input.enabled = true; this.set({ phase: 'play', hasSave: true }); this.store(); if (this.eco.code) void this.eco.connect();
  }
  pause() { if (this.snapshot.phase !== 'play') return; this.input.clear(); this.input.enabled = false; this.store(); this.backup(); this.eco.fresh(); this.set({ phase: 'paused' }); }
  resume() { this.input.clear(); this.input.enabled = true; this.set({ phase: 'play' }); }
  toTitle() { this.store(); this.input.enabled = false; this.set({ phase: 'title' }); }
  setLook(l: Partial<Look>) { const look = cleanLook({ ...this.snapshot.look, ...l }), body = look.presentation !== this.snapshot.look.presentation || look.skin !== this.snapshot.look.skin || look.trim !== this.snapshot.look.trim; this.save.look = look; this.set({ look }); if (body) this.view.setLook(look); if (this.snapshot.hasSave) this.store(); }
  change(s: Partial<Settings>) {
    const settings = { ...this.snapshot.settings, ...s }; storeSettings(settings); this.set({ settings }); this.audio.setVolume(settings.volume);
    if (s.quality) { const q = s.quality === 'auto' ? guessQuality() : s.quality; if (q !== this.snapshot.quality) this.setView(q); }
  }
  store() {
    const p = this.player; this.save = { ...this.save, savedAt: Date.now(), look: this.snapshot.look, stamina: p.stamina, discovered: [...this.snapshot.discovered], met: [...this.snapshot.met], learned: [...this.snapshot.learned], marker: this.snapshot.marker, hay: this.snapshot.hay, games: this.snapshot.games, matches: this.save.matches, position: this.match ? { ...this.beforeMatch } : { x: p.x, z: p.z, h: p.h }, riding: this.riding && !this.leaving ? this.riding.who.id : null, animals: Object.fromEntries(this.animals.map((a) => [a.who.id, { ...a.state }])) };
    if (this.snapshot.hasSave) { const ok = this.saves.save(this.save); if (ok !== this.snapshot.saveOk) { this.set({ saveOk: ok }); if (!ok) this.notify('saveFailed'); } }
    this.sinceSave = 0;
  }
  /** The one thing the action button would do now: the closest, with a preference for what is in front. */
  private target(): Target | null {
    const p = this.player; if (this.match) return null; if (this.riding) return this.seat === 1 && !this.leaving && this.riding.speed < 1.2 && this.riding.grounded ? { kind: 'getOff' } : null; if (p.bench) return { kind: 'stand' }; if (!p.grounded) return null; let best: Target | null = null, score = Infinity;
    const offer = (x: number, z: number, reach: number, bonus: number, t: Target) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > reach) return; const front = d > 0.01 ? (dx * Math.sin(p.h) + dz * Math.cos(p.h)) / d : 1, s = d / reach + (1 - front) * 0.35 - bonus; if (s < score) { score = s; best = t; } };
    for (const v of this.villagers) if (!v.hidden) offer(v.x, v.z, isTrader(v.who.id) ? 2.6 : isWalker(v.who.id) ? 1.9 : 2.5, isTrader(v.who.id) ? 0.4 : isWalker(v.who.id) ? -0.1 : 0.35, isTrader(v.who.id) ? { kind: 'trader' } : isWalker(v.who.id) ? { kind: 'greet', v } : { kind: 'talk', v });
    if (this.rides.driving) return { kind: 'exitCar' };
    if (this.inCity && !this.inRoom && !this.inShop) { const o = this.rides.nearOwn(p.x, p.z); if (o) offer(o.d.x, o.d.z, 3.2, 0.5, { kind: 'drive', id: o.id }); const k = this.rides.nearParked(p.x, p.z); if (k) offer(k.x, k.z, 3, 0.3, { kind: 'steal', spot: k }); offer(DEALER.x, DEALER.z, 3.2, 0.6, { kind: 'dealer' }); offer(FOOD.x, FOOD.z, 3.2, 0.6, { kind: 'food' }); offer(CASINO.x, CASINO.z, 3.4, 0.6, { kind: 'casino' }); }
    const now = this.work?.now, sh = this.snapshot.shift; if (now) { const w = workPlace(now.collected ? now.to : now.from); offer(w.x, w.z, 2.4, 1, { kind: now.collected ? 'handover' : 'collect' }); }
    if (sh?.career === 'waiter') { const t = DINING[sh.tables[sh.i].table - 1], c = PICKUPS.kitchen; if (sh.stage === 'fetch') offer(c.x, c.z, 2.2, 1.2, { kind: 'takeDish' }); offer(t.x, t.z, 1.9, 1.2, { kind: sh.stage === 'serve' ? 'serve' : 'askTable' }); }
    if (this.inCity) { if (this.inRoom) { if (this.housed) offer(MY_BED.x, MY_BED.z, 2, 0.4, { kind: 'bed' }); } else if (!this.housed) offer(MY_DOOR.x, MY_DOOR.z, 2, 0.2, { kind: 'roomDoor' }); if (this.inShop) offer(BEHIND.x, BEHIND.z, 1.6, -0.2, { kind: 'shop', goods: 'ashop' }); else if (!this.shopOpen) offer(SHOP_DOOR.x, SHOP_DOOR.z, 2.2, 0.2, { kind: 'shopDoor' }); }
    const stop = this.inCity ? CITY_STOP : this.inTown ? townOf(this.area as TownId).stop : BUS_STOP; offer(stop.x, stop.z, 3.2, 0.05, { kind: 'bus' });
    if (this.inTown) { const t = townOf(this.area as TownId); for (const g of t.def.signs) offer(t.cx + g.u, g.z, 2.6, 0.15, { kind: 'sign', id: g.id }); }
    for (const a of this.animals) offer(a.x, a.z, 2.3, 0.3, { kind: 'ride', a });
    for (const b of this.inCity ? CITY_BENCHES : BENCHES) if (!this.villagers.some((v) => Math.hypot(v.x - b.x, v.z - b.z) < 0.5)) offer(b.x, b.z, 1.7, 0.1, { kind: 'sit', b });
    if (Math.hypot(p.x - 35, p.z - 110) < 30) for (const f of PLOTS) if (Math.max(Math.abs(p.x - f.x), Math.abs(p.z - f.z)) < PLOT / 2 + 0.9) offer(f.x, f.z, 6, 0.1, { kind: 'plot', n: f.n });
    for (const c of COUNTERS) offer(c.x, c.z, 1.9, -0.3, { kind: 'shop', goods: c.goods });
    const job = this.job('carry'), find = this.job('find'); if (job && !this.cargo) offer(SACK.x, SACK.z, 2, 0.5, { kind: 'load' }); if (find?.started) { const l = LOST[find.data.spot!]; offer(l.x, l.z, 1.9, 0.6, { kind: 'lost' }); }
    for (const s of this.inCity ? CITY_SPOTS : SPOTS) offer(s.x, s.z, s.r, s.use.kind === 'door' ? -0.25 : 0, s.use);
    return best;
  }
  private describe(t: Target | null): Action | null {
    if (!t) return null; const l = this.snapshot.settings.lang;
    if (t.kind === 'drive') return { key: 'drive', name: '' }; if (t.kind === 'steal') return { key: 'steal', name: '' }; if (t.kind === 'dealer') return { key: 'dealer', name: '' }; if (t.kind === 'food') return { key: 'food', name: '' }; if (t.kind === 'casino') return { key: 'casino', name: '' }; if (t.kind === 'exitCar') return { key: 'exitCar', name: '' };
    return t.kind === 'talk' ? { key: 'talk', name: say(TALK[t.v.who.id as PersonId].name, l) } : t.kind === 'greet' ? { key: 'talk', name: '' } : t.kind === 'play' ? { key: 'playGame', name: say(GAME_TEXT[t.game].name, l) } : t.kind === 'ride' ? { key: 'ride', name: say(t.a.who.name, l) } : t.kind === 'look' ? { key: 'look', name: say(THING_TEXT[t.thing].name, l) } : t.kind === 'door' ? { key: this.shut.has(t.id) ? 'openDoor' : 'closeDoor', name: '' } : t.kind === 'plot' ? { key: 'work', name: `${say(E.field, l)} ${t.n}` } : t.kind === 'shop' ? { key: t.goods === 'ajobs' ? 'jobs' : t.goods === 'ashop' ? 'business' : 'trade', name: '' } : t.kind === 'askTable' || t.kind === 'serve' ? { key: t.kind, name: `${say(J.table, l)} ${this.snapshot.shift!.tables[this.snapshot.shift!.i].table}` } : t.kind === 'collect' ? { key: 'collect', name: say(LOAD[this.work!.now!.kind], l) } : t.kind === 'handover' ? { key: 'handover', name: say(DOORSTEPS[this.work!.now!.to].name, l) } : t.kind === 'shopDoor' ? { key: 'business', name: '' } : t.kind === 'bed' ? { key: 'sleep', name: '' } : t.kind === 'roomDoor' ? { key: 'openRoom', name: this.placeName('myroom') } : t.kind === 'bus' ? { key: 'bus', name: '' } : t.kind === 'trader' ? { key: 'trade', name: '' } : t.kind === 'sign' ? { key: 'look', name: this.signName(t.id) } : t.kind === 'load' ? { key: 'loadSack', name: '' } : t.kind === 'lost' ? { key: 'pickUp', name: say(E.lost, l) } : { key: t.kind, name: '' };
  }
  private use() {
    const t = this.target(), p = this.player; if (!t) return;
    if (t.kind === 'stand') p.stand(); else if (t.kind === 'sit') p.sit(t.b);
    else if (t.kind === 'getOff') this.getOff(); else if (t.kind === 'ride') this.getOn(t.a);
    else if (t.kind === 'hay') { if (this.snapshot.hay >= HAY_MAX) this.notify('hayFull'); else { this.set({ hay: this.snapshot.hay + 1 }); this.notify('tookHay'); } }
    else if (t.kind === 'drink') { p.stamina = 1; this.notify('drank'); const me = this.eco.me; if (me && me.water < me.jar) void this.act('fill').then((a) => { if (a.ok) this.tell(E.full); }); }
    else if (t.kind === 'collect') void this.collect(); else if (t.kind === 'handover') void this.handover(); else if (t.kind === 'takeDish') this.open({ kind: 'dish' }); else if (t.kind === 'askTable') this.askTable(); else if (t.kind === 'serve') this.serve();
    else if (t.kind === 'bed') void this.sleep(); else if (t.kind === 'roomDoor') { this.audio.thud(); this.tell(this.eco.me?.home.room ? H.over : H.locked); this.mark('pension'); }
    else if (t.kind === 'drive') { if (this.rides.enter(t.id, this.eco.me)) { this.audio.thud(); this.tell(C.needCar); } } else if (t.kind === 'exitCar') this.leaveCar(); else if (t.kind === 'dealer') { this.open({ kind: 'dealer' }); this.eco.fresh(); } else if (t.kind === 'food') { this.open({ kind: 'food' }); this.eco.fresh(); } else if (t.kind === 'casino') { this.open({ kind: 'casino' }); this.eco.fresh(); } else if (t.kind === 'steal') void this.stealCar(t.spot);
    else if (t.kind === 'trader') { this.talkTo = this.villagers.find((v) => isTrader(v.who.id)) ?? null; if (this.talkTo) this.talkTo.talking = true; this.open({ kind: 'trader' }); this.eco.fresh(); } else if (t.kind === 'sign') { this.open({ kind: 'sign', id: t.id }); void this.sight(t.id); }
    else if (t.kind === 'bus') { this.open({ kind: 'bus' }); this.eco.fresh(); } else if (t.kind === 'greet') { const v = t.v; v.talking = true; v.h = Math.atan2(p.x - v.x, p.z - v.z); this.tell(GREETINGS[Math.floor(this.time * 7) % GREETINGS.length]); setTimeout(() => { v.talking = false; }, 2600); }
    else if (t.kind === 'plot') { this.open({ kind: 'plot', n: t.n }); this.eco.fresh(); } else if (t.kind === 'shop' || t.kind === 'shopDoor') this.shop(t.kind === 'shop' ? t.goods : 'ashop');
    else if (t.kind === 'load') this.loadSack(); else if (t.kind === 'lost') void this.finishJob(this.job('find')!.n);
    else if (t.kind === 'door') { const d = DOORS.find((k) => k.id === t.id)!; if (this.shut.has(t.id)) this.shut.delete(t.id); else if ([p, ...this.villagers.filter((v) => !v.hidden)].some((q) => Math.hypot(q.x - d.x, q.z - d.z) < 1.05)) return this.notify('doorway'); else this.shut.add(t.id); this.audio.thud(); }
    else if (t.kind === 'play') this.openBoard(t.game);
    else if (t.kind === 'look') this.read(t.thing);
    else { const id = t.v.who.id as PersonId, met = this.snapshot.met.includes(id); this.talkTo = t.v; t.v.talking = true; this.open({ kind: 'person', id, line: met ? 'again' : 'first' }); if (!met) this.set({ met: [...this.snapshot.met, id] }); this.store(); }
    this.prev = this.at();
  }
  // --- Towns: trade and signs. The server decides every amount. ---
  signName(id: string) { const g = defOf(this.area as TownId)?.signs.find((k) => k.id === id); return g ? say(g.name, this.snapshot.settings.lang) : ''; }
  /** Reading a sign tells about the place. The first time, the server pays for it. */
  async sight(id: string) { if (!this.eco.me) return; await this.sync(); const a = await this.act('sight', { id }); if (a.ok?.full) { this.audio.cheer(true); this.tell(T.full); } else if (a.ok?.coins) this.audio.notes(523, 659); }
  async buyWare(item: string, qty: number) { if (this.sending) return; this.sending = true; try { await this.sync(); const a = await this.act('buyWare', { item, qty }); if (a.ok) this.audio.thud(); } finally { this.sending = false; } }
  async sellWare(item: string, qty: number) { if (this.sending) return; this.sending = true; try { await this.sync(); const a = await this.act('sellWare', { item, qty }); if (a.ok) { this.audio.notes(660, 880); this.tell(T.sold, `+${a.ok.coins}`); this.backup(true); } } finally { this.sending = false; } }
  // --- Village economy. The server decides every amount; the game only asks and shows the answer. ---
  private ctx(): Ctx { const p = this.player; return { world: this.world, p, place: (x, z, h) => p.place(x, z, h), act: (a, b) => this.act(a, b), say: (l) => this.tell(l), thud: () => this.audio.thud(), me: this.eco.me, now: this.eco.now() }; }
  /** Takes a car job; the server starts its clock when the player reaches the first crossing. */
  startCarJob(n: number) { const j = this.eco.me?.cars?.jobs.find((k) => k.n === n); if (!j) return; this.rides.job = { n, stage: 'pickup', from: j.from, to: j.to }; this.mark(`cp-${j.from}`); this.endTalk(); this.tell(C.pickup); }
  private leaveCar() { const d = this.rides.drive; if (!d) return; const at = this.rides.exit(); if (at) this.player.place(at.x, at.z, d.h); this.audio.thud(); }
  /** Stops a car of the traffic and drives off in it. The server decides; the driver walks away. */
  private async hijack(c: Car) { if (this.sending) return; this.sending = true; c.speed = 0; try { const vehicle = c.kind === 'taxi' ? 'family' : 'city', a = await this.act('hijack', { vehicle }); if (a.error) this.tell(TROUBLE[a.error] ?? C.account); if (a.ok) { const g = this.eco.me?.cars?.garage.find((e) => e.stolen); if (g) { this.cars.splice(this.cars.indexOf(c), 1); const more = makeTraffic().find((k) => k.kind !== 'bus' && k.tint === c.tint && Math.hypot(k.x - c.x, k.z - c.z) > 60); if (more) this.cars.push(more); this.rides.takeAt(c.x, c.z, c.h, vehicle, c.tint, g.id); this.idleLook = 0; this.tell(C.hot); } } } finally { this.sending = false; } }
  private async stealCar(spot: ParkedSpot) { if (this.sending) return; this.sending = true; try { const a = await this.act('steal', { spot: spot.id }); if (a.error) this.tell(TROUBLE[a.error] ?? C.account); if (a.ok) { const g = this.eco.me?.cars?.garage.find((e) => e.stolen); if (g) { this.rides.take(spot, g.id); this.tell(C.hot); } } } finally { this.sending = false; } }
  /** The delivery under way: n of the day and where it goes. */
  private autoJoin = false;
  food: { n: number; to: string } | null = null; private foodBusy = 0;
  async startFood(n: number) { const a = await this.act('foodStart', { n }); if (!a.ok) return; this.food = { n, to: String(a.ok.to) }; this.mark(`fd-${this.food.to}`); this.endTalk(); this.tell(C.foodGo); }
  /** Reaching the address pays; the server checks that the time is possible and not too long. */
  private foodWatch(dt: number) {
    const f = this.food; if (!f || !this.inCity || (this.foodBusy -= dt) > 0) return; const at = FOOD_SPOTS[f.to], p = this.player; if (!at || Math.hypot(at.x - p.x, at.z - p.z) > 7) return; this.foodBusy = 3;
    void this.act('foodFinish', { n: f.n }).then((a) => { if (a.ok) { this.food = null; this.audio.notes(660, 880); this.tell(C.foodDone, `+${a.ok.coins}`); } else if (a.error === 'late' || a.error === 'already') { this.food = null; this.tell(C.foodCold); } });
  }
  /** The mark on the map follows the job: first crossing, second crossing, and back to the first after an arrest. */
  private jobAt = '';
  private jobMark() { const j = this.rides.job, at = j ? `cp-${j.stage === 'pickup' ? j.from : j.to}` : ''; if (at === this.jobAt) return; if (at) this.mark(at); else if (this.snapshot.marker === this.jobAt) this.mark(null); this.jobAt = at; }
  private carWatch(dt: number) { if (!this.inCity || !this.eco.me) return; this.rides.sync(this.eco.me); this.jobMark(); this.rides.watch(dt, this.ctx(), (fine) => { this.player.place(RELEASE.x, RELEASE.z, RELEASE.h); this.open({ kind: 'caught', fine }); }); }
  private tell(l: readonly [string, string, string], big?: string) { this.queue.push({ key: 'purse', note: big, text: say(l, this.snapshot.settings.lang) }); }
  private job(kind: 'carry' | 'find' | 'deliver' | 'harvest') { return this.eco.me?.missions.find((m) => m.kind === kind && !m.done); }
  /** Sends one request and shows what came of it. */
  async act(action: string, body: object = {}): Promise<Answer> {
    const a = await this.eco.do(action, body), c = Number(a.ok?.coins ?? 0); if (a.error) { if (this.snapshot.phase !== 'talk' && this.snapshot.phase !== 'paused') this.tell(TROUBLE[a.error] ?? TROUBLE.other); return a; }
    if (c > 0) { this.audio.notes(660, 880); this.tell(E.coins, `+${c}`); } return a;
  }
  /** A ride on the bus. With an account the server takes the fare and notes the town, because prices differ. */
  async takeBus(to: AreaId) {
    if (this.snapshot.phase !== 'talk' || this.sending) return; this.sending = true; try { if (this.eco.me && this.eco.me.town !== to && (await this.act('travel', { to })).error) return; } finally { this.sending = false; }
    this.input.clear(); this.input.enabled = false; this.set({ phase: 'travel', travel: to, panel: null, action: null }); this.zoom = this.zoomWas; this.audio.thud(); await new Promise((r) => setTimeout(r, 900)); this.arrive(to); await new Promise((r) => setTimeout(r, 1300)); this.input.enabled = true; this.last = 0; this.set({ phase: 'play', travel: null }); this.store();
  }
  /** Puts the player at the stop. Also used by the tests. */
  arrive(to: AreaId) { const a = to === 'asmara' ? CITY_ARRIVE : to === 'village' ? BUS_ARRIVE : { x: centerOf(to) + TOWN_ARRIVE.u, z: TOWN_ARRIVE.z, h: TOWN_ARRIVE.h }; if (this.cargo) this.cargo = null; this.player.place(a.x, a.z, a.h); this.prev = this.at(); this.yaw = a.h; this.pitch = 0.16; this.extras = ''; this.populate(); if (this.snapshot.marker?.startsWith('bus') || this.snapshot.marker === 'station') this.mark(null); }
  /** The marked place, or the bus stop when the place is in the other town. */
  spot(id: string) { const s = markSpot(id); if (!s || areaOf(s.x) === this.area) return s; return { ...(this.inCity ? CITY_STOP : this.inTown ? townOf(this.area as TownId).stop : BUS_STOP), near: -1 }; }
  shop(goods: Shop) { const here = this.area, me = this.eco.me; if (me && me.town !== here) void this.act('travel', { to: here }); if (this.talkTo) this.talkTo.talking = false; this.talkTo = null; if (this.snapshot.phase === 'talk') this.set({ panel: { kind: 'shop', goods } }); else this.open({ kind: 'shop', goods }); this.eco.fresh(); }
  /** The stall of a villager who stands behind it now. */
  tradeWith(id: PersonId): Shop | null { const goods = (Object.keys(SELLER) as Shop[]).find((g) => SELLER[g] === id), v = this.villagers.find((k) => k.who.id === id), c = COUNTERS.find((k) => k.goods === goods); return goods && v && c && Math.hypot(v.x - c.x, v.z - c.z) < 4 ? goods : null; }
  async beginJob(n: number) { const a = await this.act('begin', { n }), m = this.eco.me?.missions.find((k) => k.n === n); if (a.ok && m) this.mark(m.kind === 'find' ? `lost-${m.data.spot}` : 'store'); return a; }
  async finishJob(n: number) { if (this.sending) return; this.sending = true; const m = this.eco.me?.missions.find((k) => k.n === n); try { const a = await this.act('finish', { n, spot: m?.data.spot }); if (m?.kind === 'carry' && a.error !== 'offline' && a.error !== 'notYet') this.cargo = null; } finally { this.sending = false; } }
  private async loadSack() {
    const a = this.animals.filter((k) => k.who.kind === 'donkey' && k !== this.riding).map((k) => ({ k, d: Math.hypot(k.x - SACK.x, k.z - SACK.z) })).sort((x, y) => x.d - y.d)[0]; if (!a || a.d > 10) return this.tell(E.bringDonkey);
    const m = this.job('carry'); if (!m || this.sending) return; this.sending = true; try { if (!(await this.act('begin', { n: m.n })).ok) return; } finally { this.sending = false; } this.cargo = a.k; this.audio.thud(); this.tell(E.loaded); this.mark(m.data.to!);
  }
  private haul() { const m = this.job('carry'), c = this.cargo; if (!c) return; if (!m) { this.cargo = null; return; } const d = DROPS[m.data.to!]; if (Math.hypot(c.x - d.x, c.z - d.z) < 7 && !this.sending) { this.wait_ -= STEP; if (this.wait_ <= 0) { this.wait_ = 5; void this.finishJob(m.n); } } }
  private wait_ = 0;
  async useItem(item: string) { if (item === 'fodder' && this.snapshot.hay >= HAY_MAX) return this.notify('hayFull'); const a = await this.act('use', { item }); if (!a.ok) return; if (item === 'fodder') this.set({ hay: HAY_MAX }); else { this.player.stamina = 1; this.tell(E.ate); } this.store(); }
  /** A Gebeta match that may pay is opened on the server first and closed with all its moves. */
  startPaid(level: Level) { this.paid = this.eco.me ? this.eco.do('match', { level }).then((a) => (a.ok?.match as string) ?? null) : null; }
  async endPaid(moves: string) { const match = await this.paid; this.paid = null; if (!match) return; const a = await this.act('result', { match, moves }); if (a.ok?.limit) this.tell(E.paidDone); }
  /** Keeps a copy of the saved game with the account: at most every two minutes, and at once after something important. */
  private backup(now = false) { if (this.eco.purse.status === 'ready' && (now || Date.now() - this.kept > 120000)) { this.kept = Date.now(); void this.eco.do('keep', { save: this.save }); } }
  async enterCode(code: string) { const a = await this.eco.enter(code); if (a.save) await this.enterSave(a.save); }
  /** Puts on this phone the game saved with an account. */
  async enterSave(saved: unknown) { const s = parseSave(JSON.stringify(saved)); if (!s) return; this.save = s; this.player = new Player(this.world, s.position); this.player.stamina = s.stamina; this.populate(); this.shut.clear(); this.animals = makeAnimals(s.animals); this.riding = null; this.cargo = null; this.hasPractice = practice(this.animals) >= PRACTICE; this.remount(); this.prev = this.at(); this.yaw = this.player.h; this.set({ look: s.look, discovered: s.discovered, met: s.met, learned: s.learned, marker: s.marker, hay: s.hay, games: s.games, riding: this.riding ? s.riding : null }); this.view.setLook(s.look); this.store(); }
  farmFrame(): FarmFrame { const me = this.eco.me, now = this.eco.now(), find = this.job('find'); return { cargo: this.cargo, lost: find?.started ? LOST[find.data.spot!] : null, load: this.load, room: me?.home.room ?? 'small', shop: me?.business.shop ? { trade: me.business.shop.trade, shelves: me.business.shop.shelves, decor: me.business.shop.decor, full: Math.min(4, Math.ceil(((me.business.shop.filled - (me.business.shop.crate ? Object.values(me.business.shop.crate).reduce((a, q) => a + q, 0) : 0)) / me.business.shop.space) * 4)) } : null, plots: PLOTS.map(({ n }) => { const p = me?.plots.find((k) => k.n === n); return p ? { state: p.state, crop: p.crop, grow: growth(p, now), wet: p.state === 'growing' && (p.need === 0 || growth(p, now) < p.watered / (p.need + 1)) } : { state: 'none', crop: null, grow: 0, wet: false }; }) }; }
  // --- A home in the city ---
  get housed() { return housed(this.eco.me?.home, this.eco.now()); }
  private get inRoom() { return this.inCity && cityRoom(this.player.x, this.player.z)?.room === 'home'; }
  /** Colliders of the player's room that change: the locked door, and the wall of the small room. */
  private roomWalls() { const out = [...furniture(this.biz?.shop ?? null)]; if (!this.shopOpen && !this.inShop) out.push(SHOP_LOCKED); if (!this.housed && !this.inRoom) out.push(LOCKED); if ((this.eco.me?.home.room ?? 'small') === 'small') out.push(SMALL_WALL); return out; }
  private async sync() { const here = this.area, me = this.eco.me; if (me && me.town !== here) await this.act('travel', { to: here }); }
  /** What the village elder can do for somebody who wants to move, or to come back. */
  elder(id: PersonId): 'letter' | 'back' | null { const h = this.eco.me?.home; return id !== 'tesfay' || !h ? null : h.lives === 'asmara' ? 'back' : h.letter ? null : 'letter'; }
  async askElder() { const what = this.elder('tesfay'); if (!what || this.sending) return; this.sending = true; try { await this.sync(); const a = await this.act(what === 'letter' ? 'letter' : 'move', { to: 'village' }); if (!a.ok) return; this.audio.cheer(true); this.set({ words: what === 'letter' ? H.letter : H.backWords }); if (what === 'letter') this.mark('busstop'); this.store(); } finally { this.sending = false; } }
  async rent(room: RoomId) { if (this.sending) return; this.sending = true; try { const a = await this.act('rent', { room }); if (a.ok) { this.audio.notes(440, 554, 660); this.mark('myroom'); } } finally { this.sending = false; } }
  /** A dark screen with a few words while something longer happens. */
  private async meanwhile(what: 'sleep' | 'move', then: () => void) { if (this.talkTo) this.talkTo.talking = false; this.talkTo = null; this.input.clear(); this.input.enabled = false; this.set({ phase: 'travel', travel: what, panel: null, action: null, words: null }); await new Promise((r) => setTimeout(r, 900)); then(); this.prev = this.at(); this.yaw = this.player.h; this.pitch = 0.16; this.extras = ''; this.populate(); await new Promise((r) => setTimeout(r, 1300)); this.input.enabled = true; this.last = 0; this.set({ phase: 'play', travel: null }); this.store(); this.backup(true); }
  async moveToCity() { if (this.sending) return; this.sending = true; let ok = false; try { ok = !!(await this.act('move', { to: 'asmara' })).ok; } finally { this.sending = false; } if (!ok) return; this.zoom = this.zoomWas; await this.meanwhile('move', () => { this.player.place(WAKE.x, WAKE.z, WAKE.h); this.mark(null); }); this.audio.cheer(true); this.tell(H.welcome); }
  private async sleep() { if (this.sending) return; this.sending = true; let ok = false; try { await this.sync(); ok = !!(await this.act('sleep')).ok; } finally { this.sending = false; } if (!ok) return; await this.meanwhile('sleep', () => { this.save.hour = 6.9; this.player.stamina = 1; this.player.place(WAKE.x, WAKE.z, WAKE.h); }); this.tell(H.morning); }
  // --- The player's own business ---
  get biz() { return this.eco.me?.business; }
  get shopOpen() { return isOpen(this.biz, this.eco.now()); }
  private get inShop() { return this.inCity && cityRoom(this.player.x, this.player.z)?.room === 'shop'; }
  /** Whether Robel stands behind the counter. */
  private robel = false;
  leavePanels() { if (this.snapshot.phase === 'paused') this.resume(); else this.endTalk(); }
  async openShop(trade: TradeId) { if (this.sending) return; this.sending = true; try { if ((await this.act('open', { trade })).ok) { this.audio.cheer(true); this.tell(B.opened); this.mark(null); this.backup(true); } } finally { this.sending = false; } }
  async buyStock(items: Record<string, number>, porter: boolean) { const a = await this.act('stock', { items, porter }); if (!a.ok) return false; this.audio.thud(); this.tell(porter ? B.coming : B.bring); if (!porter) this.mark('myshop'); return true; }
  /** Goods that were carried here go onto the shelves by themselves. */
  private unpackIn = 0;
  private unpack(dt: number) { const c = this.biz?.shop; if (!c?.crate || !this.inShop || this.sending || !this.shopOpen) return; if (c.porter ? this.eco.now() < c.crateAt! + 61000 : this.eco.now() < c.crateAt! + 12500) return; if ((this.unpackIn -= dt) > 0) return; this.unpackIn = 4; this.sending = true; void (c.porter ? this.eco.connect() : this.act('unpack')).then((a) => { if (!a.error) { this.audio.thud(); this.tell(B.arrived); if (this.snapshot.marker === 'myshop') this.mark(null); } }).finally(() => { this.sending = false; }); }
  async serveCustomers() {
    if (!this.snapshot.serving) { if (this.sending) return; this.sending = true; try { const a = await this.act('serve'); if (!a.ok) return; this.set({ serving: { id: String(a.ok.service), orders: a.ok.orders as Wish[], i: 0, answers: [] } }); } finally { this.sending = false; } }
    if (this.snapshot.phase === 'paused') this.resume(); else this.endTalk(); this.player.place(BEHIND.x, BEHIND.z, BEHIND.h); this.prev = this.at(); this.yaw = BEHIND.h; this.open({ kind: 'counter' });
  }
  handTo(w: Wish) { const v = this.snapshot.serving; if (!v) return; const answers = [...v.answers, w], right = v.orders[v.i].item === w.item && v.orders[v.i].qty === w.qty; if (right) this.audio.notes(660, 880); else this.audio.notes(247); if (v.i + 1 < v.orders.length) this.set({ serving: { ...v, i: v.i + 1, answers } }); else void this.endServe(v.id, answers); }
  private async endServe(service: string, answers: Wish[]) { this.endTalk(); this.set({ serving: null }); const a = await this.act('serveEnd', { service, answers }); if (a.ok) { this.tell(B.done, `${a.ok.good} / ${a.ok.of}`); if (Number(a.ok.till) > 0) this.tell(B.till, `+${a.ok.till}`); } }
  // --- Work in the city ---
  get work(): WorkState | null { return this.eco.me?.work ?? null; }
  get load(): FarmFrame['load'] { return this.snapshot.shift?.stage === 'serve' ? 'dish' : this.inCity && this.work?.now?.collected ? this.work.now.kind : this.inCity && this.biz?.shop?.crate && !this.biz.shop.porter ? (this.biz.shop.trade === 'clothes' ? 'cloth' : 'groceries') : null; }
  async accept(o: Offer) { const a = await this.act('accept', { slot: o.slot, n: o.n }); if (a.ok) { this.mark(`drop-${o.from}`); this.set({ shaken: 0 }); } return a; }
  private async collect() { if (this.sending) return; this.sending = true; try { const a = await this.act('collect'), n = this.work?.now; if (a.ok && n) { this.mark(`drop-${n.to}`); this.set({ shaken: 0 }); this.audio.tick(0.7); this.tell(n.kind === 'grain' ? J.heavy : J.collected); } } finally { this.sending = false; } }
  private async handover() { if (this.sending) return; this.sending = true; try { const a = await this.act('handover', { shaken: this.snapshot.shaken }), r = a.ok?.result as 'great' | 'late' | 'lost' | undefined; if (r) { this.mark(null); this.set({ shaken: 0 }); this.tell(J[r]); if (r === 'lost') this.audio.cheer(false); this.store(); } } finally { this.sending = false; } }
  async giveUp() { const a = await this.act('stop'); if (a.ok) this.mark(null); }
  async apply(career: Career) { const a = await this.act('apply', { career }); if (a.ok) this.audio.cheer(true); return a; }
  /** Rough handling spoils the bonus. A jump shakes everything, sprinting shakes clay pots. */
  private jolt = 0;
  private handle(dt: number, landed: boolean, sprint: boolean) { const n = this.work?.now; if (!n?.collected || !this.inCity || this.snapshot.shaken >= 3) return; if (landed && n.kind !== 'documents' && n.kind !== 'cloth' && n.kind !== 'grain') this.jolt = 99; else if (n.kind === 'fragile' && sprint) this.jolt += dt * 0.45; if (this.jolt >= 1) { this.jolt = 0; this.set({ shaken: this.snapshot.shaken + 1 }); this.tell(J.shake); this.audio.notes(247); } }
  /** Where a shift can be started: beside the employer. */
  shiftWith(id: PersonId) { const w = this.work; const s = this.snapshot.shift; if (s && s.career === 'waiter') return false; return (id === 'rahwa' && w?.career === 'waiter') || (id === 'gebre' && w?.career === 'assistant') || (id === 'semhar' && w?.career === 'clerk'); }
  async startShift() { const on = this.snapshot.shift; if (on) { this.endTalk(); return this.open({ kind: on.career === 'clerk' ? 'post' : 'till' }); } const a = await this.act('shift'), o = a.ok?.orders; if (!o) return; const career = this.work!.career as Shift['career'], shift: Shift = { id: String(a.ok!.shift), career, tables: career === 'waiter' ? (o as Table[]) : [], sales: career === 'assistant' ? (o as Sale[]) : [], mail: career === 'clerk' ? (o as { to: string }[]) : [], i: 0, stage: 'ask', hand: null, answers: [] }; this.endTalk(); this.set({ shift }); if (career !== 'waiter') this.open({ kind: career === 'clerk' ? 'post' : 'till' }); }
  private askTable() { const s = this.snapshot.shift!, t = s.tables[s.i]; this.audio.tick(1.2); const l = DISH[t.dish], i = this.snapshot.settings.lang === 'en' ? 0 : this.snapshot.settings.lang === 'ti' ? 1 : 2; this.queue.push({ key: 'purse', note: `${say(J.table, this.snapshot.settings.lang)} ${t.table}: ${l[i]}`, text: '' }); this.set({ shift: { ...s, stage: 'fetch' } }); }
  takeDish(dish: string) { const s = this.snapshot.shift; if (!s) return; this.set({ shift: { ...s, stage: 'serve', hand: dish } }); this.audio.tick(0.8); this.endTalk(); }
  private serve() { const s = this.snapshot.shift!, answers = [...s.answers, s.hand]; this.audio.tick(1); if (s.i + 1 < s.tables.length) this.set({ shift: { ...s, i: s.i + 1, stage: 'ask', hand: null, answers } }); else void this.endShift(answers); }
  async endShift(answers: unknown[]) { const s = this.snapshot.shift; if (!s || this.sending) return; this.sending = true; this.set({ shift: null }); try { const a = await this.act('shiftEnd', { shift: s.id, answers }); if (a.ok) this.tell(J.shiftDone, `${a.ok.good} / ${a.ok.of}`); } finally { this.sending = false; } }
  leaveShift() { const s = this.snapshot.shift; if (s) void this.endShift(s.answers); }
  // Missions. Every step is checked by the server.
  next(q: Quest): { n: number; step: QuestStep } | null { const l = this.work?.quests[q.id]; if (l?.done) return null; const n = l ? l.step + 1 : 0; return { n, step: q.steps[n] }; }
  questsWith(id: PersonId) { return this.work ? QUESTS.filter((q) => { const k = this.next(q); return k && (!q.resident || this.eco.me!.home.lives === 'asmara') && 'talk' in k.step && k.step.talk === id; }) : []; }
  async quest(q: Quest) {
    const k = this.next(q); if (!k || this.sending) return; this.sending = true; try { const a = await this.act('quest', { id: q.id, step: k.n }); if (a.error) { this.nextTry = 2.5; return; } if (a.ok?.again) return this.tell(J.tooSlow); const last = !!a.ok?.done, words = last ? q.end : k.n === 0 && 'talk' in k.step ? k.step.say : null;
      if (this.snapshot.phase === 'talk') this.set({ words }); else if (last) this.tell(q.end); else this.audio.notes(523, 659); if (last) { this.audio.cheer(true); this.tell(J.missionDone); } this.lead(q); this.store(); } finally { this.sending = false; }
  }
  /** Marks the place of the next step on the map. */
  lead(q: Quest) { const k = this.next(q); if (!k) return this.mark(null); const s = k.step; this.mark('go' in s ? s.go : 'look' in s ? ({ 's-opera': 'opera', 's-tagliero': 'tagliero', 's-mariam': 'mariam' } as Record<string, string>)[s.look] : (PERSON_PLACE[s.talk] ?? null)); }
  private nextTry = 0;
  private walkQuests() { const p = this.player; if (!this.work || this.sending || this.nextTry > 0) return; for (const q of QUESTS) { const k = this.work.quests[q.id] && this.next(q); if (!k || !('go' in k.step)) continue; const at = place(k.step.go)?.at; if (at && Math.hypot(p.x - at.x, p.z - at.z) < at.radius) { void this.quest(q); return; } } }
  /** Customers and guests stand and sit only where there is work to do. */
  private extras = '';
  private castExtras() {
    const helps = working(this.biz, this.eco.now()); if (helps !== this.robel) { this.robel = helps; this.cityFolk = makeCitizens(this.save.hour, helps); this.extras = ''; }
    const n = this.work?.now, s = this.snapshot.shift, v = this.snapshot.serving, browse = helps && this.inShop && this.biz!.shop!.filled > 0 && this.save.hour > 7 && this.save.hour < 20, key = !this.inCity ? '' : s?.career === 'waiter' ? 'guests' : v ? `queue${v.i}` : n?.collected ? n.to : browse ? 'browse' : ''; if (key === this.extras) return; this.extras = key; this.cityFolk = this.cityFolk.filter((v) => !isExtra(v.who.id)); if (!key) return;
    if (v && key.startsWith('queue')) v.orders.slice(v.i).forEach((_, k) => { const q = QUEUE[k]; this.cityFolk.push(extra(10 + v.i + k, q.x, q.z, q.h, 'stand', (v.i + k) % 2 > 0)); });
    else if (key === 'browse') [0, 5].forEach((k) => { const q = QUEUE[k]; this.cityFolk.push(extra(10 + k + (this.biz!.shop!.filled % 3), q.x, q.z, q.h, k ? 'talk' : 'stand', k > 0)); });
    else if (key === 'guests') DINING.forEach((t, i) => this.cityFolk.push(extra(i, t.x + Math.sin(SEAT) * 0.75, t.z + Math.cos(SEAT) * 0.75, SEAT + Math.PI, 'sit', i % 2 > 0))); else { const d = DOORSTEPS[key]; this.cityFolk.push(extra(9, d.x, d.z, d.rot, 'stand', d.woman)); }
  }
  // --- Games ---
  openBoard(game: GameId) { this.input.clear(); this.input.enabled = false; this.set({ phase: 'board', board: game, action: null }); }
  closeBoard() { this.input.clear(); this.input.enabled = true; this.last = 0; this.set({ phase: 'play', board: null }); }
  /** Saves a result. Coins and XP are left to the server. */
  finish(m: Match) { const r = record(this.snapshot.games, this.save.matches, m); this.save.matches = r.log; this.set({ games: r.tallies }); this.store(); this.backup(true); }
  startFootball(level: Level) {
    const p = this.player; this.beforeMatch = this.match ? this.beforeMatch : { x: p.x, z: p.z, h: p.h }; this.seed = (Date.now() ^ (this.save.playSeconds * 1000)) >>> 0; this.started = Date.now(); this.match = new Football(level, rng(this.seed)); p.stamina = 1; this.kickOff(); this.yaw = Math.PI / 2; this.pitch = 0.3; this.closeBoard(); this.set({ football: { score: [0, 0], time: this.match.time, say: 'ready', over: null, level } });
  }
  private kickOff() { const m = this.match!.me; this.player.place(FIELD.x + m.x, FIELD.z + m.z, m.h); this.prev = this.at(); }
  leaveFootball() { const b = this.beforeMatch; this.match = null; this.player.place(b.x, b.z, b.h); this.prev = this.at(); this.yaw = b.h; this.pitch = 0.16; this.input.clear(); this.input.enabled = true; this.set({ football: null, phase: 'play' }); this.store(); }
  private playMatch(dt: number, i: { x: number; z: number; run: boolean; sprint: boolean }, shoot: boolean, pass: boolean) {
    const m = this.match!, p = this.player, was = m.phase; if (was === 'play' || was === 'goal') { p.step({ ...i, jump: false }, dt); const lx = clamp(p.x, FIELD.x - FIELD.hx - 2.5, FIELD.x + FIELD.hx + 2.5), lz = clamp(p.z, FIELD.z - FIELD.hz - 2.5, FIELD.z + FIELD.hz + 2.5); p.x = lx; p.z = lz; } else p.step({ x: 0, z: 0, run: false, sprint: false, jump: false }, dt);
    m.step({ x: p.x - FIELD.x, z: p.z - FIELD.z, h: p.h, speed: p.speed, shoot, pass }, dt); if (m.phase === 'ready' && was === 'goal') this.kickOff();
    if (m.event === 'kick') this.audio.kick(); if (m.event === 'goal' || m.event === 'end') this.audio.cheer(m.event === 'end' ? m.outcome === 'win' : m.score[0] > this.snapshot.football!.score[0]); if (m.event === 'save') this.said = 1.1;
    this.said = Math.max(0, this.said - dt); const s = this.snapshot.football!, line = m.phase === 'ready' ? 'ready' : m.phase === 'goal' ? 'goal' : this.said > 0 ? 'saved' : null, time = Math.ceil(m.time);
    if (m.event === 'end') { const over: Match = { game: 'football', level: m.level, outcome: m.outcome as Match['outcome'], score: [...m.score], seed: this.seed, moves: m.log.join(' '), seconds: Math.round((Date.now() - this.started) / 1000), at: Date.now() }; this.finish(over); this.input.clear(); this.input.enabled = false; this.set({ football: { ...s, score: [...m.score], time, say: null, over } }); }
    else if (time !== s.time || line !== s.say || m.score[0] !== s.score[0] || m.score[1] !== s.score[1]) this.set({ football: { ...s, score: [...m.score], time, say: line } });
  }
  private said = 0;

  // --- Animals ---
  private remount() { const a = this.animals.find((k) => k.who.id === this.save.riding); if (!a) return; this.riding = a; a.mounted = true; this.seat = 1; this.leaving = false; this.beside = null; this.follow(); }
  private follow() { const a = this.riding!, p = this.player; p.x = a.x; p.z = a.z; p.y = a.y; p.h = a.h; p.vx = Math.sin(a.h) * a.speed; p.vz = Math.cos(a.h) * a.speed; p.grounded = a.grounded; }
  private getOn(a: Animal) {
    if (a.who.kind === 'horse' && practice(this.animals) < PRACTICE) return this.notify('horseFirst', undefined, `${Math.floor(practice(this.animals))} / ${PRACTICE} m`);
    a.path = []; this.beside = { x: this.player.x, z: this.player.z }; this.riding = a; a.mounted = true; this.seat = 0; this.leaving = false; if (!a.willing) this.notify('weak'); this.set({ riding: a.who.id }); this.audio.snort();
  }
  private getOff() { this.beside = this.riding!.beside(this.field); this.leaving = true; }
  private ride(dt: number, r: { x: number; z: number; fast: boolean; gallop: boolean; jump: boolean }) {
    const a = this.riding!, was = practice(this.animals);
    if (this.leaving) { this.seat = Math.max(0, this.seat - dt / 0.75); if (this.seat === 0) { const b = this.beside!; a.mounted = false; this.riding = null; this.leaving = false; this.player.place(b.x, b.z, a.h); this.prev = this.at(); this.set({ riding: null }); this.store(); return; } }
    else if (this.seat < 1) this.seat = Math.min(1, this.seat + dt / 0.8);
    a.step(this.seat === 1 && !this.leaving ? r : LOOSE, dt, this.field); this.follow();
    if (!this.hasPractice && was < PRACTICE && practice(this.animals) >= PRACTICE) { this.hasPractice = true; this.notify('horseReady'); }
  }
  animal(id: AnimalId) { return this.animals.find((a) => a.who.id === id)!; }
  careFor(id: AnimalId) { this.open({ kind: 'animal', id }); }
  tend(what: 'feed' | 'water' | 'brush') {
    const p = this.snapshot.panel; if (p?.kind !== 'animal') return; const a = this.animal(p.id);
    if (what === 'feed') { if (!this.snapshot.hay) return this.notify('noHay'); if (!a.feed()) return this.notify('enough'); this.set({ hay: this.snapshot.hay - 1 }); }
    else if (what === 'water') { if (!this.nearWater(a)) return this.notify('noWater'); if (!a.drink()) return this.notify('enough'); }
    else if (!a.brush()) return this.notify('enough');
    this.audio.snort(); this.set({ tick: this.snapshot.tick + 1 }); this.store();
  }
  nearWater(a: Animal) { return Math.hypot(a.x - TROUGH.x, a.z - TROUGH.z) < 6 || Math.hypot(a.x - SPRING.x, a.z - SPRING.z) < 6; }
  call(id: AnimalId) { const a = this.animal(id); this.wide ??= new Nav(0.6); if (a.call(this.wide, this.player)) this.notify('comes', undefined, say(a.who.name, this.snapshot.settings.lang)); else this.notify('tooFar'); }
  sendHome(id: AnimalId) { if (this.riding?.who.id !== id) { this.animal(id).goHome(); this.set({ tick: this.snapshot.tick + 1 }); this.store(); } }
  /** Topics a villager offers now, with their original numbers. */
  topics(id: PersonId): { i: number; topic: Topic }[] { return (TALK[id].topics as readonly Topic[]).map((topic, i) => ({ i, topic })).filter(({ topic: t, i }) => { if (!t.gift) return true; const s = this.animal(t.gift).state, p = this.snapshot.panel; return (s.trust >= GIFT_TRUST && !s.owned) || (p?.kind === 'person' && p.line === i); }); }

  private open(panel: Panel) { this.input.clear(); this.input.enabled = false; this.zoomWas = this.zoom; this.set({ phase: 'talk', panel, action: null }); }
  read(thing: Thing) { for (const q of QUESTS) { const k = this.work?.quests[q.id] && this.next(q); if (k && 'look' in k.step && k.step.look === thing) { setTimeout(() => void this.quest(q), 0); break; } } if (!this.snapshot.learned.includes(thing)) { this.set({ learned: [...this.snapshot.learned, thing] }); this.store(); } this.open({ kind: 'thing', id: thing }); }
  ask(i: number) { if (this.snapshot.words) this.set({ words: null });
    const p = this.snapshot.panel; if (p?.kind !== 'person') return; const t: Topic | undefined = TALK[p.id].topics[i]; if (!t) return;
    this.set({ panel: { ...p, line: i } }); if (t.mark) { this.mark(t.mark); this.notify('marked', t.mark); } if (t.gift && this.animal(t.gift).state.trust >= GIFT_TRUST && !this.animal(t.gift).state.owned) { this.animal(t.gift).state.owned = true; this.notify('nowYours', undefined, say(ANIMALS.find((a) => a.id === t.gift)!.name, this.snapshot.settings.lang)); this.store(); } if (t.coffee) { this.player.stamina = 1; this.notify('rested'); }
  }
  endTalk() { if (this.snapshot.phase !== 'talk') return; if (this.talkTo) this.talkTo.talking = false; this.talkTo = null; this.zoom = this.zoomWas; this.input.clear(); this.input.enabled = true; this.idleLook = 0; this.set({ phase: 'play', panel: null, words: null }); }
  mark(id: string | null) { this.set({ marker: id }); this.store(); }

  /** A tap on a car: get in if it is close, else say to walk closer. */
  private tapped(sx: number, sy: number) {
    if (!this.inCity || this.rides.driving || this.inRoom || this.inShop || this.match || this.riding) return; const p = this.player;
    // Every car near enough to see well; a car bought or taken earlier wins over one standing in the same place.
    const all = [...[...this.rides.own].map(([id, d]) => ({ x: d.x, z: d.z, own: { id }, hot: null, lane: null })), ...PARKED.filter((k) => !this.rides.taken.has(k.id)).map((k) => ({ x: k.x, z: k.z, own: null, hot: k, lane: null })), ...this.cars.filter((c) => c.kind !== 'bus').map((c) => ({ x: c.x, z: c.z, own: null, hot: null, lane: c }))].filter((c) => Math.hypot(c.x - p.x, c.z - p.z) < 40);
    const c = all[this.view.touch?.(sx, sy, p.y, all) ?? -1]; if (!c) return; const { own, hot, lane } = c;
    if (Math.hypot(c.x - p.x, c.z - p.z) > 15) { this.tell(C.closer); return; }
    if (!this.eco.me) { this.tell(C.account); return; }
    if (own) { if (this.rides.enter(own.id, this.eco.me)) { this.audio.thud(); this.idleLook = 0; this.tell(C.needCar); } } else if (hot) void this.stealCar(hot); else if (lane) void this.hijack(lane);
  }
  /** The + and - buttons: five steps from close to far. */
  zoomStep(n: number) { const steps = [2.6, 4, 5.6, 7.6, 10.2], i = steps.reduce((b, v, k) => (Math.abs(v - this.zoom) < Math.abs(steps[b] - this.zoom) ? k : b), 0); this.zoom = steps[clamp(i + n, 0, steps.length - 1)]; }
  private step(dt: number) {
    const p = this.player, i = this.input.read(dt), jump = this.input.takeJump(), care = this.input.takeCare(), s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const wantUse = this.input.takeUse(); if (wantUse && !this.match) this.use(); const tap = this.input.takeTap(); if (tap) this.tapped(tap[0], tap[1]); if (care && this.snapshot.care) this.careFor(this.snapshot.care);
    const crowd = this.villagers.length < 90 ? [...this.villagers.filter((v) => !v.hidden), ...this.cars.map((c) => ({ x: c.x, z: c.z, r: c.kind === 'bus' ? 3.4 : 2.3 }))] : []; for (const v of this.villagers) { v.step(dt, this.save.hour, this.walkNav, p, crowd); if (v.walking && !this.inCity) for (const d of DOORS) if (this.shut.has(d.id) && Math.hypot(v.x - d.x, v.z - d.z) < 1.7) { this.shut.delete(d.id); this.audio.thud(); } }
    const walkers = this.cars.length ? [p, ...this.villagers.filter((v) => !v.hidden)] : []; for (const c of this.cars) c.step(dt, this.cars, walkers);
    const people = this.villagers.filter((v) => !v.hidden && Math.hypot(v.x - p.x, v.z - p.z) < 9).map((v) => v.collider());
    this.world.moving = this.inCity ? [...people, ...this.roomWalls(), ...this.cars.filter((c) => Math.hypot(c.x - p.x, c.z - p.z) < 14).map((c) => c.collider())] : [...DOORS.filter((d) => this.shut.has(d.id)).map(doorCollider), ...people, ...this.animals.filter((a) => a !== this.riding && Math.hypot(a.x - p.x, a.z - p.z) < 9).flatMap((a) => a.colliders())];
    this.field.moving = this.world.moving; if (!this.inCity) for (const a of this.animals) if (a !== this.riding) { this.field.moving = people; a.idle(dt, this.field, p); this.field.moving = this.world.moving; }
    if (this.inCity && !this.rides.driving) this.world.moving = [...this.world.moving, ...this.rides.colliders()]; if (this.rides.driving) this.world.moving = this.world.moving;
    this.haul(); if (this.inCity) { this.castExtras(); this.unpack(dt); } this.nextTry -= dt; const v = this.talkTo; if (v && !p.bench) p.h += turnTo(p.h, Math.atan2(v.x - p.x, v.z - p.z)) * damp(8, dt);
    const airborne = !p.grounded; if (airborne) this.air = Math.max(this.air, -(this.riding?.vy ?? p.vy)); const x = s * i.y - c * i.x, z = c * i.y + s * i.x, mount = this.riding;
    if (this.rides.driving) { const d = this.rides.drive!; this.rides.driveStep(dt, i.y, steerOf(i.x), jump || i.sprint, this.ctx()); if (Math.abs(d.speed) > 1 && this.idleLook > 0.8) { this.yaw += turnTo(this.yaw, d.h) * damp(2, dt); this.pitch = lerp(this.pitch, 0.24, damp(1.5, dt)); } }
    else if (this.match) this.playMatch(dt, { x, z, run: i.run, sprint: i.sprint }, jump, wantUse); else if (mount) this.ride(dt, { x, z, fast: i.run, gallop: i.sprint, jump }); else { const heavy = this.load === 'grain'; p.step({ x, z, run: i.run, sprint: i.sprint && !heavy, jump: jump && !heavy }, dt); this.handle(dt, airborne && p.grounded && this.air > 2, p.speed > 5.8); }
    this.audio.update({ steps: mount ? mount.steps : p.steps, hooves: mount ? mount.breed.size : 0, speed: mount ? mount.speed : p.speed, landed: airborne && p.grounded ? this.air : 0, hour: this.save.hour, high: p.y }, dt); if (p.grounded) this.air = 0;
    this.save.hour = (this.save.hour + (dt * 24) / (MINUTES_PER_DAY * 60)) % 24; this.save.playSeconds += dt;
  }
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    if (document.hidden) return;
    const cap = this.snapshot.quality === 'LOW' ? 30 : 0; if (cap && this.last && now - this.last < 1000 / cap - 4) return;
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : STEP, raw = this.last ? (now - this.last) / 1000 : STEP; this.last = now; this.frame(dt, raw);
  };
  /** One picture. Also called directly by the browser tests. */
  frame(dt: number, raw = dt) {
    this.time += dt; const { phase, settings } = this.snapshot, p = this.player;
    { const until = this.eco.me?.bike; p.cycling = !!until && until > this.eco.now() && !this.riding && !this.match; }
    // A game board covers the screen, so the world behind it rests.
    if (phase === 'board') { this.input.takeMenu(); this.watch(dt, STEP); return; }
    if (this.input.takeMenu()) { if (phase === 'play') this.pause(); else if (phase === 'paused') this.resume(); else if (phase === 'talk') this.endTalk(); }
    for (const [id, o] of this.doors) this.doors.set(id, lerp(o, id === 'myroom' ? +((this.housed || this.inRoom) && Math.hypot(p.x - MY_DOOR.x, p.z - MY_DOOR.z) < 2.3) : id === 'myshop' ? +((this.shopOpen || this.inShop) && Math.hypot(p.x - SHOP_DOOR.x, p.z - SHOP_DOOR.z) < 2.6) : this.shut.has(id) ? 0 : 1, damp(7, dt)));
    if (phase === 'play' || phase === 'talk') {
      const [lx, ly, z] = this.input.takeLook(), k = 0.0036 * settings.sensitivity; this.yaw -= lx * k; this.pitch = clamp(this.pitch + ly * k * 0.6 * (settings.invert ? -1 : 1), -0.12, 0.85); if (z) this.zoom = clamp(this.zoom + z, 2.4, 10.4);
      this.idleLook = lx || ly ? 0 : this.idleLook + dt;
      if (this.talkTo) { const v = this.talkTo; this.yaw += turnTo(this.yaw, Math.atan2(v.x - p.x, v.z - p.z) + 0.62) * damp(5, dt); this.pitch = lerp(this.pitch, 0.06, damp(4, dt)); }
      this.left += dt; let n = 0; while (this.left >= STEP && n++ < 8) { this.prev = this.at(); this.step(STEP); this.left -= STEP; } if (n > 8) this.left = 0;
      // When you stop looking around, the camera drifts back behind you while you move.
      const away = turnTo(this.yaw, p.h); if (this.idleLook > 1.4 && p.speed > 0.6 && Math.abs(away) < 2.5) { this.yaw += away * damp(this.riding ? 1.7 : this.input.stick.x || this.input.stick.y ? 0.9 : 1.1, dt); this.pitch = lerp(this.pitch, 0.17, damp(0.7, dt)); }
      const loc = locationAt(p.x, p.z), id = loc?.id ?? (this.inTown ? this.area : this.inCity ? 'asmara' : Math.hypot(p.x, p.z) < 95 ? 'adi-felema' : 'felema-valley'), here = loc?.id ?? (this.inTown ? this.area : null); if (here && !this.snapshot.discovered.includes(here)) { this.set({ discovered: [...this.snapshot.discovered, here] }); this.notify('found', here); this.store(); } if (id !== this.snapshot.placeId) this.set({ placeId: id });
      const m = this.snapshot.marker, spot = m ? this.spot(m) : null; if (m && spot && phase === 'play' && Math.hypot(p.x - spot.x, p.z - spot.z) < spot.near) { this.mark(null); this.notify('reached', m); }
      if (phase === 'play' && !this.autoJoin && !navigator.webdriver && !this.eco.code && this.eco.purse.status === 'none' && !this.eco.purse.busy) { this.autoJoin = true; void this.eco.join(this.snapshot.look.name.trim() || 'Player'); }
      if (phase === 'play') { this.walkQuests(); this.carWatch(dt); this.foodWatch(dt); } if ((this.sinceSave += dt) > 8) this.store();
    }
    const a = phase === 'play' || phase === 'talk' ? this.left / STEP : 1, q = this.prev, at = { x: lerp(q.x, p.x, a), y: lerp(q.y, p.y, a), z: lerp(q.z, p.z, a), h: q.h + turnTo(q.h, p.h) * a }, title = phase === 'title';
    this.view.render({ player: p, at, yaw: title ? p.h + Math.PI + 0.42 + Math.sin(this.time * 0.16) * 0.2 : this.yaw, pitch: title ? 0.03 : this.pitch, zoom: this.zoom, hour: this.save.hour, time: this.time, dt: phase === 'paused' ? 0 : dt, title, villagers: this.villagers, doors: this.doors, talking: this.talkTo, marker: this.snapshot.marker ? this.spot(this.snapshot.marker) : null, cars: this.inCity ? [...this.cars, ...this.rides.extras()] : this.cars, driving: this.rides.driving, animals: this.animals, riding: this.riding, seat: this.seat, beside: this.beside, match: this.match, farm: this.farmFrame() });
    this.watch(dt, raw); this.seen++;
  }
  private watch(dt: number, raw: number) {
    this.frames++; this.frameTime += raw; this.sinceUi += dt; this.noticeLeft -= dt;
    if (this.noticeLeft <= 0 && (this.queue.length || this.snapshot.notice)) { const next = this.queue.shift(); this.set({ notice: next ? { ...next, id: ++this.noticeId } : null }); this.noticeLeft = next ? 3.6 : 0; }
    if (this.sinceUi > 0.12) {
      this.sinceUi = 0; const p = this.player, s = this.snapshot, action = s.phase === 'play' ? this.describe(this.target()) : null, clock = `${Math.floor(this.save.hour)}`.padStart(2, '0') + ':' + `${Math.floor((this.save.hour % 1) * 6)}0`, near = this.match ? null : s.phase !== 'play' ? s.care : this.riding ? (this.riding.speed < 0.5 && this.seat === 1 ? this.riding.who.id : null) : (this.animals.map((a) => ({ a, d: Math.hypot(a.x - p.x, a.z - p.z) })).filter((e) => e.d < 2.5).sort((e, f) => e.d - f.d)[0]?.a.who.id ?? null), tired = this.riding ? this.riding.tired : p.tired, stamina = Math.round((this.riding ? this.riding.state.stamina : p.stamina) * 50) / 50, sprinting = this.input.sprint;
      if (action?.key !== s.action?.key || action?.name !== s.action?.name || clock !== s.clock || stamina !== s.stamina || tired !== s.tired || near !== s.care || sprinting !== s.sprinting) this.set({ action, clock, stamina, tired, care: near, sprinting });
    }
    if (this.frameTime > 1) {
      const fps = this.frames / this.frameTime; this.frames = this.frameTime = 0; if (this.snapshot.settings.showFps) this.set({ fps: Math.round(fps), stats: this.view.stats() });
      // Automatic mode steps down when the device cannot keep up for several seconds.
      const order: Quality[] = ['HIGH', 'MEDIUM', 'LOW'], i = order.indexOf(this.snapshot.quality);
      if (this.snapshot.settings.quality === 'auto' && this.snapshot.phase === 'play' && this.seen > 90 && i >= 0 && i < 2) { this.slow = fps < 27 ? this.slow + 1 : Math.max(0, this.slow - 1); if (this.slow >= 5) { this.setView(order[i + 1]); this.notify('lowered'); } }
    }
  }
  placeName(id: string) { return place(id)?.name[this.snapshot.settings.lang] ?? say(markName(id), this.snapshot.settings.lang); }
  /** Metres to the marked place. */
  distance() { const m = this.snapshot.marker, s = m ? this.spot(m) : null; return s ? Math.hypot(s.x - this.player.x, s.z - this.player.z) : 0; }
  get hour() { return this.save.hour; }
  dispose() { cancelAnimationFrame(this.raf); this.store(); for (const f of this.off) f(); this.input.dispose(); this.view.dispose(); this.canvas.remove(); }
}
