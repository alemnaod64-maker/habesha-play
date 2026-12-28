# Stage 8: Moving to the city

## What works
- **Six steps** on the new page "Home": help the village (40 coins of crops or jobs), reach level 2, get a letter from the elder, do three pieces of good city work, rent a room, move in. The page always shows the next step and marks it on the map.
- **Letter from Aboy Tesfay**: an invented paper of the game, not a real document. It cannot be bought.
- **Pension Weyni** and the rooms across South Street. Place and person are invented.
- **Three rooms**, paid seven days ahead: small room 40, large room 90, furnished flat 180 coins. Each looks different inside. Days already paid count when changing rooms. When the time is over the door is locked; there are no debts and nothing is lost.
- **Living there**: the door opens for you, you can sleep until morning (rested, 5 to 20 XP once a day), and the game remembers where you were.
- **Residents** pay 2 instead of 5 coins for the bus, can work as office assistant (sorting the post of the city by streets and people), and get two missions, one of them a visit home with a gift.
- **The village stays**: fields, animals, trade, daily jobs and the village record go on. "Home" shows how the fields are doing. Aboy Tesfay takes you back whenever you like.
- 3D and 2D views, English, Tigrinya and Amharic.

## What is kept when moving
Name, coins, XP, goods, fields, daily jobs, city careers, ranking and village record. An automated test, a browser test and a trial on the live server compared them before and after. Only the rent and the bus fare are taken.

## Not there yet
- Buying property and furniture, businesses: Stage 9. Other cities: Stage 10.
- Six of the ten careers in the specification: market trader, construction worker, farm-product trader, mechanic, transport worker, business employee.
- Animals cannot come to the city. Visitors cannot come into your room. The large room has no separate bedroom.

## Database changes
One migration, `stage_8_home`: columns `players.home`, `letter_at`, `rested` and `quests.resident`; tables `rooms`, `homes`, `moves`; one item; two missions. Three checks were replaced by wider ones (careers and kinds of items). The functions `act` and `state` were wrapped, the old ones are kept as `act_work` and `state_work`. Existing players, coins and history were not changed.

## Files
New: `src/city/home.ts`, `src/i18n/home.ts`, `src/render/home.ts`, `src/ui/Home.tsx`, `server/migrations/005_home.sql`, `tests/home.test.ts`, `scripts/playtest-home.mjs`.
Changed: game, city plan, people, talk, work, city drawing, 2D view, camera, menu, panels, words, places.

## Test results
- TypeScript: 0 errors. Production build successful.
- Automated tests: 164 of 164, of which 36 test the server on a real Postgres 16.
- Browser, phone size: stages 1 to 4 57 of 57, village economy 36 of 36, connection inside Claude with a stand-in 5 of 5, Asmara 35 of 35, work 51 of 51, home 41 of 41. After the last small change (saving at once) the automated, economy and home tests were repeated, the others were not.
- Live server: code and tables identical to the tested version (fingerprint). A trial move there and back was correct and was undone completely.
- Found and fixed by the tests: the copy of the save on the server could be two minutes old when changing phones, so finished games, sleeping and moving are now saved at once; the camera went through closed doors; one refusal had no words.
- Render load in the new rooms: HIGH about 64 draw calls and 970,000 triangles, LOW about 40 and 474,000.

## Not verified
No test on a real phone and no frame rate on real hardware. Tigrinya and Amharic texts are drafts and need native review. The server knows the town a player is in, but not the exact position.
