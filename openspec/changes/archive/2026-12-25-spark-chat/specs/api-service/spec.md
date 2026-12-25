## ADDED Requirements

### Requirement: Chat calls
The API service SHALL provide `chat.interpret` (one message in, either a question or a draft payment out) and `chat.transcribe` (a sentence heard). A draft SHALL carry no price: the app quotes it through the normal quote calls. `interpret` SHALL refuse a message with 10 or more digits and a message over 200 characters, with the validation kind. All calls SHALL go through the session guard.

#### Scenario: Draft
- **WHEN** "Send 20k to Bukola for the generator repair" is interpreted
- **THEN** a transfer draft for ₦20,000 to Bukola Salami with the note "the generator repair" is returned

#### Scenario: Question
- **WHEN** "Pay Bukola" is interpreted
- **THEN** a question asking how much is returned

#### Scenario: Account number
- **WHEN** a message holds a 10 digit number
- **THEN** it is refused with the validation kind
