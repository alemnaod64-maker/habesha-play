# Stage 11, part 2: cars, theft, police and car missions

## What works
- **Car stand** in Asmara on Harnet Avenue (west part). Buy a city car (1600 coins, 35 litre tank) or a family car (3200 coins, 50 litre tank, faster). One of each. The server checks the coins and writes the ledger.
- **Driving**: get in with Use next to your car. Forward and back on the stick, steering left and right, Jump brakes. Camera follows the car. Cars collide with buildings, people and traffic. Fuel is used by distance; an empty tank cannot drive forward. Fuel is topped up at the stand for 3 coins a litre.
- **Stealing**: six cars stand at the kerb of Harnet Avenue. Use takes one. The server marks you wanted and gives you a stolen car with 10 litres. Only one stolen car at a time, and a 20 minute wait between thefts.
- **Police**: two plain police cars come from the far side of the avenue and chase you along the avenue and side streets. They are slower than the family car. If a police car stays next to you while you are slow for about a second, the server arrests you (needs at least 6 s since the theft): fine = the lower of your coins and 60, the stolen car is taken back, you are let out at the police post. A fine never makes debt.
- **Escape**: be far from the police for 7 s, at least 45 s after the theft. The server clears the chase. The car stays wanted: driving it again calls the police again, until you pay 120 coins to repaint it. Then it is yours.
- **Car missions (checkpoints)**: three a day, the same for everybody. Drive your own car to the first crossing (a marker), then to the second. Pay = 15 + distance / 15 coins and 8 XP, set by the server; the server also checks that you were not too quick (minimum time for the distance) and not too slow (15 minutes).
- Words in English, Tigrinya and Amharic. Tigrinya and Amharic are drafts for a native speaker.

## Server
`server/migrations/009_cars.sql` (additive): tables vehicles, parked, checkpoints, garage, wanted, thefts, crimes, car_runs; actions buyCar, refuel, steal, chase, arrest, escape, repaint, drive, carStart, carFinish; state field `cars`. Nothing existing was changed.

## Tests
222 automated tests (66 server tests on a real Postgres, 11 car tests). Browser test `scripts/playtest-cars.mjs`: 27 checks (buy, drive, fuel, steal, police, arrest and fine, escape, paint, job and pay, ledger).

## Not there yet (honest list)
- The police only drive on the avenue and side streets; between blocks they drive at you and can get stuck.
- Fuel and distance are reported by the game; the server only checks that they are possible. The server does not know your exact position.
- Jobs for cars need your own (not stolen) car.
- Motorcycle, other vehicles, additional careers, advanced sports and advanced animals are not built. Multiplayer is still only the friend list.
- No sound for engines or sirens. Controls were tried with the stick in a desktop browser with touch emulation, not on a real phone.
- The word "Police" is neutral on purpose. No real organisation or party is shown.
