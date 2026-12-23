# Habesha Play / Habesha Life — Stage 3 Backend & SQLite Migration Proposal

**Status**: **PROPOSAL ONLY — Awaiting Founder Approval**
Protected files (`server.ts`, `server/db.ts`, `package.json`) and live SQLite data (`habesha-play.db`) were **NOT** modified in Stage 3. Version remains **`1.0.0`**.

---

## 1. Proposed SQLite Schema Additions (`server/db.ts`)

All additions are backward-compatible (`CREATE TABLE IF NOT EXISTS` / nullable columns) and preserve every existing table and player row.

### A. Administrative Hierarchy & Missing Village Registration Queue
```sql
CREATE TABLE IF NOT EXISTS countries (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,        -- 'ER', 'ET'
  nameEn TEXT NOT NULL,
  nameTi TEXT,
  isActive INTEGER NOT NULL DEFAULT 1
);

-- Optional nullable columns on regions for multi-country growth (Country > Region > Zone > Sub-zone > Village)
-- ALTER TABLE regions ADD COLUMN countryCode TEXT DEFAULT 'ER';
-- ALTER TABLE regions ADD COLUMN zoneLabel TEXT;

CREATE TABLE IF NOT EXISTS village_registration_requests (
  id TEXT PRIMARY KEY,
  playerId TEXT NOT NULL REFERENCES player_profiles(id),
  countryCode TEXT NOT NULL,
  regionName TEXT NOT NULL,
  zoneName TEXT DEFAULT '',
  subzoneName TEXT NOT NULL,
  villageNameEn TEXT NOT NULL,
  villageNameLocal TEXT DEFAULT '',
  normalizedKey TEXT UNIQUE NOT NULL, -- prevents duplicate submissions
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW', -- PENDING_REVIEW | APPROVED | REJECTED
  reviewedBy TEXT,
  reviewedAt TEXT,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### B. Village Economy & Historical Fictional GDP Snapshots
```sql
CREATE TABLE IF NOT EXISTS village_gdp_snapshots (
  id TEXT PRIMARY KEY,
  villageId TEXT NOT NULL REFERENCES villages(id),
  snapshotDate TEXT NOT NULL,       -- YYYY-MM-DD
  activePlayers INTEGER NOT NULL,
  totalVirtualCoins INTEGER NOT NULL,
  totalPropertyValue INTEGER NOT NULL,
  totalBusinessValue INTEGER NOT NULL,
  fictionalVillageGdp INTEGER NOT NULL,
  developmentLevel INTEGER NOT NULL,
  UNIQUE(villageId, snapshotDate)
);
```

### C. Rewarded Ads Server-Side Verification (SSV) Ledger
```sql
CREATE TABLE IF NOT EXISTS rewarded_ad_claims (
  id TEXT PRIMARY KEY,
  playerId TEXT NOT NULL REFERENCES player_profiles(id),
  provider TEXT NOT NULL DEFAULT 'GOOGLE_ADMOB',
  platform TEXT NOT NULL,           -- 'android' | 'ios' | 'web'
  adUnitId TEXT NOT NULL,
  rewardType TEXT NOT NULL,         -- 'COIN_BONUS' | 'ENERGY_REFILL'
  rewardAmount INTEGER NOT NULL,
  nonce TEXT UNIQUE NOT NULL,       -- prevents duplicate/replay rewards
  ssvSignature TEXT,                -- verified against Google AdMob ECDSA public keys in production
  dayKey TEXT NOT NULL,             -- YYYY-MM-DD for daily limit enforcement
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_rewarded_ad_player_day ON rewarded_ad_claims(playerId, dayKey);
```

---

## 2. Proposed Backend Route Additions (`server.ts`)

| Route | Method | Purpose & Security Safeguards |
| --- | --- | --- |
| `/api/v1/villages/requests` | `POST` | Submit missing village into `village_registration_requests` as `PENDING_REVIEW`. Parameterized SQL, length/character validation, duplicate detection via `normalizedKey`, rate limit per player. Never auto-approves questionable entries. |
| `/api/v1/villages/requests` | `GET` | List the current player's pending village registration requests. |
| `/api/v1/leaderboards` (enhance existing) | `GET` | Return Top 100 villages with **server-aggregated** `totalPlayerWealth` (`SUM(virtualCoins)` + non-overlapping home/business values), `fictionalVillageGdp`, `developmentLevel`, and 30-day `history` from `village_gdp_snapshots`. |
| `/api/v1/ads/rewarded/claim` | `POST` | Atomic `BEGIN IMMEDIATE` transaction verifying Google AdMob SSV signature (or explicit dev flag when `NODE_ENV !== 'production'`), checking `dayKey` limit (`<= 5/day`), checking `60s` cooldown, enforcing unique `nonce`, and crediting coins via existing `applyCoinDelta` + `coin_transactions`. |

---

## 3. Proposed Android Packaging Plan (`package.json` — NOT modified yet)

Current status: Web SPA only (no `android/` folder, no Capacitor config, not Google Play ready).
When approved for mobile packaging:
1. Install `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` (and later `@capacitor/ios` for iOS compatibility).
2. Install `@capacitor-community/admob` configured initially with Google AdMob **TEST** App/Unit IDs only.
3. Add Android permissions, privacy policy URL, UMP consent flow, app signing keystore, and execute physical Android tablet/phone QA before any Play Store submission.
