# bill-flow Specification

## Purpose

The shared steps every bill payment follows in Spark: quote, review, PIN approval, one payment per idempotency key, and a pending result after a timeout.

## Requirements

### Requirement: Review before paying
Pressing Continue SHALL ask the API for a quote and open the Review payment sheet showing the total, what is being bought and for whom, and the amount, fee and total exactly as quoted. Decline SHALL close the sheet and keep the form. Approve SHALL open the PIN sheet. The screen SHALL NOT work out a fee or total itself.

#### Scenario: Quote shown
- **WHEN** the user presses Continue with a valid form
- **THEN** a Review payment sheet shows the amount, fee and total the quote returned

#### Scenario: Decline
- **WHEN** the user presses Decline
- **THEN** the sheet closes and the form keeps its values

#### Scenario: Quote fails
- **WHEN** the quote call fails
- **THEN** a plain message is shown under Continue and no sheet opens

### Requirement: PIN approval
The PIN sheet SHALL show the total and what it is for, four dots and the PIN pad. The fourth digit SHALL send the payment once. The PIN SHALL be kept only in the pad, SHALL NOT be logged, stored, put in a URL or an error, and the pad SHALL be cleared after any failure and when the sheet closes. A wrong PIN SHALL show "Wrong PIN. N tries left." A locked reply SHALL say how long to wait and disable the pad. The pad SHALL be disabled while a payment is being sent.

#### Scenario: Right PIN
- **WHEN** the user enters the right PIN
- **THEN** the payment is sent once with the PIN and the idempotency key, and the result is shown

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is entered
- **THEN** the pad clears, "Wrong PIN. 2 tries left." is shown, and the payment is not made

#### Scenario: Locked
- **WHEN** too many wrong PINs lock payments
- **THEN** the message names the wait and the pad is disabled

### Requirement: One payment per attempt
Each attempt SHALL carry one idempotency key made when the Review sheet opens. A retry after an error SHALL reuse it. Changing the form SHALL make a new one. A payment SHALL never be sent twice by pressing again while it is in flight.

#### Scenario: Retry
- **WHEN** a payment fails with a network error and the user approves again
- **THEN** the same key is sent and the API charges once

### Requirement: Pending, failed and timeout
A pending reply SHALL open the transaction detail for it and tell the user not to pay again. A timeout SHALL show a "Payment pending" view that says the payment is being confirmed, tells the user not to pay again and offers Back to Home and View activity. It SHALL NOT be shown as failed. A failed or refused payment SHALL return to the Review sheet with a plain message and say that no money left the account. An over-balance reply SHALL say "That’s more than your balance."

#### Scenario: Timeout
- **WHEN** the payment call times out
- **THEN** the Payment pending view is shown and the words "Failed" do not appear

#### Scenario: Refused
- **WHEN** the API refuses the payment because it is over the balance
- **THEN** the Review sheet shows "That’s more than your balance." and the user can go back and change the amount

### Requirement: Back button
Android Back SHALL move one step back: PIN to Review, Review to the form. On a result it SHALL leave the screen for Home.

#### Scenario: Back from PIN
- **WHEN** Back is pressed on the PIN sheet
- **THEN** the Review sheet is shown with nothing sent

### Requirement: Share receipt
A successful result SHALL offer Share receipt, which opens the system share sheet with plain text: what was bought, the amount, the date and the reference. It SHALL NOT include the PIN or an electricity token.

#### Scenario: Receipt text
- **WHEN** the user presses Share receipt after buying airtime
- **THEN** the shared text has the network, the amount and the reference and no PIN
