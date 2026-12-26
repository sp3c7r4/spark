## ADDED Requirements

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
