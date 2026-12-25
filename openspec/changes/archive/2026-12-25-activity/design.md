# Design

## Decisions

- **D1 One detail screen.** The five detail boards are one template. A single `TransactionScreen` renders what `getTransaction` returns, so adding a kind later is data, not a screen. Rejected: five screens.
- **D2 The API supplies the rows.** People, money and ID rows come labelled from the service, because fees, stamp duty and totals are never decided in the app. Money rows carry whole kobo (formatted in `lib/money`) or a short text value such as "Free" or "44.4 kWh".
- **D3 Fixed status copy.** Pending and failed messages are app copy built from the status. Only the bank name comes from the API. Rejected: showing a server sentence.
- **D4 Filter on the loaded list.** The list is small and already loaded. The filter is screen state, not a store or an API option.
- **D5 Row moves.** `ActivityRow` moves from `components/home` to `components/activity` so Home and Activity share it. A failed row now shows its balance, as the Activity board does.
- **D6 Receipt as text.** `Share.share` from React Native, plain text, no new dependency. It carries the reference and not the session ID.
- **D7 Report issue is out.** The designer left that screen out on purpose, so there is no button, no sheet and no API call.
- **D8 Id check.** The `id` param is checked against `^[A-Za-z0-9_-]{1,64}$` before any call.

## Routes
`/activity`: list, in `(app)`, needs a session, no params. `/transaction/[id]`: detail, in `(app)`, needs a session, param `id` (checked). No deep link beyond the existing. Back goes to wherever the user came from.

## State
No new store. List and detail data live in their screens. The filter and the "copied" mark are screen state. Nothing persisted, nothing logged.

## API
`account.getTransaction(id) -> TransactionDetail` where `TransactionDetail = ActivityItem & { bankName?, people: {label, value, sub?}[], money: {label, kobo?, text?}[], ids: {label, value, copyValue?}[] }`. Errors: `rejected` (unknown id), `unauthorized`, `network`, `timeout`, `unavailable`, `unknown`. Read only, no idempotency key. A timeout is a retry state.

## UI
Boards: Activity (light, dark) and Tx In, Out, Pending, Airtime, Power (light, dark). States: loading, error, empty per filter, not found, copied, pending (no Share), failed. Accessibility: filter chips report selected, copy buttons name their row, rows read as one sentence with amount and status, 44 point targets.

## Order of work
1. `lib/date` dateTime. 2. API types and mock. 3. Move `ActivityRow`, failed balance. 4. Activity screen. 5. Transaction screen. 6. Validate.

## Acceptance checks
- AC1 Mock: nine items newest first, integer kobo, `getTransaction` known and unknown, guard.
- AC2 Activity: groups, filter, empty per filter, rows open the detail, loading and error.
- AC3 Detail: amount and chip per status, rows, fixed messages with bank name, copy (and meter token without spaces, refusal), Share (and not when pending, no session ID in text), bad id and unknown id, loading and error.
- AC4 Home: failed row shows the balance.
- AC5 Emulator light and dark: Activity, a money in, a pending, a failed and the electricity detail.
