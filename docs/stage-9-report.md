# Stage 9: Business and property

## What works
- **A shop on Harnet Avenue**, opposite Cinema Impero. Robel, the salesman, and the shop are invented.
- **Three kinds of business**: grocery (300 coins), cafe (450), clothes shop (700). They need a home in Asmara, eight pieces of good work, and for cafe and clothes some experience.
- **Stock**: 14 kinds of goods bought wholesale from Tekle and Fatuma at the city market. Carry them to the shop, or pay a porter 6 coins. Three more kinds come only from the player's own fields, and own coffee becomes macchiato.
- **Customers**: they say what they need without naming it; the right goods in the right number are paid. Six rounds a day.
- **Employee**: Robel works for 25 coins a day, paid ahead. He sells while the game is closed, but only what is on the shelves.
- **Prices, good name and beauty** change how many customers come.
- **Books**: sales, goods, wages and rent, and profit for each day.
- **Upgrades** in three steps for shelves and beauty, visible in the shop. The shelves show how much stock there really is.
- **Property**: the premises (1200 coins) and the furnished flat (900) can be bought, and sold back for seven tenths.
- **Ranking** of the ten best businesses by profit, on the new page "Business".
- Rent is paid seven days ahead. When it is over the shop rests; goods and money are safe and there are no debts. Closing returns 40 % of the start, the till and half of the stock.

## How it is protected
The server decides prices, orders, sales and wages. Every unit of stock is sold once, also when requests arrive at the same time. Work of a shop counts for the city with its margin only, so buying and selling the same goods does not inflate it. Own harvest counts for the village once, at the plain price.

## Not there yet
- Five of the eight kinds of business in the specification: restaurant, agricultural trading shop, transport service, delivery company, workshop.
- One business and one employee at a time. Business missions and competition between shops.
- Other players cannot come into your shop: every player sees their own. That belongs to online play in Stage 11.
- Furniture to buy one by one, further property.

## Database changes
One migration, `stage_9_business`: tables `trades`, `goods`, `businesses`, `stock`, `traders`, `books`, `services`, `properties`. The functions `act`, `state` and `daily` were wrapped, the old ones are kept as `act_home`, `state_home` and `daily_jobs`. Existing players, coins and history were not changed.

## Files
New: `src/city/shop.ts`, `src/i18n/business.ts`, `src/render/shop.ts`, `src/ui/Business.tsx`, `server/migrations/006_business.sql`, `tests/shop.test.ts`, `scripts/playtest-business.mjs`.
Changed: game, city plan, people, talk, city drawing, 2D view, menu, panels, home page, words, places.

## Test results
- TypeScript: 0 errors. Production build successful.
- Automated tests: 183 of 183, of which 47 test the server on a real Postgres 16.
- Browser, phone size: stages 1 to 4 57 of 57, village economy 36 of 36, connection inside Claude with a stand-in 5 of 5, Asmara 35 of 35, work 51 of 51, home 41 of 41, business 49 of 49.
- Live server: code and tables identical to the tested version (fingerprint). A trial business was opened, stocked, run and closed correctly and undone completely.
- Found and fixed: in Stages 7 and 8 the coin history showed "delivery", "shift", "quest" and "rent" as raw words instead of translated names.
- Render load in the shop: HIGH about 85 draw calls and 1,040,000 triangles, LOW 43 and 487,000.

## Not verified
No test on a real phone and no frame rate on real hardware. Tigrinya and Amharic texts are drafts and need native review. How fast coins come in from a shop was calculated, not observed with real players.
