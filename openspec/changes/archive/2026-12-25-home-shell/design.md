# Design

## Decisions

- **D1 Custom tab bar.** A `tabBar` render function on the existing `Tabs`, in `components/ui/tab-bar.tsx`. Rejected: styling the default bar (cannot make the floating pill).
- **D2 New API methods only.** `account.getActivity({ limit })` and a `notifications` group. Read state lives on the server (marked through the API) so a second device agrees. Rejected: device-only read state.
- **D3 Notifications in a store, Home data in the screen.** The bell on Home and the list on Notifications need one unread count, so `stores/notifications.ts` holds it. Balance and activity are only used on Home, so they stay in the screen's own state (server data is not copied into a store).
- **D4 Reset in one place.** `session.signOut` calls `useNotifications.getState().reset()`. Nothing else holds user data.
- **D5 Balance hidden in memory.** Starts shown, resets on restart. Rejected: persisting it (a stored preference nobody asked for).
- **D6 Dates in one module.** `lib/date.ts`: `greeting(now)`, `dayLabel(iso, now)`, `clock(iso)`. Every function takes `now` so tests need no fake timers.
- **D7 Balance card artwork.** `assets/images/balance-card.webp` (25 KB, exported from the canvas) as a stretched `ImageBackground` in a rounded card. The artwork has a faint horizontal seam in the middle that the board shows too. Copied as is.
- **D8 Tapping through to unbuilt screens.** Rows and actions open the existing placeholders. Targets are a fixed set (`transaction`, `send`, `receive`, `settings`, `limit`, `freeze`, `activity`); an unknown one is ignored, never navigated.

## Routes
`/` Home (tabs, needs session). `/notifications` new, inside `(app)` stack, needs session, no params, no deep link. Opens: `/send`, `/receive`, `/airtime`, `/electricity`, `/activity`, `/transaction/<id>`, `/settings`.

## State
`stores/notifications.ts`: `items`, `status`, `error`, `unread` (derived), `load()`, `markRead(id)`, `markAllRead()`, `reset()`. Not persisted. Reset on every session end. Balance hidden flag is local component state.

## API
`account.getActivity({ limit }) -> ActivityItem[]`, `notifications.list() -> AppNotification[]`, `markRead(id)`, `markAllRead()`. Errors: `unauthorized`, `network`, `timeout`, `unavailable`, `unknown`. Reads only, nothing moves money, no idempotency key. A timeout on Home is a retry state. The mock honours `failNext`, `timeoutNext` and `unauthorized`.

## UI
Boards: Home light and dark, Tab bar states, Notifications light and dark, No notifications light and dark. States: loading (skeleton), error (Try again), empty, offline (existing banner), hidden balance, pending and failed rows, copied. Accessibility: tab buttons labelled and selected, bell labelled with count, account number read digit by digit, 44 point targets, reduce motion respected (no new animation beyond press scale).

## Order of work
1. `lib/date.ts`. 2. API types and mock. 3. Notifications store and reset. 4. Tab bar. 5. Home. 6. Notifications screen. 7. Validate.

## Acceptance checks
- AC1 Dates: greeting boundaries, day labels, clock text.
- AC2 Mock: activity limit and order, integer kobo, mark read idempotent, unauthorized and failNext honoured.
- AC3 Store: load, unread count, mark one and all, reset on lock and on user logout.
- AC4 Tab bar: labels, selected state, press navigates, hidden outside tabs.
- AC5 Home: greeting and name, bell count and label, balance format, hide and show, Copy, actions navigate, rows, pending and failed, loading, error with Try again, empty.
- AC6 Notifications: groups, unread dots, mark one and all, targets, empty, error.
- AC7 Emulator light and dark: Home, hidden balance, Notifications, empty or error state.
