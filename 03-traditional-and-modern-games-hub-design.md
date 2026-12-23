# Stage 13.1 — Traditional & Modern Games Hub Redesign Specification

**Project:** Habesha Play (`ሓበሻ ፕለይ`) — Abaga Apps  
**Status:** Design Proposal Ready for Stage 13.4 Implementation  
**Goal:** Replace the mixed `/games` list with **two visually equal, independent entrances** while preserving **every route, mechanic, and saved score**.

---

## 1. Landing View (`/games`) — Only Two Entrances

On mobile, Android tablets, and desktop, `/games` opens directly to **two large, side-by-side (or stacked compact on narrow phones) entrances** with no excessive scrolling:

| Entrance | Title | Visual Identity | Audio Ambience |
|---|---|---|---|
| **SLOT 1** | **Traditional Eritrean Games (`ባህላዊ ጸወታታት ኤርትራ`)** | Warm highland stone, carved olivewood boards, woven Tilet cloth border, golden late-afternoon courtyard sunlight, living community atmosphere (NOT a museum) | `ambience.village` + `ambience.coffee` (replaceable manifest slots) |
| **SLOT 2** | **Modern Games (`ዘመናዊ ጸወታታት`)** | Contemporary gaming arena, clean midnight-slate glass surfaces, selective cyan/amber neon accents, crisp geometric lighting | `music.main_theme` / crisp modern synth cues |

Tapping either entrance switches `/games` cleanly into its dedicated collection view with a prominent **`← Back to Games Hub (Traditional | Modern)`** button.

---

## 2. Slot 1 — Traditional Eritrean Games

| Game | Route (Preserved) | Score / Progress Source | Ruleset Documentation Note |
|---|---|---|---|
| **Gebeta (`ገበጣ`)** | `/games/gebeta` | Server matches + `Gebeta3DScene` | 2×6 pits, 4 seeds/pit highland standard; regional variation hooks ready |
| **Asmara Dama (`ዳማ`)** | `/games/dama` | Server matches + `Dama3DScene` | 8×8 mandatory capture + flying king; local 2P & 3 AI tiers |
| **Handay (`ሓንዳይ`)** | `/games/handay` | Server matches + `Handay3DScene` | 5-stone dexterity game across 8 sequential stages |
| **Habesha Heritage (`ውርሻ ሓበሻ`)** | `/cards?variant=habesha-heritage` (or `/cards` deep link) | `cardTypes.ts` stats (`"habesha-heritage"`) | Cultural card pairing/memory solitaire set; kept playable inside existing Card engine |

*(Future verified traditional games will be added only after cultural & ruleset verification — never mislabeling invented games as historically Eritrean.)*

---

## 3. Slot 2 — Modern Games

### A. Modern Card Games (`/cards`)
- **Klondike**, **Spider**, **FreeCell**, **Pyramid**, **TriPeaks**, **Golf**, **Yukon**
- Saved scores preserved in `cardTypes.ts` (`localStorage` stats key untouched).

### B. Modern Arcade Games (`/arcade`)
- **Snake** (Classic + Modern visual mode), **Brick Breaker**, **Star Defender**, **Minesweeper**, **Memory Match**, **Block Drop**
- Saved best scores preserved intact.

### C. Modern Puzzle Games (`/puzzles`)
- **2048**, **Mahjong Solitaire**, **Sudoku**, **Picture Slide**, **Block Fit**, **Sound Memory**
- Saved clears & best scores preserved in `puzzleTypes.ts` (`localStorage` untouched).

### D. Modern Competition (`/village-wars`)
- **Village Wars 3D Fighting Arena** (4 Eritrean arenas, Easy/Medium/Hard AI, Local pass-and-play 2P, 2D fallback)
- Server bouts preserved via `POST /api/v1/village-wars/bout`.

---

## 4. Card Anatomy & Shared Route Safety
Each game card inside Slot 1 or Slot 2 displays:
- Large 16:10 artwork/icon preview (`referrerPolicy="no-referrer"` + clean SVG fallback)
- Short bilingual label (Tigrinya / English)
- Clear Unlocked/Ready status & Best Score / Wins where tracked
- Single-tap Launch action preserving exact existing routes:
  - `/games/gebeta`, `/games/dama`, `/games/handay`, `/cards`, `/arcade`, `/puzzles`, `/village-wars`
- Preserve the **Local 2-Player & Invite Code Lobby** drawer cleanly inside Slot 1 / shared competition bar so zero Stage 1–12 multiplayer lobby features are lost.
