# send Specification

## Purpose

Sending money from Spark to a bank account in Nigeria: choosing a recipient, checking the name, reviewing the cost, approving with a PIN and the receipt.

## Requirements

### Requirement: Send form
The screen SHALL show Back, the title "Send money", the available balance, up to four recent people as initials with a first name, an Account number field (10 digits), a Bank button that opens a searchable list, an Amount field, and an optional Description (40 characters at most). Choosing a recent person SHALL fill the number and the bank. Continue SHALL stay disabled until the account name has been found and the amount is valid.

#### Scenario: Recent person
- **WHEN** the user presses a recent person
- **THEN** the account number and the bank are filled and the account name is looked up

#### Scenario: Continue off
- **WHEN** the account name has not been found
- **THEN** Continue is disabled

### Requirement: Bank list
The Bank button SHALL open a sheet titled "Choose a bank" with a search field and the banks from the API. Typing SHALL filter by name, ignoring case. A search with no match SHALL say "No bank matches that. Check the spelling." Choosing a bank SHALL close the sheet.

#### Scenario: Search
- **WHEN** the user types "gt"
- **THEN** only banks with "gt" in the name are listed

#### Scenario: No match
- **WHEN** the search matches nothing
- **THEN** "No bank matches that. Check the spelling." is shown

### Requirement: Account name
When the number has 10 digits and a bank is chosen, the screen SHALL ask the API for the account name. It SHALL show "Finding the account name…" while waiting, then the name with a check, and "The account name will show here." before that. An unknown account SHALL say "We couldn’t find that account." A reply for an older number or bank SHALL be dropped.

#### Scenario: Found
- **WHEN** the lookup succeeds
- **THEN** the account name is shown with a check

#### Scenario: Not found
- **WHEN** the API does not know the account
- **THEN** "We couldn’t find that account." is shown and Continue is disabled

### Requirement: Amount hints
The amount SHALL be sent in whole kobo. Under the amount the screen SHALL say "You can send up to ₦X more today." with the amount left today from the API. Over what is left it SHALL say "That’s over your limit. You have ₦X left today.", over the balance "That’s more than your balance.", and below ₦50 "The least you can send is ₦50." These are hints: the service decides.

#### Scenario: Over the limit
- **WHEN** the amount is more than is left today
- **THEN** the over-limit hint is shown and Continue is disabled

### Requirement: Confirm
Continue SHALL ask the API for a quote and open an "Are you sure?" screen with the recipient's initials, "You’re about to send ₦X to NAME, BANK, NUMBER.", the description if any, Send money and Cancel, and "Fee and stamp duty" with the amount from the quote or "Free". Cancel SHALL go back to the form with the values kept. Send money SHALL open the PIN sheet.

#### Scenario: Quote shown
- **WHEN** the quote has a ₦10 fee and ₦50 stamp duty
- **THEN** the confirm screen shows ₦60.00 as the fee and stamp duty

#### Scenario: Cancel
- **WHEN** the user presses Cancel
- **THEN** the form is shown with the same values

### Requirement: PIN and one payment per attempt
The PIN sheet SHALL show the total and the recipient and follow the same rules as bill payments: one idempotency key per attempt, a retry reuses it, the pad clears after a failure, a wrong PIN shows the tries left, three wrong PINs lock, and the payment is sent once even if the pad is pressed again.

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is entered
- **THEN** "Wrong PIN. 2 tries left." is shown and nothing is charged

#### Scenario: Retry
- **WHEN** a payment fails with a network error and the user approves again
- **THEN** the same key is sent and the service charges once

### Requirement: Send result
A successful payment SHALL show "Sent", "₦X went to NAME.", Back to Home and Share receipt. A pending reply SHALL open its transaction. A timeout SHALL show "Payment pending" and never "Failed". A refusal SHALL return to the confirm screen with its message.

#### Scenario: Sent
- **WHEN** the right PIN is entered
- **THEN** "Sent" and "₦5,000 went to Adaeze Nwosu." are shown

#### Scenario: Timeout
- **WHEN** the payment call times out
- **THEN** "Payment pending" is shown and tells the user not to send again

### Requirement: Frozen account
When the profile says the account is frozen, Continue SHALL be disabled and the form SHALL say "Your account is frozen. Unfreeze it in Settings." The same SHALL hold on the Airtime and Electricity forms.

#### Scenario: Frozen
- **WHEN** the account is frozen
- **THEN** Continue is disabled and the frozen message is shown

### Requirement: Share receipt
Share receipt SHALL open the system share sheet with plain text: who, the amount, the date and the reference. It SHALL NOT include the PIN or the session ID.

#### Scenario: Receipt text
- **WHEN** the user presses Share receipt
- **THEN** the text has the amount, the recipient and the reference and no PIN
