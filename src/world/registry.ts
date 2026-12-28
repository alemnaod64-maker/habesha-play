/**
 * World registry: Country > Zoba > Subregion > Settlement > District > Location.
 * `reality` separates real geography from places invented for the game.
 * Adding a place means adding data here. The engine does not change.
 */
import { CX, roomOf, within, type Room } from '../city/plan';
import { centerOf, type TownId } from '../towns/kit';
export type Reality = 'real' | 'fictional';
export type PlaceKind = 'country' | 'zoba' | 'subregion' | 'city' | 'town' | 'village' | 'district' | 'location';
export interface Place {
  id: string;
  kind: PlaceKind;
  parent: string | null;
  name: { en: string; ti: string; am: string };
  reality: Reality;
  /** Approximate real coordinates, for the national map only. Never set on fictional places. */
  geo?: { lat: number; lon: number };
  /** Position inside a playable scene, in metres. */
  at?: { x: number; z: number; radius: number };
  /** True only when a player can really go there in this build. */
  playable: boolean;
}

const real = (id: string, kind: PlaceKind, parent: string | null, en: string, ti: string, am: string, lat?: number, lon?: number): Place =>
  ({ id, kind, parent, name: { en, ti, am }, reality: 'real', playable: false, ...(lat !== undefined && lon !== undefined ? { geo: { lat, lon } } : {}) });
const spot = (id: string, en: string, ti: string, am: string, x: number, z: number, radius: number): Place =>
  ({ id, kind: 'location', parent: 'adi-felema-centre', name: { en, ti, am }, reality: 'fictional', playable: true, at: { x, z, radius } });

const DOOR_OF: Record<string, Room> = { bar: 'bar', kitchen: 'kitchen', grocer: 'grocer', jobcentre: 'office', pension: 'pension', myroom: 'home', myshop: 'shop' };
/** A place in Asmara. Shops stand at the door of their room. */
const town = (id: string, reality: Reality, en: string, ti: string, am: string, u: number, z: number, radius: number, lat?: number, lon?: number): Place => {
  const door = id in DOOR_OF ? within(roomOf(DOOR_OF[id]), 0, id === 'myroom' || id === 'myshop' ? 6.9 : 7.4) : { x: CX + u, z };
  return { id, kind: 'location', parent: 'asmara-centre', name: { en, ti, am }, reality, playable: true, at: { ...door, radius }, ...(lat !== undefined && lon !== undefined ? { geo: { lat, lon } } : {}) };
};

export const PLACES: readonly Place[] = [
  real('er', 'country', null, 'Eritrea', 'ኤርትራ', 'ኤርትራ'),
  real('maekel', 'zoba', 'er', 'Maekel', 'ማእከል', 'ማእከል'),
  real('debub', 'zoba', 'er', 'Debub', 'ደቡብ', 'ደቡብ'),
  real('anseba', 'zoba', 'er', 'Anseba', 'ዓንሰባ', 'ዓንሰባ'),
  real('gash-barka', 'zoba', 'er', 'Gash-Barka', 'ጋሽ ባርካ', 'ጋሽ ባርካ'),
  real('northern-red-sea', 'zoba', 'er', 'Northern Red Sea', 'ሰሜናዊ ቀይሕ ባሕሪ', 'ሰሜናዊ ቀይ ባሕር'),
  real('southern-red-sea', 'zoba', 'er', 'Southern Red Sea', 'ደቡባዊ ቀይሕ ባሕሪ', 'ደቡባዊ ቀይ ባሕር'),
  { ...real('asmara', 'city', 'maekel', 'Asmara', 'ኣስመራ', 'አስመራ', 15.34, 38.93), playable: true, at: { x: CX, z: 0, radius: 300 } },
  { ...real('keren', 'city', 'anseba', 'Keren', 'ከረን', 'ከረን', 15.78, 38.45), playable: true, at: { x: centerOf('keren' as TownId), z: 0, radius: 150 } },
  { ...real('massawa', 'city', 'northern-red-sea', 'Massawa', 'ባጽዕ', 'ምጽዋ', 15.61, 39.47), playable: true, at: { x: centerOf('massawa' as TownId), z: 0, radius: 150 } },
  { ...real('mendefera', 'city', 'debub', 'Mendefera', 'መንደፈራ', 'መንደፈራ', 14.89, 38.82), playable: true, at: { x: centerOf('mendefera' as TownId), z: 0, radius: 150 } },
  { ...real('dekemhare', 'city', 'debub', 'Dekemhare', 'ደቀምሓረ', 'ደቀመሐረ', 15.07, 39.05), playable: true, at: { x: centerOf('dekemhare' as TownId), z: 0, radius: 150 } },
  { ...real('adi-keyh', 'city', 'debub', 'Adi Keyh', 'ዓዲ ቀይሕ', 'አዲ ቀይሕ', 14.84, 39.38), playable: true, at: { x: centerOf('adi-keyh' as TownId), z: 0, radius: 150 } },
  { ...real('tesseney', 'city', 'gash-barka', 'Tesseney', 'ተሰነይ', 'ተሰነይ', 15.11, 36.66), playable: true, at: { x: centerOf('tesseney' as TownId), z: 0, radius: 150 } },
  { ...real('barentu', 'city', 'gash-barka', 'Barentu', 'ባረንቱ', 'ባረንቱ', 15.11, 37.59), playable: true, at: { x: centerOf('barentu' as TownId), z: 0, radius: 150 } },
  { ...real('assab', 'city', 'southern-red-sea', 'Assab', 'ዓሰብ', 'አሰብ', 13.01, 42.74), playable: true, at: { x: centerOf('assab' as TownId), z: 0, radius: 150 } },
  { ...real('akordat', 'city', 'gash-barka', 'Akordat', 'ኣቑርደት', 'አቆርዳት', 15.55, 37.88), playable: true, at: { x: centerOf('akordat' as TownId), z: 0, radius: 150 } },
  { id: 'felema-valley', kind: 'subregion', parent: 'debub', name: { en: 'Felema Valley', ti: 'ስንጭሮ ፈለማ', am: 'የፈለማ ሸለቆ' }, reality: 'fictional', playable: true },
  { id: 'geza-awlie', kind: 'village', parent: 'debub', name: { en: 'Geza Awlie', ti: 'ገዛ ኣውሊዕ', am: 'ገዛ አውሊዕ' }, reality: 'fictional', playable: true, at: { x: centerOf('geza-awlie'), z: 0, radius: 150 } },
  { id: 'hilat-dom', kind: 'village', parent: 'gash-barka', name: { en: 'Hilat Dom', ti: 'ሒላት ዶም', am: 'ሒላት ዶም' }, reality: 'fictional', playable: true, at: { x: centerOf('hilat-dom'), z: 0, radius: 150 } },
  { id: 'adi-felema', kind: 'village', parent: 'felema-valley', name: { en: 'Adi Felema', ti: 'ዓዲ ፈለማ', am: 'አዲ ፈለማ' }, reality: 'fictional', playable: true, at: { x: 0, z: 0, radius: 95 } },
  { id: 'adi-felema-centre', kind: 'district', parent: 'adi-felema', name: { en: 'Village centre', ti: 'ማእከል ዓዲ', am: 'የመንደሩ ማእከል' }, reality: 'fictional', playable: true, at: { x: 0, z: 0, radius: 95 } },
  spot('daero', 'The Daero tree', 'ዳዕሮ', 'የዋርካ ዛፍ', 0, 0, 13),
  spot('market', 'Village market', 'ዕዳጋ', 'ገበያ', 20, 21, 9),
  spot('spring', 'Water point', 'መውረዲ ማይ', 'የውሃ ቦታ', 62, 34, 10),
  spot('yard', 'Animal yard', 'ደምበ እንስሳ', 'የእንስሳት በረት', 73, 58, 13),
  spot('awdi', 'Threshing floor', 'ዓውዲ', 'አውድማ', -58, 52, 13),
  spot('pitch', 'Football field', 'ሜዳ ኩዕሶ', 'የእግር ኳስ ሜዳ', -122, 8, 20),
  spot('fields', 'Barley fields', 'ግራት ስገም', 'የገብስ እርሻ', 20, 112, 26),
  spot('lookout', 'Hill lookout', 'ጫፍ ጎቦ', 'የኮረብታ ጫፍ', 176, -150, 14),
  spot('busstop', 'Bus to Asmara', 'ኣውቶቡስ ናብ ኣስመራ', 'አውቶቡስ ወደ አስመራ', -3, 39, 6),
  { id: 'asmara-centre', kind: 'district', parent: 'asmara', name: { en: 'City centre', ti: 'ማእከል ከተማ', am: 'መሃል ከተማ' }, reality: 'real', playable: true, at: { x: CX, z: 0, radius: 300 } },
  // Real landmarks. Coordinates only where a source gives them. `at` is the place in our smaller city.
  town('cathedral', 'real', 'Catholic Cathedral', 'ካቶሊካዊት ካተድራል', 'የካቶሊክ ካቴድራል', -15, -14, 15), town('impero', 'real', 'Cinema Impero', 'ሲነማ ኢምፐሮ', 'ሲኒማ ኢምፔሮ', 55, 11, 13), town('opera', 'real', 'Asmara Theatre', 'ቲያትር ኣስመራ', 'የአስመራ ቲያትር', -134, -10, 12),
  town('mosque', 'real', 'Great Mosque', 'ዓቢ መስጊድ', 'ታላቁ መስጊድ', 125, -100, 20, 15.33889, 38.94167), town('mariam', 'real', 'Enda Mariam', 'እንዳ ማርያም', 'እንዳ ማርያም', 196, -100, 20, 15.33973, 38.94215), town('tagliero', 'real', 'Fiat Tagliero', 'ፊያት ታልየሮ', 'ፊያት ታሊየሮ', -217, 113, 15, 15.32833, 38.92583),
  town('piazza', 'real', 'Nakfa Street piazza', 'ፒያሳ ጎደና ናቕፋ', 'የናቅፋ መንገድ ፒያሳ', -85, -101, 16), town('square', 'real', 'Bahti Meskerem Square', 'ባሕቲ መስከረም', 'ባሕቲ መስከረም አደባባይ', 263, 0, 26),
  town('citymarket', 'real', 'City market', 'ዕዳጋ ኣስመራ', 'የአስመራ ገበያ', -15, -109, 24),
  town('bar', 'fictional', 'Bar Selam', 'ባር ሰላም', 'ባር ሰላም', 0, 0, 7), town('kitchen', 'fictional', 'Rahwa\'s kitchen', 'ቤት መግቢ ራህዋ', 'የራህዋ ምግብ ቤት', 0, 0, 7), town('grocer', 'fictional', 'Gebre\'s shop', 'ድኳን ገብረ', 'የገብረ ሱቅ', 0, 0, 7), town('jobcentre', 'fictional', 'Job centre', 'ማእከል ስራሕ', 'የሥራ ማዕከል', 0, 0, 7), town('pension', 'fictional', 'Pension Weyni', 'ፐንሲዮን ወይኒ', 'ፔንሲዮን ወይኒ', 0, 0, 6.6), town('myroom', 'fictional', 'Weyni\'s rooms', 'ክፍልታት ወይኒ', 'የወይኒ ክፍሎች', 0, 0, 6.6), town('myshop', 'fictional', 'Shop on the avenue', 'ድኳን ኣብ ጎደና', 'በመንገዱ ያለ ሱቅ', 0, 0, 6.6), town('station', 'fictional', 'Bus station', 'መዕረፊ ኣውቶቡስ', 'የአውቶቡስ ጣቢያ', 206, 92, 16),
  town('harnet', 'real', 'Harnet Avenue', 'ጎደና ሓርነት', 'ሐርነት መንገድ', 100, 9, 9),
];

const byId = new Map(PLACES.map((p) => [p.id, p]));
export const place = (id: string) => byId.get(id);
export const childrenOf = (id: string) => PLACES.filter((p) => p.parent === id);
export function lineage(id: string): Place[] {
  const out: Place[] = [];
  for (let p = byId.get(id); p; p = p.parent ? byId.get(p.parent) : undefined) out.unshift(p);
  return out;
}
export const locationAt = (x: number, z: number) =>
  PLACES.find((p) => p.kind === 'location' && p.at && Math.hypot(x - p.at.x, z - p.at.z) < p.at.radius);
