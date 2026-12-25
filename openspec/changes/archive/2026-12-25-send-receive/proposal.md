# Proposal

## Why

Send and Receive are placeholders, and the Send quick action on Home goes nowhere. Sending money to another bank account is the core thing a bank app does. It moves money and asks for the PIN, so it touches the API service, the PIN and the daily limit.

## What Changes

- Build the Send flow from the boards: the form (recent people, account number, bank picker with search, amount, description), an "Are you sure?" confirm screen, the PIN sheet, and the "Sent" screen.
- Build the Receive screen: the account card with big digits, Copy, the notes about fees and timing, and Share account details.
- Add a `transfers` group to the API service and mock: `banks`, `recipients`, `lookupAccount`, `quote` and `send`. The daily limit, what is left today, the fee and the stamp duty come from the service.
- Share the payment steps with bills: the flow hook becomes generic (`usePaymentFlow`), and Airtime and Electricity keep their behaviour.
- A frozen account cannot send. The forms say why, and the mock refuses it.

## Capabilities

### New Capabilities
- `send`: the Send flow.
- `receive`: the Receive screen.

### Modified Capabilities
- `api-service`: transfers, daily limit use, and the frozen check.

## Impact

- Routes: `/send` and `/receive` keep their paths. Confirm, PIN and Sent are steps inside Send. No params, no deep link.
- Dependencies: none. The contacts picker is not built.
- The old `payments.transfer` is left alone so nothing breaks. `transfers.send` replaces it for screens.
- Security: the PIN goes in one request and is never logged, stored or put in an error. Account numbers are shown on screen only. Fresh-context review (three lanes) at Gate 4.
