# freeze Specification

## Purpose

Letting the user freeze their Spark account so no money leaves it, and unfreeze it again, each approved with a PIN.

## Requirements

### Requirement: Freeze screen
When the account is active the screen SHALL show Back, "Freeze account", "Freeze your account?", "Do this if you’ve lost your phone or see a payment you don’t recognise.", the points "Payments out stop" (Transfers, airtime and electricity) and "You can still receive", Freeze account and Cancel. Cancel SHALL go back to Settings.

#### Scenario: Cancel
- **WHEN** the user presses Cancel
- **THEN** Settings is shown and the account is still active

### Requirement: Freezing
Freeze account SHALL open the PIN sheet "To freeze your account". A right PIN SHALL freeze the account, update the session profile and show the frozen screen. Wrong PIN, lockout and failure rules are the same as for payments.

#### Scenario: Freeze
- **WHEN** the right PIN is entered
- **THEN** "Your account is frozen" is shown and the profile says frozen

### Requirement: Frozen screen and unfreezing
The frozen screen SHALL say "Your account is frozen", "No money can leave until you unfreeze it.", "You can still receive", Unfreeze account and Back to Settings. Unfreeze account SHALL open the PIN sheet "To unfreeze your account". A right PIN SHALL unfreeze the account and update the profile.

#### Scenario: Unfreeze
- **WHEN** the right PIN is entered on the frozen screen
- **THEN** the account is active again

### Requirement: A frozen account stops payments
While frozen, the service SHALL refuse transfers and bill payments, and the Send, Airtime and Electricity forms SHALL say so and keep Continue off. Receiving SHALL still work.

#### Scenario: Frozen send
- **WHEN** the account is frozen
- **THEN** Send cannot continue and says "Your account is frozen. Unfreeze it in Settings."
