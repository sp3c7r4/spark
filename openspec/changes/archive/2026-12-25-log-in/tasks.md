# Tasks

## 1. API and state
- [x] 1.1 `triesLeft` on `ApiError`, `auth.unlock` type, mock with counting and lockout, tests (AC1)
- [x] 1.2 Secure name storage, session `firstName`, lock on inactivity and unauthorized, tests (AC2)

## 2. Screen and routes
- [x] 2.1 `components/login/login-screen.tsx` and `app/(auth)/login.tsx`, tests (AC3, AC5)
- [x] 2.2 Splash and Welcome targets, Log out, Forgot PIN, tests (AC4)

## 3. Validate and review
- [x] 3.1 Gate 3 chain, emulator (AC6)
- [x] 3.2 Fresh-context review
- [x] 3.3 Archive, ROADMAP, CLAUDE.md decisions

## Validation

Provenance: same session built it, three fresh-context reviewers checked it (round 1).

- `npx biome ci .`: pass (123 files).
- `npm run typecheck`: pass.
- `npm test`: 27 suites, 303 tests pass.
- `npx expo export --platform android`: pass, `dist/` deleted. `npx expo-doctor`: 20/20.
- `openspec validate log-in --strict`: valid (before archive).
- Dash search over CLAUDE.md, docs, the change, components, app, lib, stores, services: no hits.
- Emulator, light and dark: Log in with and without a remembered name, wrong PIN (2 tries left), lockout (15 minutes), right PIN to Home, restart greets "Welcome back, Satar", Log out to Welcome. The right-PIN path was run before the redirect fix. After it, only the unit test "stays quiet while Home opens" covers it, not the emulator.
- Mutations the reviewer found uncaught (pad not disabled, unlock using the session-reporting path) are now caught. Re-checked these two by hand.

## Review

Round 1: spec conformance CHANGES REQUESTED (redirect race, stale docs), test honesty CHANGES REQUESTED (no Splash test, vacuous unauthorized test, pad and wait text unproven), commands PASS. Fixed: Log in redirects only when signed out, root layout picks Log in or Welcome by status, Splash test, unauthorized test, lockout tests, notice tests, no-token test. Backlog: live server must count wrong PINs per account, live adapter must read the token only when signed in, a dead token (server says unauthorized on unlock) needs a distinct error so Log in can forget the device.
