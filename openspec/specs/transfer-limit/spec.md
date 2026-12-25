# transfer-limit Specification

## Purpose

Letting the user see and change the most they can send in a day in Spark, with the used and left figures, approved with a PIN.

## Requirements

### Requirement: Transfer limit screen
The screen SHALL show Back, the title "Transfer limit", "Most you can send in a day" with the amount in a field, a bar and "Used today ₦X" with "₦Y left" taken from the API for the saved limit (typing a new figure does not change it), "Choose a limit" with four presets (₦50,000, ₦100,000, ₦200,000, ₦500,000) from the API, a note, and Save limit. The current limit SHALL start in the field and its preset SHALL be highlighted.

#### Scenario: Presets
- **WHEN** the screen opens with a ₦200,000 limit
- **THEN** ₦200,000 is highlighted and "₦183,940 left" is shown for ₦16,060 used

### Requirement: Changing the limit
Typing or choosing a preset SHALL change the field. Save limit SHALL be disabled until the value differs from the saved one and is above zero. The note SHALL say "A lower limit starts right away. We’ll ask for your PIN." when lowering and "To raise your limit, we’ll ask for your PIN." when raising. Save limit SHALL open the PIN sheet with "New limit ₦X a day".

#### Scenario: Raise
- **WHEN** the value is higher than the saved one
- **THEN** the raise note is shown and Save limit is enabled

### Requirement: Limit PIN and result
The PIN sheet SHALL follow the payment PIN rules: wrong PIN shows the tries left, three lock, the pad clears after a failure, one request per entry. A right PIN SHALL save the limit, close the sheet and show "Your new limit is saved." A refusal (over what the service allows) SHALL show its plain message.

#### Scenario: Saved
- **WHEN** the right PIN is entered
- **THEN** "Your new limit is saved." is shown and the bar and "left" update

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is entered
- **THEN** "Wrong PIN. 2 tries left." is shown and the limit is unchanged
