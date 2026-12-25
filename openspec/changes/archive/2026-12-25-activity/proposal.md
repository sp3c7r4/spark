# Proposal

## Why

Home shows five rows and a "View all" button that opens a placeholder. People need the full history, a filter for money in and out, and a detail screen they can read, copy a reference from and share. Notifications and Home rows already open `/transaction/<id>`, which is also a placeholder.

## What Changes

- Build the "Activity" boards: a list with an All, Money in and Money out filter, grouped by day.
- Build one Transaction detail screen for the five detail boards (money in, money out, pending, airtime, electricity token). They are the same template with different data.
- Add `account.getTransaction(id)` to the API service and mock. Grow the mock history to the board's nine items with their details.
- Show the running balance on a failed row, as the Activity board does. Home uses the same row.
- Balance card: the artwork is now `assets/images/balance-card.png` (supplied by the designer, corners made transparent, 225 KB), sized from the screen width, and the naira sign shares a baseline with the number and the pence.
- Share receipt uses React Native's built-in Share with plain text. Report issue is left out on purpose, no button and no screen.

## Capabilities

### New Capabilities
- `activity`: the list and its filter.
- `transaction-detail`: the detail screen, copy and share.

### Modified Capabilities
- `api-service`: the transaction call.
- `home`: a failed row shows its running balance.

## Impact

- Routes: `/activity` and `/transaction/[id]` keep their paths. The `id` param is checked before use. No new paths.
- Dependencies: none.
- Security: shows counterparty account numbers on screen only. Nothing is logged, stored or put in a URL. The share text carries the reference, not the session ID.
