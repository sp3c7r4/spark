## ADDED Requirements

### Requirement: Transcribe takes a recording
`chat.transcribe` SHALL take the recording (a file and its length in milliseconds) and return the sentence heard. It SHALL fail with `validation` for an empty or too long recording, and with `network`, `unavailable` or `unauthorized` like other calls. The live adapter SHALL send the recording in the request body and never in the URL. The mock SHALL ignore the recording and return a sample sentence.

#### Scenario: Mock
- **WHEN** the mock is asked to transcribe any recording
- **THEN** it returns the sample sentence

#### Scenario: Too long
- **WHEN** a recording longer than 60 seconds is sent
- **THEN** the call fails with a validation error
