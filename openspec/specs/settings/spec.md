# settings Specification

## Purpose

The Settings tab in Spark: the signed-in user's name, entries for profile, transfer limit and freeze, Log out, and the app version.

## Requirements

### Requirement: Settings list
The Settings tab SHALL show the title "Settings" and cards: a profile row (initials avatar, full name, "Edit profile") that opens `/profile`; Transfer limit with "₦X a day" from the API that opens `/limit`; Freeze account with "Stop all outgoing payments", or "Your account is frozen" while frozen, that opens `/freeze`; and Log out. It SHALL end with the Spark wordmark and the app version.

#### Scenario: Rows
- **WHEN** Settings opens
- **THEN** the name, the limit "₦200,000 a day" and the three actions are shown

#### Scenario: Open a row
- **WHEN** the user presses Transfer limit
- **THEN** `/limit` opens

### Requirement: Log out
Log out SHALL end the session for good (forget this device) and go to Welcome. It SHALL clear data held for the user.

#### Scenario: Log out
- **WHEN** the user presses Log out
- **THEN** the session is signed out and Welcome is shown

### Requirement: Settings states
The limit under Transfer limit SHALL show a short placeholder while loading, and nothing wrong if it fails: the row stays and opens the limit screen.

#### Scenario: Limit fails to load
- **WHEN** loading the limit fails
- **THEN** the row shows no figure and still opens `/limit`
