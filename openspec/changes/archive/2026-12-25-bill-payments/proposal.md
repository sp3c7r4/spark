# Proposal

## Why

Airtime and Electricity are placeholders. People need to buy airtime, data and electricity from the quick actions on Home. This moves money and asks for the PIN, so it touches the API service, the PIN and the Activity history.

## What Changes

- Build the Airtime and data screen (one screen, an Airtime tab and a Data tab) and the Electricity screen from the boards: form, Review payment sheet, Enter your PIN sheet and the result.
- Add a `bills` group to the API service and mock: `catalog`, `lookupCustomer`, `quote` and `pay`. Prices, fees, minimums, prefixes and providers come from the service, never from the app.
- A paid bill lowers the mock balance and adds a row to Activity, so Home and Activity show it.
- Export the network and provider logos into `assets/images/bills/` (resized, about 150 KB in all).
- Pending and failed results have no boards. A timeout or a pending reply tells the user not to pay again.

## Capabilities

### New Capabilities
- `airtime-data`: the Airtime and Data screen.
- `electricity`: the Electricity screen.
- `bill-flow`: review, PIN, result and the rules that every bill payment follows.

### Modified Capabilities
- `api-service`: the bills calls.

## Impact

- Routes: `/airtime` and `/electricity` keep their paths. Review, PIN and result are steps inside each screen. Android Back moves one step back. No params, no deep link.
- Dependencies: none. The contacts button in the board is left out because it needs a new permission and package.
- Security: the PIN is held only while the PIN sheet is open and is sent in one request. It is never logged, stored or put in an error. A customer name looked up by meter number is shown on screen only.
- Fresh-context review (three lanes) at Gate 4 because it moves money and handles the PIN.
