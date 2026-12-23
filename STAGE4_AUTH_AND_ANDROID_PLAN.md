# Stage 4 — Phase 7 Technical Proposal: Multi-User Authentication & Android Preparation

> **Status**: Proposal only — **NO code, database, `package.json`, `server.ts`, `server/db.ts`, or `android/` changes have been made** for these items.
> **Application Version**: `1.0.0` (preserved).
> **Note**: This document intentionally omits any private founder/admin email addresses.

---

## Part A — Real Multi-User Authentication & Security Hardening

### Current Baseline
- Single Express/Node 22 backend backed by SQLite (`habesha-play.db`, 45 tables).
- Currently supports a demo/local active player session (`player_profiles`) suitable for single-player preview testing.
- Stage 3 tables (`countries`, `village_registration_requests`, `village_gdp_snapshots`, `rewarded_ad_claims`) already exist alongside `player_profiles`, `economy_transactions`, `bahlawi_rooms`, etc.

### Proposed Architecture (Requires Explicit Approval Before Editing `server.ts`, `server/db.ts`, or `package.json`)

1. **Identity & Credential Storage**
   - Add `auth_users` and `auth_sessions` tables (additive migration only — never drop/reset existing `player_profiles`).
   - Map existing `player_profiles` rows via nullable `userId` foreign key so all saved progress, coins, XP, levels, businesses, and properties remain intact and claimable.
   - Hash passwords using Node built-in `crypto.scrypt` with per-user 16-byte random salt (`scryptSync`/`timingSafeEqual`) — zero extra native dependencies required.
   - Optional future OAuth/passkey link table (`auth_identities`) kept separate from password credentials.

2. **Session Management**
   - Server-stored opaque 32-byte random session tokens (SHA-256 hashed in `auth_sessions`).
   - Deliver via `HttpOnly; SameSite=None; Secure` cookies for cross-origin iframe previews, and `Authorization: Bearer` tokens for Capacitor Android WebView.
   - Sliding idle expiration (e.g., 14 days) + hard cap (30 days) + explicit revocation on logout/password reset.

3. **Password Recovery & Verification**
   - Single-use, time-limited (30 min) SHA-256-hashed reset tokens stored in `auth_reset_tokens`.
   - Rate-limit login, register, and reset endpoints (per-IP + per-account exponential backoff).
   - Never reveal whether an email/phone exists in forgot-password responses.

4. **RBAC, Ownership & Village Registration Permissions**
   - Roles stored server-side: `PLAYER`, `MODERATOR`, `ADMIN` (never trust role flags from request body).
   - Enforce ownership checks (`profile.userId === req.auth.userId`) on every mutation route (farming, Hidmo upgrades, businesses, Village Wars, Bahlawi card actions, settings, avatar).
   - Village registration requests (`village_registration_requests`): any authenticated `PLAYER` can submit requests (`status = 'PENDING'`); only `MODERATOR`/`ADMIN` can approve, merge, or reject requests and create canonical village records.
   - Admin routes gated behind server-side `requireRole("ADMIN")` middleware + audit log table (`admin_audit_logs`).

5. **Server-Authoritative Economy & Abuse Prevention**
   - All coin/XP/energy mutations run inside SQLite `BEGIN IMMEDIATE` transactions with idempotency keys (`clientTxId`) to prevent double-spend/replay races.
   - Rewarded ad claims (`rewarded_ad_claims`) verified against **AdMob Server-Side Verification (SSV)** ECDSA signatures (`public_keys` fetched from Google) before awarding coins in production; keep test claim flow gated behind `NODE_ENV !== "production"`.
   - Bahlawi / online rooms validate turns, legal card plays, stakes, and timeouts strictly on the server; never accept client-reported win/loss or payout amounts.

6. **SQLite Backup & Migration Strategy**
   - Automated numbered forward-only migrations tracked in `schema_migrations`.
   - Run `VACUUM INTO 'backups/habesha-play-<timestamp>.db'` before applying any migration.
   - Keep a rollback snapshot retained off-process before production deploys.

7. **Proposed Files to Change (When Approved)**
   - `server/db.ts` — additive migration helper + `auth_*` tables
   - `server/authService.ts` (new) — scrypt hashing, session lifecycle, rate limiter, middleware
   - `server.ts` — attach auth middleware, mount `/api/v1/auth/*`, guard mutation & admin routes
   - `src/pages/ProfilePage.tsx` & `src/App.tsx` — sign-in/register/logout UX & guest-to-account migration flow

---

## Part B — Android / Capacitor Integration & Google Play Readiness Plan

### Current Status (Honest Baseline)
- **NOT packaged for Android yet** (`package.json` contains 12 web dependencies only; no Capacitor packages and no `android/` directory).
- **NOT tested on a physical Android device**.
- **NOT ready for Google Play submission** until auth, production AdMob SSV, privacy disclosures, and device QA below are complete.

### Phased Rollout Checklist

1. **Capacitor Project Initialization** *(requires approval to update `package.json`)*
   - Install `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/app`, `@capacitor/haptics`, `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/preferences`.
   - Add `capacitor.config.ts` with `appId` (confirm final bundle ID before first Play upload), `appName: "Habesha Play"`, `webDir: "dist"`, and HTTPS scheme.
   - Build SPA assets via `npm run build` and run `npx cap add android && npx cap sync android`.

2. **SPA & Routing Compatibility**
   - Configure `server.ts` API base URL via `VITE_API_BASE_URL` pointing to the hosted HTTPS backend (Android WebView cannot serve SQLite/Express directly).
   - Ensure React Router deep links resolve cleanly inside WebView without hard reloads.
   - Verify CORS allows Capacitor origin (`https://localhost` / `capacitor://localhost`).

3. **Offline / Storage Persistence**
   - Store session tokens securely (Android Keystore-backed plugin or `@capacitor/preferences`, never plaintext secrets).
   - Cache read-only catalogs (countries/regions/rules) and graphics preference (`habesha-graphics-quality`) locally; display a clear offline banner when API calls cannot reach the backend.

4. **Hardware Back Button, Lifecycle & Safe Areas**
   - Bind `@capacitor/app` `backButton` listener: close open modal/drawer first → return from active game to `/games` → exit app only on root `/` after confirmation.
   - Handle `pause`/`resume` events to suspend Three.js `requestAnimationFrame` loops and mute Web Audio while backgrounded.
   - Apply CSS `env(safe-area-inset-*)` padding for notch/gesture-bar devices.

5. **Audio, Vibration & Permissions**
   - Route `triggerHaptic()` to `@capacitor/haptics` when running natively (keeping `navigator.vibrate` fallback on web).
   - Add `android.permission.INTERNET` and `android.permission.VIBRATE` (minimal permissions — avoid requesting location/camera/storage unless a real feature needs them).
   - Unlock Web Audio cleanly on first tap and respect Android media volume / mute toggle.

6. **Notifications (Optional Phase 2)**
   - Add `@capacitor/local-notifications` for optional harvest/coffee-ready reminders (explicit opt-in prompt; never spam).
   - Defer push notifications (FCM) until multi-user auth & token storage exist.

7. **Production AdMob Rewarded Ads & SSV**
   - Replace test unit IDs with production AdMob App ID + Rewarded Ad Unit ID via environment configuration (never hardcode keys).
   - Integrate `@capacitor-community/admob` with `ssv` custom data (`userId`, `claimNonce`).
   - Verify Google's ECDSA signature on `GET /api/v1/ads/rewarded/ssv-callback` before crediting coins; enforce daily cap server-side.
   - Comply with Google Play Families / Ads Consent (UMP SDK) where applicable.

8. **Signing, Build & Versioning**
   - Generate a private upload keystore outside version control; sign via Play App Signing.
   - Enable R8/ProGuard minification and build an Android App Bundle (`./gradlew bundleRelease`).
   - Keep semantic version synchronized between `platform.config.ts` and `android/app/build.gradle` (`versionName "1.0.0"`, monotonically incrementing `versionCode`).

9. **Physical-Device Testing Matrix (Must Run Before Claiming Readiness)**
   - Low-end / 3–4 GB RAM Android tablet (10-inch, e.g., Android 14–16): verify `LOW` & `FALLBACK_2D` modes, sustained frame pacing, memory stability across 20 scene transitions.
   - Mid-range Android phone (portrait 360–412 px): verify touch targets (`>= 44 px`), zero horizontal scroll, keyboard resize on forms, gesture navigation vs game taps.
   - WebGL context loss recovery: background app under memory pressure → resume → verify clean recovery or `Switch to 2D Mode` fallback.
   - Network transitions: Wi-Fi ↔ cellular ↔ offline airplane mode during gameplay and rewarded-ad flow.
   - Accessibility: reduced-motion setting respected, readable contrast, screen-reader labels on controls.

10. **Google Play Submission Checklist**
    - Hosted Privacy Policy & Account Deletion URL (required for accounts).
    - Complete Play Data Safety form (declare account identifiers, gameplay telemetry if any, AdMob ad IDs).
    - Content Rating questionnaire (IARC) — note simulated virtual currency only (no real-money gambling).
    - Store listing graphics: 512×512 icon, 1024×500 feature graphic, real in-app phone & 10-inch tablet screenshots (never mockups of unbuilt features).
    - Internal Testing → Closed Testing track (meet Play tester requirements) → staged Production rollout.

---

## Approval Needed
Please confirm if you would like to proceed with **Part A (Authentication & Security)** and/or **Part B (Capacitor Android initialization)** in a dedicated stage, with explicit approval to modify `package.json`, `server.ts`, and `server/db.ts`.
