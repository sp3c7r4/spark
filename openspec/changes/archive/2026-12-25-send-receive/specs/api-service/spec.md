## ADDED Requirements

### Requirement: Transfer calls
The API service SHALL provide `transfers.banks`, `transfers.recipients` (up to four, newest first), `transfers.lookupAccount` (name for a bank and a 10 digit number), `transfers.quote` (amount, fee, stamp duty, total and what is left today, all whole kobo) and `transfers.send` (idempotency key and PIN in the request, a Successful or Pending result with a transaction id and reference). All calls SHALL go through the session guard.

#### Scenario: Quote adds up
- **WHEN** a ₦15,000 transfer is quoted
- **THEN** the total is the amount plus the fee plus the stamp duty

### Requirement: Sending a transfer
`transfers.send` SHALL charge once per idempotency key, refuse a key that returns with a different request, check the PIN before replaying, count wrong PINs and lock for 900 seconds after three, refuse a total above the balance, and add an Activity item with the people, money and ID rows. The PIN SHALL never appear in an error or a result.

#### Scenario: Charged once
- **WHEN** the same key is sent twice
- **THEN** the balance drops once

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is sent
- **THEN** it fails with the validation kind and the tries left

### Requirement: Daily limit and frozen account
`transfers.quote`, `transfers.send` and `bills.pay` SHALL refuse a total above what is left of the daily limit with "That’s over your limit. You have ₦X left today." and SHALL refuse everything while the account is frozen with "Your account is frozen. Unfreeze it in Settings to send money." What is used today SHALL be worked out from Activity items of today that moved money out and did not fail.

#### Scenario: Over the limit
- **WHEN** the total is more than what is left today
- **THEN** the call fails with the rejected kind and nothing is charged

#### Scenario: Frozen
- **WHEN** the account is frozen
- **THEN** a quote or a payment is refused
