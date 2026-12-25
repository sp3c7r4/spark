## ADDED Requirements

### Requirement: Bills calls
The API service SHALL provide `bills.catalog` (networks with phone prefixes and data plans with prices in kobo, airtime and electricity minimums and quick amounts, electricity providers), `bills.lookupCustomer`, `bills.quote` (amount, fee and total in kobo) and `bills.pay` (idempotency key and PIN in the request; result Successful or Pending with a transaction id, and for prepaid electricity a token and units). All money SHALL be whole kobo. All calls SHALL go through the session guard.

#### Scenario: Quote
- **WHEN** a ₦1,000 airtime quote is requested
- **THEN** the amount, fee and total come back as integers, and the total is the amount plus the fee

### Requirement: Paying a bill
`bills.pay` SHALL charge once per idempotency key and return the same result for a repeat. A successful or pending payment SHALL lower the balance and add an Activity item that `getTransaction` can return, with the token for prepaid electricity.

#### Scenario: Right PIN
- **WHEN** a payment is made with the right PIN
- **THEN** the balance drops by the total and a new Activity item exists

#### Scenario: Repeat key
- **WHEN** the same key is sent twice
- **THEN** the balance drops once and both replies match

### Requirement: Refusing a payment
`bills.pay` SHALL refuse a wrong PIN with the validation kind and tries left, and lock payments for 900 seconds after three wrong PINs. It SHALL refuse a total above the balance with the rejected kind and "That’s more than your balance." The PIN SHALL never appear in an error or a result.

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is sent
- **THEN** it fails with the validation kind and 2 tries left and nothing is charged

#### Scenario: Over the balance
- **WHEN** the total is more than the balance
- **THEN** it fails with the rejected kind and nothing is charged
