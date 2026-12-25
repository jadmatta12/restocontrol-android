# RestoControl for Android — APK build project

This is a **real Android Studio source project**, not a compiled APK.

## Build on Windows

1. Install **Android Studio** and its **Android SDK Platform 35** and Build-Tools.
2. Install **JDK 17 or newer** (tested with JDK 25) or use the JDK supplied with Android Studio.
3. Open this `android-project` folder in Android Studio.
4. In Android Studio, choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
5. Alternatively open PowerShell in this folder and run `./build-apk-windows.ps1`. The script obtains Gradle 9.7.1 on first use and requires internet access.
6. The debug APK will be at `app/build/outputs/apk/debug/app-debug.apk`. Copy it to your Samsung and open it to install. The APK will appear under Apps as RestoControl.

## Offline operation

The Android wrapper bundles the `www` web application under `app/src/main/assets/www/`. It uses AndroidX WebViewAssetLoader to serve local files from `https://appassets.androidplatform.net/` so localStorage and IndexedDB can be used. It does not need a remote website or server. File uploads use Android's system file picker; your Android file manager may let you choose photos from the gallery.

## Limitations

This release stores data **only on one phone** and does not implement secure employee accounts or syncing. Owner, manager and cashier role labels are not access controls. Do not rely on it for production employee payroll, audited financial reporting or confidential records. For multi-user production deployment, connect a secure backend (e.g. Supabase Auth, PostgreSQL and private Storage) and implement authorization, audit trails, backups and accounting review.

No compiled APK is included because Android SDK and Gradle compiler are unavailable in the generation environment. Debug APKs are not appropriate for Play Store publication; Play Store releases need a signed release build.

## Build in GitHub Actions (without Android Studio on your computer)

1. Create your own **private** GitHub repository and upload the files inside this `android-project` directory, including `.github/workflows/build-apk.yml`.
2. Go to **Actions → Build RestoControl debug APK → Run workflow**.
3. Open the completed run and download the `RestoControl-Android-debug-APK` artifact.
4. Extract its ZIP and install `app-debug.apk` on your Android phone.

The GitHub workflow downloads public Android build dependencies and generates a debug APK. It cannot be run from this ChatGPT environment. Do not upload real restaurant data to the repository.
