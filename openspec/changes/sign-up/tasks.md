# Tasks

## 1. Shared UI

- [ ] 1.1 `Screen`: `onBack`, `stepLabel`, `tone="soft"`, keyboard avoidance, with tests (AC1)
- [ ] 1.2 `TextField`: `prefix` and `fill="surface"`. `Checkbox`. `CodeInput`. `PinDots` and `PinPad hideDots`, with tests (AC2)

## 2. Logic

- [ ] 2.1 `lib/phone.ts`, `lib/identity.ts`, `lib/pin.ts` with tests first (AC3)
- [ ] 2.2 `lib/use-countdown.ts` with a fake timer test (AC7)

## 3. API and state

- [ ] 3.1 Add the `locked` error kind and the sign-up types (AC4)
- [ ] 3.2 Mock `auth.*` and `account.getDetails`, wire them through `createApi`, with tests (AC4)
- [ ] 3.3 `stores/signup.ts` with tests (AC5)
- [ ] 3.4 Install `expo-clipboard` with `npx expo install`

## 4. Screens

- [ ] 4.1 Phone and the Welcome reset (AC6, AC11)
- [ ] 4.2 Code (AC7)
- [ ] 4.3 Identity (AC8)
- [ ] 4.4 PIN with both stages, remove `/pin-confirm` (AC9)
- [ ] 4.5 Ready in `(app)`, with Copy and Share (AC10)
- [ ] 4.6 Move the open questions to decisions in `CLAUDE.md`, update `docs/ROADMAP.md`

## 5. Validate and review

- [ ] 5.1 Gate 3 with emulator screenshots, light and dark, and a failure state (AC12)
- [ ] 5.2 Fresh-context review: spec conformance, test honesty, and a command lane for the sensitive data rules
- [ ] 5.3 Update `docs/DEFERRED.md` with the SMS autofill check

## Validation

Not run yet.
