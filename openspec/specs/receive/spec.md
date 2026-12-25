# receive Specification

## Purpose

Showing the user their Spark account number, bank and name so someone can pay them, with copy and share, and the note that receiving is free.

## Requirements

### Requirement: Receive screen
The screen SHALL show Back, the title "Receive money", the line "Copy your account number and send it to whoever is paying you.", and a yellow card with the account number as one chip per digit (grouped 3, 3, 4), the bank and the account name from the API. It SHALL show "Fee to receive: Free" and "When it arrives: We’ll notify you", and a Share account details button.

#### Scenario: Card
- **WHEN** the details have loaded
- **THEN** the number, bank and name are shown

### Requirement: Copy and share
Copy account number SHALL put the number on the clipboard and show "Copied" for about two seconds, only if the clipboard accepted it. Share account details SHALL open the share sheet with the name, bank and number. The number SHALL NOT be logged or stored.

#### Scenario: Copy
- **WHEN** the user presses Copy account number
- **THEN** the number is on the clipboard and the button says Copied

### Requirement: Receive states
The screen SHALL show a loading state and an error with Try again that never shows raw server text.

#### Scenario: Failure
- **WHEN** loading fails
- **THEN** a plain message and Try again are shown
