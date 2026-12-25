## ADDED Requirements

### Requirement: Profile changes
After a freeze, an unfreeze or a profile edit the session profile SHALL be replaced by the profile the service returned, so every screen sees the new account state and name. Nothing about the change SHALL be written to plain storage.

#### Scenario: Freeze updates the session
- **WHEN** the account is frozen
- **THEN** `session.profile.accountState` is `frozen`
