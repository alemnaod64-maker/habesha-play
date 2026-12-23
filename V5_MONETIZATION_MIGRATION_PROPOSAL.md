# Habesha Play — V5 Monetization & Entitlement Backend Migration Proposal

**Studio**: Abaga Apps (`ኣባጋ ኣፕስ`)  
**Founder**: Naod Alem  
**Target Version**: `1.0.0` (V5 Storefront Activation Phase)  
**Status**: **PROPOSAL ONLY — Awaiting Founder Approval** (Protected files `server.ts`, `server/db.ts`, SQLite schema, and `/api/v1/*` were NOT modified.)

---

## 1. Overview & Fair-Play Guarantees
- All feature flags (`enableRewardedAds`, `enableCosmeticShop`, `enableAbagaPass`, `enableSponsoredChampionships`, `enableCulturalPartnerships`) in `src/config/platform.config.ts` currently default to `false`.
- No paid power or "pay-to-win" mechanics are proposed for Gebeta, Dama, Handay, Village Wars, or Championships.
- All purchases, rewarded video boosts, and Abaga VIP Pass perks apply strictly to **cosmetic items, 3D architectural skins, cultural outfits, and fair tournament entry tickets**, verified server-side.

---

## 2. Proposed SQLite Schema Additions (`server/db.ts`)
Once approved, add the following normalized tables inside `server/db.ts`:

```sql
CREATE TABLE IF NOT EXISTS store_products (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL, -- 'pass' | 'cosmetic' | 'boost' | 'sponsor' | 'cultural'
  title_ti TEXT NOT NULL,
  title_en TEXT NOT NULL,
  coin_price INTEGER NOT NULL DEFAULT 0,
  fiat_sku TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS player_entitlements (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  source TEXT NOT NULL, -- 'COINS' | 'GOOGLE_PLAY_BILLING' | 'REWARDED_AD' | 'SPONSOR_GRANT'
  expires_at TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES player_profiles(id)
);

CREATE TABLE IF NOT EXISTS ad_reward_claims (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  ad_network TEXT NOT NULL,
  nonce_signature TEXT UNIQUE NOT NULL,
  reward_type TEXT NOT NULL, -- 'ENERGY_REFILL' | 'COSMETIC_TICKET'
  reward_amount INTEGER NOT NULL,
  claimed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sponsored_events (
  id TEXT PRIMARY KEY,
  sponsor_name TEXT NOT NULL,
  title_ti TEXT NOT NULL,
  title_en TEXT NOT NULL,
  prize_pool_coins INTEGER NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1
);
```

---

## 3. Proposed Server-Authoritative API Routes (`/api/v1/store/*`)
| Endpoint | Method | Purpose | Verification Rule |
| :--- | :--- | :--- | :--- |
| `/api/v1/store/catalog` | `GET` | Return active cosmetic packs, VIP pass, and cultural bundles | Reads `store_products` filtered by `PLATFORM_CONFIG.featureFlags` |
| `/api/v1/store/purchase-coins` | `POST` | Buy cosmetic skin/card deck using earned Virtual Coins | Transactional SQLite deduction + `coin_ledger` entry + idempotent entitlement insert |
| `/api/v1/store/verify-iap` | `POST` | Verify Android Google Play Billing receipt for Abaga VIP Pass | Server-side receipt check against Google Play Developer API before granting entitlement |
| `/api/v1/store/claim-ad-reward` | `POST` | Verify SSV (Server-Side Verification) callback for rewarded video boosts | Enforces unique `nonce_signature` & daily cooldown limit |
| `/api/v1/store/sponsored-cups` | `GET` | Fetch active community/cultural sponsored tournaments | Read-only sponsored bracket metadata |

---

## 4. Next Step for Activation
Reply **"Approve Store Backend Migration"** to apply these tables in `server/db.ts`, wire `/api/v1/store/*` inside `server.ts`, and toggle the chosen feature flags in `src/config/platform.config.ts`.
