# Daily Life Planner

**Plan your day. Organize your life.**

A personal routine and task planner created by **samrat-smju**.

## Current foundation

- Expo + React Native + TypeScript mobile app
- Daily task list with title, description, category, date and time
- Mark tasks complete / incomplete
- Local persistence on the device
- Unit tests for task-domain rules
- GitHub Actions checks for pull requests and pushes

## Planned product roadmap

- Calendar views (daily, weekly and monthly)
- Class routines, exam planner and deadlines
- Recurring activities, alarms and scheduled notifications
- Image-to-activity extraction with user review before saving
- Light, dark, system and selectable color themes
- Guest mode and optional Google sign-in / Drive backup

Cloud backup, AI image extraction and native alarm scheduling require separate integrations and are not represented as completed in this starter.

## Run locally

Requires Node.js LTS and Expo Go or an Android development environment.

```bash
npm install
npx expo start
```

Run tests:

```bash
npm test
```

Type-check:

```bash
npm run typecheck
```

## Developer

Created by [samrat-smju](https://github.com/samrat-smju).
