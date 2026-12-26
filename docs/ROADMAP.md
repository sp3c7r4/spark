# Roadmap

The only status board. One row per finished task, newest first.

Checks skipped on purpose until the app is done are tracked in `docs/DEFERRED.md`.

## Done

| Date       | Feature                                                                                         | Verified by                                           |
| ---------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 2026-12-26 | Chat voice recording, bill from a photo, chat history; Spark loader; Home shows 10 recent items | Gate 3, fresh-context review, emulator (dark)         |
| 2026-12-25 | Spark chat: type or say it, Review, PIN, Sent, Pending, Declined (voice is a stand-in)          | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Bill payments: Airtime and data, Electricity, review, PIN, results                              | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Send money, Receive                                                                             | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Settings, Edit profile, Transfer limit, Freeze, Account frozen                                  | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Activity: list with filter, one Transaction detail screen, copy, share receipt                  | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Home shell: floating tab bar, Home, Notifications                                               | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Log in: PIN screen, wrong PIN, lockout, lock on inactivity                                      | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Sign-up: Phone, Code, Identity, Set and confirm PIN, Ready                                      | Gate 3, emulator light and dark, fresh-context review |
| 2026-12-25 | Welcome screen: floating hero and icons, soft button, reduce motion                             | Gate 3, emulator light and dark, 95 tests             |
| 2026-12-25 | Foundation: theme, Satoshi, icons, UI kit, money, API mock, session                             | Gate 3, emulator gallery, 73 tests                    |
| 2026-12-25 | Animated splash screen                                                                          | Emulator frames, CI green                             |
| 2026-12-25 | App name Spark and yellow native splash                                                         | Config check, CI green                                |
| 2026-12-24 | Expo Router skeleton, Biome, CI                                                                 | CI green                                              |

## In Progress

Nothing.

## Backlog

Each item is one OpenSpec change, in build order.

Placeholders are removed by the feature that replaces each screen.

Screens are all built. The chat follow-ups (voice, photo, history) are done. Still open: real voice and photo on a phone (see DEFERRED), and `expo-haptics` for iOS key feedback (needs approval).

Also: Chat should say a Pending payment is in Activity with a link.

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

Small items found in the `home-shell` review:

- Balance card text is white on yellow as the board shows it, about 1.5 to 1 contrast. Ask the designer for dark text or a scrim.
- Placeholder screens (Spark, Settings) are white in dark mode, so the tab bar fade looks wrong over them until they are built.
- The mock activity list does not gain the payments made with `transfer`. Add that in `send-receive`.
- A failed mark read puts the dot back with no message. Decide if that needs a toast.
- Home header avatar is its own view (accent fill), not the shared `Avatar`. The Failed chip and avatar badge use literal white. Add a token if more places need it.
- Tests to add: offline banner on Home, tab bar hidden over Notifications (route smoke test), Home bell count dropping after one read (screen level).
- Mock Today rows are clamped to "now", so they all show the same time early in the day.

Small items found in the `activity` review:

- Report issue is left out on purpose (no board). Add it when the designer provides the screen.
- Activity always shows balances and ignores the hide toggle on Home, which lives in Home's own state. Decide if hiding should be app wide.
- Add a test for the real `/transaction/[id]` route file (the param can be a string or a list).
- Data (mobile data) has no Review or PIN boards, unlike Airtime and Electricity.

Small items found in the `bill-payments` review:

- Contacts button on the phone field is not built. It needs `expo-contacts` and a permission, so it needs your approval first.
- Jest prints "A worker process has failed to exit gracefully". Run `--detectOpenHandles` to find the open timer.
- A payment sent just before the screen closes (for example the inactivity lock) is shown only in Activity. Decide if the lock should wait for a payment in flight.
- Emulator pass still to do for the pending, locked and refused views, Electricity in dark mode and the Postpaid tab (all unit tested).
- The mock customer lookup always returns the same name, and numbers starting 0000 are unknown.

Left out of `send-receive` and `settings`, to pick up later:

- Change PIN and Help rows in Settings (no screens yet).
- Profile photo change, phone number change, and a code (OTP) step for raising a limit or unfreezing.
- Contacts picker on Send.
- Remove the unused `payments.transfer` from the mock API (breaking change, needs approval).
- Own account number as a recipient (spec question), and a placeholder for the limit text while it loads.
