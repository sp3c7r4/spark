# Design

## Decisions

- **D1 Lock, do not forget.** Inactivity and unauthorized lock the session: status `locked`, profile cleared, token and name kept. Only Log out deletes them. Rejected: delete on every end (no board for phone and OTP log in, and no name to greet).
- **D2 One stored token.** `unlock({ token, pin })` swaps it for a new session token written to secure storage. No separate device token yet. Rejected: two tokens, more surface for no board.
- **D3 Name beside the token.** First name in secure storage under its own key, not plain storage.
- **D4 The server counts tries.** The mock counts wrong PINs per token and returns tries left. The screen builds the copy from the number, never from server text.
- **D5 Routing without a new guard.** `/login` redirects to `/welcome` unless status is `locked`. Splash and Welcome choose their target from the status.
- **D6 Forgot PIN reuses `/phone`.** The backend decides whether a known number is recovery. Noted for the live adapter.

## Routes
`/login` (no session, only when `locked`), `/welcome`, `/phone`. No new paths, no params, no deep link.

## State
`stores/session.ts`: add `firstName: string | null` (remembered), `signOut(reason)` locks for `inactivity` and `unauthorized`, clears for `user`, `unlock(profile, token)` is `signIn`. Secure storage: `spark.session.token`, `spark.session.name`. Nothing persisted in plain storage. PIN never in a store.

## API
`auth.unlock({ token, pin }) -> { profile, sessionToken }`. Errors: `validation` with `triesLeft`, `locked` with `retryAfterSeconds`, `rejected` (device not recognised), `timeout`, `network`, `unavailable`. Not idempotent-keyed: it moves no money. A timeout is shown as a failure with Try again, and uses no try.

## UI
Board: "Wrong PIN" (light; dark follows the theme). States: idle, wrong PIN, locked, offline or timeout with Try again, checking (pad disabled), notice from inactivity.

## Acceptance checks
- AC1 Mock: right PIN returns profile and token, wrong shows 2 then 1 tries left, third locks 900 s, lock holds for the right PIN, the sign-up PIN works, dev PIN 4829 works for an unknown token.
- AC2 Session: inactivity and unauthorized keep token and name, set `locked`; user logout clears both; restore loads the name.
- AC3 Screen: greets by name, auto checks on 4th digit, success signs in, wrong PIN copy and clear, lockout disables pad, failures offer Try again without using a try, no PIN in any store or storage.
- AC4 Routing: Log in redirects to Welcome without a remembered user, Splash and Welcome targets, Log out goes to Welcome, Forgot PIN goes to `/phone`.
- AC5 Notice shows for inactivity and unauthorized only.
- AC6 Emulator, light and dark, wrong PIN, lockout, full return-to-Home flow.
