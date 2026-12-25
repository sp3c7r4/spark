# edit-profile Specification

## Purpose

Letting the signed-in user change their nickname and email in Spark while their full name and phone number stay read only.

## Requirements

### Requirement: Edit profile
The screen SHALL show Back, the title "Edit profile", an initials avatar, a "What should we call you?" field and an Email field with the current values, and the Full name and Phone number as read-only. The full name SHALL carry the note "This matches your BVN. Contact Help to correct it." The change-number button and its note are not built.

#### Scenario: Read only
- **WHEN** the screen opens
- **THEN** the full name and phone cannot be edited

### Requirement: Save changes
Save changes SHALL be disabled until a field differs from what was saved and both fields are not empty. An email SHALL look like an email (one @ and a dot after it) or Save stays disabled with a short message. Saving SHALL call the API, update the session profile, and show "Changes saved".

#### Scenario: Dirty
- **WHEN** the nickname is changed
- **THEN** Save changes is enabled

#### Scenario: Saved
- **WHEN** the user saves
- **THEN** "Changes saved" is shown and Save changes is disabled again

#### Scenario: Bad email
- **WHEN** the email is "not an email"
- **THEN** Save changes stays disabled

### Requirement: Profile save errors
A failed save SHALL show a plain message and keep the typed values.

#### Scenario: Network error
- **WHEN** saving fails with a network error
- **THEN** a plain message is shown and the fields keep their text
