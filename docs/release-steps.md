# Habesha Play: test app and release steps

## What was added (stages 1 to 3 plus the request of 28 December)
- Police follow the streets round the blocks (`src/cars/route.ts`). Painting a taken car works when you already own that model (`server/migrations/011_repaint.sql`).
- The server replays the arcade games to find the score and charges fuel for car jobs (`server/migrations/012_validation.sql`).
- Email sign-in with a 6-digit code from Supabase Auth, the same account on a new phone, and account deletion that also removes the email (`server/migrations/013_email.sql`, `src/server/email.ts`).
- Tap a car near you to drive. Calmer camera, + and − buttons for close and far, and dragging on the screen to look around. A Brake button while driving.
- Destination boards on buses, balconies, pilasters, rain pipes and roof tanks on city houses, quieter glass-like controls.
- Android project (Capacitor 9.2.1, app ID `com.winbaga.habeshaplay`, target API 37) and a GitHub workflow that builds a test APK.

## Supabase settings needed for email sign-in (owner, in the Supabase dashboard)
1. Authentication → Sign In / Providers → Email: enabled.
2. Authentication → Emails → "Magic Link" template: put the code in the email, for example `Your Habesha Play code is {{ .Token }}`.
3. Supabase's built-in mail only sends a few emails an hour, and only to addresses of the project team. For other testers and for the public, add your own email sender (SMTP) under Authentication → Emails → SMTP settings.

## Test app on two phones
1. The workflow `.github/workflows/android-test-app.yml` runs on the branch `android-test`.
2. When it finishes, the repository's Releases page has `Habesha-Play-test.apk`.
3. On each phone: open that page, download the file, open it, allow installing from this source.
This is a debug build for testing. It is not signed for Google Play.

## Still needed before Google Play
- A signed release bundle (.aab) with an upload key that you keep safe.
- Privacy policy page and a web page to request account deletion (Google requires both).
- Store listing, content rating questionnaire (the card duel stakes game coins on chance, so declare simulated gambling), data safety form.
- New personal developer accounts must run a closed test with testers for 14 days before production.
- Native review of Tigrinya and Amharic, sound, and testing on real phones.
