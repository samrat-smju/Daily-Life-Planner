# Daily Life Planner

**Plan your day. Organize your life.**

Daily Life Planner is an Android-first personal planner built with Expo, React Native and TypeScript.

## Download for Android

**[Open GitHub Releases to download the APK](https://github.com/samrat-smju/Daily-Life-Planner/releases/latest)**

After a release is published:
1. Download `Daily-Life-Planner-debug.apk` from the latest release.
2. Open the downloaded APK on your Android phone.
3. Allow your browser or file manager to install apps from this source when Android asks.
4. Continue installation and open **Daily Life Planner**.

The downloadable APK is a sideloadable preview build. It is not a Google Play production-signed build.

### Publish a new public APK

A build is created automatically when code is pushed to `main`. To publish a public download:
1. Open the repository's **Actions** tab.
2. Select **Android APK**.
3. Click **Run workflow**.
4. Enter a release tag such as `v0.1.0`.
5. Run the workflow. When the build succeeds, the APK appears under **Releases**.

## Features in this build

- Today's routine with a completion progress indicator.
- Add, edit, complete and delete activities.
- Activity descriptions, categories, dates and times.
- Calendar agenda with previous/next day navigation.
- Separate Class and Exam views.
- Light, Dark and System appearance settings.
- Local offline storage on the device.
- Export activities as a JSON backup through the device share menu.
- Created-by branding for `samrat-smju`.

## Not included yet

The following planned features are not implemented in this preview: scheduled alarm/notification reminders, recurring routines, image-to-activity AI extraction, photo attachments, Google sign-in, Google Drive synchronization and cloud backup. The current data store is local to the device; use Export backup before changing phones or reinstalling.

## Run from source

Requires Node.js 20 or later, Java 17 for Android builds, and Android SDK tools.

```bash
npm install
npm run typecheck
npm test
npx expo start
```

To generate the Android native project and build a local debug APK:

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleDebug
```

The APK is generated at:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

## Tech stack

- Expo SDK 54
- React Native 0.81
- TypeScript
- AsyncStorage
- Jest + jest-expo
- GitHub Actions for checks and Android APK builds

## Developer

Created by [samrat-smju](https://github.com/samrat-smju).
