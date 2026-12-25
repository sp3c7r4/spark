## ADDED Requirements

### Requirement: Remembered user
The first name of the user SHALL be stored in secure storage next to the token when they sign in, and loaded when the app starts, so Log in can greet them. It SHALL be deleted whenever the token is deleted.

#### Scenario: Restart
- **WHEN** the app starts and a token is stored
- **THEN** the session is locked and the stored first name is available to Log in

## MODIFIED Requirements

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
