# Roadmap

The only status board. One row per finished task, newest first.

## Done

| Date       | Feature                                                             | Verified by                        |
| ---------- | ------------------------------------------------------------------- | ---------------------------------- |
| 2026-12-25 | Foundation: theme, Satoshi, icons, UI kit, money, API mock, session | Gate 3, emulator gallery, 73 tests |
| 2026-12-25 | Animated splash screen                                              | Emulator frames, CI green          |
| 2026-12-25 | App name Spark and yellow native splash                             | Config check, CI green             |
| 2026-12-24 | Expo Router skeleton, Biome, CI                                     | CI green                           |

## In Progress

| Change           | Status                                                       |
| ---------------- | ------------------------------------------------------------ |
| `splash-welcome` | Spec written in `openspec/changes/splash-welcome/`, building |

## Backlog

Each item is one OpenSpec change, in build order.

Known gap from foundation: `Screen` has no header with back action and no keyboard avoidance, which the `ui-primitives` spec requires. Fix it in `sign-up`, the first change with forms. Placeholders are removed by the feature that replaces each screen.

1. `splash-welcome`: Welcome screen (splash is done)
2. `sign-up`: Phone, Code, Identity check, Set PIN, Confirm PIN, Ready
3. `log-in`: Log in, Wrong PIN
4. `home-shell`: Tab bar, Home, Notifications
5. `activity`: All activity and the five transaction detail screens
6. `send-receive`: Send money flow, Receive
7. `bill-payments`: Airtime, Data, Electricity
8. `spark-chat`: Chat start, Voice, Approve or decline, PIN, Sent, Pending, Declined
9. `settings`: Settings, Edit profile, Transfer limit, Freeze, Account frozen
