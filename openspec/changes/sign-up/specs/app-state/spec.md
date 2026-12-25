# app-state Specification

## ADDED Requirements

### Requirement: Sign-up progress state
The app SHALL keep the progress of an unfinished sign-up in a store held in memory only. It SHALL hold the phone number, the verified-phone token and the first name, and nothing else. It SHALL NOT hold a code, BVN or PIN, and SHALL NOT be persisted. It SHALL be cleared when Welcome opens and when the account is created.

#### Scenario: Not persisted
- **WHEN** the app restarts during sign-up
- **THEN** the store is empty

#### Scenario: Cleared on success
- **WHEN** the account has been created
- **THEN** the store is empty

#### Scenario: Cleared on Welcome
- **WHEN** the user returns to Welcome from the phone step
- **THEN** the store is empty

### Requirement: Account created signs the user in
Creating an account SHALL store the session token in secure storage and set the session to signed in in the same step, so the token is not held anywhere else.

#### Scenario: Token location
- **WHEN** the account is created
- **THEN** the token is in secure storage, the session is signed in, and no other store holds the token
