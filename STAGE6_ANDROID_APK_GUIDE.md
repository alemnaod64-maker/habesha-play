# Stage 6 — Android Test APK & Tablet QA Guide

> **Application Version**: `1.0.0` (preserved — `versionCode 1`, `versionName "1.0.0"`)
> **Bundle ID**: `com.abagaapps.habeshaplay`
> **Target**: Debug/Test APK only (NOT for Google Play submission)

---

## 1. Why the Test APK Uses `CAPACITOR_SERVER_URL`

Habesha Play runs a React/Three.js frontend backed by an Express + SQLite server (`habesha-play.db`). An Android WebView cannot run Node.js or SQLite directly inside the APK.

By passing your live HTTPS app URL via `CAPACITOR_SERVER_URL` when running the GitHub Actions workflow:
- All `/api/v1/*` endpoints and existing saved player data keep working with zero backend rewrites.
- Changes you approve in the Chrome development version reflect right away when you reload the app on your tablet.
- Your local `habesha-play.db` is never bundled into the APK or pushed to GitHub.

---

## 2. How to Build the Debug APK via GitHub Actions

1. **Approve the `package.json` Capacitor diff** so `@capacitor/core`, `@capacitor/cli`, and `@capacitor/android` are added cleanly.
2. **Connect & push this project to GitHub** using the inline **GitHub** button in chat (ensure `.gitignore` keeps `habesha-play.db*` and `.env*` out of the repository).
3. On GitHub, open your repository → **Actions** → **Build Android Debug APK (Test)** → **Run workflow**.
4. In the **`server_url`** input, paste your HTTPS app URL (without a trailing slash), or save it once under **Settings → Secrets and variables → Actions → Variables** as `CAPACITOR_SERVER_URL`.
   - Note: For a shared/preview backend that does **not** require a Google login redirect, paste the public HTTPS URL of your running Habesha Play deployment.
5. Wait for the build (~3–5 minutes) and download the artifact **`habesha-play-v1.0.0-debug-apk`** (`habesha-play-v1.0.0-debug.apk`).

> **Why wasn't the APK compiled inside AI Studio?**
> This cloud container has no Java JDK, Gradle, or Android SDK installed. GitHub Actions (`ubuntu-latest`) installs Java 17 + the Android SDK cleanly and compiles the real debug APK.

---

## 3. Install on Your Android Tablet

1. Download `habesha-play-v1.0.0-debug.apk` to your Android tablet (or transfer via USB).
2. Open the APK file. If prompted, allow **Install unknown apps** for your browser or Files app.
3. Tap **Install** and launch **Habesha Play**.

---

## 4. Clean Project Archive

A clean source archive (excluding `node_modules/`, `dist/`, `.git/`, `.aistudio/`, `.env*`, `habesha-play.db*`, `android/app/build/`, and `*.apk`) can be created anytime locally with:

```bash
zip -r habesha-play-v1.0.0-clean.zip . \
  -x "node_modules/*" "dist/*" ".git/*" ".aistudio/*" ".env*" \
     "habesha-play.db*" "android/app/build/*" "android/.gradle/*" "*.apk" "*.aab"
```

---

## 5. Android Tablet Physical QA Checklist

Record each item as **PASS / FAIL / NOTES** after installing the test APK:

- [ ] App launches cleanly (no blank screen, no crash)
- [ ] Onboarding / Story / Profile flow displays cleanly in landscape & portrait
- [ ] Existing player profile, coins, level, and village load accurately from backend
- [ ] Tigrinya ↔ English toggle works across Home, Village Wars, Life World, Rewards, Profile, Settings
- [ ] All 17 routes open without errors or horizontal overflow
- [ ] Gebeta, Dama, Handay, Bahlawi, Arcade, Puzzles playable via touch
- [ ] Village Wars 3D arena fullscreen respects tablet safe areas; joystick moves fighter without stealing camera drag
- [ ] Graphics modes (`LOW`, `MEDIUM`, `HIGH`, `FALLBACK_2D`) switch cleanly and hold stable frame pacing
- [ ] Switching apps / locking screen pauses audio cleanly and resumes without glitches
- [ ] Turning off Wi-Fi triggers the offline banner with clear reconnect message (and clears on reconnect)
- [ ] No unintended changes to saved coins, XP, or village progress

---

## 6. Protection & Next Phase

- Do **not** upload a debug APK to Google Play.
- Do **not** begin paid AI media subscriptions or bulk Stage 7 generation until the test APK is installed and approved on your tablet.
- Release signing, hardware back-button handling, and real multi-user auth (`docs/STAGE4_AUTH_AND_ANDROID_PLAN.md`) remain deferred until after Stage 6–8 approval.
