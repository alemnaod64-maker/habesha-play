/**
 * All words in the game. To add a language: add its code to LANGS and give it a full table.
 * Tigrinya and Amharic are drafts and need review by native speakers before release.
 */
const en = {
  start: 'Start', continue: 'Continue', newGame: 'New game', newGameSure: 'Your saved place will be replaced. Tap again to start over.', intro: 'Begin your life in an Eritrean highland village.', loading: 'Building the village',
  character: 'Your character', name: 'Name', man: 'Man', woman: 'Woman', skin: 'Skin', trim: 'Shawl border', done: 'Done',
  menu: 'Menu', resume: 'Resume', settings: 'Settings', places: 'Places', controls: 'Controls', graphics: 'Graphics', sound: 'Sound', language: 'Language', title: 'Title screen',
  jump: 'Jump', sprint: 'Sprint', sit: 'Sit', stand: 'Stand up', stamina: 'Stamina', found: 'Place found', unknown: 'Not found yet', map: 'Map',
  auto: 'Automatic', LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', FALLBACK_2D: '2D view', lowered: 'Graphics lowered for smoother play', lost3d: '3D stopped working. The game continues in the 2D view.', no3d: 'This device could not start 3D. You are in the 2D view.',
  sensitivity: 'Camera speed', invert: 'Reverse up and down', leftHand: 'Left-handed buttons', buttonSize: 'Button size', volume: 'Volume', keys: 'Keyboard', pressKey: 'Press a key', resetKeys: 'Reset keys', showFps: 'Show performance',
  forward: 'Forward', back: 'Back', left: 'Left', right: 'Right', run: 'Run', interact: 'Interact', openMenu: 'Menu', saveFailed: 'Could not save. This browser is blocking storage.',
  helpTouch: 'Left thumb moves. Right thumb looks around.', helpKeys: 'WASD to walk, Shift to run, drag to look around.', draft: 'Tigrinya and Amharic are first drafts.',
  talk: 'Talk', look: 'Look', drink: 'Drink', openDoor: 'Open', closeDoor: 'Close', bye: 'Goodbye', close: 'Close', people: 'People', things: 'Things', notMet: 'Not met yet', notLearned: 'Not seen yet', drank: 'Fresh water. You feel strong again.', rested: 'Good coffee. You feel rested.', marked: 'Marked on your map', reached: 'You are here', learned: 'New in your list', unmark: 'Remove mark', mapHelp: 'Tap a place to mark it.', doorway: 'Someone is in the doorway', zoomIn: 'Zoom in', zoomOut: 'Zoom out',
  ride: 'Ride', getOff: 'Get off', care: 'Care', hay: 'Take hay', animals: 'Animals', tookHay: 'Hay taken', hayFull: 'You cannot carry more hay', horseFirst: 'Ride a donkey first', horseReady: 'You can now ride a horse', feed: 'Give hay', water: 'Give water', brush: 'Brush', noHay: 'Take hay from a stack first', noWater: 'Go to the trough or water point', enough: 'Not needed now', food: 'Food', thirst: 'Water', clean: 'Clean', health: 'Health', trust: 'Trust', donkey: 'Donkey', horse: 'Horse', yours: 'Yours', lent: 'Lent to you', nowYours: 'is now yours', callAnimal: 'Call', sendHome: 'Send to the yard', comes: 'is coming', tooFar: 'Too far away to hear you', practice: 'Riding practice', hayLeft: 'Hay', weak: 'Too weak to run. It needs food and water.', gallop: 'Gallop',
  playGame: 'Play', games: 'Games', work: 'Work', trade: 'Trade', travel: 'Travel', drive: 'Drive', steal: 'Take it', dealer: 'Cars', casino: 'Casino', exitCar: 'Get out', friends: 'Friends', today: 'Today', loadSack: 'Load the sack', pickUp: 'Pick up', purse: 'Coins', go: 'Go and play', earn: 'Earn',  ranking: 'Ranking', jobs: 'Work', myHome: 'Home', business: 'Business', sleep: 'Sleep', openRoom: 'Door', collect: 'Collect', handover: 'Hand over', askTable: 'Ask', takeDish: 'Take a dish', serve: 'Serve', bus: 'Take the bus',
};
export type Key = keyof typeof en;
const ti: Record<Key, string> = {
  start: 'ጀምር', continue: 'ቀጽል', newGame: 'ሓድሽ ጸወታ', newGameSure: 'ዝተዓቀበ ቦታኻ ክቕየር እዩ። ካብ መጀመርታ ንምጅማር ደጊምካ ጠውቕ።', intro: 'ህይወትካ ኣብ ናይ ኤርትራ ከበሳ ዓዲ ጀምር።', loading: 'ዓዲ ይስራሕ ኣሎ',
  character: 'ተጻዋታይካ', name: 'ስም', man: 'ሰብኣይ', woman: 'ሰበይቲ', skin: 'ሕብሪ ቆርበት', trim: 'ጥልፊ ነጸላ', done: 'ወዲአ',
  menu: 'ዝርዝር', resume: 'ቀጽል', settings: 'ቅጥዕታት', places: 'ቦታታት', controls: 'መቆጻጸሪ', graphics: 'ስእሊ', sound: 'ድምጺ', language: 'ቋንቋ', title: 'መጀመርታ ገጽ',
  jump: 'ዝለል', sprint: 'ጉየ', sit: 'ኮፍ በል', stand: 'ተንስእ', stamina: 'ጸዓት', found: 'ቦታ ተረኺቡ', unknown: 'ገና ኣይተረኽበን', map: 'ካርታ',
  auto: 'ባዕሉ ዝመርጽ', LOW: 'ትሑት', MEDIUM: 'ማእከላይ', HIGH: 'ልዑል', FALLBACK_2D: '2D ትርኢት', lowered: 'ጸወታ ንምቅላል ስእሊ ተቐኒሱ', lost3d: '3D ደው ኢሉ። ጸወታ ብ2D ይቕጽል።', no3d: 'እዚ መሳርሒ 3D ክጅምር ኣይከኣለን። ኣብ 2D ኣለኻ።',
  sensitivity: 'ቅልጣፈ ካሜራ', invert: 'ላዕልን ታሕትን ገልብጥ', leftHand: 'መልጎም ንጸጋማይ ኢድ', buttonSize: 'ዓቐን መልጎም', volume: 'ዓቐን ድምጺ', keys: 'ኪቦርድ', pressKey: 'መልጎም ጠውቕ', resetKeys: 'መልጎማት ምለስ', showFps: 'ብቕዓት ኣርኢ',
  forward: 'ንቕድሚት', back: 'ንድሕሪት', left: 'ንጸጋም', right: 'ንየማን', run: 'ጉየ', interact: 'ተግባር', openMenu: 'ዝርዝር', saveFailed: 'ክዕቀብ ኣይተኻእለን። እዚ ብራውዘር መኽዘን ከልኪሉ።',
  helpTouch: 'ብጸጋማይ ዓባይ ኣጻብዕ ተንቀሳቐስ። ብየማናይ ርአ።', helpKeys: 'WASD ንምኻድ፣ Shift ንምጉያይ፣ ንምርኣይ ሰሓብ።', draft: 'ትግርኛን ኣምሓርኛን ናይ መጀመርታ ንድፊ እዮም።',
  talk: 'ኣዘራርብ', look: 'ርአ', drink: 'ስተ', openDoor: 'ክፈት', closeDoor: 'ዕጸው', bye: 'ደሓን ኩን', close: 'ዕጸው', people: 'ሰባት', things: 'ኣቕሑ', notMet: 'ገና ኣይተፋለጥኩምን', notLearned: 'ገና ኣይረኣኻዮን', drank: 'ጥዑም ማይ። ጸዓትካ ተመሊሱ።', rested: 'ጥዑም ቡን። ኣዕሪፍካ።', marked: 'ኣብ ካርታኻ ተመልኪቱ', reached: 'በጺሕካ', learned: 'ሓድሽ ኣብ ዝርዝርካ', unmark: 'ምልክት ኣጥፍእ', mapHelp: 'ንምምልካት ቦታ ጠውቕ።', doorway: 'ኣብ ኣፍ ማዕጾ ሰብ ኣሎ', zoomIn: 'ኣዕቢ', zoomOut: 'ኣንእስ',
  ride: 'ጋልብ', getOff: 'ውረድ', care: 'ክንክን', hay: 'ሓሰር ውሰድ', animals: 'እንስሳ', tookHay: 'ሓሰር ወሲድካ', hayFull: 'ልዕሊኡ ሓሰር ክትስከም ኣይትኽእልን', horseFirst: 'ቅድም ኣድጊ ጋልብ', horseReady: 'ሕጂ ፈረስ ክትጋልብ ትኽእል', feed: 'ሓሰር ሃብ', water: 'ማይ ሃብ', brush: 'ኣጽሪ', noHay: 'ቅድም ካብ ኩምራ ሓሰር ውሰድ', noWater: 'ናብ ገበላ ወይ መውረዲ ማይ ኪድ', enough: 'ሕጂ ኣየድልን', food: 'መግቢ', thirst: 'ማይ', clean: 'ጽሬት', health: 'ጥዕና', trust: 'እምነት', donkey: 'ኣድጊ', horse: 'ፈረስ', yours: 'ናትካ', lent: 'ብልቓሕ', nowYours: 'ሕጂ ናትካ እያ', callAnimal: 'ጸውዕ', sendHome: 'ናብ ደምበ ስደድ', comes: 'ይመጽእ ኣሎ', tooFar: 'ርሑቕ ኣሎ፣ ኣይሰምዓካን', practice: 'ልምምድ ጋልቦት', hayLeft: 'ሓሰር', weak: 'ንምጉያይ ደኺሙ። መግብን ማይን የድልዮ።', gallop: 'ጋልብ',
  playGame: 'ተጻወት', games: 'ጸወታታት', work: 'ስራሕ', trade: 'ነግድ', travel: 'ጉዕዞ', drive: 'ንጐድ', steal: 'ውሰዶ', dealer: 'መኪናታት', casino: 'ካዚኖ', exitCar: 'ውረድ', friends: 'ኣዕሩኽ', today: 'ሎሚ', loadSack: 'ከረጺት ጽዓን', pickUp: 'ኣልዕል', go: 'ኪድ ተጻወት', earn: 'ኣእቱ', purse: 'ሳንቲም', ranking: 'ተርታ', jobs: 'ስራሕ', myHome: 'ቤተይ', business: 'ንግዲ', sleep: 'ደቅስ', openRoom: 'ማዕጾ', collect: 'ተቐበል', handover: 'ኣረክብ', askTable: 'ሕተት', takeDish: 'መግቢ ኣልዕል', serve: 'ኣቕርብ', bus: 'ብኣውቶቡስ ኪድ',
};
const am: Record<Key, string> = {
  start: 'ጀምር', continue: 'ቀጥል', newGame: 'አዲስ ጨዋታ', newGameSure: 'የተቀመጠው ቦታህ ይተካል። ከመጀመሪያ ለመጀመር እንደገና ንካ።', intro: 'ሕይወትህን በኤርትራ ደጋ መንደር ጀምር።', loading: 'መንደሩ እየተሠራ ነው',
  character: 'ተጫዋችህ', name: 'ስም', man: 'ወንድ', woman: 'ሴት', skin: 'የቆዳ ቀለም', trim: 'የነጠላ ጥበብ', done: 'ጨርሻለሁ',
  menu: 'ምናሌ', resume: 'ቀጥል', settings: 'ቅንብሮች', places: 'ቦታዎች', controls: 'መቆጣጠሪያ', graphics: 'ምስል', sound: 'ድምፅ', language: 'ቋንቋ', title: 'የመጀመሪያ ገጽ',
  jump: 'ዝለል', sprint: 'ሩጥ', sit: 'ተቀመጥ', stand: 'ተነሳ', stamina: 'ጉልበት', found: 'ቦታ ተገኘ', unknown: 'ገና አልተገኘም', map: 'ካርታ',
  auto: 'ራሱ የሚመርጥ', LOW: 'ዝቅተኛ', MEDIUM: 'መካከለኛ', HIGH: 'ከፍተኛ', FALLBACK_2D: '2D እይታ', lowered: 'ጨዋታው እንዲቀልል ምስሉ ቀንሷል', lost3d: '3D ቆሟል። ጨዋታው በ2D ይቀጥላል።', no3d: 'ይህ መሣሪያ 3D መጀመር አልቻለም። በ2D እይታ ላይ ነህ።',
  sensitivity: 'የካሜራ ፍጥነት', invert: 'ላይና ታች ገልብጥ', leftHand: 'ለግራ እጅ ቁልፎች', buttonSize: 'የቁልፍ መጠን', volume: 'የድምፅ መጠን', keys: 'ኪቦርድ', pressKey: 'ቁልፍ ተጫን', resetKeys: 'ቁልፎችን መልስ', showFps: 'ብቃት አሳይ',
  forward: 'ወደፊት', back: 'ወደኋላ', left: 'ወደ ግራ', right: 'ወደ ቀኝ', run: 'ሩጥ', interact: 'ተግባር', openMenu: 'ምናሌ', saveFailed: 'ማስቀመጥ አልተቻለም። ይህ አሳሽ ማከማቻን ከልክሏል።',
  helpTouch: 'በግራ አውራ ጣት ተንቀሳቀስ። በቀኝ ዙሪያውን ተመልከት።', helpKeys: 'WASD ለመራመድ፣ Shift ለመሮጥ፣ ለማየት ጎትት።', draft: 'ትግርኛና አማርኛ የመጀመሪያ ረቂቅ ናቸው።',
  talk: 'አነጋግር', look: 'ተመልከት', drink: 'ጠጣ', openDoor: 'ክፈት', closeDoor: 'ዝጋ', bye: 'ደህና ሁን', close: 'ዝጋ', people: 'ሰዎች', things: 'ዕቃዎች', notMet: 'ገና አልተዋወቃችሁም', notLearned: 'ገና አላየኸውም', drank: 'ንጹህ ውሃ። ጉልበትህ ተመልሷል።', rested: 'ጥሩ ቡና። አርፈሃል።', marked: 'በካርታህ ላይ ምልክት ተደርጓል', reached: 'ደርሰሃል', learned: 'በዝርዝርህ ውስጥ አዲስ', unmark: 'ምልክት አጥፋ', mapHelp: 'ምልክት ለማድረግ ቦታ ንካ።', doorway: 'በበሩ ላይ ሰው አለ', zoomIn: 'አጉላ', zoomOut: 'አሳንስ',
  ride: 'ጋልብ', getOff: 'ውረድ', care: 'እንክብካቤ', hay: 'ድርቆሽ ውሰድ', animals: 'እንስሳት', tookHay: 'ድርቆሽ ወስደሃል', hayFull: 'ከዚህ በላይ ድርቆሽ መሸከም አትችልም', horseFirst: 'መጀመሪያ አህያ ጋልብ', horseReady: 'አሁን ፈረስ መጋለብ ትችላለህ', feed: 'ድርቆሽ ስጥ', water: 'ውሃ ስጥ', brush: 'ቦርሽ', noHay: 'መጀመሪያ ከክምሩ ድርቆሽ ውሰድ', noWater: 'ወደ ገንዳው ወይም ውሃ ቦታ ሂድ', enough: 'አሁን አያስፈልግም', food: 'ምግብ', thirst: 'ውሃ', clean: 'ንጽህና', health: 'ጤና', trust: 'እምነት', donkey: 'አህያ', horse: 'ፈረስ', yours: 'ያንተ', lent: 'በውሰት', nowYours: 'አሁን ያንተ ናት', callAnimal: 'ጥራ', sendHome: 'ወደ በረቱ ላክ', comes: 'እየመጣ ነው', tooFar: 'በጣም ሩቅ ነው፣ አይሰማህም', practice: 'የግልቢያ ልምምድ', hayLeft: 'ድርቆሽ', weak: 'ለመሮጥ ደክሟል። ምግብና ውሃ ያስፈልገዋል።', gallop: 'ጋልብ',
  playGame: 'ተጫወት', games: 'ጨዋታዎች', work: 'ሥራ', trade: 'ነግድ', travel: 'ጉዞ', drive: 'አሽከርክር', steal: 'ውሰደው', dealer: 'መኪኖች', casino: 'ካሲኖ', exitCar: 'ውረድ', friends: 'ጓደኞች', today: 'ዛሬ', loadSack: 'ከረጢት ጫን', pickUp: 'አንሳ', go: 'ሂድና ተጫወት', earn: 'ገቢ', purse: 'ሳንቲም', ranking: 'ደረጃ', jobs: 'ሥራ', myHome: 'ቤቴ', business: 'ንግድ', sleep: 'ተኛ', openRoom: 'በር', collect: 'ተረከብ', handover: 'አስረክብ', askTable: 'ጠይቅ', takeDish: 'ምግብ ውሰድ', serve: 'አቅርብ', bus: 'በአውቶቡስ ሂድ',
};
export const TEXT = { en, ti, am };
export type Lang = keyof typeof TEXT;
export const LANGS: readonly { id: Lang; name: string }[] = [{ id: 'ti', name: 'ትግርኛ' }, { id: 'en', name: 'English' }, { id: 'am', name: 'አማርኛ' }];
export const translate = (lang: Lang, key: Key) => TEXT[lang][key] ?? en[key];
