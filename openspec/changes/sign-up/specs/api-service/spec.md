# api-service Specification

## ADDED Requirements

### Requirement: Sign-up calls
The API service SHALL provide calls to request a code for a phone number, verify a code, check a BVN and date of birth, create the account, and read the account details. Verifying a code SHALL return a short-lived token that proves the phone number. Creating the account SHALL take that token, the PIN and an idempotency key, and SHALL return the signed-in profile and a session token. These calls SHALL go through the same gateway, mock and live modes and error handling as every other call.

#### Scenario: Verify then create
- **WHEN** a code is verified and an account is then created with the returned token
- **THEN** the call returns a profile and a session token

#### Scenario: Create twice with one key
- **WHEN** create account is sent twice with the same idempotency key
- **THEN** one account exists and both calls return the same profile

#### Scenario: Wrong code
- **WHEN** a wrong code is verified
- **THEN** the call fails with a validation error carrying a message for the code field

#### Scenario: Token required
- **WHEN** create account is sent with a token that was not issued for a verified phone
- **THEN** the call is rejected

### Requirement: Lockout errors
The API service SHALL have an error kind for being locked out after too many attempts. It SHALL carry how many seconds to wait and a plain message that does not repeat server text.

#### Scenario: Locked after wrong codes
- **WHEN** five wrong codes are sent for one phone number
- **THEN** the next call fails with the locked kind and a wait of 900 seconds

#### Scenario: Resend limit
- **WHEN** a fourth resend is requested for one phone number
- **THEN** the call fails with the locked kind

### Requirement: Sign-up data stays out of logs
No sign-up call SHALL log or include in an error a code, BVN, PIN or token.

#### Scenario: Error content
- **WHEN** a sign-up call fails
- **THEN** the error message and fields contain none of the values that were sent
