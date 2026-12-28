/** Work in the city: where parcels come from and go to, what is carried, and the city missions. Amounts are decided by the server. */
import type { Line, PersonId } from '../village/dialogue';
import type { Thing } from '../village/objects';
import { CITY_COUNTERS, CX, TABLES, counterFront } from './plan';

export type Career = 'courier' | 'waiter' | 'assistant' | 'clerk';
export const CAREERS: readonly Career[] = ['courier', 'waiter', 'assistant', 'clerk'];
export type Load = 'food' | 'groceries' | 'parcel' | 'cloth' | 'documents' | 'fragile' | 'grain';
export interface Offer { slot: number; n: number; kind: Load; from: string; to: string; metres: number; pay: number; bonus: number; secs: number }
export interface Delivery { kind: Load; from: string; to: string; metres: number; pay: number; bonus: number; secs: number; collected: number | null }
export interface WorkState { career: Career | null; slot: number; left: number; shifts: number; jobs: Partial<Record<Career, { rank: number; points: number; rep: number; done: number; failed: number; earned: number }>>; offers: Offer[]; now: Delivery | null; last: { kind: Load; to: string; result: 'great' | 'late' | 'lost' | 'stopped'; coins: number }[]; quests: Record<string, { step: number; done: boolean; at: number }>; city: number; mine: number }
/** Points needed for each rank. The server uses the same numbers. */
export const RANKS = [0, 40, 120, 260, 480] as const;

const P = (u: number, z: number, rot = 0) => ({ x: CX + u, z, rot }), front = (s: string) => ({ ...counterFront(CITY_COUNTERS.find((c) => c.shop === s)!), rot: 0 });
/** Doors where customers wait. The customers are invented. */
export const DOORSTEPS: Record<string, { x: number; z: number; rot: number; name: Line; woman: boolean }> = {
  a1: { ...P(-183, -84, 0), name: ['Senait', 'ሰናይት', 'ሰናይት'], woman: true }, a2: { ...P(-135, -144, Math.PI), name: ['Dawit', 'ዳዊት', 'ዳዊት'], woman: false }, a3: { ...P(62, -84, 0), name: ['Almaz', 'ኣልማዝ', 'አልማዝ'], woman: true }, a4: { ...P(146, -12.5, 0), name: ['Biniam', 'ቢንያም', 'ቢንያም'], woman: false }, a5: { ...P(203.3, 12.5, Math.PI), name: ['Meron', 'ሜሮን', 'ሜሮን'], woman: true },
  a6: { ...P(-167, 12.5, Math.PI), name: ['Hagos', 'ሓጎስ', 'ሐጎስ'], woman: false }, a7: { ...P(-92, 56.5, 0), name: ['Zahra', 'ዛህራ', 'ዛህራ'], woman: true }, a8: { ...P(48, 56.5, 0), name: ['Teklit', 'ተኽሊት', 'ተክሊት'], woman: false }, a9: { ...P(-22, -72, Math.PI), name: ['Natsinet', 'ናጽነት', 'ናጽነት'], woman: true }, a10: { ...P(118, 56.5, 0), name: ['Ibrahim', 'ኢብራሂም', 'ኢብራሂም'], woman: false },
};
export const PICKUPS: Record<string, { x: number; z: number; rot: number }> = { kitchen: front('akitchen'), bar: front('abar'), grocer: front('agrocer'), centre: front('ajobs'), amarket: front('amarket'), acloth: front('acloth'), station: P(206, 92) };
export const workPlace = (id: string) => DOORSTEPS[id] ?? PICKUPS[id];
/** The place in the registry that belongs to a pick-up point. */
export const PICKUP_PLACE: Record<string, string> = { kitchen: 'kitchen', bar: 'bar', grocer: 'grocer', centre: 'jobcentre', amarket: 'citymarket', acloth: 'citymarket', station: 'station' };

/** The four tables in Rahwa's kitchen, numbered as guests see them. */
export const DINING = TABLES.slice(4, 8);
export const SEAT = 2.7;
export const DISHES = ['shiro', 'pasta', 'zigni', 'salad'] as const;
export type Dish = (typeof DISHES)[number];
export const SHELF: Record<string, number> = { soap: 3, sugar: 4, oil: 9, pasta: 5, candles: 2, tea: 6 };
export interface Table { table: number; dish: Dish }
export interface Sale { items: Record<string, number>; total: number; paid: number }

/** One step of a city mission: talk to somebody, go somewhere, or read a sign. `max` is a time limit in seconds. */
export type QuestStep = { talk: PersonId; say: Line; button: Line; /** What is given away in this step. */ gives?: string } | { go: string; say: Line; max?: number } | { look: Thing; say: Line };
export interface Quest { id: string; coins: number; xp: number; title: Line; kind: Line; steps: readonly QuestStep[]; end: Line; /** Only for people who live in Asmara. */ resident?: true }
export const QUESTS: readonly Quest[] = [
  { id: 'welcome', coins: 30, xp: 40, kind: ['Exploring', 'ምድህሳስ', 'አሰሳ'], title: ['First day in the city', 'ናይ መጀመርታ መዓልቲ ኣብ ከተማ', 'የመጀመሪያ ቀን በከተማ'], steps: [
    { talk: 'mussie', button: ['I am new here', 'ሓድሽ እየ', 'አዲስ ነኝ'], say: ['Then do it properly. See the fountain on Nakfa Street, have a macchiato, and ask Semhar about work.', 'እምበኣር ብግቡእ ግበሮ። ነቲ ፈልፋሊ ማይ ኣብ ጎደና ናቕፋ ርአ፣ ማኪያቶ ስተ፣ ንሰምሃር ብዛዕባ ስራሕ ሕተታ።', 'እንግዲያው በትክክል አድርገው። በናቅፋ መንገድ ያለውን ፏፏቴ እይ፣ ማኪያቶ ጠጣ፣ ስምሃርን ስለ ሥራ ጠይቅ።'] },
    { go: 'piazza', say: ['See the fountain on Nakfa Street', 'ነቲ ፈልፋሊ ማይ ኣብ ጎደና ናቕፋ ርአ', 'በናቅፋ መንገድ ያለውን ፏፏቴ እይ'] }, { talk: 'akberet', button: ['Mussie sent me', 'ሙሴ ልኢኹኒ', 'ሙሴ ላከኝ'], say: ['Buy a macchiato from Akberet and talk to her', 'ካብ ኣኽበረት ማኪያቶ ግዛእ እሞ ኣዘራርባ', 'ከአክበረት ማኪያቶ ግዛና አነጋግራት'] }, { talk: 'semhar', button: ['Is there work for me?', 'ንዓይ ዝኸውን ስራሕ ኣሎ ዶ?', 'ለእኔ የሚሆን ሥራ አለ?'], say: ['Ask Semhar at the job centre about work', 'ንሰምሃር ኣብ ማእከል ስራሕ ሕተታ', 'ስምሃርን በሥራ ማዕከል ጠይቅ'] }], end: ['There is always work for somebody who asks politely. Start as a courier.', 'ብኽብሪ ንዝሓትት ኩሉ ግዜ ስራሕ ኣሎ። ከም በጻሕቲ ጀምር።', 'በትሕትና ለሚጠይቅ ሁልጊዜ ሥራ አለ። በመልእክተኛነት ጀምር።'] },
  { id: 'sketch', coins: 40, xp: 50, kind: ['Exploring', 'ምድህሳስ', 'አሰሳ'], title: ['Helen\'s notebook', 'ጥራዝ ሄለን', 'የሄለን ደብተር'], steps: [
    { talk: 'helen', button: ['Can I help you?', 'ክሕግዘኪ ዶ?', 'ልርዳሽ?'], say: ['Yes! I must stay with the cinema. Read three signs for me: the theatre, the service station with wings, and Enda Mariam.', 'እወ! ኣብዚ ሲነማ ክጸንሕ ኣለኒ። ሰለስተ ታቤላታት ኣንብበለይ፦ ቲያትር፣ እቲ ክንፊ ዘለዎ መዕደሊ ነዳዲ፣ እንዳ ማርያም።', 'አዎ! ከሲኒማው ጋር መቆየት አለብኝ። ሦስት ምልክቶች አንብብልኝ፦ ቲያትሩ፣ ክንፍ ያለው ማደያ፣ እንዳ ማርያም።'] },
    { look: 's-opera', say: ['Read the sign at the theatre', 'ታቤላ ቲያትር ኣንብብ', 'የቲያትሩን ምልክት አንብብ'] }, { look: 's-tagliero', say: ['Read the sign at Fiat Tagliero', 'ታቤላ ፊያት ታልየሮ ኣንብብ', 'የፊያት ታሊየሮን ምልክት አንብብ'] }, { look: 's-mariam', say: ['Read the sign at Enda Mariam', 'ታቤላ እንዳ ማርያም ኣንብብ', 'የእንዳ ማርያምን ምልክት አንብብ'] }, { talk: 'helen', button: ['I have read them all', 'ኩሎም ኣንቢበዮም', 'ሁሉንም አነበብኩ'], say: ['Tell Helen what you read', 'ዘንበብካዮ ንሄለን ንገራ', 'ያነበብከውን ለሄለን ንገራት'] }], end: ['Around 1918, 1938 and 1938. Now the page is complete. Thank you!', 'ከባቢ 1918፣ 1938ን 1938ን። ሕጂ እቲ ገጽ መሊኡ። የቐንየለይ!', '1918 አካባቢ፣ 1938 እና 1938። አሁን ገጹ ሞላ። አመሰግናለሁ!'] },
  { id: 'film', coins: 40, xp: 50, kind: ['Helping someone', 'ሓገዝ', 'እርዳታ'], title: ['The last reel', 'እታ ናይ መወዳእታ ፊልም', 'የመጨረሻው ፊልም'], steps: [
    { talk: 'amanuel', button: ['You look worried', 'ዝተሻቐልካ ትመስል', 'የተጨነቅክ ትመስላለህ'], say: ['I lent an old film reel to the theatre, and tonight the cinema wants to show it. My knees are too slow. Would you?', 'ሓንቲ ኣረጊት ፊልም ንቲያትር ኣለቂሐያ፣ ሎሚ ምሸት ድማ ሲነማ ከርእያ ይደሊ። ብርከይ ደኺሙ። ክትሕግዘኒ ዶ?', 'አንድ የድሮ ፊልም ለቲያትሩ አበደርኩ፣ ዛሬ ማታ ሲኒማው ሊያሳየው ይፈልጋል። ጉልበቴ ደክሟል። ትረዳኛለህ?'] },
    { go: 'opera', say: ['Fetch the reel at the theatre', 'ነታ ፊልም ካብ ቲያትር ኣምጽኣያ', 'ፊልሙን ከቲያትሩ አምጣ'] }, { go: 'impero', say: ['Bring the reel to Cinema Impero', 'ነታ ፊልም ናብ ሲነማ ኢምፐሮ ኣብጽሓያ', 'ፊልሙን ወደ ሲኒማ ኢምፔሮ አድርስ'] }, { talk: 'amanuel', button: ['The reel is there', 'እታ ፊልም በጺሓ', 'ፊልሙ ደርሷል'], say: ['Tell Ato Amanuel that it arrived', 'ከም ዝበጽሐት ንኣቶ ኣማኑኤል ንገሮ', 'መድረሱን ለአቶ አማኑኤል ንገረው'] }], end: ['You ran, I can see it. Tonight I will sit in the first row.', 'ጎይኻ ኣለኻ፣ ይርእዮ ኣለኹ። ሎሚ ምሸት ኣብ ቀዳማይ መስርዕ ክቕመጥ እየ።', 'ሮጠሃል፣ ይታየኛል። ዛሬ ማታ በመጀመሪያው ረድፍ እቀመጣለሁ።'] },
  { id: 'race', coins: 35, xp: 40, kind: ['Against the clock', 'ምስ ሰዓት', 'ከሰዓት ጋር'], title: ['Faster than the bus', 'ካብ ኣውቶቡስ ንላዕሊ', 'ከአውቶቡሱ በላይ'], steps: [
    { talk: 'mussie', button: ['I am faster than your bus', 'ካብ ኣውቶቡስካ እቕልጥፍ', 'ከአውቶቡስህ እፈጥናለሁ'], say: ['Ha! From here to the half stadium, then to the cathedral. The clock is running. Go!', 'ሃ! ካብዚ ናብ ባሕቲ መስከረም፣ ካብኡ ናብ ካተድራል። ሰዓት ይቖጽር ኣሎ። ጉየ!', 'ሃ! ከዚህ ወደ ባሕቲ መስከረም፣ ከዚያ ወደ ካቴድራሉ። ሰዓቱ እየቆጠረ ነው። ሩጥ!'] },
    { go: 'square', max: 55, say: ['Run to Bahti Meskerem Square', 'ናብ ባሕቲ መስከረም ጉየ', 'ወደ ባሕቲ መስከረም ሩጥ'] }, { go: 'cathedral', max: 95, say: ['Run to the cathedral', 'ናብ ካተድራል ጉየ', 'ወደ ካቴድራሉ ሩጥ'] }], end: ['Faster than the bus! Nobody will believe Mussie.', 'ካብ ኣውቶቡስ ቀዲምካ! ንሙሴ ዝኣምኖ የለን።', 'ከአውቶቡሱ ፈጠንክ! ሙሴን ማንም አያምነውም።'] },
  { id: 'cloth', coins: 55, xp: 60, kind: ['City and village', 'ከተማን ዓድን', 'ከተማና መንደር'], title: ['Cloth from home', 'ክዳን ካብ ዓዲ', 'ጨርቅ ከአገር ቤት'], steps: [
    { talk: 'fatuma', button: ['Do you need something from Adi Felema?', 'ካብ ዓዲ ፈለማ እንታይ ትደልዪ?', 'ከዓዲ ፈለማ የምትፈልጊው አለ?'], say: ['Idris weaves the best cotton, but he never comes to town. Take the bus and ask him for my bundle.', 'ኢድሪስ ዝበለጸ ጡጥ ይኣልም፣ ግን ናብ ከተማ ኣይመጽእን። ኣውቶቡስ ውሰድ እሞ ጥቕላለይ ሕተቶ።', 'እድሪስ ምርጥ ጥጥ ይሸምናል፣ ግን ወደ ከተማ አይመጣም። አውቶቡስ ያዝና ጥቅሌን ጠይቀው።'] },
    { talk: 'idris', button: ['Fatuma asks for her bundle', 'ፋጡማ ጥቕላላ ትሓትት ኣላ', 'ፋጡማ ጥቅሏን ትጠይቃለች'], say: ['Ask Idris in the village market for the bundle', 'ነቲ ጥቕላል ንኢድሪስ ኣብ ዕዳጋ ዓዲ ሕተቶ', 'ጥቅሉን እድሪስን በመንደሩ ገበያ ጠይቀው'] }, { talk: 'fatuma', button: ['Here is your bundle', 'እንሆ ጥቕላልኪ', 'ጥቅልሽ ይኸው'], say: ['Bring the bundle to Fatuma in Asmara', 'ነቲ ጥቕላል ንፋጡማ ናብ ኣስመራ ኣምጽኣላ', 'ጥቅሉን ለፋጡማ ወደ አስመራ አምጣላት'] }], end: ['Smell that? Village smoke and cotton. You have earned this.', 'ትሽትቶ ዶ? ትኪ ዓድን ጡጥን። ይግባኣካ እዩ።', 'ይሸትሃል? የመንደር ጭስና ጥጥ። ይገባሃል።'] },
  { id: 'homecoming', resident: true, coins: 50, xp: 60, kind: ['City and village', 'ከተማን ዓድን', 'ከተማና መንደር'], title: ['A visit home', 'ብጽሖ ናብ ዓዲ', 'የአገር ቤት ጉብኝት'], steps: [
    { talk: 'weyni', button: ['I miss the village', 'ዓደይ ናፊቐ', 'መንደሩ ናፍቆኛል'], say: ['Then go! But never with empty hands. Rahwa cooks pasta that nobody makes in a village. Bring a plate to Adey Letebrhan.', 'እምበኣር ኪድ! ግን ኢድካ ነጺሉ ኣይኹን። ራህዋ ኣብ ዓዲ ዘይስራሕ ፓስታ ትሰርሕ። ንኣደይ ለተብርሃን ሓደ ሸሓኒ ውሰደላ።', 'እንግዲያው ሂድ! ግን ባዶ እጅህን አትሂድ። ራህዋ በመንደር የማይሠራ ፓስታ ትሠራለች። ለአደይ ለተብርሃን አንድ ሳህን ውሰድላት።'] },
    { talk: 'letebrhan', gives: 'pasta', button: ['I brought you pasta', 'ፓስታ ኣምጺአልኪ', 'ፓስታ አመጣሁልሽ'], say: ['Buy pasta at Rahwa\'s kitchen and bring it to Adey Letebrhan in the village', 'ካብ ቤት መግቢ ራህዋ ፓስታ ግዛእ እሞ ንኣደይ ለተብርሃን ናብ ዓዲ ውሰደላ', 'ከራህዋ ምግብ ቤት ፓስታ ግዛና ለአደይ ለተብርሃን ወደ መንደሩ ውሰድላት'] },
    { talk: 'weyni', button: ['She laughed and ate it all', 'ስሒቓ ኩሉ በሊዓቶ', 'ስቃ ሁሉንም በላችው'], say: ['Tell Weyni about the visit', 'ብዛዕባ እቲ ብጽሖ ንወይኒ ንገራ', 'ስለ ጉብኝቱ ለወይኒ ንገራት'] }], end: ['You see? A home does not get smaller when you have two.', 'ርኢኻ ዶ? ክልተ ገዛ ምስ ዝህልወካ እቲ ቀዳማይ ኣይንእስን።', 'አየህ? ሁለት ቤት ሲኖርህ የመጀመሪያው አያንስም።'] },
  { id: 'stairs', resident: true, coins: 35, xp: 45, kind: ['Helping someone', 'ሓገዝ', 'እርዳታ'], title: ['Dark stairs', 'ጸልማት ደረጃታት', 'ጨለማ ደረጃ'], steps: [
    { talk: 'weyni', button: ['The stairs are dark', 'እቲ ደረጃታት ጸልሚቱ', 'ደረጃው ጨልሟል'], say: ['The lamp is broken again. Gebre has candles, and Ato Amanuel repaired every lamp of this street once. Ask them.', 'እታ መብራህቲ ደጊማ ተሰቢራ። ገብረ ሽምዓ ኣለዎ፣ ኣቶ ኣማኑኤል ከኣ ሓደ እዋን ኩለን መብራህትታት ናይዚ ጎደና ዓርዩ። ሕተቶም።', 'መብራቱ እንደገና ተሰብሯል። ገብረ ሻማ አለው፣ አቶ አማኑኤል ደግሞ በአንድ ወቅት የዚህን መንገድ መብራቶች ሁሉ ጠግኗል። ጠይቃቸው።'] },
    { talk: 'gebre', button: ['Candles for Weyni, please', 'ሽምዓ ንወይኒ በጃኻ', 'ሻማ ለወይኒ እባክህ'], say: ['Fetch candles at Gebre\'s shop', 'ካብ ድኳን ገብረ ሽምዓ ኣምጽእ', 'ከገብረ ሱቅ ሻማ አምጣ'] }, { talk: 'amanuel', button: ['Can you repair a lamp?', 'መብራህቲ ክትዕርይ ትኽእል ዶ?', 'መብራት መጠገን ትችላለህ?'], say: ['Ask Ato Amanuel about the lamp', 'ንኣቶ ኣማኑኤል ብዛዕባ መብራህቲ ሕተቶ', 'አቶ አማኑኤልን ስለ መብራቱ ጠይቅ'] },
    { talk: 'weyni', button: ['He comes this evening', 'ሎሚ ምሸት ክመጽእ እዩ', 'ዛሬ ማታ ይመጣል'], say: ['Tell Weyni that help is coming', 'ሓገዝ ይመጽእ ከም ዘሎ ንወይኒ ንገራ', 'እርዳታ እየመጣ መሆኑን ለወይኒ ንገራት'] }], end: ['Candles tonight, light tomorrow. Now you are not a guest, you are a neighbour.', 'ሎሚ ምሸት ሽምዓ፣ ጽባሕ ብርሃን። ሕጂ ጋሻ ኣይኮንካን፣ ጎረቤት ኢኻ።', 'ዛሬ ማታ ሻማ፣ ነገ ብርሃን። አሁን እንግዳ አይደለህም፣ ጎረቤት ነህ።'] },
];
