# Stage 2 report: the village

**Acceptance: the player can explore and interact with the village.** Met.
**Old project files modified:** none. **Database changes:** none. **Save format:** version 3. Stage 1 saves load without loss.

## Implemented
- 12 villagers with names, roles, clothing, daily plans, path finding and conversations (two topics each) in three languages.
- Directions from villagers mark the map. A beam, the mini-map and a distance lead there.
- Market with five stalls. Four open houses with furniture and doors that open and close.
- Water point and coffee restore stamina. Nine things to learn about.
- Village map with drag, zoom and marks. Lists of people met and things learned.
- The same content in the 2D view.

## Not implemented
Buying and selling, coins, XP, missions, farming by the player, animals, server, login. Sellers talk about their goods but cannot sell yet. The other houses are decorative.

## Results
| Check | Result |
|---|---|
| TypeScript | 0 errors |
| Automated tests | 50 of 50 |
| Browser playtest, touch and keyboard | 32 of 32 |
| Production build | Successful, about 271 KB compressed script |
| API tests | None. There is no server yet |

LOW: about 48 draw calls and 300,000 triangles. HIGH: about 112 and 825,000, including shadows. Villagers drawn at once: 5 on LOW, 9 on MEDIUM, 12 on HIGH. Frame rate is **not** measured: no graphics card here, no real phone tested.

## Problems found and fixed
Path search slowed down without limit because of number rounding. Villagers could be sent to closed-off pockets. Interiors without a fire were too dark.

## Open
Real phone test. Native-speaker review of all Tigrinya and Amharic, now about 120 lines of dialogue and descriptions. Cultural review of the nine descriptions and the villagers. Original source is still missing.
