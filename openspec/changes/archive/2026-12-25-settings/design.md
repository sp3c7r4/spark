# Design

## Decisions

- **D1 PIN for limit, freeze and unfreeze.** Same sheet, same count and lock as payments (one shared counter in the mock). Raising the limit and unfreezing have no code screen on the boards, so they ask only for the PIN, and the copy says so. Backlog: a code step when the backend has one.
- **D2 Limit is service state.** `limits.get` gives the limit, used today and the presets. The screen never works out "used". The mock derives used from Activity, the same way payments do (see `send-receive`).
- **D3 Freeze is account state.** `profile.accountState` is the one flag. The service refuses money-out calls while it is `frozen`. Forms read the flag only to say why Continue is off.
- **D4 No new store.** Freeze, unfreeze and update return the new profile and `session.setProfile` replaces it.
- **D5 Left out on purpose.** Change PIN and Help (no screens), photo change (needs a package), phone change (needs a code screen), the code step for raising a limit or unfreezing. All go to the Backlog.
- **D6 Version.** Shown from the app config.

## Routes
Settings tab (`settings`), `/profile`, `/limit`, `/freeze` in `(app)`, need a session, no params, no deep link. Back goes to Settings. Android Back closes the PIN sheet first.

## State
No store. `session.profile` is replaced after freeze, unfreeze and update. The limit screen keeps the typed value in screen state. The PIN lives in the pad. Nothing persisted.

## API
`limits.get()`, `limits.set({dailyKobo, pin})`, `account.freeze({pin})`, `account.unfreeze({pin})`, `account.updateProfile({nickname, email})`. Errors: `validation` (tries left, field errors), `locked`, `rejected`, `timeout`, `network`, `unavailable`, `unauthorized`.

## UI
Boards: Settings, Edit profile, Transfer limit, Freeze, Frozen (light and dark). States: loading, load error, dirty and clean save, saved, bad email, wrong PIN, locked, failure, frozen, thawed.

## Order of work
1. API types, mock, tests. 2. Settings list. 3. Edit profile. 4. Transfer limit. 5. Freeze. 6. Validate.

## Acceptance checks
- AC1 Mock: limits get and set, PIN rules, freeze blocks transfers and bills, unfreeze, profile update validation.
- AC2 Settings: rows, limit text, Log out, errors.
- AC3 Edit profile: read only fields, dirty and clean, bad email, saved, error keeps text.
- AC4 Limit: presets, used and left, raise and lower notes, PIN sheet, saved, wrong PIN, refusal.
- AC5 Freeze: confirm, cancel, PIN, frozen screen, unfreeze, wrong PIN.
- AC6 Session profile updated after each change.
- AC7 Emulator light and dark.
