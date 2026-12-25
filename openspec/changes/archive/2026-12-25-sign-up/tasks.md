# Tasks

## 1. Shared UI

- [x] 1.1 `Screen`: `onBack`, `stepLabel`, `tone="soft"`, keyboard avoidance, with tests (AC1)
- [x] 1.2 `TextField`: `prefix` and `fill="surface"`. `Checkbox`. `CodeInput`. `PinDots` and `PinPad hideDots`. Disabled look of primary and accent buttons. With tests (AC2)

## 2. Logic

- [x] 2.1 `lib/phone.ts`, `lib/identity.ts`, `lib/pin.ts` with tests first (AC3)
- [x] 2.2 `lib/use-countdown.ts` with a fake timer test (AC7)

## 3. API and state

- [x] 3.1 Add the `locked` error kind and the sign-up types (AC4)
- [x] 3.2 Mock `auth.*` and `account.getDetails`, wire them through `createApi`, with tests (AC4)
- [x] 3.3 `stores/signup.ts` with tests (AC5)
- [x] 3.4 Install `expo-clipboard` with `npx expo install`

## 4. Screens

- [x] 4.1 Phone and the Welcome reset (AC6, AC11)
- [x] 4.2 Code (AC7)
- [x] 4.3 Identity (AC8)
- [x] 4.4 PIN with both stages, remove `/pin-confirm` (AC9)
- [x] 4.5 Ready in `(app)`, with Copy and Share (AC10)
- [x] 4.6 Move the open questions to decisions in `CLAUDE.md`, update `docs/ROADMAP.md`

## 5. Validate and review

- [x] 5.1 Gate 3 with emulator screenshots, light and dark, and a failure state (AC12)
- [x] 5.2 Fresh-context review: spec conformance, test honesty, and a command lane for the sensitive data rules
- [x] 5.3 Update `docs/DEFERRED.md` with the SMS autofill check

## Validation

Run on 2026-12-25 after the review fixes, from the repo root.

| Step                                         | Result                                                    |
| -------------------------------------------- | --------------------------------------------------------- |
| `npx biome ci .`                             | pass, 1 s                                                 |
| `npm run typecheck`                          | pass, 12 s                                                |
| `npm test`                                   | 24 suites, 275 tests, all pass                            |
| `npx expo export --platform android`         | pass, 21 s, `dist/` deleted                               |
| `npx expo-doctor`                            | 20/20 checks passed, no warnings                          |
| `openspec validate sign-up --strict`         | Change 'sign-up' is valid                                 |
| `rg -n "[\x{2014}\x{2013}]"` on touched files | no hits                                                |
| Dev processes                                | Metro stopped by pid, port 8081 free                      |
| New dependency                               | `expo-clipboard ~58.0.4`, named in the proposal and design |

Emulator (Pixel_8, Expo Go), light and dark, all five steps screenshotted and compared with the boards: Phone, Code, Identity, Set PIN, Enter it once more and Ready match in layout, copy and colours. Bolt path on the Ready card is identical to the board's. Differences: Back is a round 44 point button and the step label is part of the real header (the board is static); the floating Expo Go gear overlaps "n of 5" in screenshots only. Failure states captured: wrong code, weak PIN. Footer sits above the keyboard on Code. Full flow Welcome to Home passed after the review fixes, with no redirect or flash between PIN and Ready. Copy shows "Copied". Share and the lockout screens are covered by tests only.

Skipped by choice, tracked in `docs/DEFERRED.md`: SMS autofill and the keyboard on a real phone.

## Review

Fresh context, three lanes (spec conformance, test honesty, command lane). Round 1 requested changes. Fixed: new idempotency key after a refused request, signup reset moved to PIN screen unmount, Welcome reset on focus (not only mount), spec wording for the "5 of 5" label and the PIN kept after unavailable or unknown failures, and tests for the identity lockout, countdown restart, mismatch, refusal key, leftover PIN and the unmount reset. Left in the Backlog: see `docs/ROADMAP.md`.
