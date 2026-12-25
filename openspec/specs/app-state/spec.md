# app-state Specification

## Purpose

Defines the app-wide state for the signed-in session and user settings, what is stored on the device, and when a session ends, so every feature treats identity and preferences the same way.

## Requirements

### Requirement: Session state
The app SHALL keep one session state with the values signed-out, signing-in and signed-in, and the signed-in user's basic profile (first name, last name, account state). Navigation SHALL show the signed-out screens when the state is not signed-in and the signed-in screens otherwise.

#### Scenario: Cold start without a session
- **WHEN** the app starts and no valid session is stored
- **THEN** the signed-out flow is shown, starting with the splash screen

#### Scenario: Cold start with a session
- **WHEN** the app starts and a valid session is stored
- **THEN** the user must unlock with PIN or biometrics before any signed-in screen is shown

### Requirement: Secure storage of credentials
Session tokens SHALL be stored only in the platform secure storage. A PIN, OTP, BVN or full card or account credential SHALL NOT be written to any storage, state store, log or URL. The BVN SHALL be sent once during identity checking and SHALL NOT be kept on the device afterwards.

#### Scenario: Token storage
- **WHEN** a session token is received
- **THEN** it is written to secure storage and not to plain storage

#### Scenario: PIN never kept
- **WHEN** the user finishes entering a PIN
- **THEN** the digits are passed to the caller once and are not retained by any store

### Requirement: Settings state
The app SHALL keep a settings state that holds the theme mode, balance visibility, and a biometrics-enabled flag. Settings SHALL be saved on the device in plain storage and restored at start. The theme mode SHALL be available before the first themed screen is shown.

#### Scenario: Balance hidden stays hidden
- **WHEN** the user hides the balance and restarts the app
- **THEN** the balance is hidden after unlock

### Requirement: Logout clears user data
Logging out SHALL clear the profile, the token, the remembered name and any cached account data, and SHALL keep only the theme mode and other device-level preferences. A session that is locked instead SHALL clear the profile and cached account data but keep the token and the remembered name.

#### Scenario: Log out
- **WHEN** the user logs out
- **THEN** the secure token and name are deleted, user stores are reset, and Welcome is shown

#### Scenario: Locked
- **WHEN** the session is locked
- **THEN** the profile is cleared, the token and name stay in secure storage, and Log in is shown

### Requirement: Inactivity logout
The signed-in session SHALL lock after a period of inactivity, and Log in SHALL be shown with a message that the app was locked after inactivity. Any touch SHALL reset the timer. The period SHALL be a single configured value.

#### Scenario: Idle timeout
- **WHEN** the signed-in user does not touch the app for the configured period
- **THEN** the session locks and the user sees Log in with an inactivity message

#### Scenario: Timer resets
- **WHEN** the user touches the screen before the period ends
- **THEN** the period starts again

### Requirement: Session ends on authorization failure
When the API reports the session as unauthorized, the app SHALL lock the session once, clear user data and show Log in, without showing an error for each pending request.

#### Scenario: Expired token
- **WHEN** three requests are in flight and the first returns unauthorized
- **THEN** the session locks once and the user lands on Log in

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

### Requirement: Remembered user
The first name of the user SHALL be stored in secure storage next to the token when they sign in, and loaded when the app starts, so Log in can greet them. It SHALL be deleted whenever the token is deleted.

#### Scenario: Restart
- **WHEN** the app starts and a token is stored
- **THEN** the session is locked and the stored first name is available to Log in

### Requirement: Notifications store
A `notifications` store SHALL hold the loaded list, its status (idle, loading, ready, error) and a derived unread count. It SHALL be cleared whenever a session ends for any reason, so another person never sees the previous user's notifications. It SHALL NOT be written to storage.

#### Scenario: Cleared on lock
- **WHEN** the session is locked by inactivity
- **THEN** the store is empty and its unread count is 0

#### Scenario: Read updates the count
- **WHEN** an unread item is marked read
- **THEN** the unread count drops by one

### Requirement: Profile changes
After a freeze, an unfreeze or a profile edit the session profile SHALL be replaced by the profile the service returned, so every screen sees the new account state and name. Nothing about the change SHALL be written to plain storage.

#### Scenario: Freeze updates the session
- **WHEN** the account is frozen
- **THEN** `session.profile.accountState` is `frozen`
