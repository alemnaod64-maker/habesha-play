# Stage 6: Asmara

## What works
- **Bus** between Adi Felema and Asmara, 5 coins (or what you have; free without an account).
- **City** of about 560 by 380 metres: 12 streets with pavements, kerbs, crossings and street signs, about 80 houses in the style of the 1930s, palms, lamps that light up at night, suburbs around it.
- **Landmarks** with a sign and a short true text: Harnet Avenue, Catholic cathedral, Asmara Theatre, Cinema Impero, Fiat Tagliero, Great Mosque, Enda Mariam, Bahti Meskerem Square.
- **Rooms to enter**: Bar Selam, Gebre's shop, Rahwa's kitchen. Other houses are closed and show no button.
- **Market** behind the cathedral: Tekle buys crops for a quarter more than the village; Fatuma sells cloth. The other stalls are only to look at and show no button.
- **People**: eight with conversations and a daily plan, up to 22 strollers who greet. More of them walk in the evening. They are not real players, and the ranking never lists them.
- **Traffic**: seven vehicles that keep right, give way at crossings and stop for people.
- **City map** with marks; a place in the other town leads to the bus stop. The game is saved in the city.
- 3D and 2D views, English, Tigrinya and Amharic.

## Not there yet
- City jobs, deliveries and the job centre: Stage 7. Moving to the city for good: Stage 8.
- Own bicycles, motorcycles and cars. Animals cannot come on the bus.
- Insides of the landmarks. Real models, textures and sounds.

## Database changes
One migration, `stage_6_city`: column `players.town`, table `city_market`, three foods, the bus and city sales. Existing players, coins and history were not changed.

## Files
New: `src/city/` (plan, spots, talk, people, traffic), `src/render/city.ts`, `server/migrations/003_city.sql`, `tests/city.test.ts`, `scripts/playtest-city.mjs`, `docs/asmara.md`.
Changed: world, path finding, save format 6 (older saves still open), views, maps, bus stop in the village.

## Test results
- TypeScript: 0 errors. Production build successful, 356 KB of code after compression.
- Automated tests: 128 of 128, of which 18 test the server on a real Postgres 16.
- Browser: stages 1 to 4 57 of 57, village economy 36 of 36, connection inside Claude with a stand-in 5 of 5, Asmara 35 of 35.
- Found and fixed by the tests: vehicles meeting at crossings, people whose home could not be reached, a bus parked in the riders' way.
- Render load in the city: LOW about 44 draw calls and 427,000 triangles; HIGH 56 to 85 and 820,000 to 925,000. LOW is about a fifth heavier than the village.

## Not verified
No test on a real phone and no frame rate on real hardware.
