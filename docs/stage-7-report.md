# Stage 7: Work in the city

## What works
- **Job centre** on Nakfa Street with Semhar, the job adviser. Place and person are invented.
- **Three careers**, each with five ranks and a good name from 0 to 100. A higher rank pays 10 % more per rank; the good name changes pay by up to 10 %.
  - *Courier*, open to everybody: four offers every ten minutes, 20 deliveries a day, seven kinds of goods. Better goods open with rank. Each has distance, time limit, pay and bonus. Jumping shakes most goods, sprinting shakes clay pots, a sack of grain cannot be sprinted with.
  - *Waiter* after three good deliveries: ask the table, remember the dish, fetch it, serve it. Three shifts a day.
  - *Shop assistant* from level 3 or rank 2 as a waiter: pack the goods and give the right change. Three shifts a day.
- **Five city missions**: first day in the city, reading three real landmarks' signs, a film reel for Ato Amanuel, a race against the bus, cloth from the village. Each pays once.
- **Work page** in the menu: job, rank, offers, missions, last deliveries. The task and its time are shown while playing.
- The Ranking page shows the work all players did in Asmara. It is separate from the village GDP.

## How rewards are protected
The server chooses offers, orders, pay and time limits, and pays each piece of work once. It refuses a delivery that arrives faster than a person can run, wrong steps, second payments and repeated requests.
**Limit:** the server does not follow the player's position. It knows times, not footsteps. A changed copy of the game could wait and then report an arrival, or hide that a parcel was shaken. Daily limits keep the gain small. Position checks belong with online play in Stage 11.

## Not there yet
- Seven of the ten careers in the specification: market trader, construction worker, farm-product trader, mechanic, transport worker, office assistant, business employee. The job centre does not show them.
- Business missions, sports missions and special events. Vehicles for couriers.
- Moving to the city for good: Stage 8.

## Database changes
One migration, `stage_7_work`: column `players.career`; tables `jobs`, `city_places`, `deliveries`, `shifts`, `quests`, `quest_log`, `city_output`; the functions `act` and `state` were wrapped, the old ones are kept as `act_trade` and `state_trade`. Existing players, coins and history were not changed.

## Files
New: `src/city/work.ts`, `src/i18n/work.ts`, `src/ui/Work.tsx`, `server/migrations/004_work.sql`, `tests/work.test.ts`, `scripts/playtest-work.mjs`.
Changed: game, city plan, people and talk, city and farm drawing, 2D view, menu, panels, ranking, words, places.

## Test results
- TypeScript: 0 errors. Production build successful.
- Automated tests: 146 of 146, of which 27 test the server on a real Postgres 16. They also check that every door can be reached and that every possible delivery fits its time at an easy run.
- Browser, phone size: stages 1 to 4 57 of 57, village economy 36 of 36, connection inside Claude with a stand-in 5 of 5, Asmara 35 of 35, work 51 of 51. The tests move the clock and the player to save time; one automated test runs three deliveries on foot through the streets.
- Live server: code and tables identical to the tested version (fingerprint). A trial with three deliveries, one shift and the race paid correctly and was undone completely.
- Changed after looking at pictures: the waiter hint gave the dish away, a notice covered the task, the job centre looked like a grocery, the grain sack looked like an egg.
- Render load: HIGH up to 94 draw calls and 1,075,000 triangles in Rahwa's kitchen with guests; LOW 47 and 477,000 at a customer's door. Both a little heavier than Stage 6.

## Not verified
No test on a real phone and no frame rate on real hardware. Tigrinya and Amharic texts are drafts and need native review.
