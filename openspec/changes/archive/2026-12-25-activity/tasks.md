# Tasks

## 1. Logic
- [x] 1.1 `lib/date` `dateTime`, tests
- [x] 1.2 API types, mock history and `getTransaction`, tests (AC1)

## 2. Screens
- [x] 2.1 Move `ActivityRow` to `components/activity`, failed row balance, Home test update (AC4)
- [x] 2.2 `components/activity/activity-screen.tsx` and `app/(app)/activity.tsx`, tests (AC2)
- [x] 2.3 `components/activity/transaction-screen.tsx` and `app/(app)/transaction/[id].tsx`, tests (AC3)

## 3. Validate and review
- [x] 3.1 Gate 3 chain, emulator (AC5)
- [x] 3.2 Fresh-context review
- [x] 3.3 Archive, ROADMAP

## Validation

Provenance: same session built it. Logic tests were written next to the code, not shown red first.

- `npx biome ci .`: pass (143 files).
- `npm run typecheck`: pass.
- `npm test`: 35 suites, 429 tests pass (after the review fixes).
- `npx expo export --platform android`: pass, `dist/` deleted. `npx expo-doctor`: 20/20.
- `openspec validate activity --strict`: valid.
- Dash search over the change, components, app, lib, stores, services, theme, docs, CLAUDE.md: no hits.
- Dependencies: none added.
- Mutations tried by hand and caught: weak id check, Share shown while pending, session ID leaked into the receipt, meter token copied with spaces, filter swapped, unknown id shown as an error.
- Emulator, light: Activity list, money in detail (airtime), pending (no Share button, GTBank message), failed (Zenith Bank message), electricity (meter token). Dark: Activity list and the pending detail. The theme setting on the emulator was Light, I switched it to dark for the check and set it back to Light.
- Not run on the emulator: Copy to the real clipboard, the Share sheet, the error and not found states, the Money in and Money out filters (unit tested).
- Report issue is not built, on purpose (the designer left that screen out).

## Review

Round 1, fresh context (two subagents, read-only): spec conformance CHANGES REQUESTED (no blockers, balance card work was not in the change docs), test honesty CHANGES REQUESTED (no blockers, 2 majors in tests). Fixed: the balance card artwork and baseline are now recorded in the proposal and the home spec; Home encodes the transaction id like Activity does; the route param type says it may be a list; new tests for a late reply landing after a newer load (detail screen), a positive control and a trailing newline for the bad id check, the session ID read from the API for the receipt, copy timing at 1 and 2 seconds, logs checked for the reference too, and the empty Money out message. The stale reply guard on the Activity screen only matters after unmount (Try again is not offered while loading), so it has no separate test. Backlog items are in `docs/ROADMAP.md`.
