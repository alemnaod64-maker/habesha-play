# Habesha Play 2.0, Stage 12 (part a: security, email, driving, Android test app)

A new, separate foundation for the game. It does not contain or change any file of the old project.

```
npm install
npm run dev        # play while developing
npm test           # movement, collision, streaming, saving, key and language tests
npm run build      # type check and production build in dist/
node scripts/playtest.mjs   # plays the build in a real browser (needs Playwright, see the path at the top of scripts/shots.mjs)
node scripts/playtest-economy.mjs   # farm, market, jobs and ranking against a local Postgres
node scripts/playtest-city.mjs   # the bus and Asmara
node scripts/playtest-work.mjs   # job centre, deliveries, shifts and city missions
node scripts/playtest-home.mjs   # moving to Asmara, living there and coming back
node scripts/playtest-business.mjs   # opening and running a shop, property
node scripts/playtest-travel.mjs     # bus to the towns, trade, signs, travel page
node scripts/playtest-social.mjs     # friends, days of the year, trade orders, bicycle
```

## Rules of this codebase

- `src/games` holds the rules and opponents of Gebeta, Dama, Handay and football. See docs/game-rules.md for sources.
- `src/animals` holds donkeys and horses: movement, condition, trust.
- `src/village` holds villagers, dialogue, daily plans, furniture, stalls and path finding, all as data.
- `src/city` holds Asmara: streets, houses, people and traffic. It lies at x = 3072 in the same world. See docs/asmara.md for what is real.
- `src/city/work.ts` holds doors, careers and missions. Places, steps and prices must equal the server; `tests/work.test.ts` compares them.
- `src/city/home.ts` holds the player's room, the steps to the city and the office post. Conditions must equal `server/migrations/005_home.sql`; `tests/home.test.ts` compares them.
- `src/city/shop.ts` holds the player's shop: furniture, customers, fees. Fees and goods must equal `server/migrations/006_business.sql`; `tests/shop.test.ts` compares them.
- `src/world`, `src/village` and `src/player` contain no graphics code. Views read the simulation and never change it.
- New places go in `src/world/registry.ts` and are marked `real` or `fictional`.
- All words go in `src/i18n/text.ts` and `src/village/dialogue.ts`, in every language.
- Coins and XP are decided only by the server: `server/migrations`. `src/server` asks and shows. Never add an amount in the game itself.
- `npm test` starts a temporary Postgres if one is installed, and skips the server tests if not.
- Bone names (`Hips`, `LeftUpperArm`, ...) follow the old asset standard. A GLB character can replace `src/render/character.ts`.

Add `?quality=LOW`, `MEDIUM`, `HIGH` or `FALLBACK_2D` to the address to force a graphics mode.
