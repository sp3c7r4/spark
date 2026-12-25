# Roadmap

The only status board. One row per finished task, newest first.

Checks skipped on purpose until the app is done are tracked in `docs/DEFERRED.md`.

## Done

| Date       | Feature                                                             | Verified by                                           |
| ---------- | ------------------------------------------------------------------- | ----------------------------------------------------- |
| 2026-12-25 | Sign-up: Phone, Code, Identity, Set and confirm PIN, Ready          | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Welcome screen: floating hero and icons, soft button, reduce motion | Gate 3, emulator light and dark, 95 tests             |
| 2026-12-25 | Foundation: theme, Satoshi, icons, UI kit, money, API mock, session | Gate 3, emulator gallery, 73 tests                    |
| 2026-12-25 | Animated splash screen                                              | Emulator frames, CI green                             |
| 2026-12-25 | App name Spark and yellow native splash                             | Config check, CI green                                |
| 2026-12-24 | Expo Router skeleton, Biome, CI                                     | CI green                                              |

## In Progress

Nothing. Next: `log-in`.

## Backlog

Each item is one OpenSpec change, in build order.

Placeholders are removed by the feature that replaces each screen.

1. `log-in`: Log in, Wrong PIN
2. `home-shell`: Tab bar, Home, Notifications
3. `activity`: All activity and the five transaction detail screens
4. `send-receive`: Send money flow, Receive
5. `bill-payments`: Airtime, Data, Electricity
6. `spark-chat`: Chat start, Voice, Approve or decline, PIN, Sent, Pending, Declined
7. `settings`: Settings, Edit profile, Transfer limit, Freeze, Account frozen

Small items found in the `sign-up` review, to pick up inside the feature that owns them:

- Terms and Privacy pages. The sign-up checkbox shows them as plain text for now.
- Live adapter must map server field errors to fixed app copy, never raw server text.
- Validate the `id` deep link param on the transaction detail screen when it is built.
- Remove the hardcoded mock token in `app/(auth)/login.tsx` when real log-in lands.
- Mock: the 5th wrong code returns `locked` straight away, and `timeoutNext` only affects `createAccount` and `transfer`.
- Tests to add: pinned footer above the keyboard, route file smoke tests, lockout lifting after the wait.
