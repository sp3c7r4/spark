# Proposal

## Why

The sign-up screens are placeholders, so nobody can create an account. Sign-up is the first flow that handles a phone number, a one-time code, a BVN and a PIN, so it is also where the app's rules for sensitive data get their first real test. It is also the first flow with forms, which exposes the missing header and keyboard handling in the shared screen scaffold.

## What Changes

- Build the six boards as five steps: Phone, Code, Identity check, Set PIN (create and confirm on one screen) and Ready.
- Add the shared pieces they need: a step header with a back button, keyboard avoidance, a checkbox, a 6 cell code input, PIN dots, a prefix on text fields, and the yellow account card.
- Add sign-up calls to the API service with mocks: request and verify a code, check a BVN, create the account, and read the account details.
- Add a small in-memory sign-up store that carries the phone number, the verified-phone token and the first name between steps. It never holds a code, BVN or PIN.
- Replace the `/pin-confirm` route with the second stage of `/pin`. Ready moves into the signed-in area but keeps the `/ready` path.
- Add `expo-clipboard` for the Copy button.
- Record the OTP, resend and BVN failure behaviour the canvas leaves out.

## Capabilities

### New Capabilities
- `sign-up`: the five steps, their rules, errors and navigation.

### Modified Capabilities
- `api-service`: sign-up calls and a lockout error.
- `app-state`: the sign-up store.
- `ui-primitives`: step header, keyboard handling, checkbox, code input, field prefix, PIN dots.

## Impact

- Routes: `/phone`, `/otp`, `/identity`, `/pin` and `/ready` get real screens. `/pin-confirm` is removed (it was a placeholder nobody links to). The `/ready` path is unchanged.
- Dependencies: `expo-clipboard` (part of Expo Go, about 30 KB of JS, no permission prompt).
- Code: `app/(auth)/*`, `app/(app)/ready.tsx`, `components/signup/`, `components/ui/`, `services/api/`, `stores/signup.ts`, `lib/`.
- Security: this change handles OTP, BVN and PIN. It needs a fresh-context review at Gate 4.
