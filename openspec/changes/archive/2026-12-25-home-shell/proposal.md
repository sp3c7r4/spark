# Proposal

## Why

After Log in the user lands on a bare placeholder with the default tab bar. Home is the screen people open the app for: the balance, a way to send or pay, and the last few things that happened. Notifications is where "your account needs you" shows up. Both need data the API service does not offer yet.

## What Changes

- Replace the default tab bar with the floating pill from the "Tab bar states" board (Home, Spark, Settings).
- Build Home from the "Home" boards (light and dark): greeting, avatar, bell with unread count, balance card with hide and show and Copy, four quick actions, Recent activity with View all.
- Build Notifications from the "Notifications" and "No notifications" boards, with Mark all read and unread dots.
- Add `account.getActivity` and `notifications.list`, `markRead`, `markAllRead` to the API service and mock. All are new methods, nothing existing changes.
- Add a `notifications` store for the list and the unread count. It is cleared when a session ends.
- Use the exported balance card artwork `assets/images/balance-card.webp`.

## Capabilities

### New Capabilities
- `home`: the Home screen and its states.
- `notifications`: the Notifications screen and its states.
- `tab-bar`: the floating tab bar.

### Modified Capabilities
- `api-service`: activity and notification calls.
- `app-state`: the notifications store and its reset.

## Impact

- Routes: `/` is Home. `/notifications` is new, inside `(app)`, needs a session. Quick actions and rows open the existing placeholder routes (`/send`, `/receive`, `/airtime`, `/electricity`, `/activity`, `/transaction/[id]`). No path or deep link is removed.
- Dependencies: none. `expo-clipboard` is already installed and is used for Copy.
- Size: one 25 KB image.
- Security: the account number is shown and copied on the user's tap, never logged, never stored. Balance hiding is in memory only. Fresh-context review at Gate 4 because it changes navigation structure and the API service.
