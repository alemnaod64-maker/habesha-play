# Stage 13.6 — Verification, Safeguards & Android Budget Report

**Project:** Habesha Play (`ሓበሻ ፕለይ`) — Abaga Apps  
**Version:** `1.0.0` (`package.json` untouched)  
**Build & Typecheck:** `compile_applet` PASS · `lint_applet` (`tsc --noEmit`) PASS

---

## 1. Stage 13 Completion Status (Honest Snapshot)

| Stage | Scope | Status |
|---|---|---|
| **13.1** | 3D Audit, Asset Manifest, Economy/Migration Proposal, Games Hub Design | **Complete** (`docs/stage-13/01–03`, `public/assets/metadata/asset-manifest.json`) |
| **13.2** | GLB/Draco/KTX2/HDR Loader (`src/three/core/assetLoader.ts`) | **Complete** — Zero-404 manifest gating active; **`0 / 18` GLB/HDR assets installed yet** (scenes use procedural fallbacks cleanly) |
| **13.3** | Highland & Red Sea Coast Lighting Presets + Animated Water Shader | **Complete** (`src/three/core/renderer.ts`, `src/three/core/waterShader.ts`) — Wired into Highland Journey, Massawa Market, and Village Wars Massawa Harbor |
| **13.4** | Two-Entrance Games Hub (`/games`) | **Complete** — Traditional Eritrean Games (`Gebeta`, `Asmara Dama`, `Handay`, `Habesha Heritage`) and Modern Games (`7` Cards, `6` Arcade, `6` Puzzles, `Village Wars 3D`); all routes & saved scores intact |
| **13.5** | Additive SQLite Store/Ledger Migration & Guarded APIs | **Complete (Billing Disabled)** — `store_products`, `store_orders`, `iap_receipts`, `wallet_ledger` + immutability triggers live; `7` SKUs seeded with `isActive = 0`; existing `player_profiles.virtualCoins` (`425` coins) preserved untouched |

---

## 2. Verified Live Routes & Guarded Endpoints

- `GET /`, `/games`, `/cards`, `/arcade`, `/puzzles`, `/village-wars`, `/store` → **`200`**
- `GET /assets/metadata/asset-manifest.json` → **`200`** (`18` planned entries, `0` installed)
- `GET /api/v1/store/products` → **`200`** (`billingEnabled: false`, `7` SKUs, `0` active)
- `GET /api/v1/store/orders`, `/api/v1/wallet`, `/api/v1/wallet/transactions`, `/api/v1/geography` → **`200`**
- `POST /api/v1/store/checkout` → **`503 BILLING_NOT_ACTIVATED`** (safe lock until provider credentials & SKU activation)
- `POST /api/v1/store/verify-receipt` → **`503 PROVIDER_VERIFICATION_REQUIRED`** (rejects unverified client receipts)
- `POST /api/v1/store/webhooks/stripe` → **`503 WEBHOOK_SECRET_NOT_CONFIGURED`**
- `POST /api/v1/return-home/claim-grant` (without consent) → **`400`** (one-time idempotent grant requires explicit return agreement)

---

## 3. Android 3D Performance Budget Instrumentation

- **Targets (Mid-Range Android):** `< 150` visible draw calls · `< 80 MB` active texture VRAM · `≥ 30 FPS` (`LOW` mode) · single shadow caster (`512px` LOW / `1024px` HIGH, zero CSM).
- **Live Measurement Hook:** Every mounted `ThreeViewport` now writes real `renderer.info` snapshots (`drawCalls`, `triangles`, `geometries`, `textures`, `programs`, `quality`, `pixelRatio`, `isSoftwareGl`) to `window.__HABESHA_3D_METRICS__`.
- **Honest Hardware Note:** Actual mid-range Android FPS and GPU texture VRAM were **not** benchmarked on physical Snapdragon hardware in this container environment. Measure directly on a target Android device via Chrome Remote DevTools inspecting `window.__HABESHA_3D_METRICS__` when testing `LOW`, `HIGH`, and `FALLBACK_2D` modes.
