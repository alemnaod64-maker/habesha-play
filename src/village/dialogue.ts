/** What villagers say and what objects mean: [English, Tigrinya, Amharic]. The last two are drafts for native review. */
import type { Lang } from '../i18n/text';
import { CITY_TALK, CITY_THING_TEXT } from '../city/talk';
import type { Thing } from './objects';

export type Line = readonly [string, string, string];
export const say = (l: Line, lang: Lang) => l[lang === 'en' ? 0 : lang === 'ti' ? 1 : 2];
/** `mark` puts a place on the player's map. `coffee` rests the player. */
export interface Topic { ask: Line; answer: Line; mark?: string; coffee?: true; /** Shown only when this animal trusts the player. Choosing it makes the animal theirs. */ gift?: 'bula' }
export interface Talk { name: Line; role: Line; first: Line; again: Line; topics: readonly Topic[] }

export const TALK = {
  tesfay: {
    name: ['Aboy Tesfay', 'ኣቦይ ተስፋይ', 'አቦይ ተስፋይ'], role: ['Village elder', 'ሽማግለ ዓዲ', 'የመንደር ሽማግሌ'],
    first: ['Welcome, my child. Sit in the shade. Every person in this village starts here, under the Daero.', 'እንቋዕ ብደሓን መጻእካ ወደይ። ኣብ ጽላል ኮፍ በል። ኩሉ ሰብ ናይዚ ዓዲ ካብዚ ትሕቲ ዳዕሮ እዩ ዝጅምር።', 'እንኳን ደህና መጣህ ልጄ። ጥላው ሥር ተቀመጥ። የዚህ መንደር ሰው ሁሉ ከዚህ ዋርካ ሥር ነው የሚጀምረው።'],
    again: ['You are back. How is the village treating you?', 'ተመሊስካ። ዓዲ ከመይ ኣላትካ?', 'ተመለስክ። መንደሩ እንዴት ይዞሃል?'],
    topics: [
      { ask: ['Shall we play Gebeta?', 'ገበጣ ክንጻወት ዶ?', 'ገበጣ እንጫወት?'], answer: ['With pleasure. The board is on the flat stone, just by this tree. I warn you, I learned from my grandfather.', 'ብሓጐስ። እቲ ገበጣ ኣብቲ ሰጢሕ እምኒ፣ ኣብ ጥቓ እዚ ገረብ ኣሎ። ካብ ኣቦሓጎይ እየ ተማሂረ፣ ተጠንቀቕ።', 'በደስታ። ገበጣው በጠፍጣፋው ድንጋይ ላይ፣ በዚህ ዛፍ አጠገብ ነው። ከአያቴ ነው የተማርኩት፣ ተጠንቀቅ።'], mark: 'play-gebeta' },
      { ask: ['What should I see first?', 'ቅድም እንታይ ክርኢ?', 'መጀመሪያ ምን ልይ?'], answer: ['Go to the market, just south-east of here. Greet the sellers. Then follow any path you like. All of them lead home.', 'ናብ ዕዳጋ ኪድ፣ ካብዚ ንደቡብ ምብራቕ ኣሎ። ንሸየጥቲ ሰላም በሎም። ብድሕሪኡ ዝደለኻዮ መንገዲ ሓዝ። ኩሉ ናብ ገዛ ይመልስ።', 'ወደ ገበያው ሂድ፣ ከዚህ ደቡብ ምሥራቅ ነው። ሻጮቹን ሰላም በላቸው። ከዚያ የፈለግከውን መንገድ ያዝ። ሁሉም ወደ ቤት ይመልሳል።'], mark: 'market' },
      { ask: ['Why do people meet at this tree?', 'ሰባት ስለምንታይ ኣብዚ ገረብ ይእከቡ?', 'ሰዎች ለምን በዚህ ዛፍ ሥር ይሰበሰባሉ?'], answer: ['It gives the best shade, and there is room for everyone. When the village must decide something, we sit here and each person is heard.', 'ዝበለጸ ጽላል ኣለዎ፣ ንኹሉ ዝኣክል ቦታ እውን ኣሎ። ዓዲ ክትውስን ከላ ኣብዚ ኮፍ ንብል፣ ነፍሲ ወከፍ ድማ ይስማዕ።', 'ጥሩ ጥላ አለው፣ ለሁሉም የሚበቃ ቦታም አለ። መንደሩ ሲወስን እዚህ እንቀመጣለን፣ እያንዳንዱም ይሰማል።'] },
    ],
  },
  letebrhan: {
    name: ['Adey Letebrhan', 'ኣደይ ለተብርሃን', 'አደይ ለተብርሃን'], role: ['Coffee host', 'ቡን እትፍልሕ', 'ቡና አፍይ'],
    first: ['Come in, come in! The door is open and the coffee is on. Nobody drinks alone in this house.', 'እቶ፣ እቶ! ማዕጾ ክፉት እዩ፣ ቡን እውን ይፈልሕ ኣሎ። ኣብዚ ገዛ በይኑ ዝሰቲ የልቦን።', 'ግባ፣ ግባ! በሩ ክፍት ነው፣ ቡናውም እየፈላ ነው። በዚህ ቤት ብቻውን የሚጠጣ የለም።'],
    again: ['There you are. Your cup is waiting.', 'መጺእካ። ፍንጃልካ ይጽበየካ ኣሎ።', 'መጣህ። ሲኒህ እየጠበቀህ ነው።'],
    topics: [
      { ask: ['May I have some coffee?', 'ቡን ክሰቲ ይኽእል ዶ?', 'ቡና ልጠጣ እችላለሁ?'], answer: ['Of course. The first round is awel, then kalay, and the third is bereka, the blessing. Drink, and rest your legs.', 'ሓቅኻ። ፈላማይ ኣወል፣ ካልኣይ ካልኣይ፣ ሳልሳይ ድማ በረካ እዩ። ስተ፣ እግርኻ ድማ ኣዕርፍ።', 'እንዴታ። የመጀመሪያው አቦል፣ ሁለተኛው ቶና፣ ሦስተኛው በረካ ነው። ጠጣ፣ እግርህንም አሳርፍ።'], coffee: true },
      { ask: ['Who else should I meet?', 'ካልእ ንመን ክፋለጥ?', 'ሌላ ማንን ልተዋወቅ?'], answer: ['Kidane, in the workshop to the south-west. He can mend anything except his own roof.', 'ንኪዳነ፣ ኣብቲ ንደቡብ ምዕራብ ዘሎ ቤት ስራሕ። ብዘይካ ናይ ገዛኡ ናሕሲ ንኹሉ ይጽግን።', 'ኪዳነን፣ በደቡብ ምዕራብ ባለው የሥራ ቤት። ከራሱ ቤት ጣሪያ በቀር ሁሉንም ይጠግናል።'], mark: 'workshop' },
    ],
  },
  haile: {
    name: ['Haile', 'ሃይለ', 'ኃይሌ'], role: ['Farmer', 'ሓረስታይ', 'ገበሬ'],
    first: ['Peace to you. Mind your feet, the barley is almost ready and it does not like boots.', 'ሰላም ንዓኻ። እግርኻ ተጠንቀቕ፣ ስገም ክበጽሕ ቀሪቡ እዩ።', 'ሰላም ለአንተ ይሁን። እግርህን ተጠንቀቅ፣ ገብሱ ሊደርስ ነው።'],
    again: ['Good to see you in the fields again.', 'ደጊምካ ኣብ ግራት ምርኣይካ ጽቡቕ እዩ።', 'እንደገና በእርሻው ስላየሁህ ደስ ብሎኛል።'],
    topics: [
      { ask: ['What do you grow here?', 'ኣብዚ እንታይ ትዘርኡ?', 'እዚህ ምን ትዘራላችሁ?'], answer: ['Barley in these fields. Some families also plant teff and sorghum. The stone walls hold the soil when the big rains come.', 'ኣብዚ ግራውቲ ስገም። ገሊአን ስድራቤታት ጣፍን መሸላን እውን ይዘርኣ። እቲ ናይ እምኒ መካበብያ ክረምቲ ከሎ ንሓመድ ይሕዞ።', 'በእነዚህ እርሻዎች ገብስ። አንዳንድ ቤተሰቦች ጤፍና ማሽላም ይዘራሉ። የድንጋይ ግንቡ ክረምት ሲመጣ አፈሩን ይይዛል።'] },
      { ask: ['Where do you take the harvest?', 'ምህርቲ ናበይ ትወስድዎ?', 'ምርቱን ወዴት ትወስዳላችሁ?'], answer: ['To the awdi, the threshing floor, north-west of here. The grain stays and the wind takes the straw.', 'ናብ ዓውዲ፣ ካብዚ ንሰሜን ምዕራብ። እቲ እኽሊ ይተርፍ፣ ነቲ ሓሰር ድማ ንፋስ ይወስዶ።', 'ወደ አውድማው፣ ከዚህ ሰሜን ምዕራብ። እህሉ ይቀራል፣ ገለባውን ነፋስ ይወስደዋል።'], mark: 'awdi' },
    ],
  },
  abrehet: {
    name: ['Abrehet', 'ኣብረሀት', 'አብረኸት'], role: ['Farmer', 'ሓረስታይት', 'ገበሬ'],
    first: ['Hello! You are new. Here a new face is good luck, and also an extra pair of hands.', 'ሰላም! ሓድሽ ኢኻ። ኣብዚ ሓድሽ ገጽ ዕድል እዩ፣ ተወሳኺ ኢድ እውን እዩ።', 'ሰላም! አዲስ ነህ። እዚህ አዲስ ፊት ዕድል ነው፣ ተጨማሪ እጅም ነው።'],
    again: ['Still walking? You have strong legs.', 'ክሳብ ሕጂ ትኸይድ ኣለኻ ዶ? ብርቱዕ እግሪ ኣለካ።', 'እስካሁን እየተራመድክ ነው? ጠንካራ እግር አለህ።'],
    topics: [
      { ask: ['Is the work hard?', 'እቲ ስራሕ ከቢድ ድዩ?', 'ሥራው ከባድ ነው?'], answer: ['It is, but we help one another. When one field needs many hands, the neighbours come. Next time, they come to yours.', 'እወ፣ ግን ንተሓጋገዝ ኢና። ሓደ ግራት ብዙሕ ኢድ ምስ ዘድልዮ ጎረባብቲ ይመጹ። ጽባሕ ድማ ናባኻ ይመጹ።', 'አዎ፣ ግን እንተጋገዛለን። አንድ እርሻ ብዙ እጅ ሲያስፈልገው ጎረቤቶች ይመጣሉ። በሌላ ጊዜ ደግሞ ወደ አንተ ይመጣሉ።'] },
      { ask: ['Where can I find water?', 'ማይ ኣበይ ይርከብ?', 'ውሃ የት ይገኛል?'], answer: ['At the water point, on the east side of the village. Drink before you climb any hill.', 'ኣብ መውረዲ ማይ፣ ብምብራቕ ናይ ዓዲ። ቅድሚ ጎቦ ምድያብካ ስተ።', 'በውሃ ቦታው፣ ከመንደሩ ምሥራቅ በኩል። ኮረብታ ከመውጣትህ በፊት ጠጣ።'], mark: 'spring' },
    ],
  },
  berhane: {
    name: ['Berhane', 'በርሃነ', 'በርሃነ'], role: ['Grain seller', 'ሸያጢ እኽሊ', 'እህል ሻጭ'],
    first: ['Good grain, honest measure! Put your hand in the sack and feel it.', 'ጽቡቕ እኽሊ፣ ቅኑዕ መዐቀኒ! ኢድካ ናብቲ ጆንያ ኣእቱ፣ ተንክዮ።', 'ጥሩ እህል፣ ትክክለኛ መስፈሪያ! እጅህን ወደ ጆንያው አስገባ፣ ዳስሰው።'],
    again: ['Back at my sacks! Look as long as you like.', 'ናብ ጆንያታተይ ተመሊስካ! ክሳብ ዝኣክለካ ርአ።', 'ወደ ጆንያዎቼ ተመለስክ! እስኪበቃህ እይ።'],
    topics: [
      { ask: ['What is in the sacks?', 'ኣብቲ ጆንያታት እንታይ ኣሎ?', 'በጆንያዎቹ ውስጥ ምን አለ?'], answer: ['Barley, sorghum, and the small one is teff. Teff makes the injera that everyone fights over.', 'ስገም፣ መሸላ፣ እታ ንእሽቶ ድማ ጣፍ እያ። ካብ ጣፍ ዝግበር እንጀራ ኩሉ ሰብ ይፈትዎ።', 'ገብስ፣ ማሽላ፣ ትንሿ ደግሞ ጤፍ ናት። የጤፍ እንጀራ ሁሉም ይወደዋል።'] },
      { ask: ['Where is the grain kept?', 'እቲ እኽሊ ኣበይ ይዕቀብ?', 'እህሉ የት ይቀመጣል?'], answer: ['In clay stores called gotera. The big ones are in the village store, north of the Daero.', 'ኣብ ጎተራ። እተን ዓበይቲ ኣብ መኽዘን ዓዲ፣ ንሰሜን ናይ ዳዕሮ ኣለዋ።', 'በጎተራ ውስጥ። ትልልቆቹ በመንደሩ መጋዘን፣ ከዋርካው ሰሜን ናቸው።'], mark: 'store' },
    ],
  },
  saba: {
    name: ['Saba', 'ሳባ', 'ሳባ'], role: ['Spice seller', 'ሸያጢት ቅመማት', 'ቅመም ሻጭ'],
    first: ['Careful, do not breathe in too fast. The berbere is fresh today!', 'ተጠንቀቕ፣ ብቕልጡፍ ኣይተተንፍስ። በርበረ ናይ ሎሚ እዩ!', 'ተጠንቀቅ፣ በፍጥነት አትተንፍስ። በርበሬው የዛሬ ነው!'],
    again: ['You came back for the smell, I know it.', 'ንጨናኡ ኢኻ ተመሊስካ፣ ይፈልጥ እየ።', 'ለሽታው ነው የተመለስከው፣ አውቃለሁ።'],
    topics: [
      { ask: ['What goes into berbere?', 'በርበረ እንታይ የእቱ?', 'በርበሬ ውስጥ ምን ይገባል?'], answer: ['Dried red chillies first. Then each family has its own mix: garlic, ginger, cardamom, fenugreek. Mine is a secret.', 'ቅድም ዝነቐጸ ቀይሕ በርበረ። ካብኡ ነፍሲ ወከፍ ስድራ ናታ ሕዋስ ኣለዋ፦ ጻዕዳ ሽጉርቲ፣ ጅንጅብል፣ ሄል፣ ኣባዕከ። ናተይ ምስጢር እዩ።', 'መጀመሪያ የደረቀ ቀይ በርበሬ። ከዚያ እያንዳንዱ ቤተሰብ የራሱ ቅልቅል አለው፦ ነጭ ሽንኩርት፣ ዝንጅብል፣ ኮረሪማ፣ አብሽ። የእኔ ምስጢር ነው።'] },
      { ask: ['Where can I taste good food?', 'ጥዑም መግቢ ኣበይ ክጥዕም?', 'ጥሩ ምግብ የት ልቅመስ?'], answer: ['Follow the coffee smell to Adey Letebrhan, north-west of the tree. Tell her Saba sent you.', 'ንጨና ቡን ሰዓብ፣ ናብ ኣደይ ለተብርሃን፣ ንሰሜን ምዕራብ ናይቲ ገረብ። ሳባ ሰዲዳትኒ በላ።', 'የቡናውን ሽታ ተከተል፣ ወደ አደይ ለተብርሃን፣ ከዛፉ ሰሜን ምዕራብ። ሳባ ላከችኝ በላት።'], mark: 'coffee' },
    ],
  },
  idris: {
    name: ['Idris', 'ኢድሪስ', 'ኢድሪስ'], role: ['Cloth seller', 'ሸያጢ ክዳን', 'ጨርቅ ሻጭ'],
    first: ['Peace be with you, friend. I came up from the lowlands with these colours. Do they suit the mountains?', 'ሰላም ምሳኻ ይኹን ዓርከይ። ነዚ ሕብርታት ሒዘ ካብ ቆላ ደይበ። ንደጋ ይምጥን ዶ?', 'ሰላም ከአንተ ጋር ይሁን ወዳጄ። እነዚህን ቀለሞች ይዤ ከቆላ ወጣሁ። ለደጋ ይስማማሉ?'],
    again: ['My friend! The cloth missed you.', 'ዓርከይ! እቲ ክዳን ናፊቑካ።', 'ወዳጄ! ጨርቁ ናፍቆህ ነበር።'],
    topics: [
      { ask: ['What is the woven border called?', 'እቲ ጥልፊ ጫፍ እንታይ ይበሃል?', 'በጠርዙ ያለው ጥበብ ምን ይባላል?'], answer: ['That is the tibeb. It is woven into the edge of a netsela by hand. Look at your own shawl.', 'ጥበብ ይበሃል። ኣብ ጫፍ ነጸላ ብኢድ እዩ ዝእለም። ነጸላኻ ርኣያ።', 'ጥበብ ይባላል። በነጠላው ጠርዝ በእጅ ይሸመናል። የራስህን ነጠላ ተመልከት።'] },
      { ask: ['How do you find your way in the hills?', 'ኣብ ጎቦታት መንገዲ ብኸመይ ትረክብ?', 'በኮረብታዎች ውስጥ መንገድ እንዴት ታገኛለህ?'], answer: ['From high places. There is a stone pile on the hill to the north-east. From there you can see the whole valley.', 'ካብ በሪኽ ቦታ። ኣብቲ ንሰሜን ምብራቕ ዘሎ ጎቦ ኩምራ እምኒ ኣሎ። ካብኡ ኩሉ ስንጭሮ ይረአ።', 'ከከፍታ ቦታ። በሰሜን ምሥራቅ ባለው ኮረብታ ላይ የድንጋይ ክምር አለ። ከዚያ ሸለቆው ሁሉ ይታያል።'], mark: 'lookout' },
    ],
  },
  mehret: {
    name: ['Mehret', 'ምሕረት', 'ምሕረት'], role: ['Potter', 'ሰራሒት ዕትሮ', 'ሸክላ ሠሪ'],
    first: ['Hello. If you break one, you must carry water for a week. That is the rule.', 'ሰላም። ሓንቲ እንተ ሰቢርካ ንሓደ ሰሙን ማይ ክትወርድ ኢኻ። ሕጊ እዩ።', 'ሰላም። አንድ ከሰበርክ ለአንድ ሳምንት ውሃ ትቀዳለህ። ሕጉ ነው።'],
    again: ['All my pots are still whole. Thank you.', 'ኩሎም ዕትሮታተይ ደሓን ኣለዉ። የቐንየለይ።', 'ሸክላዎቼ ሁሉ ደህና ናቸው። አመሰግናለሁ።'],
    topics: [
      { ask: ['How do you make them?', 'ብኸመይ ትሰርሕዮም?', 'እንዴት ትሠሪያቸዋለሽ?'], answer: ['By hand, with clay from the stream. They dry slowly, then the fire makes them strong. Hurry, and they crack.', 'ብኢድ፣ ብጭቃ ናይ ሩባ። ቀስ ኢሎም ይነቕጹ፣ ሽዑ ሓዊ የበርትዖም። እንተ ተሃዊኽካ ይነቅዑ።', 'በእጅ፣ በወንዝ ጭቃ። ቀስ ብለው ይደርቃሉ፣ ከዚያ እሳት ያጠነክራቸዋል። ከቸኮልክ ይሰነጠቃሉ።'] },
      { ask: ['Which pot is for coffee?', 'እቲ ንቡን ዝኸውን ኣየናይ እዩ?', 'ለቡና የሚሆነው የትኛው ነው?'], answer: ['The jebena, with the long neck. You can see one at work in the coffee house.', 'እታ ነዊሕ ክሳድ ዘለዋ ጀበና። ኣብ ገዛ ቡን ክትሰርሕ ከላ ክትርእያ ትኽእል።', 'ረጅም አንገት ያላት ጀበና። በቡና ቤት ስትሠራ ልታያት ትችላለህ።'], mark: 'coffee' },
    ],
  },
  kidane: {
    name: ['Kidane', 'ኪዳነ', 'ኪዳነ'], role: ['Carpenter', 'ጸራቢ', 'አናጺ'],
    first: ['Watch the wood shavings. So you found my workshop. What is broken?', 'ነቲ ቅራፍ ዕንጨይቲ ተጠንቀቖ። ቤት ስራሐይ ረኺብካዮ። እንታይ ተሰቢሩ?', 'የእንጨት ፍቅፋቂውን ተጠንቀቅ። የሥራ ቤቴን አገኘኸው። ምን ተሰበረ?'],
    again: ['Nothing broken today? Good.', 'ሎሚ ዝተሰብረ የለን ዶ? ጽቡቕ።', 'ዛሬ የተሰበረ የለም? ጥሩ።'],
    topics: [
      { ask: ['Do you play Dama?', 'ዳማ ትጻወት ዶ?', 'ዳማ ትጫወታለህ?'], answer: ['Every evening, in the coffee house. The loser washes the cups. I have not washed a cup in a long time.', 'ምሸት ምሸት፣ ኣብ ገዛ ቡን። ዝተሳዕረ ፍንጃላት ይሓጽብ። ካብ ዝሓጽብ ነዊሕ ግዜ ኮይኑኒ።', 'ሁልጊዜ ማታ፣ በቡና ቤት። የተሸነፈ ሲኒ ያጥባል። ሲኒ ካጠብኩ ረጅም ጊዜ ሆኖኛል።'], mark: 'play-dama' },
      { ask: ['What are you working on?', 'እንታይ ትሰርሕ ኣለኻ?', 'ምን እየሠራህ ነው?'], answer: ['A mahresha, a plough, for Haile. The wood must bend but never break. Good olive wood, that is the answer.', 'ንሃይለ ማሕረሻ። እቲ ዕንጨይቲ ክዕጸፍ ግን ክስበር የብሉን። ጽቡቕ ኣውሊዕ እዩ መልሱ።', 'ለኃይሌ ማረሻ። እንጨቱ መታጠፍ አለበት ግን መሰበር የለበትም። ጥሩ የወይራ እንጨት ነው መልሱ።'] },
      { ask: ['How is a hidmo built?', 'ህድሞ ብኸመይ ይስራሕ?', 'ህድሞ እንዴት ይሠራል?'], answer: ['Thick stone walls, strong posts, then beams and a roof of packed earth. Cool in the heat and warm at night. The elder’s home, east of the tree, is a fine one.', 'ረጒድ መንደቕ እምኒ፣ ብርቱዕ ዓንዲ፣ ካብኡ ሰራውርን ናይ ሓመድ ናሕስን። ብመዓልቲ ዝሑል፣ ብለይቲ ምዉቕ። እቲ ንምብራቕ ናይቲ ገረብ ዘሎ ገዛ ሽማግለ ጽቡቕ እዩ።', 'ወፍራም የድንጋይ ግድግዳ፣ ጠንካራ ምሰሶ፣ ከዚያ ወራጆችና የአፈር ጣሪያ። በቀን ቀዝቃዛ፣ በሌሊት ሞቃት። ከዛፉ ምሥራቅ ያለው የሽማግሌው ቤት ጥሩ ነው።'], mark: 'home' },
    ],
  },
  selam: {
    name: ['Selam', 'ሰላም', 'ሰላም'], role: ['Weaver', 'ኣላሚት', 'ሸማኔ'],
    first: ['Hello! I was going to fetch water, but talking is easier.', 'ሰላም! ማይ ክወርድ እየ ነይረ፣ ምዝራብ ግን ይቐልል።', 'ሰላም! ውሃ ልቀዳ ነበር፣ ማውራት ግን ይቀላል።'],
    again: ['Hello again! Tell me something new.', 'ደጊምካ ሰላም! ሓድሽ ነገር ንገረኒ።', 'እንደገና ሰላም! አዲስ ነገር ንገረኝ።'],
    topics: [
      { ask: ['Do you know Handay?', 'ሓንዳይ ትፈልጢ ዶ?', 'ሓንዳይ ታውቂያለሽ?'], answer: ['Do I know Handay! My pebbles are on the mat beside the tree. Quick hands win, but calm hands win more.', 'ሓንዳይ ይፈልጥ ዶ! ኣእማነይ ኣብቲ ምንጻፍ ኣብ ጎኒ እቲ ገረብ ኣለዋ። ቅልጡፍ ኢድ ይዕወት፣ ህዱእ ኢድ ግን ዝያዳ ይዕወት።', 'ሓንዳይ አውቃለሁ ወይ! ጠጠሮቼ በዛፉ አጠገብ ባለው ምንጣፍ ላይ ናቸው። ፈጣን እጅ ያሸንፋል፣ የተረጋጋ እጅ ግን የበለጠ።'], mark: 'play-handay' },
      { ask: ['Where do people rest at midday?', 'ሰባት ቀትሪ ኣበይ የዕርፉ?', 'ሰዎች እኩለ ቀን የት ያርፋሉ?'], answer: ['Under the Daero. If you want to know anything, sit on a bench there and wait. The news will come to you.', 'ትሕቲ ዳዕሮ። ገለ ክትፈልጥ እንተ ደሊኻ ኣብኡ ኮፍ በል እሞ ተጸበ። ወረ ባዕሉ ክመጸካ እዩ።', 'ከዋርካው ሥር። ማወቅ የምትፈልገው ካለ እዚያ ተቀመጥና ጠብቅ። ወሬው ራሱ ይመጣልሃል።'], mark: 'daero' },
      { ask: ['Do you ever leave the village?', 'ካብ ዓዲ ትወጺ ዶ ትፈልጢ?', 'ከመንደሩ ወጥተሽ ታውቂያለሽ?'], answer: ['I have been to Asmara once. Wide streets, coffee machines that hiss. Beautiful! But I slept better here.', 'ሓንሳብ ኣስመራ ከይደ። ገፊሕ ጎደናታት፣ ዝጭንጭን ናይ ቡን ማሽን። ጽብቕቲ! ኣብዚ ግን ዝበለጸ ደቂሰ።', 'አንድ ጊዜ አስመራ ሄጃለሁ። ሰፊ መንገዶች፣ የሚያፏጭ የቡና ማሽን። ውብ ናት! እዚህ ግን የተሻለ ተኛሁ።'] },
    ],
  },
  yonas: {
    name: ['Yonas', 'ዮናስ', 'ዮናስ'], role: ['Fruit and vegetable seller', 'ሸያጢ ፍረታትን ኣሕምልትን', 'አትክልትና ፍራፍሬ ሻጭ'],
    first: ['Hey! Can you run? Hold the sprint for a moment on the south road. The wind there is the best.', 'ሰላም! ክትጎዪ ትኽእል ዶ? ኣብቲ ደቡባዊ መንገዲ ቅልጥፍ በል። ንፋሱ ዝበለጸ እዩ።', 'ሰላም! መሮጥ ትችላለህ? በደቡቡ መንገድ ላይ ፍጠን። ነፋሱ በጣም ጥሩ ነው።'],
    again: ['Did you beat your best time?', 'ካብ ናይ ቅድም ቀልጢፍካ ዶ?', 'ከበፊቱ ፈጠንክ?'],
    topics: [
      { ask: ['Do you play football?', 'ኩዕሶ እግሪ ትጻወት ዶ?', 'እግር ኳስ ትጫወታለህ?'], answer: ['Is water wet? Come to the field, west of the village. Three against three, first to three goals. Bring your legs.', 'ማይ ይጥልቂ ዶ? ናብ ሜዳ ምጻእ፣ ንምዕራብ ናይ ዓዲ። ሰለስተ ንሰለስተ፣ ቅድም ሰለስተ ሸቶ። እግርኻ ኣምጽእ።', 'ውሃ ያረጥባል ወይ? ወደ ሜዳው ና፣ ከመንደሩ ምዕራብ። ሦስት ለሦስት፣ መጀመሪያ ሦስት ጎል። እግርህን ይዘህ ና።'], mark: 'play-football' },
      { ask: ['What are you selling?', 'እንታይ ትሸይጥ ኣለኻ?', 'ምን ትሸጣለህ?'], answer: ['Tomatoes, onions and beles, the cactus fruit. Never pick beles with bare hands. I learned that the hard way.', 'ኮሚደረ፣ ሽጉርትን በለስን። በለስ ብጥራሕ ኢድካ ኣይትቕንጥብ። ብመከራ እየ ተማሂረዮ።', 'ቲማቲም፣ ሽንኩርትና በለስ። በለስን በባዶ እጅህ አትልቀም። በመከራ ነው የተማርኩት።'] },
      { ask: ['Where do the vegetables come from?', 'እዚ ኣሕምልቲ ካበይ ይመጽእ?', 'አትክልቱ ከየት ይመጣል?'], answer: ['From the gardens past the barley fields. Talk to Haile and Abrehet. They know this soil better than anyone.', 'ካብቲ ሓሊፉ ግራት ስገም ዘሎ ጀራዲን። ንሃይለን ንኣብረሀትን ኣዘራርቦም። ነዚ ሓመድ ካብ ኩሉ ንላዕሊ ይፈልጥዎ።', 'ከገብስ እርሻው አልፎ ካሉ ጓሮዎች። ኃይሌንና አብረኸትን አነጋግራቸው። ይህን አፈር ከሁሉም በላይ ያውቁታል።'], mark: 'fields' },
    ],
  },
  osman: {
    name: ['Osman', 'ዑስማን', 'ዑስማን'], role: ['Animal keeper', 'ሓላዊ እንስሳ', 'የእንስሳት ጠባቂ'],
    first: ['Welcome to the yard. Walk up slowly, and from the side. An animal remembers how you arrived.', 'እንቋዕ ናብ ደምበ ብደሓን መጻእካ። ቀስ ኢልካ፣ ካብ ጎኒ ቅረብ። እንስሳ ከመይ ከም ዝመጻእካ ይዝክር።', 'እንኳን ወደ በረቱ በደህና መጣህ። ቀስ ብለህ፣ ከጎን ቅረብ። እንስሳ እንዴት እንደመጣህ ያስታውሳል።'],
    again: ['They heard your steps before I did.', 'ስጉምትኻ ቅድመይ ሰሚዖሞ።', 'እርምጃህን ከእኔ በፊት ሰሙት።'],
    topics: [
      { ask: ['How do I ride?', 'ብኸመይ እጋልብ?', 'እንዴት እጋልባለሁ?'], answer: ['Start with a donkey. She is patient, and she forgives. Ride her two hundred steps and more, then come and try a horse. A horse needs room to turn and time to stop.', 'ብኣድጊ ጀምር። ዓቃሊት እያ፣ ይቕረ እውን ትብል። ክልተ ሚእቲ ስጉምትን ልዕሊኡን ጋልባ፣ ሽዑ ፈረስ ፈትን። ፈረስ ንክዝወር ቦታ፣ ንክጠጥው ግዜ የድልዮ።', 'በአህያ ጀምር። ትዕግሥተኛ ናት፣ ይቅር ትላለች። ሁለት መቶ እርምጃና ከዚያ በላይ ጋልባት፣ ከዚያ ፈረስ ሞክር። ፈረስ ለመዞር ቦታ፣ ለመቆም ጊዜ ያስፈልገዋል።'] },
      { ask: ['What do they need?', 'እንታይ የድልዮም?', 'ምን ያስፈልጋቸዋል?'], answer: ['Hay from the stack, water from the trough, and a brush. Forget them and they grow weak. Care for them and they will cross mountains for you.', 'ሓሰር ካብ ኩምራ፣ ማይ ካብ ገበላ፣ ብራሽ ድማ። እንተ ረሲዕካዮም ይደኽሙ። እንተ ተኸናኺንካዮም ጎቦታት ይሰግሩልካ።', 'ከክምሩ ድርቆሽ፣ ከገንዳው ውሃ፣ ብሩሽም። ከረሳሃቸው ይደክማሉ። ከተንከባከብካቸው ተራራ ይሻገሩልሃል።'] },
      { ask: ['Could I have an animal of my own?', 'ናይ ባዕለይ እንስሳ ክህልወኒ ይኽእል ዶ?', 'የራሴ እንስሳ ሊኖረኝ ይችላል?'], answer: ['Bula has no owner now. Feed her, brush her, ride her. When she trusts you, ask me again. The horses belong to traders, and they will want a fair price.', 'ቡላ ሕጂ ዋና የብላን። መግባ፣ ኣጽርያ፣ ጋልባ። ምስ ኣመነትካ ደጊምካ ሕተተኒ። ኣፍራስ ናይ ነጋዶ እዮም፣ ቅኑዕ ዋጋ ክደልዩ እዮም።', 'ቡላ አሁን ባለቤት የላትም። አብላት፣ አጽዳት፣ ጋልባት። ስታምንህ እንደገና ጠይቀኝ። ፈረሶቹ የነጋዴዎች ናቸው፣ ተገቢ ዋጋ ይፈልጋሉ።'] },
      { ask: ['Bula trusts me now. May she stay with me?', 'ቡላ ሕጂ ትኣምነኒ እያ። ምሳይ ክትጸንሕ ትኽእል ዶ?', 'ቡላ አሁን ታምነኛለች። ከእኔ ጋር መቆየት ትችላለች?'], answer: ['I have watched you two. She made up her mind days ago. She is yours. Be good to her.', 'ንኽልቴኹም ክርእየኩም ጸኒሐ። ንሳ ካብ ቀደም ወሲናቶ። ናትካ እያ። ተኸናኸና።', 'ሁለታችሁንም ሳያችሁ ነበር። እሷ ከቀድሞ ወስናለች። ያንተ ናት። ተንከባከባት።'], gift: 'bula' },
    ],
  },
  luam: {
    name: ['Luam', 'ሉዋም', 'ሉዋም'], role: ['Teacher', 'መምህር', 'መምህርት'],
    first: ['Welcome to Adi Felema. Felema means a beginning. A good name for a first village, I think.', 'እንቋዕ ናብ ዓዲ ፈለማ ብደሓን መጻእካ። ፈለማ ማለት መጀመርታ እዩ። ንፈላሚት ዓዲ ጽቡቕ ስም ይመስለኒ።', 'እንኳን ወደ አዲ ፈለማ በደህና መጣህ። ፈለማ ማለት መጀመሪያ ነው። ለመጀመሪያ መንደር ጥሩ ስም ይመስለኛል።'],
    again: ['Learned anything new today?', 'ሎሚ ሓድሽ ነገር ተማሂርካ ዶ?', 'ዛሬ አዲስ ነገር ተማርክ?'],
    topics: [
      { ask: ['What can I learn here?', 'ኣብዚ እንታይ ክመሃር ይኽእል?', 'እዚህ ምን መማር እችላለሁ?'], answer: ['Look closely at the things people use every day. Each one has a name and a story. Start in the village store. There are drums there.', 'ሰባት መዓልታዊ ዝጥቀምሉ ኣቕሑ ኣጸቢቕካ ርአ። ነፍሲ ወከፉ ስምን ታሪኽን ኣለዎ። ካብ መኽዘን ዓዲ ጀምር። ኣብኡ ከበሮታት ኣሎ።', 'ሰዎች በየቀኑ የሚጠቀሙባቸውን ዕቃዎች በደንብ ተመልከት። እያንዳንዱ ስምና ታሪክ አለው። ከመንደሩ መጋዘን ጀምር። እዚያ ከበሮዎች አሉ።'], mark: 'store' },
      { ask: ['What languages do people speak?', 'ሰባት እንታይ ቋንቋታት ይዛረቡ?', 'ሰዎች ምን ቋንቋዎች ይናገራሉ?'], answer: ['Tigrinya here in the highlands. In Eritrea there are nine languages, among them Tigre, Saho, Bilen and Afar. I would like to learn them all.', 'ኣብዚ ከበሳ ትግርኛ። ኣብ ኤርትራ ትሽዓተ ቋንቋታት ኣለዋ፣ ካብአን ትግረ፣ ሳሆ፣ ብሊንን ዓፋርን። ኩለን ክመሃረን ምደለኹ።', 'እዚህ ደጋ ትግርኛ። በኤርትራ ዘጠኝ ቋንቋዎች አሉ፣ ከእነሱም ትግረ፣ ሳሆ፣ ብሊንና አፋር። ሁሉንም ብማር ደስ ይለኛል።'] },
    ],
  },
  ...CITY_TALK,
} as const satisfies Record<string, Talk>;
export type PersonId = keyof typeof TALK;

export const THING_TEXT: Record<Thing, { name: Line; text: Line }> = {
  ...CITY_THING_TEXT,
  daero: { name: ['Daero', 'ዳዕሮ', 'ዋርካ'], text: ['A great sycamore fig. In many highland villages, people gather in its shade to talk, rest and settle matters together.', 'ዓቢ ገረብ ዳዕሮ። ኣብ ብዙሓት ናይ ከበሳ ዓድታት፣ ሰባት ኣብ ጽላሉ ተኣኪቦም ይዘራረቡ፣ የዕርፉ፣ ጉዳያት ድማ ብሓባር ይፈትሑ።', 'ትልቅ የዋርካ ዛፍ። በብዙ የደጋ መንደሮች ሰዎች በጥላው ሥር ተሰብስበው ያወራሉ፣ ያርፋሉ፣ ጉዳዮችንም በጋራ ይፈታሉ።'] },
  awdi: { name: ['Awdi, the threshing floor', 'ዓውዲ', 'አውድማ'], text: ['A round, hard-packed floor. Animals walk over the harvest to loosen the grain, and then the wind carries off the straw.', 'ክቢ፣ ዝተረግጸ ባይታ። እንስሳታት ኣብ ልዕሊ ምህርቲ እናረገጹ እኽሊ ይፈልዩ፣ ሽዑ ንፋስ ነቲ ሓሰር ይወስዶ።', 'ክብ፣ የተረገጠ ወለል። እንስሳት ምርቱን እየረገጡ እህሉን ይለያሉ፣ ከዚያ ነፋስ ገለባውን ይወስዳል።'] },
  jebena: { name: ['Jebena', 'ጀበና', 'ጀበና'], text: ['A clay coffee pot with a round base and a long neck. Coffee is boiled in it and poured into small cups called finjal.', 'ካብ ጭቃ ዝተሰርሐ ናይ ቡን ጀበና፣ ክቢ ታሕተዋይ ክፋልን ነዊሕ ክሳድን ኣለዎ። ቡን ፈሊሑ ናብ ንኣሽቱ ፍንጃላት ይቕዳሕ።', 'ከሸክላ የተሠራ የቡና ጀበና፣ ክብ ታችና ረጅም አንገት አለው። ቡናው ፈልቶ ወደ ትናንሽ ሲኒዎች ይቀዳል።'] },
  mesob: { name: ['Mesob', 'መሶብ', 'መሶብ'], text: ['A woven basket table with a lid. Injera is served on it, and everyone eats together from one plate.', 'ዝተኣልመ ናይ መግቢ መሶብ ምስ መኽደኒኡ። እንጀራ ኣብኡ ይቐርብ፣ ኩሉ ድማ ብሓባር ካብ ሓደ ሸሓኒ ይበልዕ።', 'የተሰፋ የምግብ መሶብ ከነክዳኑ። እንጀራ በላዩ ይቀርባል፣ ሁሉም በአንድ ላይ ከአንድ ሳህን ይበላል።'] },
  gotera: { name: ['Gotera, the grain store', 'ጎተራ', 'ጎተራ'], text: ['A tall container made of clay. It keeps grain dry and safe from insects until the next harvest.', 'ካብ ጭቃ ዝተሰርሐ ነዊሕ መኽዘን። እኽሊ ክሳብ ዝመጽእ ቀውዒ ንቑጽን ውሑስን ይዕቅብ።', 'ከጭቃ የተሠራ ረጅም ማስቀመጫ። እህሉን እስከሚቀጥለው መኸር ደረቅና ደህና አድርጎ ያቆያል።'] },
  mthan: { name: ['Mthan, the grinding stone', 'መጥሓን', 'ወፍጮ'], text: ['A sloping stone for making flour. The grain is crushed by pushing a smaller stone back and forth by hand.', 'ሓርጭ ንምስራሕ ዝጠቅም ዝተዳነነ እምኒ። ንእሽቶ እምኒ ብኢድ እናመላለስካ እኽሊ ይጥሓን።', 'ዱቄት ለመሥራት የሚያገለግል ያዘነበለ ድንጋይ። ትንሽ ድንጋይ በእጅ እያመላለሱ እህሉ ይፈጫል።'] },
  krar: { name: ['Krar', 'ክራር', 'ክራር'], text: ['A lyre with five or six strings. It is played at weddings and holidays, and often accompanies a singer.', 'ሓሙሽተ ወይ ሽዱሽተ ኣውታር ዘለዎ መሳርሒ ሙዚቃ። ኣብ መርዓን በዓላትን ይውቃዕ፣ መብዛሕትኡ ግዜ ንደራፋይ የሰንዮ።', 'አምስት ወይም ስድስት ክሮች ያሉት የሙዚቃ መሣሪያ። በሠርግና በበዓላት ይመታል፣ ብዙ ጊዜ ዘፋኝን ያጅባል።'] },
  kebero: { name: ['Kebero', 'ከበሮ', 'ከበሮ'], text: ['A drum with skin stretched over both ends. It leads the dancing, where people move in a circle with their shoulders to the beat.', 'ኣብ ክልቲኡ ጫፋቱ ቆርበት ዝተወጠሮ ከበሮ። ንሳዕሳዒት ይመርሕ፣ ሰባት ድማ ብዙርያ ብእንግድዓኦም ይስዕስዑ።', 'በሁለቱም ጫፎች ቆዳ የተወጠረበት ከበሮ። ጭፈራውን ይመራል፣ ሰዎችም በክብ ሆነው በትከሻቸው ይጨፍራሉ።'] },
  mahresha: { name: ['Mahresha, the plough', 'ማሕረሻ', 'ማረሻ'], text: ['A wooden plough with an iron point, pulled by two oxen. The farmer walks behind and steers it with one hand.', 'ጫፉ ሓጺን ዝኾነ ናይ ዕንጨይቲ ማሕረሻ፣ ብኽልተ ኣብዑር ይስሓብ። ሓረስታይ ብድሕሪኡ እናኸደ ብሓደ ኢዱ ይመርሖ።', 'ጫፉ ብረት የሆነ የእንጨት ማረሻ፣ በሁለት በሬዎች ይጎተታል። ገበሬው ከኋላ እየሄደ በአንድ እጁ ይመራዋል።'] },
};
/** Open houses, so that directions can point to them. */
export const HOUSE_NAMES: Record<'coffee' | 'store' | 'home' | 'workshop', Line> = {
  coffee: ['Coffee house', 'ገዛ ቡን', 'የቡና ቤት'], store: ['Village store', 'መኽዘን ዓዲ', 'የመንደር መጋዘን'], home: ['The elder’s home', 'ገዛ ሽማግለ', 'የሽማግሌው ቤት'], workshop: ['Workshop', 'ቤት ስራሕ', 'የሥራ ቤት'],
};
