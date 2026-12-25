# Implementation Plan — Daily Life Planner Upgrade

## Phase 1 — Foundation
- [ ] Add the product specification and capability map.
- [ ] Add backward-compatible task/reminder types and migration tests.
- [ ] Add notification service with Android channel, permission flow, schedule/cancel helpers.
- [ ] Add named theme palettes and persistent theme selection.
- [ ] Replace manual date input with calendar picker and time text input with a wheel picker.

Checkpoint: existing saved tasks load unchanged; reminders can be created, edited and cancelled; app opens to a useful Today agenda.

## Phase 2 — Class timetable
- [ ] Add weekly class model and validation.
- [ ] Add class table UI with add/edit/delete.
- [ ] Add weekday/time sorting and recurring reminder scheduling.
- [ ] Add timetable tests.

Checkpoint: users can build and edit a full weekly timetable manually.

## Phase 3 — Photo extraction
- [ ] Add image selection/camera capture.
- [ ] Integrate and validate on-device OCR compatibility with Expo SDK 54 / React Native 0.81.
- [ ] Parse OCR text into candidate subject/day/time rows.
- [ ] Add review/edit/confirm flow and source-image retention.
- [ ] Add parser tests and manual fallback.

Checkpoint: timetable photo produces editable suggestions and never auto-saves uncertain OCR.

## Phase 4 — Complete navigation and branding
- [ ] Add functional Extras and Alarms/Reminders screens.
- [ ] Add a custom app icon and splash assets.
- [ ] Apply palette consistently across all screens.
- [ ] Update README and release notes.

Checkpoint: every visible navigation item has a working screen and branding appears in launcher.

## Phase 5 — Verification and release
- [ ] Run typecheck and all unit tests.
- [ ] Run Expo config validation and Android prebuild.
- [ ] Build Debug APK and verify embedded JS bundle.
- [ ] Install and manually test on Android.
- [ ] Publish APK only after all required checks pass.

## Risks
- Android 13+ notification permission and Android 14+ exact-alarm restrictions can affect delivery; show permission status and do not promise exact timing without OS authorization.
- OCR quality varies by image clarity, language, handwriting and table layout; keep every result editable and provide manual entry.
- React Native native modules must be verified against SDK 54 and the New Architecture before adding them.
- Repeated workflow commits may trigger concurrent APK builds; cancel obsolete runs and publish only the final branch build.
