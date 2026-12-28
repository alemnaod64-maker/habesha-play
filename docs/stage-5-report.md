# Stage 5: farming and village economy

## What works
- **Game server** in the Supabase project `habesha-play` (Zurich, free plan). It is separate from `winbaga-connect`, which was not touched.
- **Account** with a private code (144-bit; only its SHA-256 fingerprint is stored). The code opens the account on another phone. The player can delete the account in the game.
- **Farm**: six fields. Take, plough, sow, water, harvest. Barley 6 min, sorghum 8, teff 10, coffee 25. Two fields are free, then 80, 160, 280 and 440 coins.
- **Seasons** change every real day (UTC): kremti, qewi, hagay, tsdya. They change prices and how much water crops need.
- **Market**: sell crops; buy seed, food, tools, animal fodder and two shawl borders. Prices change by day and season and fall as more is sold (half of that fades every 3 hours).
- **Four jobs a day**: a delivery, a sack carried by donkey, a lost basket, a harvest target.
- **Gebeta** pays the first three wins each day: 8, 15 or 25 coins by level.
- **Village output (GDP)** and **ranking** of the top 100 players.
- 3D and 2D views of all of this, in English, Tigrinya and Amharic.

## How village output is counted
Coins paid for crops sold + pay for delivered goods − the price of seed sown. Coins in a purse, the 100 welcome coins, game prizes, basket and harvest rewards and shopping are not counted. This replaces the old formula, which counted wallets.

## Rules that protect the economy
- The game sends only what the player wants to do. Every amount is decided in `server/migrations/002_rules.sql`.
- All tables are closed. One function, `public.hp`, is the only way in. Supabase's advisor points out that anyone can call it (2 warnings); that is intended, because it checks the account code itself.
- Each change happens fully or not at all. Requests carry a unique key, so a repeated one is not paid twice. The ledger can only be added to.
- Limits: 120 requests a minute per player, 6 new accounts an hour per connection.

## Known weaknesses
- The server checks times and stock, not where the player stands. A modified game could sell from anywhere, but not faster or for more.
- Gebeta moves are replayed for legality and result, but the server does not check that the opponent's moves were the computer's own choice. A cheat could earn at most three wins a day.
- Dama, Handay and football do not pay: their results cannot be checked by the server yet.
- Whoever has the account code has the account. There is no login by phone, email or Google yet.
- Anyone can open several accounts.
- The free plan pauses a project after about a week without use, and has no downloadable backups.

## Database changes
New project, two migrations: `stage_5_tables`, `stage_5_rules`. 13 tables in the private schema `play`. The old `habesha-play.db` was not available, so no old players, coins or GDP were moved. Test profile to check at migration: Abaga Sembel, 425 coins, level 8, 705 XP. The level rule used here (one level per 100 XP) matches that profile.

## How the game reaches the server
- Website and Android: HTTPS to `/rest/v1/rpc/hp` with the public key. The live address could not be reached from the build computer, so this route was tested in a browser against a local copy of the server only.
- Private page in Claude: outside requests are blocked there, so the page uses the owner's own Supabase connection (`execute_sql`). It always sends one fixed command that calls `public.hp`, with the player's words as hexadecimal digits. This is for the owner's testing only. Remove it before release.

## Not verified
No test on a real phone. No frame rate on real hardware. The connection inside Claude has not been used by the page yet, only the same command by hand.

## Invented for the game
Field sizes, prices, growing times, yields and job rewards are game balance, not real figures. Seasons are shortened to one day each.

## Test results
- TypeScript: 0 errors. Production build: successful, 320 KB of code after compression.
- Automated tests: 115 of 115, of which 16 test the server rules on a real Postgres 16.
- Browser, stages 1 to 4: 57 of 57. Browser, village economy: 36 of 36. Browser, connection inside Claude with a stand-in: 5 of 5.
- Live server: code identical to the tested code (same MD5). A full farm season was played on it and undone.
- Render load at the fields: LOW 56 draw calls and 366,000 triangles; HIGH 97 and 822,000.
