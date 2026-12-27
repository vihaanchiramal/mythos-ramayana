# The Android app

The app holds a full copy of the website from `dist` and has no internet permission, so it works offline and collects nothing.

## Get a test app

On GitHub, open **Actions**, then **Android app**, then the newest run, and download **mythos-test-apk**. A new one is made after every change.

## Make the Play Store file

1. Make a signing key once, and keep the file and its password somewhere safe:
   `keytool -genkeypair -keystore mythos.jks -alias mythos -keyalg RSA -keysize 2048 -validity 10000`
2. Turn the key into text: `base64 -w0 mythos.jks`
3. On GitHub, open **Settings**, **Secrets and variables**, **Actions**, and add `MYTHOS_KEYSTORE_BASE64` (that text) and `MYTHOS_KEY_PASSWORD`.
4. Run **Android app** again and download **mythos-play-store-aab**.

Never put the key file or password in this repository. The app's permanent ID is `app.mythos.ramayana`; change it in `app/build.gradle` only before the first Play Store upload.
