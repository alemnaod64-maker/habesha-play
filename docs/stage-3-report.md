# Stage 3 report: riding and animals

**Acceptance: the player can actually ride a donkey and a horse.** Met.
**Old project files modified:** none. **Database changes:** none. **Save format:** version 4. Older saves load without loss.

## Implemented
- Two donkeys and two horses with names, coats, stamina, food, water, cleanliness, health, trust, ownership and a price kept for later.
- Rigged models with walk, trot, gallop, jump, rest and grazing. Legs move with the distance covered.
- Getting on and off, rider poses, turning in curves, slowing for sharp turns and slopes. Horses jump, donkeys do not. Animals stay out of houses.
- Care: hay from stacks, water at the trough or water point, brushing. Neglect weakens an animal but never kills it.
- Trust improves control and stamina. 200 m on a donkey unlocks the horses. Bula becomes the player's at 60% trust.
- Animal yard with fence, trough, haystack, shelter and a keeper, Osman. Call an animal or send it home from the menu.

## Not implemented
Carrying goods and delivery missions (with the mission system), buying animals (needs coins and the server), riding activities and races, more than one rider.

## Results
| Check | Result |
|---|---|
| TypeScript | 0 errors |
| Automated tests | 65 of 65 |
| Browser playtest, touch and keyboard | 44 of 44 |
| Production build | Successful |
| API tests | None. There is no server yet |

LOW: about 52 draw calls and 350,000 triangles. HIGH: about 107 and 875,000, including shadows. Frame rate is **not** measured on a real phone.

## Problems found and fixed
Resting animals pushed against their own outline and drifted out of the yard. The rider sat in front of the saddle. The stamina bar in the care panel was misplaced.

## Open
Real phone test. Native-speaker review. All models and sounds are placeholders. Original source is still missing.
