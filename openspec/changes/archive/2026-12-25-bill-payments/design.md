# Design

## Decisions

- **D1 One flow, three screens.** `useBillFlow` (a hook in `components/bills/`) holds the steps `form`, `review`, `pin`, `done`, `pending`. Airtime and data share one screen (a tab), electricity is its own screen. Review and PIN are bottom sheets over the form, as in the boards. Rejected: separate routes per step (would need the form values in the URL).
- **D2 The service decides money.** `catalog` gives prices, minimums, prefixes, providers. `quote` gives amount, fee and total. The screen only shows them. The "more than your balance" hint uses the balance from the API and is only a hint: `pay` is the authority.
- **D3 PIN rules.** The PIN lives in `PinPad` state and goes out in one `pay` call. Wrong PIN and lockout copy is the same as Log in (`triesCopy`, `describeWait`). The pad is cleared after any failure.
- **D4 Idempotency.** The key is made when the Review sheet opens and kept for retries. Editing the form makes a new one. A ref guards against a second send while one is in flight.
- **D5 Timeout is pending.** A `timeout` error shows the Payment pending view. A `pending` reply opens the transaction detail. A network error with no reply is a plain error with a safe retry (same key).
- **D6 The mock is a small bank.** `pay` checks the PIN (dev PIN 4829 or the one set at sign-up), counts wrong PINs, checks the balance, lowers it, and prepends an Activity item with rows built from the request. A repeat key returns the first result.
- **D7 Logos.** Nine PNGs resized to 168 px in `assets/images/bills/`. Providers without a logo show initials.
- **D8 Contacts button left out.** It needs `expo-contacts` and a permission, which is a new dependency. Backlog.
- **D9 Postpaid has no token.** The boards only show prepaid. Postpaid shows the same result screen without the token card.

## Routes
`/airtime` (Airtime and Data tabs) and `/electricity`, in `(app)`, need a session, no params, no deep link. Result steps are in-screen. `Back to Home` uses `router.replace("/")`. A pending reply uses `router.replace("/transaction/<id>")`.

## State
No store. Form values, step, quote and key are screen state. The PIN is in the pad only. Nothing is persisted. The flow is gone when the screen closes.

## API
`bills.catalog()`, `bills.lookupCustomer({provider, meterType, number})`, `bills.quote(request)`, `bills.pay({...request, idempotencyKey, pin})`. Errors: `validation` with `triesLeft`, `locked` with `retryAfterSeconds`, `rejected` (balance, unknown customer), `timeout`, `network`, `unavailable`, `unauthorized`. `pay` is the only call that moves money. It is not retried by the guard.

## UI
Boards: Airtime, Data, Review, PIN, Airtime done, Data done, Electricity, Electricity review, PIN, Electricity done (light, dark). States: loading catalog, catalog error with Try again, hint for minimum and balance, quote error, wrong PIN, locked, refused, pending, timeout, success. Accessibility: networks and providers are buttons with selected state, tabs report selected, sheets are modal, 44 point targets, the token is read as digits.

## Order of work
1. Logos. 2. `lib/bills`. 3. API types and mock, tests. 4. Shared flow pieces (sheet, review, PIN, pending, receipt). 5. Airtime and data screen. 6. Electricity screen. 7. Validate.

## Acceptance checks
- AC1 Mock: catalog, quote adds up, pay charges once per key, PIN counting and lock, over balance, Activity item and token, pending on timeout.
- AC2 `lib/bills`: format, prefix detection, validation.
- AC3 Airtime and data: network from prefix, tabs, minimum, balance, quick amounts, plans, Continue rules.
- AC4 Electricity: providers, prepaid and postpaid fields, customer found and not found, rules.
- AC5 Flow: review numbers from the quote, Decline, PIN right and wrong and locked, key reuse, in-flight guard, pending, timeout, refused, Back steps.
- AC6 Results: airtime, data, prepaid token and copy, postpaid, share text without PIN or token.
- AC7 Emulator light and dark: both forms, review, PIN, results, one failure.
