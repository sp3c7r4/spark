# Design

## Context

Boards: `Phone`, `Code`, `Identity`, `Pin`, `PinConfirm`, `Ready`. They are light only, 390 by 844, on the soft page background. Dark is derived from the tokens, as with Welcome. `Pin` and `PinConfirm` are the same component in two stages.

## Decisions

- **D1. One `/pin` route with two stages.** The first PIN lives in that screen's state only. A second route would have to hand it over through a URL or a store, which the rules forbid. `/pin-confirm` was a placeholder and is removed.
- **D2. The account is created at the PIN step, and the user is signed in right there.** `createAccount` returns a profile and token, the session store writes the token to secure storage and flips to signed in, and the app then opens `/ready`. The token is never held in a screen or store. Rejected: holding the token until "Go to Home", which keeps a credential in memory for no reason.
- **D3. `ready.tsx` moves to `app/(app)/`.** Signed-in screens live there, so the root guard allows it. Folder groups are not in the URL, so `/ready` is unchanged. Ready reads the profile first name from the session and loads number, bank and name from `account.getDetails()`. The details are not copied into a store.
- **D4. A `signup` store in memory.** Fields: `phone` (E.164), `phoneInput` (as typed, so Back shows it again), `token` (verified-phone token), `firstName`. Actions: `setPhone`, `setVerified`, `setFirstName`, `reset`. It is not persisted. Rejected: route params, which end up in URLs.
- **D5. One guard hook for the steps.** `useSignupGate(step)` returns whether the step may show, and the screen renders a `Redirect` to `/phone` otherwise. Code needs `phone`, identity needs `token`, PIN needs `firstName`. This is the only place the order is enforced.
- **D6. Codes, BVN and PIN stay in component state.** Each screen clears its secret before it awaits the request, and the screens are written so nothing renders or logs them. Errors from the API carry no sent values.
- **D7. Validation is pure and tested.** `lib/phone.ts`, `lib/identity.ts` (BVN and date of birth), `lib/pin.ts` (weak PIN rule, from the board), `lib/use-countdown.ts`. The server is still the authority, the client only avoids pointless requests.
- **D8. Lockouts come from the server.** A new `locked` error kind carries `retryAfterSeconds`. The client counts nothing itself except the 60 second resend timer, which is a courtesy to the user. The mock implements the limits (5 wrong codes, 3 resends, 3 failed BVN checks) so the screens can be exercised.
- **D9. Header lives in `Screen`.** New props `onBack` and `stepLabel`, `tone="soft"` for the page background, and `KeyboardAvoidingView` around body and footer. Foundation promised these.
- **D10. Auth fields are white on the soft page.** `TextField` gets `fill="surface"` and `prefix`. Default behaviour is unchanged.
- **D11. `PinPad` shows its dots by default and can hide them.** The sign-up screens draw `PinDots` in the board's pill and give the keypad `hideDots`. The screen resets the pad by changing its `key`.
- **D12. Copy uses `expo-clipboard`, Share uses React Native's `Share`.** `expo-clipboard` is bundled in Expo Go and has no permission prompt. Approved by the user.
- **D13. Creating the account retries safely.** The PIN screen makes one idempotency key per mount. A timeout shows a message that the account may exist and Try again reuses the key.
- **D14. Terms and Privacy are styled text, not links.** There are no legal pages yet. Backlog item.

Rejected: a multi-step form in one screen with internal steps (loses native back and the board's per-step header), and storing the BVN to allow Back from PIN (forbidden).

## Mock behaviour

For development only, and documented here so screens can be tried: code `123456` is right and any other is wrong, BVN `22222222222` matches (first name Satar, any real date of birth), any other BVN does not. Limits: 5 wrong codes lock for 900 seconds, a 4th resend is refused, 3 failed BVN checks lock for 900 seconds. The existing mock controls (`failNext`, `timeoutNext`) apply to every call.

## Routes

| Path | Params | Session | Where | Deep link |
| ---- | ------ | ------- | ----- | --------- |
| `/phone` | none | signed out | auth stack, after Welcome | `spark://phone` |
| `/otp` | none | signed out, needs phone | auth stack | redirects to `/phone` without progress |
| `/identity` | none | signed out, needs verified phone | auth stack | redirects to `/phone` without progress |
| `/pin` | none | signed out, needs first name | auth stack | redirects to `/phone` without progress |
| `/ready` | none | signed in | app stack, no back button | none |

`/pin-confirm` is removed.

## State

- `signup` store as in D4: memory only, never persisted, reset when Welcome opens and when the account is created.
- `session`: unchanged. `signIn` is called by the PIN screen.
- Never stored: code, BVN, PIN. Not even in the signup store.

## API

Types live in `services/api/types.ts`.

| Method | Request | Response | Errors |
| ------ | ------- | -------- | ------ |
| `auth.requestOtp` | `{ phone }` | `{ resendInSeconds }` | `network`, `timeout`, `validation` (phone), `locked` (resend limit), `unavailable` |
| `auth.verifyOtp` | `{ phone, code }` | `{ token }` | `validation` (code), `locked`, `network`, `timeout` |
| `auth.verifyBvn` | `{ token, bvn, dateOfBirth }` (ISO date) | `{ firstName }` | `validation` (bvn), `locked`, `network`, `timeout` |
| `auth.createAccount` | `{ token, pin, idempotencyKey }` | `{ profile, sessionToken }` | `rejected` (token expired), `network`, `timeout`, `unavailable` |
| `account.getDetails` | none | `{ accountNumber, bankName, accountName }` | `unauthorized`, `network`, `timeout` |

Timeouts: `timeout` on `createAccount` is shown as "may already be created" with the same key on retry, never as a failure. Other timeouts show the plain message and a retry. No sign-up call logs or echoes its input.

## UI

- Boards cloned: `Phone`, `Code`, `Identity`, `Pin`, `PinConfirm`, `Ready` (light). Dark is checked against the same layout.
- States per screen: busy button while a request runs, inline field errors, a banner above the button for network and server errors, locked (button disabled with the wait), and on Ready a loading skeleton and an error view.
- Offline: the app-wide offline banner is only in `(app)`, so sign-up screens show the request error "No connection. Check your internet and try again."
- Accessibility: labels on every field, `accessibilityLiveRegion` on errors, checkbox role and state, 44 point targets, PIN dots announced as counts.

## Order of work

1. Shared UI: Screen header and keyboard, TextField prefix and fill, Checkbox, CodeInput, PinDots, PinPad `hideDots`.
2. Logic: `lib/phone`, `lib/identity`, `lib/pin`, `lib/use-countdown`.
3. API types, errors (`locked`), mock, `signup` store.
4. Screens: Phone, Code, Identity, PIN, Ready, then remove `/pin-confirm` and move Ready.
5. Gate 3 and the review.

## Acceptance checks

- AC1. `Screen` shows a Back button and a step label only when given, and a footer stays rendered with the keyboard handling in place. (component)
- AC2. `TextField` prefix and surface fill, `Checkbox` role and state, `CodeInput` digits only and cell activity, `PinDots` count. (component)
- AC3. Phone parsing and grouping, BVN and date rules including under 18 and 31 / 02, weak PIN rule on 1111, 1234, 4321, 0123, 9876 and acceptance of 2705. (unit)
- AC4. Mock API: right code gives a token, wrong code is a validation error, 5 wrong codes lock for 900 seconds, 4th resend is locked, BVN match and mismatch, `createAccount` twice with one key gives one account, a bad token is rejected, no error contains a sent value. (unit)
- AC5. `signup` store holds only the four fields, resets, and is not persisted. (unit)
- AC6. Phone screen: gating on number and consent, grouping, request made once, failure message shown. (component)
- AC7. Code screen: wrong code clears cells and shows the message, countdown ticks, resend after zero, locked disables Continue. (component, fake timers)
- AC8. Identity screen: gating, date mask and errors, no match message, BVN field empty and state free of it after submit. (component)
- AC9. PIN screen: weak, mismatch, match path, 280 ms pause, timeout message and same key on retry, no PIN left in state or API call logs. (component)
- AC10. Ready: details, Copy puts the plain number on the clipboard and shows Copied, Share, loading and error, no back button. (component)
- AC11. Guard: code, identity and PIN redirect to `/phone` without progress, Welcome clears the store. (component)
- AC12. Emulator: all five steps in light and dark compared to the boards, plus one error state, and the full path to Home. (Gate 3)

## Risks

- After `signIn` the root guard swaps the auth and app stacks before `/ready` opens, and the swap might show Home for a frame. Check on the emulator and use a redirect if needed.
- The hidden code input must keep focus on Android when the user taps the cells. Check on the emulator.
- Autofill of the SMS code cannot be tested in Expo Go on the emulator. Deferred, listed in `docs/DEFERRED.md`.

## Open questions

None remaining. The OTP, resend and BVN failure behaviour is settled in the spec, and moves to "Decisions made by the user" in `CLAUDE.md` with this change.
