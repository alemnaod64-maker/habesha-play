# ሓበሻ ፕለይ — ውዕል ምትእስሳር ዩኒቲ 3D (Unity 3D Backend Contract)

`ሓበሻ ፕለይ` (ብ`ኣባጋ ኣፕስ`) ኣብ መንጎ ናይ መርበብ (React/Vite)፡ መጻኢ ሞባይል (Android/iOS) ከምኡውን ናይ 3D ቃልሲ **Unity 3D (C#)** ሓባራዊ REST API `/api/v1/*` ይጥቀም።

## 1. ሓባራዊ መንነት ተጻዋታይ (`users` + `player_profiles`)
- **ቀንዲ መፍትሕ (`abagaAccountId`)**: ነፍሲ ወከፍ ተጻዋታይ ኣብ መንጎ መርበብን ዩኒቲ 3Dን ብሓባር ዝጥቀመሉ ፍሉይ መለለዪ።
- **መልክዕን ክዳንን (`appearance`)**: `gender`, `skinTone`, `hairStyle`, `faceFeature`, `outfitId`, `accessoryId` ካብ `GET /api/v1/profile` ይውሰዱ።
- **ዝተኸፍቱ 3D ንብረታት (`unityAssetKey`)**: ኣብ `reward_items` ዘለዉ ንብረታት (`zurria-gold-trim`, `highland-shield-badge`, `red-sea-sash`) ምስ Unity Prefab/Material keys ይተኣሳሰሩ።

## 2. API Endpoints ን Unity C# (`UnityWebRequest`)

| መስመር | ዕላማ | ዝምለስ መረዳእታ |
| --- | --- | --- |
| `GET /api/v1/health` | ኩነታት ኣገልግሎትን ቁጽሪ ስሪትን | `{ ok, unityApiContractVersion, featureFlags }` |
| `GET /api/v1/profile` | መንነት፡ ዓዲ፡ XP፡ ሳንቲምን ንብረታትን | `{ profile: { id, username, appearance, villageId, xp, level, virtualCoins, rewards } }` |
| `GET /api/v1/geography` | ዝተረጋገጹ 6 ዞባታትን ዓድታትን | `{ regions, subzones, villages }` |
| `POST /api/v1/village-wars/bout` | ውጽኢት ፍልሚያ ካብ 2D ወይ Unity 3D | `{ challengerId, defenderId, challengerFighter, defenderFighter, clientEngine: "UNITY_3D" }` |
| `POST /api/v1/matches` | ምምዝጋብ ዝኾነ ጸወታን ምስላዕ XP/ሳንቲምን | `{ gameSlug, mode, outcome, opponentName, opponentVillage }` |
| `GET /api/v1/leaderboards` | ደረጃ ዓድታት (Bayesian Fair Score)፡ ቅድድም ዓድታትን ዞባታትን | `{ villageRankings, players, regionRankings, rivalries }` |

## 3. ውሕስነት ውጽኢት ጸወታ (Server-Authoritative)
- ዩኒቲ 3D ክላየንት `xpAwarded` ወይ `coinsAwarded` ብቀጥታ ኣይሰድድን።
- ሰርቨር (`server.ts`) ንውጽኢት (`WIN` / `LOSS` / `DRAW`) ብመሰረት ዓይነት ጸወታ ኣረጋጊጹ XP፡ ደረጃ (`level`)፡ ሳንቲም፡ ዓወታት (`achievements`) ከምኡውን ደረጃ ዓዲ የዕቢ።
