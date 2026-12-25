# Roadmap

The only status board. One row per finished task, newest first.

Checks skipped on purpose until the app is done are tracked in `docs/DEFERRED.md`.

## Done

| Date       | Feature                                                             | Verified by                                           |
| ---------- | ------------------------------------------------------------------- | ----------------------------------------------------- |
| 2026-12-25 | Log in: PIN screen, wrong PIN, lockout, lock on inactivity          | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Sign-up: Phone, Code, Identity, Set and confirm PIN, Ready          | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Welcome screen: floating hero and icons, soft button, reduce motion | Gate 3, emulator light and dark, 95 tests             |
| 2026-12-25 | Foundation: theme, Satoshi, icons, UI kit, money, API mock, session | Gate 3, emulator gallery, 73 tests                    |
| 2026-12-25 | Animated splash screen                                              | Emulator frames, CI green                             |
| 2026-12-25 | App name Spark and yellow native splash                             | Config check, CI green                                |
| 2026-12-24 | Expo Router skeleton, Biome, CI                                     | CI green                                              |

## In Progress

Nothing. Next: `home-shell`.

## Backlog

Each item is one OpenSpec change, in build order.

Placeholders are removed by the feature that replaces each screen.

1. `home-shell`: Tab bar, Home, Notifications
2. `activity`: All activity and the five transaction detail screens
3. `send-receive`: Send money flow, Receive
4. `bill-payments`: Airtime, Data, Electricity
5. `spark-chat`: Chat start, Voice, Approve or decline, PIN, Sent, Pending, Declined
6. `settings`: Settings, Edit profile, Transfer limit, Freeze, Account frozen

Small items found in the `sign-up` review, to pick up inside the feature that owns them:

- Terms and Privacy pages. The sign-up checkbox shows them as plain text for now.
- Live adapter must map server field errors to fixed app copy, never raw server text.
- Validate the `id` deep link param on the transaction detail screen when it is built.
- Mock: the 5th wrong code returns `locked` straight away, and `timeoutNext` only affects `createAccount` and `transfer`.
- Tests to add: pinned footer above the keyboard, route file smoke tests, lockout lifting after the wait.
- Live server must count wrong PINs per account (the mock counts per token and resets on reload).
- Live adapter must attach the stored token only while signed in, because inactivity leaves it in secure storage.
- A dead token on unlock needs its own error so Log in can forget the device instead of trapping the user.
- Mock quirk: `unlock` has a dev PIN `4829` for tokens it has not seen.
- Gray box behind the wordmark on Welcome and Log in in some emulator screenshots (not seen after a re-render).
