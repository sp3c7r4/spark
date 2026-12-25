# Proposal

## Why

The Settings tab is a placeholder. People need to see and change their transfer limit, freeze the account if they lose their phone, edit what Spark calls them, and log out. Limits and freezing are safety features that gate money, so they take the PIN and must hold across Send, Airtime, Data and Electricity.

## What Changes

- Build Settings from the board: profile row, Transfer limit, Freeze account, Log out, and the version.
- Build Edit profile: a nickname and email you can change, the full name and phone shown read-only.
- Build Transfer limit: amount, a "used today" bar, four presets, then the PIN sheet.
- Build Freeze account: confirm, PIN, the "Your account is frozen" screen, and Unfreeze (PIN).
- Add `limits.get` and `limits.set`, and `account.freeze`, `account.unfreeze` and `account.updateProfile` to the API service and mock.
- Add `nickname` and `email` to the profile. A freeze or a profile edit updates the session profile.

## Capabilities

### New Capabilities
- `settings`: the Settings list and Log out.
- `edit-profile`: the Edit profile screen.
- `transfer-limit`: the Transfer limit screen.
- `freeze`: Freeze, the frozen state and Unfreeze.

### Modified Capabilities
- `api-service`: limits, freeze and profile calls.
- `app-state`: the session profile is replaced after a freeze or an edit.

## Impact

- Routes: the Settings tab shows the list. New `(app)` routes `/profile`, `/limit` and `/freeze`, all needing a session, no params, no deep links.
- Decisions taken for you (change them if you disagree): Change PIN and Help rows are left out (no screens); raising the limit and unfreezing take the PIN only, with the board's "text you a code" copy changed to "ask for your PIN"; no frozen banner on Home; the photo, change-number and contacts features are left out because they need packages or a screen the boards don't have.
- Dependencies: none.
- Security: the PIN goes in one request each, is never logged or stored, and uses the same wrong-PIN count and lockout as payments. Fresh-context review (three lanes) at Gate 4.
