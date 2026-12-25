# Roadmap

The only status board. One row per finished task, newest first.

Checks skipped on purpose until the app is done are tracked in `docs/DEFERRED.md`.

## Done

| Date       | Feature                                                             | Verified by                               |
| ---------- | ------------------------------------------------------------------- | ----------------------------------------- |
| 2026-12-25 | Welcome screen: floating hero and icons, soft button, reduce motion | Gate 3, emulator light and dark, 95 tests |
| 2026-12-25 | Foundation: theme, Satoshi, icons, UI kit, money, API mock, session | Gate 3, emulator gallery, 73 tests        |
| 2026-12-25 | Animated splash screen                                              | Emulator frames, CI green                 |
| 2026-12-25 | App name Spark and yellow native splash                             | Config check, CI green                    |
| 2026-12-24 | Expo Router skeleton, Biome, CI                                     | CI green                                  |

## In Progress

Nothing. Next: `sign-up`.

## Backlog

Each item is one OpenSpec change, in build order.

Known gap from foundation: `Screen` has no header with back action and no keyboard avoidance, which the `ui-primitives` spec requires. Fix it in `sign-up`, the first change with forms. Placeholders are removed by the feature that replaces each screen.

1. `sign-up`: Phone, Code, Identity check, Set PIN, Confirm PIN, Ready
2. `log-in`: Log in, Wrong PIN
3. `home-shell`: Tab bar, Home, Notifications
4. `activity`: All activity and the five transaction detail screens
5. `send-receive`: Send money flow, Receive
6. `bill-payments`: Airtime, Data, Electricity
7. `spark-chat`: Chat start, Voice, Approve or decline, PIN, Sent, Pending, Declined
8. `settings`: Settings, Edit profile, Transfer limit, Freeze, Account frozen
