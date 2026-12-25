# Daily Life Planner

**Plan your day. Organize your life.**

Daily Life Planner is an Android-first personal organizer built with Expo, React Native and TypeScript. It is designed around a daily agenda, scheduled activities, reminders and a weekly class timetable.

## Android download

[Open GitHub Releases](https://github.com/samrat-smju/Daily-Life-Planner/releases/latest)

Install the APK from a release on an Android device. Debug APKs are preview builds, not Google Play production-signed releases.

## Current upgrade branch

The work-in-progress upgrade is being developed on `feature/planner-pro-upgrade`. Do not treat this branch as a released APK until CI and Android build verification pass.

### Implemented in the upgrade branch
- New daily-agenda home screen with next upcoming activity.
- Six color themes: Ocean, Sage, Cream, Lavender, Midnight and Graphite; Light, Dark and System display modes.
- Custom Daily Life Planner launcher icon and splash palette.
- Calendar date selection instead of typing YYYY-MM-DD.
- Scroll-wheel time selection for activities and classes.
- Local notification reminders with configurable lead time, sound and an Alarms/Reminders screen.
- Editable weekly class timetable with weekday, start/end time, room and teacher.
- Timetable photo import using on-device Google ML Kit OCR, with candidate rows shown for review before saving.
- Functional Exams and Extras sections.
- Local offline storage and JSON backup export.
- Backward-compatible defaults for older saved task records.

### Platform behavior and limitations
- Reminder delivery depends on Android notification permission and device battery/background policies. Standard notifications are used; this is not a full-screen alarm-clock service that rings continuously until dismissed.
- Timetable OCR is on-device. OCR results can be imperfect, especially for handwritten or low-quality images; review every suggested row before confirming.
- Class recurrence and recurring class notifications are still being completed.
- Data remains on this device. Google sign-in, Drive sync and cloud backup are not included.

## Development

Requires Node.js 20+, Java 17 and Android SDK tools.

```bash
npm install
npm run typecheck
npm test
npx expo start
```

Build Android:

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleDebug
```

## Tech stack
- Expo SDK 54
- React Native 0.81
- TypeScript
- AsyncStorage
- Expo Notifications
- Expo Image Picker
- Google ML Kit on-device text recognition
- Jest + jest-expo
- GitHub Actions

## Developer
Created by [samrat-smju](https://github.com/samrat-smju).
