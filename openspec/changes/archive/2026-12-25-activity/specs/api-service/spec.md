## ADDED Requirements

### Requirement: Transaction call
The API service SHALL provide `account.getTransaction(id)` returning the activity item plus labelled people rows, money rows and ID rows. Money rows SHALL carry an amount in whole kobo or a short text value. An unknown id SHALL fail with the rejected kind. The call SHALL go through the session guard.

#### Scenario: Known id
- **WHEN** `getTransaction("tx-2")` is called
- **THEN** the pending transfer comes back with its fee rows, and every kobo value is an integer

#### Scenario: Unknown id
- **WHEN** `getTransaction("nope")` is called
- **THEN** it fails with the rejected kind
