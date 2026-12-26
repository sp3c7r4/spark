## MODIFIED Requirements

### Requirement: Chat calls
The API service SHALL provide `chat.interpret` (one typed message in, either a question or a draft payment out) and `chat.sendVoice` (a voice note in, a question or a draft out). A draft SHALL carry no price: the app quotes it through the normal quote calls. `interpret` SHALL refuse a message with 10 or more digits and a message over 200 characters, with the validation kind. All calls SHALL go through the session guard.

#### Scenario: Draft
- **WHEN** "Send 20k to Bukola for the generator repair" is interpreted
- **THEN** a transfer draft for ₦20,000 to Bukola Salami with the note "the generator repair" is returned

#### Scenario: Question
- **WHEN** "Pay Bukola" is interpreted
- **THEN** a question asking how much is returned

#### Scenario: Account number
- **WHEN** a message holds a 10 digit number
- **THEN** it is refused with the validation kind

## ADDED Requirements

### Requirement: Send voice takes a recording
`chat.sendVoice` SHALL take the recording (a file and its length in milliseconds) and an optional conversation id, and return a question or a draft. It SHALL fail with `validation` for an empty or too long recording, and with `network`, `unavailable` or `unauthorized` like other calls. The live adapter SHALL upload the file in the request body, like a voice note, and never in the URL. The server SHALL refuse to act on a spoken PIN or account number, SHALL NOT keep the audio, and SHALL store only the label "Voice note" in history. The mock SHALL ignore the recording and return a sample draft, or a question when the unreadable control is set.

#### Scenario: Mock
- **WHEN** the mock is sent any recording
- **THEN** it returns the sample draft and stores a voice turn labelled "Voice note"

#### Scenario: Too long
- **WHEN** a recording longer than 60 seconds is sent
- **THEN** the call fails with a validation error

## REMOVED Requirements

### Requirement: Transcribe takes a recording
**Reason**: Voice is uploaded as a voice note and the AI answers from the audio, so there is no speech to text call.
