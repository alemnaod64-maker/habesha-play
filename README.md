# Winbaga Kitchen for Google Play
Test on a phone (no computer setup)
1. Put these files in a private GitHub repository (keep the .github folder).
2. Actions > Test APK > Run workflow. Download the APK and install it on an Android phone.

Release (computer with Node 22 and Android Studio)
1. npm install && npx cap add android && npx cap open android
2. Add the Winbaga icon: npx capacitor-assets generate --android
3. Build > Generate Signed Bundle (AAB). Back up the key file and password.
4. Play Console: create the app, upload the AAB, add privacy policy link, data safety form, content rating, screenshots.

The app ID com.winbaga.kitchen cannot be changed after the first upload.
Check Play Console for the current target Android version before uploading.
