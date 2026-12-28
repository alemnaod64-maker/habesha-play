/** Words for the games: [English, Tigrinya, Amharic]. Drafts for native review. */
import type { Line } from '../village/dialogue';
import type { GameId } from './record';

export const GAME_TEXT: Record<GameId, { name: Line; rival: Line; steps: readonly Line[]; source: Line }> = {
  gebeta: {
    name: ['Gebeta', 'ገበጣ', 'ገበጣ'], rival: ['Aboy Tesfay', 'ኣቦይ ተስፋይ', 'አቦይ ተስፋይ'],
    steps: [
      ['The six holes in front of you are yours. Tap one to lift its seeds. They are sown to the right, one in each hole.', 'እተን ኣብ ቅድሜኻ ዘለዋ ሽዱሽተ ጉድጓዳት ናትካ እየን። ሓንቲ ጠውቕ፣ ፍረ የልዕል። ንየማን በብሓደ ይዝራእ።', 'በፊትህ ያሉት ስድስት ጉድጓዶች ያንተ ናቸው። አንዱን ንካ፣ ፍሬው ይነሳል። ወደ ቀኝ አንድ በአንድ ይዘራል።'],
      ['If the last seed falls in a hole with seeds, all of them are lifted and you go on. In an empty hole, your turn ends.', 'እታ መወዳእታ ፍረ ኣብ ፍረ ዘለዎ ጉድጓድ እንተ ወዲቓ፣ ኩሉ የልዕል እሞ ትቕጽል። ኣብ ባዶ ጉድጓድ ተራኻ ይውዳእ።', 'የመጨረሻዋ ፍሬ ፍሬ ባለበት ጉድጓድ ከወደቀች ሁሉም ይነሳና ትቀጥላለህ። ባዶ ጉድጓድ ውስጥ ተራህ ያበቃል።'],
      ['When a hole reaches exactly four, those seeds are won by the owner of that row. If your last seed makes the four, they are yours.', 'ጉድጓድ ልክዕ ኣርባዕተ ምስ መልአ፣ እቲ ፍረ ናይ ዋና እቲ መስርዕ ይኸውን። መወዳእታ ፍረኻ ነተን ኣርባዕተ እንተ መሊኣተን ናትካ እየን።', 'ጉድጓድ በትክክል አራት ሲሞላ ፍሬው የዚያ ረድፍ ባለቤት ይሆናል። የመጨረሻ ፍሬህ አራቱን ከሞላች ያንተ ናቸው።'],
      ['When someone cannot move, the other takes the rest. The most seeds wins.', 'ሓደ ክጻወት እንተ ዘይክኢሉ፣ እቲ ካልእ ዝተረፈ ይወስድ። ብዙሕ ፍረ ዝሓዘ ይዕወት።', 'አንዱ መጫወት ካልቻለ ሌላው የቀረውን ይወስዳል። ብዙ ፍሬ ያለው ያሸንፋል።'],
    ],
    source: ['Rules recorded at Ghinda, Eritrea, by Richard Pankhurst, 1971. One round. Other villages play differently.', 'ሕግታት ብሪቻርድ ፓንክረስት 1971 ኣብ ጊንዳዕ፣ ኤርትራ ዝተመዝገበ። ሓደ ዙር። ካልኦት ዓድታት ብኻልእ ኣገባብ ይጻወታ።', 'ሕጎቹ በሪቻርድ ፓንክረስት 1971 በጊንዳዕ፣ ኤርትራ የተመዘገቡ። አንድ ዙር። ሌሎች መንደሮች በሌላ መንገድ ይጫወታሉ።'],
  },
  dama: {
    name: ['Dama', 'ዳማ', 'ዳማ'], rival: ['Kidane', 'ኪዳነ', 'ኪዳነ'],
    steps: [
      ['Yours are the light pieces. Tap one, then tap where it should go. Pieces move one square forward along the diagonal.', 'እቶም ብሩሃት ናትካ እዮም። ሓደ ጠውቕ፣ ካብኡ ዝኸዶ ቦታ ጠውቕ። ብኣግድሞሽ ሓንቲ ስጉምቲ ንቕድሚት ይኸዱ።', 'ብሩህ የሆኑት ያንተ ናቸው። አንዱን ንካ፣ ከዚያ የሚሄድበትን ቦታ ንካ። በሰያፍ አንድ እርምጃ ወደፊት ይሄዳሉ።'],
      ['Jump over a piece to take it, forwards or backwards. If you can take, you must, and you keep going while you can.', 'ንምውሳድ ንቕድሚት ወይ ንድሕሪት ብልዕሊኡ ዝለል። ክትወስድ እንተ ኽኢልካ ግድን እዩ፣ ክሳብ ዝከኣል ድማ ትቕጽል።', 'ለመውሰድ ወደፊት ወይም ወደኋላ በላዩ ዝለል። መውሰድ ከቻልክ ግዴታ ነው፣ እስከቻልክም ትቀጥላለህ።'],
      ['A piece that reaches the far side becomes a king. A king flies any distance along an open diagonal.', 'ናብ መወዳእታ ዝበጽሐ ንጉስ ይኸውን። ንጉስ ኣብ ክፉት ኣግድሞሽ ክሳብ ዝደለዮ ርሕቀት ይነፍር።', 'መጨረሻ የደረሰ ንጉሥ ይሆናል። ንጉሥ ክፍት በሆነ ሰያፍ የፈለገውን ያህል ይበራል።'],
      ['You win when the other side has no move left.', 'እቲ ካልእ ወገን ዝኸዶ ምስ ዝስእን ትዕወት።', 'ሌላው ወገን የሚሄድበት ሲያጣ ታሸንፋለህ።'],
    ],
    source: ['Flying-king style, called Tankegna by Ethiopian Dama players.', 'ብነፋሪ ንጉስ ዝጽወት፣ ተጻወትቲ ዳማ ኢትዮጵያ ጠንቀኛ ዝብልዎ።', 'በራሪ ንጉሥ ያለው፣ የኢትዮጵያ ዳማ ተጫዋቾች ጠንቀኛ የሚሉት።'],
  },
  handay: {
    name: ['Handay', 'ሓንዳይ', 'ሓንዳይ'], rival: ['Selam', 'ሰላም', 'ሰላም'],
    steps: [
      ['Throw one pebble up. While it is in the air, pick pebbles from the ground by touching or swiping over them.', 'ሓንቲ እምኒ ንላዕሊ ደርብ። ኣብ ኣየር ከላ ካብ ባይታ ኣእማን ብምትንካይ ወይ ብምስሓብ ኣልዕል።', 'አንድ ጠጠር ወደ ላይ ወርውር። በአየር ላይ ሳለ ከመሬት ጠጠሮችን በመንካት ወይም በመሳብ አንሳ።'],
      ['Catch the thrown pebble when the ring turns gold. Too late, and it falls.', 'እቲ ቀለበት ወርቂ ምስ ኮነ ነታ ዝተደርበየት እምኒ ቆልባ። እንተ ደንጒኻ ትወድቕ።', 'ቀለበቱ ወርቃማ ሲሆን የተወረወረችውን ጠጠር ያዝ። ከዘገየህ ትወድቃለች።'],
      ['First pick one at a time, then two, then more. Pick exactly the number shown.', 'ቅድም በብሓደ፣ ካብኡ ክልተ፣ ካብኡ ንላዕሊ ኣልዕል። ልክዕ እቲ ዝተጻሕፈ ቁጽሪ ኣልዕል።', 'መጀመሪያ አንድ በአንድ፣ ከዚያ ሁለት፣ ከዚያ ከዚያ በላይ። በትክክል የተጻፈውን ቁጥር አንሳ።'],
      ['A mistake gives the turn away. At the end, throw them all, catch them on the back of your hand, then in your palm.', 'ጌጋ ተራ የሕልፍ። ኣብ መወዳእታ ንኹለን ደርብየን፣ ኣብ ዝባን ኢድካ፣ ካብኡ ኣብ ከብዲ ኢድካ ቆልበን።', 'ስህተት ተራውን ያሳልፋል። በመጨረሻ ሁሉንም ወርውር፣ በእጅህ ጀርባ፣ ከዚያ በመዳፍህ ያዛቸው።'],
    ],
    source: ['Usually played with seven pebbles, and always an odd number. We chose the order of the stages.', 'መብዛሕትኡ ብሸውዓተ ኣእማን ይጽወት፣ ኩሉ ግዜ ዘይምዕሩይ ቁጽሪ። ናይ ደረጃታት ተርታ ንሕና መሪጽናዮ።', 'ብዙ ጊዜ በሰባት ጠጠር ይጫወቱታል፣ ሁልጊዜ ጎዶሎ ቁጥር። የደረጃዎቹን ቅደም ተከተል እኛ መርጠናል።'],
  },
  football: {
    name: ['Village football', 'ኩዕሶ እግሪ ዓዲ', 'የመንደር እግር ኳስ'], rival: ['Yonas’s team', 'ጋንታ ዮናስ', 'የዮናስ ቡድን'],
    steps: [
      ['Three against three. You wear your own clothes, your team is in blue, and you attack the goal with the gold mark.', 'ሰለስተ ንሰለስተ። ንስኻ ናይ ገዛእ ርእስኻ ክዳን፣ ጋንታኻ ሰማያዊ። ናብቲ ወርቃዊ ምልክት ዘለዎ ልዳት ኣጥቅዕ።', 'ሦስት ለሦስት። አንተ የራስህን ልብስ፣ ቡድንህ ሰማያዊ። ወርቃማ ምልክት ወዳለው ጎል አጥቃ።'],
      ['Run into the ball to take it with you. Shoot when you face the goal. Pass to your team-mate when someone blocks you.', 'ነታ ኩዕሶ ሒዝካያ ጉየ። ኣንጻር ልዳት ክትከውን ከለኻ ውቃዕ። ሰብ እንተ ዓጊቱካ ንብጻይካ ኣሕልፈሉ።', 'ኳሷን ይዘህ ሩጥ። ጎሉን ስትመለከት ምታ። ሰው ከከለከለህ ለጓደኛህ አቀብል።'],
      ['The first team to three goals wins, or the team in front when the time is over.', 'ቅድም ሰለስተ ሸቶ ዘእተወ ጋንታ ይዕወት፣ ወይ ግዜ ክውዳእ ከሎ ዝመርሕ።', 'መጀመሪያ ሦስት ጎል ያገባ ቡድን ያሸንፋል፣ ወይም ጊዜው ሲያበቃ የሚመራው።'],
    ],
    source: ['The ball is made of tightly tied cotton, as children in Eritrea make them.', 'እታ ኩዕሶ ካብ ብጽቡቕ ዝተኣስረ ጡጥ ዝተሰርሐት እያ፣ ቆልዑ ኤርትራ ከም ዝሰርሕዋ።', 'ኳሷ በጥብቅ ከታሰረ ጥጥ የተሠራች ናት፣ የኤርትራ ልጆች እንደሚሠሩት።'],
  },
};
export const W = {
  play: ['Play', 'ተጻወት', 'ተጫወት'], how: ['How to play', 'ከመይ ይጽወት', 'እንዴት ይጫወቱታል'], leave: ['Leave', 'ውጻእ', 'ውጣ'], again: ['Play again', 'ደጊምካ ተጻወት', 'እንደገና ተጫወት'], done: ['Done', 'ወዲአ', 'ጨርሻለሁ'], against: ['Against', 'ኣንጻር', 'ከ'],
  easy: ['Easy', 'ቀሊል', 'ቀላል'], medium: ['Medium', 'ማእከላይ', 'መካከለኛ'], hard: ['Hard', 'ከቢድ', 'ከባድ'], you: ['You', 'ንስኻ', 'አንተ'], yourTurn: ['Your turn', 'ተራኻ እዩ', 'ተራህ ነው'], theirTurn: ['is thinking', 'ይሓስብ ኣሎ', 'እያሰበ ነው'], hint: ['Hint', 'ምኽሪ', 'ፍንጭ'],
  win: ['You won!', 'ተዓዊትካ!', 'አሸነፍክ!'], loss: ['You lost', 'ተሳዒርካ', 'ተሸነፍክ'], draw: ['A draw', 'ማዕረ', 'እኩል'], mustTake: ['You must take a piece', 'ክትወስድ ግድን እዩ', 'መውሰድ ግዴታ ነው'],
  toss: ['Throw', 'ደርብ', 'ወርውር'], catch: ['Catch', 'ቆልብ', 'ያዝ'], pick: ['Pick', 'ኣልዕል', 'አንሳ'], stage: ['Stage', 'ደረጃ', 'ደረጃ'], pebbles: ['pebbles', 'ኣእማን', 'ጠጠሮች'], backHand: ['Catch on the back of your hand', 'ብዝባን ኢድካ ቆልብ', 'በእጅህ ጀርባ ያዝ'], palm: ['Now catch in your palm', 'ሕጂ ብከብዲ ኢድካ ቆልብ', 'አሁን በመዳፍህ ያዝ'],
  dropped: ['It fell', 'ወዲቓ', 'ወደቀች'], few: ['Not enough pebbles', 'እኹል ኣእማን ኣየልዓልካን', 'በቂ ጠጠር አላነሳህም'], many: ['Too many pebbles', 'ብዙሕ ኣእማን', 'ብዙ ጠጠር'], theyMissed: ['A mistake. Your turn', 'ጌጋ። ተራኻ እዩ', 'ስህተት። ተራህ ነው'],
  shoot: ['Shoot', 'ውቃዕ', 'ምታ'], pass: ['Pass', 'ኣሕልፍ', 'አቀብል'], goal: ['Goal!', 'ሸቶ!', 'ጎል!'], saved: ['Saved', 'ኣድሒኑ', 'አዳነ'], ready: ['Get ready', 'ተዳለው', 'ተዘጋጅ'],
  games: ['Games', 'ጸወታታት', 'ጨዋታዎች'], played: ['Played', 'ተጻዊትካ', 'የተጫወትከው'], won: ['Won', 'ተዓዊትካ', 'ያሸነፍከው'], best: ['Best run', 'ዝበለጸ ተኸታታሊ', 'ምርጥ ተከታታይ'], show: ['Show on map', 'ኣብ ካርታ ኣርኢ', 'በካርታ አሳይ'],
} as const satisfies Record<string, Line>;
export type Word = keyof typeof W;
