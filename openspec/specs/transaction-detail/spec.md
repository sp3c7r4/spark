# transaction-detail Specification

## Purpose

TBD - created by archiving change activity. Update Purpose after archive.

## Requirements

### Requirement: Transaction detail
The detail screen SHALL load one transaction by id and show: a Back button and the title "Transaction"; the avatar, a sentence naming who or what, and the date and time; the signed amount large, with pence; a status chip (Successful, Pending or Failed); a dashed divider; the people rows; the money rows; and the ID rows. Every figure SHALL be what the API returned, formatted in one place.

#### Scenario: Money in
- **WHEN** a received ₦25,000 transaction opens
- **THEN** the amount reads "+₦25,000.00", the chip says Successful, and the money rows show Amount, Fee and You received

#### Scenario: Money out with fees
- **WHEN** a sent transaction with a fee and stamp duty opens
- **THEN** the amount reads "-₦15,060.00" and the money rows show each line the API returned, ending in the total

### Requirement: Status messages
A pending transaction SHALL say it is waiting for confirmation and tell the user not to send it again. A failed transaction SHALL say the bank did not accept it and that no money left the account. The words SHALL be fixed app copy chosen from the status, with only the bank name taken from the API, and SHALL never be raw server text. A timeout SHALL never be shown as Failed.

#### Scenario: Pending
- **WHEN** a pending transfer to GTBank opens
- **THEN** it reads "We’re waiting for GTBank to confirm. Please don’t send it again."

#### Scenario: Failed
- **WHEN** a failed transfer to Zenith Bank opens
- **THEN** it reads "Zenith Bank didn’t accept it. No money left your account."

### Requirement: Copy
Each ID row SHALL have a Copy button with a label that names the row. Pressing it SHALL place the value on the clipboard and show a check for about two seconds. The meter token SHALL be copied without spaces. Nothing copied SHALL be logged.

#### Scenario: Copy reference
- **WHEN** the user presses "Copy Reference"
- **THEN** the reference is on the clipboard and the button shows it was copied

#### Scenario: Clipboard refuses
- **WHEN** the clipboard rejects the value
- **THEN** the button does not show it was copied

### Requirement: Share receipt
Unless the transaction is pending, the screen SHALL show a "Share receipt" button pinned at the bottom. It SHALL open the system share sheet with a plain text receipt that includes the sentence, the amount, the status, the date and the reference, and SHALL NOT include the session ID. There is no Report issue button.

#### Scenario: Pending
- **WHEN** a pending transaction opens
- **THEN** there is no Share receipt button

### Requirement: Detail states and input
The screen SHALL validate the id param before use: only letters, digits, hyphen and underscore up to 64 characters. An invalid id or one the API does not know SHALL show "We couldn’t find that transaction." and no data. It SHALL show placeholders while loading and an error with Try again when loading fails.

#### Scenario: Bad id
- **WHEN** the id is `../etc` or empty
- **THEN** the not found message is shown and the API is not called

#### Scenario: Unknown id
- **WHEN** the API does not know the id
- **THEN** the not found message is shown
