# Design

## Decisions

- **D1 One generic payment flow.** `useBillFlow` becomes `usePaymentFlow(adapter)` with the quote and pay calls passed in, and `useBillFlow` stays as a thin wrapper. Send uses the same step machine, key rules, PIN rules and Back handling. Rejected: copying the hook.
- **D2 New `transfers` group.** The old `payments.transfer` has no quote, PIN or transaction id and nothing uses it. It stays untouched so no contract breaks. Rejected: changing its signature.
- **D3 The service decides money.** Banks, name lookup, fee, stamp duty, total and what is left today all come from the API. The form's hints use `remainingTodayKobo` from the quote call and the balance, and are only hints.
- **D4 Used today from Activity.** The mock adds up today's money-out items that did not fail (transfers, bills, pending ones). One source, so Send, bills and the limit screen agree.
- **D5 Frozen at the choke point.** The mock refuses every money-out call while the profile is frozen. The forms also read `profile.accountState` to say why Continue is off.
- **D6 Confirm is a screen, PIN is a sheet.** As in the boards. Cancel on the confirm screen returns to the form.
- **D7 Recents.** Up to four people from the API. Their numbers are shown on screen only.
- **D8 Not built.** The contacts picker and anything that needs a new package.

## Routes
`/send`, `/receive` in `(app)`, need a session, no params, no deep link. Back goes to where the user came from. Android Back steps back through the flow.

## State
No store. Form values, step, quote and key are screen state. The PIN lives in the pad. Nothing persisted.

## API
`transfers.banks()`, `recipients()`, `lookupAccount({bank, number})`, `quote({bank, number, amountKobo})`, `send({bank, number, name, amountKobo, note?, idempotencyKey, pin})`. Errors: `validation` (tries left), `locked`, `rejected` (balance, limit, frozen, unknown account), `timeout`, `network`, `unavailable`, `unauthorized`.

## UI
Boards: Send (form, bank list, ask, PIN, done), Receive (light and dark). States: loading, lookup states, hints, quote failure, wrong PIN, locked, refused, pending, timeout, frozen, copied.

## Order of work
1. API types, mock, tests. 2. Generic flow hook. 3. Send screen. 4. Receive screen. 5. Frozen hint on bills forms. 6. Validate.

## Acceptance checks
- AC1 Mock: banks, recents, lookup, quote adds up, send charges once, PIN lock, over balance, over limit, frozen, Activity item.
- AC2 Hook: still passes its tests as `useBillFlow`, and works for transfers.
- AC3 Send form: recents, bank search, lookup states, hints, Continue rules.
- AC4 Confirm, PIN, result, pending, timeout, refusal, Back steps, share text.
- AC5 Receive: card, copy, share, states.
- AC6 Frozen: Send, Airtime and Electricity forms.
- AC7 Emulator light and dark.
