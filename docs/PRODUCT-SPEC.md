# Daily Life Planner — Product Upgrade Specification

## Objective
Turn the existing Expo Android-first planner into a polished, reminder-first personal organizer. The app must feel like a daily agenda, not only a checklist. Existing local task data must remain readable and users must be able to use core planning features offline.

## Capability map
| Module | Responsibility | Depends on |
|---|---|---|
| daily-agenda | Today overview, upcoming events, completion state, quick actions | task-store |
| task-reminders | Notification permissions, scheduling, cancellation, snooze, reminder status | task-store |
| calendar-time | Native calendar selection and wheel-style time selection | daily-agenda |
| class-timetable | Weekly timetable CRUD, class recurrence, timetable view | task-store, task-reminders |
| image-import | Image selection, OCR, editable extraction review, sorting into entries | class-timetable, task-store |
| extras-exams | Fully functional extras and exam management views | task-store |
| design-system | Custom palettes, theme persistence, app icon and splash identity | all screens |
| settings-data | Permissions, backup/export, local data controls | task-store |

Build order: design-system + task-store → daily-agenda + calendar-time → task-reminders → class-timetable → image-import → extras-exams → settings-data.

## Product behavior and acceptance criteria

### Daily agenda
- App opens to Today, showing date, next upcoming event, a chronological agenda, reminder state, and completion progress.
- Completion is optional and secondary; scheduled events remain visible even when not checked.
- Empty state offers add activity, import timetable/photo, and create class routine.

### Activities and reminders
- Activities support title, notes, category, date, time, optional photo, reminder enabled/disabled, and advance reminder offset.
- Saving or editing an activity schedules or reschedules its local notification; deleting or disabling reminder cancels it.
- Permission denial is explained and the user can open system settings.
- Android notification channel is created before permission prompt.
- Do not claim guaranteed exact alarm delivery if Android exact-alarm permission is unavailable. Use normal scheduled local notifications unless user explicitly enables exact-alarm capability.

### Calendar and time input
- Date is selected using a calendar UI, not a manually typed YYYY-MM-DD field.
- Time is selected with a vertical wheel/roller UI and saved in 24-hour HH:mm format.
- Date and time controls are accessible and show selected values clearly.

### Class timetable
- Users can create, edit and delete class rows with subject, weekday, start/end time, room/location and optional teacher/note.
- Weekly table is grouped Monday through Sunday and sorted by start time.
- Class reminders can be scheduled before each occurrence; recurring scheduling must be bounded and refreshed safely, never create unbounded duplicate notifications.

### Image import and extraction
- User can select or capture a timetable / schedule image.
- OCR output is parsed into candidate rows and sorted by weekday/time where possible.
- Every candidate is editable and must be reviewed/confirmed before it is saved.
- Uncertain date, weekday, or time values are highlighted; never silently invent missing details.
- Preserve the source image with the imported timetable where feasible.
- If OCR cannot read the image, retain the image and offer manual table entry.

### Extras and exams
- Extras is a real working screen with add/edit/delete, category filters and date/time scheduling.
- Exams remain separate and support exam date/time, subject, location and reminder.

### Design system
- Replace the current default lavender-only visual style with a polished, calm, modern interface.
- Offer Light/Dark/System plus multiple named palettes and accent options.
- Persist theme and accent locally and apply consistently to every screen, form, modal and picker.
- Add a real launcher icon and matching splash branding.

### Data and migration
- Preserve existing AsyncStorage task records. New fields are optional with safe defaults.
- Keep guest/offline local storage working.
- Backup export includes activities, timetable and preferences; import validates before replacing data.

## Technical constraints
- Existing stack: Expo SDK 54, React Native 0.81, React 19.1, TypeScript, AsyncStorage.
- Use Expo SDK-compatible native modules and official documentation.
- Notifications are local device notifications; push notifications/cloud sync are out of scope unless separately approved.
- OCR must be on-device or explicitly described if a network service is used. Do not send personal timetable photos to an external service without consent.
- True full-screen alarm behavior is not promised by standard local notifications; alarm-like notifications with sound are the default.

## Quality gates
- Unit tests for parsing, sorting, recurrence/date math, validation and legacy-data migration.
- TypeScript check and Jest tests pass.
- Android prebuild and debug APK build pass.
- Verify generated APK contains the embedded JavaScript bundle and opens without Metro.
- Manual Android verification: permission allowed/denied, notification schedule/cancel, date picker, time wheel, image import, timetable editing, theme persistence.
- Update README with implemented vs deferred capabilities; never advertise unfinished functionality.

## Boundaries
- Always: preserve old data, validate input, review OCR suggestions before saving, run tests/build before release.
- Ask first: cloud accounts/Drive sync, external OCR service, analytics, payment, or a full-screen persistent alarm service.
- Never: claim a feature is implemented before it is built and verified; commit credentials or user photos.
