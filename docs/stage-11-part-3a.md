# Stage 11, part 3a: casino and arcade (Asmara)

All coins are game coins. There is no real money, and nothing here can be bought with real money.

## What works
- **Casino** (red canopy on the south pavement of Harnet Avenue, towards the east end). Use opens three tabs.
- **Card duel**: you pick one of the 52 cards and a bet of 5 to 200 coins. The server shuffles, deals a card to you, then one to the house, and so on, until your card comes out. If it lands on your side you win 90 % of the bet, otherwise you lose it. The two sides are 26 places each, so the chance is exactly even; the house keeps about 5 % of all bets on average because a win pays 90 %. You can lose at most 400 coins a day. The screen deals the cards one by one from the list the server sent.
- **Balloon splash** (3D): 4 coins to play. 30 balloons rise; tap to pop. 1 coin for every 3 pops, at most 10 a game.
- **Brick breaker** (3D): 4 coins to play. Paddle, ball, 24 bricks, 3 lives. 1 coin for every 3 bricks, at most 8 a game.
- The arcade pays at most 80 coins a day. Because the games run on the phone, the server cannot see them: it accepts only scores that are possible (maximum score, and no faster than 0.6 s per point) and caps the pay. A determined cheater could claim a score within those limits, but could not earn more than the daily cap.
- Texts in English, Tigrinya and Amharic (the last two are drafts).

## Server
`server/migrations/010_casino.sql`, additive: tables duels, arcade_runs; actions duel, arcadeStart, arcadeEnd; state field `casino`.

## Not there yet
- The casino is a canopy with a counter, not a building you walk into.
- No sound in the arcade or at the cards.
- Gebeta, Dama and racing do not pay yet; extra jobs and land with towers come next.

## Fixed from part 2
- While you drove, the police cars collided with their own shape and were thrown around, so they often could not catch you. Fixed in `src/cars/session.ts`; `tests/cars.test.ts` now guards it.
- The car stand and the casino carry real signs.

## Tests
230 automated tests. Browser: cars 27 of 27, casino 10 of 10, and the nine older playtests (57, 36, 35, 51, 41, 49, 5, 17, 18). The older nine ran before the police fix and the new signs; the city one was run again after them.
