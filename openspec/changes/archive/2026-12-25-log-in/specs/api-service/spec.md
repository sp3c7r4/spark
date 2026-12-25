## ADDED Requirements

### Requirement: Unlock call
The API service SHALL provide a call that takes the stored token and a PIN and returns the profile and a new session token. A wrong PIN SHALL fail with the validation kind and carry how many tries are left, without repeating server text. The third wrong PIN for a token SHALL fail with the locked kind and a wait of 900 seconds. The call SHALL NOT log or include the PIN or token in an error, and SHALL NOT report unauthorized to the session.

#### Scenario: Right PIN
- **WHEN** the stored token and the right PIN are sent
- **THEN** a profile and a new session token come back

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is sent for the first time
- **THEN** the call fails with the validation kind and 2 tries left

#### Scenario: Locked
- **WHEN** a third wrong PIN is sent for one token
- **THEN** the call fails with the locked kind and a wait of 900 seconds
