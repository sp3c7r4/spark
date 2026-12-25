## ADDED Requirements

### Requirement: Limit calls
The API service SHALL provide `limits.get` (daily limit, used today, what is left today and the preset options, whole kobo) and `limits.set` (new daily limit and the PIN). `set` SHALL check the PIN with the payment wrong-PIN count and lock, refuse zero, a fraction of a kobo, or more than ₦5,000,000, and return the new limit. Used today SHALL be the same figure the payment calls use.

#### Scenario: Get
- **WHEN** `limits.get` is called with ₦16,060 spent today
- **THEN** it returns a ₦200,000 limit and ₦16,060 used

#### Scenario: Set
- **WHEN** `limits.set` is called with the right PIN and ₦100,000
- **THEN** the next `limits.get` returns ₦100,000

### Requirement: Freeze and profile calls
The API service SHALL provide `account.freeze` and `account.unfreeze` (each with the PIN, same PIN rules, returning the profile) and `account.updateProfile` (nickname and email, validated, returning the profile). Freezing SHALL make every money-out call fail with the rejected kind.

#### Scenario: Freeze then pay
- **WHEN** the account is frozen and a payment is made
- **THEN** it fails with the rejected kind and nothing is charged

#### Scenario: Update profile
- **WHEN** a valid nickname and email are saved
- **THEN** the returned profile carries them
