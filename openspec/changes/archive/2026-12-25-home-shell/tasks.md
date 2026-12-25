# Tasks

## 1. Logic
- [x] 1.1 `lib/date.ts` greeting, day label, clock, tests (AC1)
- [x] 1.2 API types and mock for activity and notifications, guard, tests (AC2)
- [x] 1.3 `stores/notifications.ts`, reset from `session.signOut`, tests (AC3)

## 2. Screens
- [x] 2.1 `components/ui/tab-bar.tsx` wired in `app/(app)/(tabs)/_layout.tsx`, tests (AC4)
- [x] 2.2 `components/home/*` and `app/(app)/(tabs)/index.tsx`, tests (AC5)
- [x] 2.3 `components/notifications/*`, `app/(app)/notifications.tsx` and stack entry, tests (AC6)

## 3. Validate and review
- [x] 3.1 Gate 3 chain, emulator (AC7)
- [x] 3.2 Fresh-context review
- [x] 3.3 Archive, ROADMAP

## Validation

Provenance: same session built it. Logic tests were written next to the code, not shown red first.

- `npx biome ci .`: pass (139 files). Numbers above are from the run after the review fixes.
- `npm run typecheck`: pass.
- `npm test`: 33 suites, 380 tests pass (after the review fixes, three full runs in a row, no flaky test).
- `npx expo export --platform android`: pass, `dist/` deleted. `npx expo-doctor`: 20/20.
- `openspec validate home-shell --strict`: valid.
- Dash search over the change, components, app, lib, stores, services, theme, docs, CLAUDE.md: no hits.
- Dependencies: none added (`expo-clipboard` was already installed). One 25 KB image added.
- Emulator, light and dark: Home (loaded, balance hidden, tab bar, tab switch to Spark), Notifications (list with unread dots, row opens its placeholder route and drops the count, Mark all read hides the button), Notifications empty state. To get past Log in without a full sign-up, I temporarily patched `restore()` and the mock (both reverted, `git diff` shows only the intended changes).
- Not run on the emulator: the Home error state with Try again (unit tested), a real device Copy to clipboard (unit tested with the clipboard mocked), loading skeletons.
- Differences from the boards: the Today rows in the mock show the same time (clamped to "now" so they are never in the future); the Expo Go gear overlay covers the bell and Mark all read in screenshots (Expo Go artifact); white text on the yellow card follows the board but is low contrast (about 1.5 to 1, see Backlog); placeholder screens (Spark, Settings) are white in dark mode, so the tab bar fade looks wrong over them until they are built.

## Review

Round 1, fresh context (two subagents, read-only): spec conformance CHANGES REQUESTED (minor only), test honesty CHANGES REQUESTED (3 majors, all test gaps). Fixed: an unknown notification target now does nothing instead of opening Settings; the Adaeze notification says ₦15,060 like its activity row; hidden balance reads as one string "₦••••••"; Home drops a reply that lands after it closed; a failed mark read undoes only its own item; shared `initials` helper used everywhere; new tests for reset on all three session end reasons, a failed mark after reset, an independent failure of one of two marks, "account number not logged" (console spies), the accent fill and 44 point size of tab buttons, and a settle step before the negative "Copied" check. Mutations the reviewer found uncaught (skip reset for unauthorized, log the account number) were re-tried by hand and are now caught. The reset-after-failed-mark mutation is now equivalent, because the rollback reads the current list, so there is nothing left to leak. Backlog items are in `docs/ROADMAP.md`.
