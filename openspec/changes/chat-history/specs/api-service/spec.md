## ADDED Requirements

### Requirement: Chat history calls
The `chat` group SHALL have `history.list`, `history.get`, `history.remove` and `history.clear`. `history.list` SHALL return newest first with a cursor for the next page. `history.get` SHALL fail with `notFound` for an unknown id. `interpret` SHALL accept an optional conversation id and return the id used. The service SHALL write the outcome of a turn from the pay result, and the app SHALL NOT report outcomes itself. The service SHALL NOT store a sentence with 10 or more digits.

#### Scenario: Outcome from the pay call
- **WHEN** a drafted payment is paid and the pay call returns pending
- **THEN** history shows that turn as Pending with the transaction id

#### Scenario: Unknown id
- **WHEN** `history.get` is called with an id that does not exist
- **THEN** it fails with `notFound`

#### Scenario: Page
- **WHEN** `history.list` is called with the cursor from the previous page
- **THEN** it returns the next older conversations
