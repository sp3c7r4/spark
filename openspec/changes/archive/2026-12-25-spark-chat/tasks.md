# Tasks

## 1. Logic
- [x] 1.1 Chat types and mock, sensitive text check, tests (AC1)
- [x] 1.2 Inline pending option on `usePaymentFlow`, tests (AC2)

## 2. Screens
- [x] 2.1 Start, Listening and the question reply, tests (AC3)
- [x] 2.2 Review card, Edit, Decline, PIN, tests (AC4, AC5)
- [x] 2.3 Sent, Pending, Declined cards and frozen or over-limit reply, tests (AC5, AC6)

## 3. Validate and review
- [x] 3.1 Gate 3 chain, emulator (AC7)
- [x] 3.2 Fresh-context review (spec, tests, commands)
- [x] 3.3 Archive, ROADMAP

## Validation
- biome ci clean, typecheck pass, 52 suites pass, `expo export --platform android` pass (dist deleted), expo-doctor 20/20, `openspec validate --all --strict` 24/24, no dashes in new files.
- Emulator (Pixel_8, Expo Go): start, Listening, Review, PIN, Sent checked in light; Review and Sent in dark. Pending, Declined, frozen, over-limit, wrong PIN and lock are covered by tests only, not seen on the device.
- Mutation checks caught: skipped sensitive check (app and mock), wrong pay amount, wrong PIN-sheet total, Edit not resetting the flow, dropped note, wrong Sent total.

## Review (one round, fresh context)
- Fixed: Edit and Decline ignored while a payment is in flight, Edit disabled while busy; a message sent over a Pending card is refused with a notice; a late transcript after Cancel is ignored; start text no longer mentions photos.
- Not fixed: the amount parser takes the first number ("5 million" reads as 5), a draft only shows the quote so the user catches it; the digit check ignores only spaces and dashes as specified (dots or brackets between digits pass); two recents with the same first name would pick the first.
