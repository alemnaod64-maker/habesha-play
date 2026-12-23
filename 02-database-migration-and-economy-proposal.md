# Stage 13.1 — Live Economy Database Migration, API Security & Fair Pricing Proposal

**Project:** Habesha Play (`ሓበሻ ፕለይ`) — Abaga Apps  
**Current Version:** `1.0.0` (protected; unchanged)  
**Protected Systems Unchanged:** `server.ts`, `server/db.ts`, SQLite schema, existing `/api/v1/*` endpoints, existing player balances  
**Status:** **PROPOSAL ONLY — NOT IMPLEMENTED, NO PAYMENTS LIVE**

---

## 1. Existing Database & Wallet Audit

Inspected `server/db.ts` (`1,332` lines) and `server.ts` (`4,190` lines):
- **Identity tables:**
  - `users (id TEXT PRIMARY KEY, abagaAccountId TEXT UNIQUE, email TEXT UNIQUE, role, preferredLang, createdAt)`
  - `player_profiles (id TEXT PRIMARY KEY, userId TEXT UNIQUE REFERENCES users(id), username, virtualCoins INTEGER NOT NULL DEFAULT 100, xp, level, ...)`
- **Existing ledger table:**
  - `coin_transactions (id TEXT PRIMARY KEY, playerId TEXT NOT NULL REFERENCES player_profiles(id), type CHECK('CREDIT','DEBIT'), category, amount INTEGER CHECK(amount >= 0), balanceAfter INTEGER, referenceId, descriptionTi, createdAt)`
- **Existing server helper (`server.ts:315–365`):**
  - `applyCoinTransaction(playerId, opts)` performs: read `virtualCoins` → validate sufficient balance on `DEBIT` (prevents negative balances) → update `player_profiles.virtualCoins` → append row to `coin_transactions`.
- **Important integration finding:** Do **not** create a duplicate balance column or parallel wallet. Keep `player_profiles.virtualCoins` as the **single source of truth** for playable coin balance. Extend auditing via a new `wallet_ledger` table (or link `wallet_ledger` directly to `users.id` + `player_profiles.id` and `coin_transactions.id`) with unique idempotency keys and explicit SQLite transactions (`BEGIN IMMEDIATE ... COMMIT`).

---

## 2. Proposed SQLite Migration Schema (Awaiting Approval)

> To preserve full compatibility with Stages 1–12.7, use **additive `CREATE TABLE IF NOT EXISTS`** migrations only — zero destructive edits or renames on existing tables.

```sql
-- 1) Canonical SKU catalog (server-controlled prices; client never sends coin quantities)
CREATE TABLE IF NOT EXISTS store_products (
  id TEXT PRIMARY KEY,                    -- e.g. 'coins_small', 'vip_monthly'
  productType TEXT NOT NULL CHECK(productType IN ('COIN_PACK', 'SUBSCRIPTION', 'COSMETIC')),
  titleEn TEXT NOT NULL,
  titleTi TEXT NOT NULL,
  coinsGranted INTEGER NOT NULL DEFAULT 0 CHECK(coinsGranted >= 0),
  priceChfMinor INTEGER NOT NULL CHECK(priceChfMinor >= 0),
  priceEurMinor INTEGER NOT NULL CHECK(priceEurMinor >= 0),
  priceUsdMinor INTEGER NOT NULL CHECK(priceUsdMinor >= 0),
  billingInterval TEXT CHECK(billingInterval IN ('ONE_TIME', 'MONTHLY', 'ANNUAL')),
  isActive INTEGER NOT NULL DEFAULT 0,    -- remains 0 until provider approval
  sortOrder INTEGER NOT NULL DEFAULT 0
);

-- 2) Orders initiated by authenticated player
CREATE TABLE IF NOT EXISTS store_orders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  player_id TEXT NOT NULL REFERENCES player_profiles(id) ON DELETE RESTRICT,
  product_id TEXT NOT NULL REFERENCES store_products(id),
  provider TEXT NOT NULL CHECK(provider IN ('GOOGLE_PLAY', 'APPLE_IAP', 'STRIPE')),
  provider_order_id TEXT UNIQUE,
  currency TEXT NOT NULL CHECK(currency IN ('CHF', 'EUR', 'USD')),
  amount_minor_units INTEGER NOT NULL CHECK(amount_minor_units >= 0),
  status TEXT NOT NULL CHECK(status IN ('CREATED', 'PENDING', 'PAID', 'FULFILLED', 'FAILED', 'REFUNDED', 'CHARGEBACK')),
  idempotency_key TEXT UNIQUE NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3) Server-verified receipts (NEVER store card numbers, CVVs, or raw payment credentials)
CREATE TABLE IF NOT EXISTS iap_receipts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  store_order_id TEXT NOT NULL REFERENCES store_orders(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL CHECK(provider IN ('GOOGLE_PLAY', 'APPLE_IAP', 'STRIPE')),
  receipt_reference TEXT UNIQUE NOT NULL, -- SHA-256 hash or provider transaction/purchase token ID
  product_id TEXT NOT NULL REFERENCES store_products(id),
  verification_status TEXT NOT NULL CHECK(verification_status IN ('PENDING', 'VERIFIED', 'REJECTED', 'REVOKED')),
  raw_provider_status TEXT,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4) Append-only financial & virtual economy ledger (no UPDATE or DELETE allowed)
CREATE TABLE IF NOT EXISTS wallet_ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  player_id TEXT NOT NULL REFERENCES player_profiles(id) ON DELETE RESTRICT,
  transaction_type TEXT NOT NULL CHECK(transaction_type IN ('CREDIT', 'DEBIT', 'GRANT', 'PURCHASE', 'REFUND_REVERSAL', 'CHARGEBACK_REVERSAL', 'ADJUSTMENT')),
  amount INTEGER NOT NULL CHECK(amount > 0),
  currency_type TEXT NOT NULL DEFAULT 'COINS' CHECK(currency_type IN ('COINS', 'VIP_DAYS')),
  reference_type TEXT NOT NULL,           -- e.g. 'store_order', 'voluntary_return_grant', 'coin_tx'
  reference_id TEXT NOT NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  balance_after INTEGER NOT NULL CHECK(balance_after >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_store_orders_user ON store_orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_ledger_user ON wallet_ledger(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_iap_receipts_order ON iap_receipts(store_order_id);
```

### Append-Only & Security Guarantees
1. **Immutability:** Enforce SQLite triggers blocking `UPDATE` and `DELETE` on `wallet_ledger` (`RAISE(ABORT, 'LEDGER_IMMUTABLE')`). Corrections always post a new `REFUND_REVERSAL`, `CHARGEBACK_REVERSAL`, or `ADJUSTMENT` row.
2. **Idempotency:** Unique `idempotency_key` on `store_orders` and `wallet_ledger` + unique `receipt_reference` on `iap_receipts` prevents double-crediting on network retries or replayed receipts.
3. **Atomic Fulfillment:** Wrap `UPDATE store_orders`, `INSERT iap_receipts`, `UPDATE player_profiles SET virtualCoins`, `INSERT coin_transactions` (backward compatibility), and `INSERT wallet_ledger` in a single `BEGIN IMMEDIATE ... COMMIT` block.
4. **Refund & Chargeback Handling:** If a provider webhook reports `REFUNDED` or `CHARGEBACK`, mark the order/receipt `REVOKED` and post a `REFUND_REVERSAL` / `CHARGEBACK_REVERSAL` entry clamped safely (flagging account review if coins were already spent).
5. **No Client-Side Balances:** Ignore any coin amount, price, or "success" flag submitted by the client.

---

## 3. Proposed API Endpoints (Proposal Only — Not Live)

| Endpoint | Auth & Server Responsibility |
|---|---|
| `GET /api/v1/store/products` | Returns active server-defined SKUs with CHF/EUR/USD prices and feature-flag state |
| `GET /api/v1/store/orders` | Returns authenticated user's own order history only |
| `POST /api/v1/store/checkout` | Creates a `CREATED`/`PENDING` order server-side; returns Stripe Checkout Session URL or Play/App Store product SKU + `idempotency_key` |
| `POST /api/v1/store/verify-receipt` | Independently validates receipt with **Google Play Developer API**, **App Store Server API**, or **Stripe PaymentIntent/Session API** before fulfilling |
| `POST /api/v1/store/webhooks/{provider}` | Verifies HMAC/signature (`Stripe-Signature`, Google RTDN Pub/Sub JWT, Apple JWS Notification v2) and handles renewals, refunds, and chargebacks idempotently |
| `GET /api/v1/wallet` | Returns authoritative `player_profiles.virtualCoins`, VIP entitlement expiration, and Voluntary Return Grant claim status |
| `GET /api/v1/wallet/transactions` | Paginated read-only view of `wallet_ledger` (plus legacy `coin_transactions` compatibility) |

---

## 4. Fair Coin Packs, Free Economy & VIP Pricing Proposal

### A. Free-First Promise (Preserved Forever)
- **3,000-coin Voluntary Return Starter Grant** remains free & permanent for players starting at `0` coins who agree in-story to leave diaspora life abroad and return home.
- Zero paywalls on Farming, Livestock/Dairy, Market Trading, Businesses, Properties, Story, Daily Missions, Card/Arcade/Puzzle/Traditional games, or Competition arenas.
- Zero paid energy lockouts, zero forced ads, zero cash redemption, zero cryptocurrency conversion.

### B. Proposed Test Coin Packs (Optional Convenience — NOT Live)
| Pack | Coins | CHF (Base) | EUR (Proposed) | USD (Proposed) | Coins / CHF |
|---|---:|---:|---:|---:|---:|
| Small | 2,000 | CHF 1.99 | EUR 1.99 | USD 1.99 | ~1,005 |
| Starter | 5,500 | CHF 4.99 | EUR 4.99 | USD 4.99 | ~1,102 |
| Builder | 12,000 | CHF 9.99 | EUR 9.99 | USD 9.99 | ~1,201 |
| Business | 26,000 | CHF 19.99 | EUR 19.99 | USD 19.99 | ~1,301 |
| Enterprise | 55,000 | CHF 39.99 | EUR 39.99 | USD 39.99 | ~1,375 |

*(Final EUR/USD store tiers to be mapped to Apple/Google localized pricing matrices before launch.)*

### C. Abaga VIP Pass (Optional Cosmetic & Convenience Subscription — NOT Live)
- **Monthly:** CHF 4.90 (auto-renewing, cancel anytime via Play Store / App Store / Stripe portal)
- **Annual:** CHF 49.00 (~17% savings vs 12× monthly)
- **Benefits ONLY:** Exclusive traditional/modern outfits, profile frames & customization, cosmetic building skins (Hidmo & Asmara themes), special visual emotes/effects, optional daily cosmetic reward bonus.
- **Strictly Prohibited:** Stronger fighters, combat stat boosts, guaranteed wins, exclusive gameplay zones, or unfair leaderboard advantages.

### D. Rewarded Advertising Guardrails (Feature-Flagged OFF)
- Opt-in only (`enableRewardedAds: false`). Small coin bonus, temporary cosmetic aura, or non-essential harvest convenience. Zero forced interstitials.

---

## 5. Changes Requiring Explicit User Approval Before Stage 13.5+ Implementation
1. Approving the additive SQLite tables (`store_products`, `store_orders`, `iap_receipts`, `wallet_ledger`) and immutability triggers in `server/db.ts`.
2. Providing real store credentials/webhooks (Stripe test keys, Google Play Billing package & service account, Apple App Store Connect API keys) for server-side verification.
3. Enabling real billing feature flags (`enableCosmeticShop`, `enableAbagaPass`, `enableRewardedAds`) only after legal/store compliance review.
4. Deciding whether the 3,000-coin Voluntary Return Starter Grant should also credit `player_profiles.virtualCoins` server-side via a one-time idempotent grant endpoint (`POST /api/v1/return-home/claim-grant`).
