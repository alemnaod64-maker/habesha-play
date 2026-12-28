/** What each place makes and sells. The prices and the rules are on the server (server/migrations/007_world.sql); this is only what to show. */
import type { Line } from '../village/dialogue';
import type { AreaId, TownId } from './kit';

export interface Ware { id: string; home: AreaId; name: Line }
export const WARES: readonly Ware[] = [
  { id: 'silver', home: 'keren', name: ['Silver ring', 'ቀለበት ብሩር', 'የብር ቀለበት'] },
  { id: 'fish', home: 'massawa', name: ['Dried fish', 'ዓሳ ደረቕ', 'የደረቀ ዓሣ'] },
  { id: 'honey', home: 'mendefera', name: ['Honey', 'መዓር', 'ማር'] },
  { id: 'grapes', home: 'dekemhare', name: ['Grapes', 'ወይኒ', 'ወይን'] },
  { id: 'beles', home: 'adi-keyh', name: ['Prickly pears', 'በለስ', 'በለስ'] },
  { id: 'cotton', home: 'tesseney', name: ['Cotton', 'ጥጥ', 'ጥጥ'] },
  { id: 'sesame', home: 'barentu', name: ['Sesame', 'ሰሊጥ', 'ሰሊጥ'] },
  { id: 'salt', home: 'assab', name: ['Salt', 'ጨው', 'ጨው'] },
  { id: 'banana', home: 'akordat', name: ['Bananas', 'ሙዝ', 'ሙዝ'] },
  { id: 'basket', home: 'geza-awlie', name: ['Woven basket', 'ዘንቢል', 'የተሸመነ ቅርጫት'] },
  { id: 'mat', home: 'hilat-dom', name: ['Palm mat', 'ምንጣፍ ዘንባባ', 'የዘንባባ ምንጣፍ'] },
];
export const wareOf = (id: string) => WARES.find((w) => w.id === id);
export const wareAt = (town: AreaId) => WARES.find((w) => w.home === town);
export type { TownId };
export const WARE_NAMES: Record<string, Line> = Object.fromEntries(WARES.map((w) => [w.id, w.name]));
