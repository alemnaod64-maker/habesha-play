# Stage 11: Advanced features, first part

Stage 11 of the specification has eight parts. This part builds four of them in a small but real form. The rest is listed under "Not there yet".

## What works
- **Bicycle (more vehicles)**: rented at the bus stop in Asmara and in the towns, 8 coins for 20 minutes, about twice as fast as running. The server records the rental and the time; the game reads it. No fuel and no upkeep, because it is rented. The rider and bicycle are drawn in 3D.
- **Friends and player profiles (social, multiplayer foundation)**: every player has an eight-letter friend code. You give it to someone you know; they ask you with it; you accept. Nobody can search for or list players. A friend shows only name, level, experience and Gebeta wins. Fifty friends and twenty open questions at most.
- **Days of the year (events)**: Independence Day (24 May), Martyrs' Day (20 June), New Year (about 11 September) and Meskel (about 27 September). They are real dates in Asmara time. On the day the page offers a small gift, 15 coins and 20 XP, once a year. The game invents no customs and says so.
- **Trade orders (expanded missions)**: four a day, the same for everybody: bring some goods to a town and be paid 20 to 50 % over their worth. They use the wares of Stage 10, give trade experience, and each can be done once a day.
- New menu pages **Friends** and **Today**. Orders also show at every trader.

## How it is protected
The server sets every price, date, reward and time; the game only asks. An order takes the goods away before it pays. A gift is stored per player, event and year. A friend is never shown to anyone without being asked and accepted.

## Tests
- Server rules against a real Postgres: 61 tests.
- Browser (`scripts/playtest-social.mjs`): friend code, request, accept, refusals, gift on the day and no gift on other days, four orders, handing over, bicycle rent, faster than running, speed normal when time is up. 18/18.
- Words in three languages: tests.

## Not there yet
- **Additional jobs**: no new career. Trade orders are the only new work.
- **Advanced sports**: no new sports. Friends can see each other's Gebeta wins, which the server counts from checked matches.
- **Advanced animal systems**: nothing new.
- **Vehicles**: only the bicycle. No motorcycle, no car, no own vehicle, no upkeep.
- **Multiplayer**: friends are a list, not a meeting. You cannot see where a friend is, visit, chat or play together. Chat is left out on purpose until there is a way to deal with abuse.
- Tigrinya and Amharic of the new texts are drafts; the event names should be checked by a native speaker.

## Database changes
One migration, `stage_11_social` (`server/migrations/008_social.sql`): a friend code on players; tables `friends`, `friend_asks`, `events`, `event_claims`, `order_done`, `rentals`; functions `event_start`, `orders_of`; `act` and `state` wrapped again. Nothing removed.

## Files
New: `src/render/bike.ts`, `src/ui/Social.tsx`, `src/i18n/social.ts`, `server/migrations/008_social.sql`, `tests/social.test.ts`, `scripts/playtest-social.mjs`.
Changed: player, game, 3D view, menu, bus and trader panels, economy client, words.
