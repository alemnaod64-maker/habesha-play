# Stage 10: Expanded Eritrean world

## What works
- **Nine real towns and two invented villages** you can reach by bus: Keren, Massawa, Mendefera, Dekemhare, Adi Keyh, Tesseney, Barentu, Assab, Akordat, Geza Awlie, Hilat Dom. See `docs/towns.md` for what is real and what is ours.
- **Modular loading**: a town is built from a small description (`src/towns/defs.ts`) by one kit (`src/towns/kit.ts`) only when you arrive. At most three are kept. Adding a town means adding one entry and one server row; the engine does not change.
- **Bus network**: the list shows every place with its fare. Fares come from the server and grow with the distance.
- **Trade**: each town has a trader. Buy the town's ware at home, carry it (limit grows with trade rank), sell it far away for more. The server sets prices; supply falls as you sell and comes back with time. Selling in the town it came from pays nothing.
- **Signs**: 18 signs. Reading one for the first time pays 6 coins and 12 XP, once. All of them: a bonus.
- **Travel page** in the menu: a map of dots at real positions, cargo, album, trade per town. In Asmara you sell your cargo from this page.
- Farming, jobs, shops and homes work only in the village and Asmara; the server refuses them elsewhere.

## How it is protected
All coins and XP are paid by the server. Selling takes a lock so two requests cannot sell the same goods. Every payment is in the ledger.

## Tests
- `tsc`: no errors.
- Automated: see the final numbers in the reply (server tests run against a real Postgres).
- Browser (`scripts/playtest-travel.mjs`): bus list, fare paid, trader, buy, sign, travel page, second town, sell, refusal of farming. 17/17.

## Not there yet
Entering buildings in towns; more wares per town; nobody else can be met in a town (online play is Stage 11); phone speed was not measured; Tigrinya and Amharic are drafts.

## Database changes
One migration, `stage_10_world` (`server/migrations/007_world.sql`): tables `towns`, `wares`, `ware_supply`, `town_trade`, `sights`, `album`; new items of kind `ware`; functions `km`, `fare`, `cargo`, `ware_unit` and others. `act` and `state` were wrapped again, the old ones are kept under new names. Nothing was removed.

## Files
New: `src/towns/*`, `src/render/town.ts`, `src/i18n/towns.ts`, `src/ui/Towns.tsx`, `server/migrations/007_world.sql`, `tests/towns.test.ts`, `scripts/playtest-travel.mjs`, `docs/towns.md`.
Changed: game, terrain, chunks, ground, 3D and 2D views, registry, menu, panels, HUD map, economy client, words.
