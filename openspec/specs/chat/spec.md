# chat Specification

## Purpose

The Spark chat lets a signed-in user type or say a payment in plain words. The AI only drafts it. The same quote, PIN and pay path as Send then moves the money, after the user approves.

## Requirements

### Requirement: Chat start
The Spark tab SHALL show the Spark wordmark, "Who are we paying, {first name}?", a line saying nothing leaves the account until the user approves, three example prompts, a text box "Message Spark" and a mic button that becomes a send button once there is text. Pressing an example SHALL send it as the message.

#### Scenario: Start
- **WHEN** the tab opens
- **THEN** the greeting uses the first name, three prompts show, and the mic shows because the box is empty

#### Scenario: Typing
- **WHEN** the user types a message
- **THEN** the mic changes to a send button

### Requirement: Listening
Pressing the mic SHALL show the Listening screen: a "Listening" label, the sentence heard, a moving bar, a timer, Cancel and Send. Send SHALL send the sentence as a voice message. Cancel SHALL return to the start. With Reduce Motion the bar SHALL not move.

#### Scenario: Voice message
- **WHEN** the user presses the mic and then Send
- **THEN** the sentence is shown in a bubble with a "Voice note" label and the reply follows

### Requirement: Questions from the AI
When the AI needs more it SHALL ask in a short line next to the Spark mark, and the text box SHALL stay ready. An unknown name, a missing amount or an unclear message each get a question.

#### Scenario: Missing amount
- **WHEN** the user sends "Pay Bukola"
- **THEN** the reply asks how much

### Requirement: Sensitive text stays out
A message with 10 or more digits, spaces and dashes ignored, SHALL NOT be sent. The screen SHALL say "Don’t type account numbers or your PIN here. Use a name from your recents." and keep the text.

#### Scenario: Account number typed
- **WHEN** the user types "send 5k to 0123456789"
- **THEN** nothing is sent and the message above is shown

### Requirement: Review card
A draft SHALL be quoted with the normal quote call and shown on a card "Review payment": the amount, the recipient with initials and where, the fee rows and the total from the quote ("Free" for zero), Edit, Decline and Approve. Edit SHALL put the message back in the box. Decline SHALL show the Declined card and call nothing.

#### Scenario: Transfer card
- **WHEN** the user sends "Send 20k to Bukola for the generator repair"
- **THEN** the card shows ₦20,000.00 to Bukola Salami, GTBank, 014 277 8903, the fee and stamp duty from the quote, and the total

#### Scenario: Cannot quote
- **WHEN** the account is frozen or the total is over the limit
- **THEN** the reply says why in plain words and no card shows

### Requirement: Approve with the PIN
Approve SHALL open the PIN sheet "Enter your PIN" with "{total} to {name}". The PIN rules are the payment rules: wrong PIN shows the tries left, three lock, the pad clears after a failure, one request per entry. One idempotency key belongs to one draft, and trying again after a timeout reuses it.

#### Scenario: Right PIN
- **WHEN** the right PIN is entered
- **THEN** the payment is made once and the Sent card shows

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is entered
- **THEN** "Wrong PIN. 2 tries left." shows and the pad clears

### Requirement: Results
The Sent card SHALL show "Sent", the amount, who it went to, the total, the time, the reference and Share receipt (no PIN, no full account number). A Pending result or a timeout SHALL show the Pending card with "Please don’t send it again." and SHALL never say Failed. The Declined card SHALL say "No money left your account."

#### Scenario: Timeout
- **WHEN** the payment call times out
- **THEN** the Pending card shows and no failure is shown

### Requirement: States
While a message is being read, the screen SHALL show the sent bubble and a short wait state. A failed reply (offline, timeout) SHALL say what happened with a Try again action and keep the text.

#### Scenario: Offline
- **WHEN** the message call fails with no connection
- **THEN** a plain message and Try again show and the text is kept
