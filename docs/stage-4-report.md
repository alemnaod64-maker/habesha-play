# Stage 4 report: traditional games

**Acceptance: every implemented game is playable and saves results.** Met.
**Old project files modified:** none. **Database changes:** none. **Save format:** version 5. Older saves load without loss.

## Implemented
Gebeta, Dama, Handay and village football. Each has a tutorial, three levels, an opponent, scoring, results, best run, replay and three languages. Boards have hints. Each game has its place in the village, and a villager who points to it. Results are listed in the menu.

## Not implemented
- **Coin and XP rewards.** The specification says that only the server may award them, and there is no server yet. No reward is shown. Each match is stored with its moves (last 40), so a server could check it before paying.
- **Leaderboards against other players**, for the same reason. Personal records work.
- Multi-round Gebeta, Abalala'e, two players on one device.

## Results
| Check | Result |
|---|---|
| TypeScript | 0 errors |
| Automated tests | 89 of 89 |
| Browser playtest, with one full Gebeta, Dama and Handay game | 57 of 57 |
| Production build | Successful |
| API tests | None. There is no server yet |

Football on HIGH: about 106 draw calls. LOW: about 55 draw calls and 293,000 triangles. Frame rate is **not** measured on a real phone.

## Problems found and fixed
Keepers saved almost every shot, so nearly no goals were scored. The ball rolled away after a goal. Path finding did not reach the football field.
