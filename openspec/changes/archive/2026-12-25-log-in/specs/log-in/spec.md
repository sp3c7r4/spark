# log-in Specification

## Purpose

Lets a returning user prove who they are with their 4-digit PIN.

## ADDED Requirements

### Requirement: Log in screen
The Log in screen SHALL clone the "Wrong PIN" board in light and dark: the Spark wordmark, "Welcome back, <first name>" and "Enter your PIN", "Not <first name>? Log out", four PIN dots, a message line with "Forgot PIN?", and the PIN pad. It SHALL be shown only when a user is remembered on the device. When nobody is remembered it SHALL send the user to Welcome.

#### Scenario: Returning user
- **WHEN** the app opens and a user is remembered
- **THEN** Log in greets them by first name and asks for the PIN

#### Scenario: Nobody remembered
- **WHEN** Log in is opened and nobody is remembered
- **THEN** the user is sent to Welcome

### Requirement: Checking the PIN
When the fourth digit is entered the PIN SHALL be sent once to unlock the session, after the same short pause the sign-up PIN uses. On success the user SHALL be signed in and shown Home. The PIN SHALL stay only in the pad's state, SHALL be cleared after every attempt, and SHALL NOT be logged, put in a URL or stored.

#### Scenario: Right PIN
- **WHEN** the user enters the right PIN
- **THEN** the session is unlocked and Home is shown

#### Scenario: Wrong PIN
- **WHEN** the user enters a wrong PIN with tries remaining
- **THEN** the dots clear and the message reads "Wrong PIN. N tries left." with the count from the server, and "1 try left." for one

### Requirement: Lockout after wrong PINs
After 3 wrong PINs the service SHALL lock log in for 15 minutes. While locked the pad SHALL be disabled and the message SHALL say how long to wait, in the same plain words used for other lockouts. Log out SHALL stay available.

#### Scenario: Third wrong PIN
- **WHEN** the user enters a third wrong PIN
- **THEN** the pad is disabled and the message says to try again in 15 minutes

### Requirement: Failures that are not a wrong PIN
A timeout, network or service failure SHALL show the plain message and a Try again button, SHALL NOT count as a wrong PIN, and SHALL clear the digits. A refused unlock, such as a device the service no longer recognises, SHALL show the message and leave Log out available.

#### Scenario: Offline
- **WHEN** the PIN is sent and the network fails
- **THEN** the message says there is no connection, the dots clear and no try is used

### Requirement: Why you are here
When the session was locked for inactivity or an unauthorized reply, Log in SHALL show a short notice saying so above the PIN dots. No notice SHALL show after a cold start.

#### Scenario: Inactivity
- **WHEN** the signed-in user is idle for the configured period
- **THEN** Log in opens with a notice that the app was locked after inactivity

### Requirement: Log out and Forgot PIN
Log out SHALL delete the token and the remembered name and show Welcome. Forgot PIN SHALL open the phone step of sign-up. On Welcome, Log in SHALL open Log in when a user is remembered and the phone step otherwise. Splash SHALL open Log in instead of Welcome when a user is remembered.

#### Scenario: Log out
- **WHEN** the user taps Log out
- **THEN** the token and name are deleted and Welcome is shown

### Requirement: Accessibility and theming
Log in SHALL use theme tokens in both themes. The dots SHALL announce how many digits are entered, the message line SHALL be a live region, and Log out and Forgot PIN SHALL be at least 44 points tall.

#### Scenario: Message announced
- **WHEN** a wrong PIN message appears
- **THEN** it is announced without moving focus
