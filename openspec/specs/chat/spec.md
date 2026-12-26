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
Pressing the mic SHALL ask for microphone permission if it has not been given, then record the user's voice and show the Listening screen: a "Listening" label, a moving bar, a real timer, Cancel and a stop button. Stop SHALL send the recording for reading and show the sentence heard. Send SHALL then send the sentence as a voice message. Cancel SHALL stop the recording, delete it and return to the start. The recording SHALL stop by itself at 60 seconds. With Reduce Motion the bar SHALL not move.

#### Scenario: Voice message
- **WHEN** the user presses the mic, speaks and presses Send
- **THEN** the sentence is shown in a bubble with a "Voice note" label and the reply follows

#### Scenario: Timer
- **WHEN** the user has been recording for 5 seconds
- **THEN** the timer reads 0:05

#### Scenario: Long recording
- **WHEN** the recording reaches 60 seconds
- **THEN** it stops and the sentence is transcribed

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

### Requirement: Microphone permission
If the user refuses the microphone, the screen SHALL stay on the start and say "Spark needs the microphone to hear you. You can turn it on in Settings." with an Open Settings button. It SHALL NOT show Listening.

#### Scenario: Refused
- **WHEN** the user presses the mic and refuses permission
- **THEN** the Settings message shows and Listening does not open

### Requirement: Recordings are not kept
The recording SHALL be deleted when the user sends it, cancels, leaves the tab or the app goes to the background. A phone call or the app going to the background SHALL cancel the recording. The recording SHALL NOT be logged, shown in a URL or kept on the device.

#### Scenario: Cancel
- **WHEN** the user presses Cancel while recording
- **THEN** the file is deleted and the start shows

#### Scenario: Background
- **WHEN** the app goes to the background while recording
- **THEN** the recording is cancelled and deleted

### Requirement: Spoken text is checked like typed text
A transcript with 10 or more digits, spaces and dashes ignored, SHALL NOT be sent to the AI. The screen SHALL show the same message as for typed text.

#### Scenario: Spoken account number
- **WHEN** the user says an account number and presses Send
- **THEN** nothing is sent and "Don’t type account numbers or your PIN here. Use a name from your recents." shows

### Requirement: Could not hear
If transcription fails or returns no words, the screen SHALL say "I couldn’t hear that. Try again." with a Try again button and SHALL NOT start a payment.

#### Scenario: Empty transcript
- **WHEN** the service returns an empty sentence
- **THEN** the "couldn’t hear" line shows and nothing else happens

### Requirement: Photo button
The text box SHALL have a photo button on its left. Pressing it SHALL open a sheet with Take photo, Choose from library and Cancel and the line "Don’t photograph cards, your PIN or other banking details."

#### Scenario: Open the sheet
- **WHEN** the user presses the photo button
- **THEN** the sheet opens with the three choices and the warning line

### Requirement: Bill from a photo
A chosen photo SHALL be sent for reading and the result SHALL be an airtime or electricity draft, or a question. It SHALL NOT be a bank transfer. The draft SHALL be checked with the normal provider, meter or phone lookup and quoted with the normal quote call, and SHALL show on the Review card with the line "Read from your photo. Check the details." The user SHALL approve it with the PIN, and the normal pay call with an idempotency key SHALL move the money.

#### Scenario: Meter slip
- **WHEN** the user chooses a photo of an electricity slip
- **THEN** a Review card shows the provider, meter, amount, fee and total from the quote, with the "Read from your photo" line

#### Scenario: Cannot read it
- **WHEN** the reader cannot find the meter or amount
- **THEN** the chat asks a question and no Review card shows

#### Scenario: Lookup fails
- **WHEN** the meter on the photo fails the lookup or the quote
- **THEN** the chat shows the service's plain message as a line and no Review card shows

### Requirement: Photos are not kept
The photo SHALL be saved without location data, refused when over 4 MB, and deleted after it is sent, cancelled or the user leaves the tab. It SHALL NOT be saved to the gallery, logged, put in a URL or shown in share text.

#### Scenario: Cancel
- **WHEN** the user cancels the picker
- **THEN** nothing is sent and the start shows

#### Scenario: Too large
- **WHEN** the photo is over 4 MB
- **THEN** "That photo is too large. Try a smaller one." shows, nothing is sent and the file is deleted

### Requirement: Camera permission
A refused camera permission SHALL show "Spark needs the camera to read your bill. You can turn it on in Settings." with an Open Settings button, and SHALL NOT show an error screen. Choosing from the library needs no permission.

#### Scenario: Camera refused
- **WHEN** the user chooses Take photo and refuses permission
- **THEN** the Settings message shows

### Requirement: Edit after a photo
Edit on a photo draft SHALL return to the start with an empty text box.

#### Scenario: Edit
- **WHEN** the user presses Edit on a photo draft
- **THEN** the start shows with an empty box and nothing is paid

### Requirement: History button
The chat header SHALL have a history button. Pressing it SHALL open the History screen.

#### Scenario: Open
- **WHEN** the user presses the history button
- **THEN** the History screen opens and Android Back returns to the chat

### Requirement: History list
The History screen SHALL list past conversations newest first, each with its title, date and outcome, 20 at a time with Load more. It SHALL show skeleton rows while loading, "No chats yet. Your conversations will show here." when empty, and an error line with Try again when the list cannot be loaded.

#### Scenario: Empty
- **WHEN** the user has no past conversations
- **THEN** the empty line shows

#### Scenario: Paging
- **WHEN** there are more than 20 conversations
- **THEN** 20 show and Load more fetches the next 20

### Requirement: Read a conversation
Opening a conversation SHALL show its messages and a small card for each outcome (Sent, Pending, Declined, Failed) with the amount and name. It SHALL NOT offer to pay. A Pending outcome SHALL link to its transaction. A voice message SHALL show "Voice note" and a photo bill SHALL show "From a photo", with no audio or image.

#### Scenario: Sent payment
- **WHEN** the user opens a conversation where a transfer was sent
- **THEN** the card shows Sent, the amount and the name, and no Approve or Pay button

#### Scenario: Pending payment
- **WHEN** a payment timed out
- **THEN** the card shows Pending, not Failed, with a link to the transaction

### Requirement: Ask again
A conversation SHALL have Ask again on each user message. It SHALL return to the chat tab with that sentence in the box and SHALL NOT call any payment.

#### Scenario: Ask again
- **WHEN** the user presses Ask again on "Send 20k to Bukola"
- **THEN** the chat shows with that sentence in the box and no payment starts

### Requirement: Delete history
The user SHALL be able to delete one conversation and clear all, each after a confirm. Deleting SHALL NOT change Activity or any payment.

#### Scenario: Clear all
- **WHEN** the user presses Clear all and confirms
- **THEN** the list is empty and Activity is unchanged

### Requirement: What history keeps
History SHALL keep the sentence, whether it was typed, spoken or from a photo, the reply kind and the outcome with amount and name. It SHALL NOT keep a PIN, a full account number, audio or an image. A message the app refuses for having 10 or more digits SHALL NOT be stored.

#### Scenario: Refused message
- **WHEN** the user types "send 5k to 0123456789"
- **THEN** it is not sent and does not appear in history

### Requirement: Conversations
A new conversation SHALL start with the first message after New chat, or after 30 minutes without a message. New chat SHALL clear the screen and start a new conversation.

#### Scenario: New chat
- **WHEN** the user presses New chat
- **THEN** the start shows and the next message begins a new conversation
