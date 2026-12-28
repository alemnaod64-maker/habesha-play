/** Words for friends, events, today's orders and the bicycle. Tigrinya and Amharic are drafts that need a native speaker. */
import type { Line } from '../village/dialogue';

export const S = {
  yourCode: ['Your friend code', 'ናይ ዕርክነት ኮድካ', 'የጓደኝነት ኮድህ'], codeWhy: ['Give this code to somebody you know. Only people who have it can ask you. Nobody can look players up.', 'እዚ ኮድ ንዘፍልጦ ሰብ ሃብ። እቶም ዘለዎም ጥራይ ክሕተቱኻ ይኽእሉ። ተጻወትቲ ኣይድለዩን።', 'ይህንን ኮድ ለሚያውቁት ሰው ስጥ። ያላቸው ብቻ ሊጠይቁህ ይችላሉ። ተጫዋቾችን መፈለግ አይቻልም።'],
  add: ['Ask a friend', 'ሕተት', 'ጠይቅ'], codeOf: ['Code of your friend', 'ኮድ ናይ ዓርክኻ', 'የጓደኛህ ኮድ'], send: ['Send', 'ስደድ', 'ላክ'],
  incoming: ['Wants to be your friend', 'ዓርክኻ ክኸውን ይደሊ', 'ጓደኛህ መሆን ይፈልጋል'], yes: ['Accept', 'ተቐበል', 'ተቀበል'], no: ['Not now', 'ደሓር', 'አሁን አይደለም'],
  asked: ['Waiting for an answer', 'መልሲ ይጽበ', 'መልስ ይጠብቃል'], none: ['No friends yet. Real people only; nobody here is pretend.', 'ገና ዓርኪ የለን። ሓቀኛ ሰባት ጥራይ፤ ሓሶት ተጻዋቲ የለን።', 'ገና ጓደኛ የለም። እውነተኛ ሰዎች ብቻ፤ የውሸት ተጫዋች የለም።'],
  list: ['Friends, by experience', 'ኣዕሩኽ፣ ብተመክሮ', 'ጓደኞች፣ በልምድ'], wins: ['Gebeta wins', 'ዓወታት ገበታ', 'የገበታ ድሎች'], level: ['Level', 'ደረጃ', 'ደረጃ'], drop: ['Remove', 'ኣወግድ', 'አስወግድ'], online: ['You cannot see where friends are or visit them yet. That needs real online play, which is not built.', 'ኣዕሩኽ ኣበይ ከም ዘለዉ ክትርእይ ወይ ክትበጽሖም ገና ኣይትኽእልን። እዚ ናይ ሓቂ ኦንላይን ጸወታ የድልይ፣ ገና ኣይተሰርሐን።', 'ጓደኞች የት እንዳሉ ማየት ወይም መጎብኘት ገና አይቻልም። እውነተኛ የመስመር ላይ ጨዋታ ይፈልጋል፤ ገና አልተሠራም።'],
  events: ['Days of the year', 'መዓልታት ዓመት', 'የዓመቱ ቀናት'], eventsNote: ['These are real dates. The game does not make up customs. Open the page on the day for a small gift, once a year.', 'እዚአተን ሓቀኛ ዕለታት እየን። እቲ ጸወታ ልምዲ ኣይፈጥርን። ኣብ እቲ መዓልቲ ንንእሽተይ ህያብ ሓንሳብ ኣብ ዓመት።', 'እነዚህ እውነተኛ ቀናት ናቸው። ጨዋታው ልማድ አይፈጥርም። በዚያ ቀን ገጹን ከፈት ለትንሽ ስጦታ፣ በዓመት አንድ ጊዜ።'], today: ['Today', 'ሎሚ', 'ዛሬ'], next: ['Next', 'ዝቕጽል', 'ቀጣዩ'], take: ['Take the gift', 'ህያብ ውሰድ', 'ስጦታውን ውሰድ'], taken: ['Taken this year', 'ኣብዚ ዓመት ተወሲዱ', 'በዚህ ዓመት ተወስዷል'],
  independence: ['Independence Day, 24 May', 'መዓልቲ ነጻነት፣ 24 ግንቦት', 'የነጻነት ቀን፣ ግንቦት 24'], martyrs: ["Martyrs' Day, 20 June", 'መዓልቲ ሰማእታት፣ 20 ሰነ', 'የሰማዕታት ቀን፣ ሰኔ 20'], enkutatash: ['New Year, about 11 September', 'ሓዲሽ ዓመት፣ ኣስታት 11 መስከረም', 'አዲስ ዓመት፣ በግምት መስከረም 11'], meskel: ['Meskel, about 27 September', 'መስቀል፣ ኣስታት 27 መስከረም', 'መስቀል፣ በግምት መስከረም 27'],
  orders: ["Today's trade orders", 'ናይ ሎሚ ትእዛዛት ንግዲ', 'የዛሬ የንግድ ትእዛዞች'], ordersWhy: ['Four a day, the same for everybody. Bring the goods to the town and you are paid a little over their worth.', 'ኣርባዕተ ኣብ መዓልቲ፣ ንኹሉ ሓደ። ኣቕሑ ናብታ ከተማ ኣብጽሕ፣ ካብ ዋጋኡ ቁሩብ ዝበለጸ ይኽፈለካ።', 'በቀን አራት፣ ለሁሉም አንድ ዓይነት። ዕቃውን ወደ ከተማው አምጣ፣ ከዋጋው ትንሽ በላይ ይከፈልሃል።'], deliver: ['Hand over', 'ኣረክብ', 'አስረክብ'], done: ['Done', 'ተወዲኡ', 'ተጠናቋል'], inTown: ['In', 'ኣብ', 'በ'], bring: ['Bring', 'ኣምጽእ', 'አምጣ'],
  bike: ['Rent a bicycle', 'ብሽክለታ ተኻረ', 'ብስክሌት ተከራይ'], bikeWhy: ['20 minutes, about twice as fast as running.', '20 ደቒቕ፣ ካብ ጉያ ክልተ ዕጽፊ ዝፈጥን።', '20 ደቂቃ፣ ከሩጫ በእጥፍ ፈጣን።'], bikeLeft: ['Bicycle, minutes left', 'ብሽክለታ፣ ዝተረፈ ደቒቕ', 'ብስክሌት፣ የቀሩ ደቂቃዎች'],
} satisfies Record<string, Line>;
export const S_TROUBLE: Record<string, Line> = {
  noCode: ['No friend with this code.', 'ብዚ ኮድ ዓርኪ የለን።', 'በዚህ ኮድ ጓደኛ የለም።'], self: ['That is your own code.', 'እዚ ናትካ ኮድ እዩ።', 'ይህ የራስህ ኮድ ነው።'], tooMany: ['That is the most friends and open questions.', 'እዚ እቲ ዝለዓለ ቁጽሪ ኣዕሩኽን ሕቶታትን እዩ።', 'ይህ ከፍተኛው የጓደኞችና ጥያቄዎች ብዛት ነው።'],
  notToday: ['This day is not today.', 'እዚ መዓልቲ ሎሚ ኣይኮነን።', 'ይህ ቀን ዛሬ አይደለም።'], rented: ['You already have a bicycle.', 'ብሽክለታ ኣለካ።', 'ብስክሌት አለህ።'],
};
export const S_KIND: Record<string, Line> = { event: ['A gift on a day of the year', 'ህያብ ኣብ መዓልቲ ዓመት', 'በዓመቱ ቀን ስጦታ'], order: ['A trade order', 'ትእዛዝ ንግዲ', 'የንግድ ትእዛዝ'], bike: ['Bicycle', 'ብሽክለታ', 'ብስክሌት'] };
