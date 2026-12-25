# ui-primitives Specification

## ADDED Requirements

### Requirement: Step header
The screen scaffold SHALL offer a header with a round back button at least 44 points wide and tall, and an optional label on the right such as "2 of 5". The back button SHALL be announced as "Back". The scaffold SHALL offer the soft page background used by the auth screens.

#### Scenario: Back button
- **WHEN** a screen gives a back action
- **THEN** a button labelled Back is shown and runs that action when pressed

#### Scenario: No header
- **WHEN** a screen gives neither a back action nor a label
- **THEN** no header is drawn

### Requirement: Keyboard handling
The screen scaffold SHALL move its content and its pinned footer clear of the keyboard, and SHALL keep taps working on controls while the keyboard is open.

#### Scenario: Footer above keyboard
- **WHEN** the keyboard opens on a screen with a pinned button
- **THEN** the button is drawn above the keyboard

### Requirement: Checkbox
The app SHALL provide a checkbox with a label that can hold inline text. It SHALL be announced as a checkbox with its checked state, toggle on press anywhere on its row, and have a touch target of at least 44 points.

#### Scenario: Toggle
- **WHEN** the user presses the label
- **THEN** the checkbox changes state and reports the new value

### Requirement: Code input
The app SHALL provide a code input of a set number of cells driven by one real numeric text input. It SHALL keep only digits, cap the length, offer the one-time-code autofill, mark the next empty cell as active, and be announced as a single field with its label.

#### Scenario: Paste
- **WHEN** a longer string with spaces is pasted
- **THEN** only the first digits that fit are kept

### Requirement: Field prefix and fill
Text fields SHALL support a fixed prefix shown before the text and a surface fill for use on the soft page background.

#### Scenario: Prefix
- **WHEN** a field has the prefix +234
- **THEN** the prefix is shown before the typed text and is not part of the value

### Requirement: PIN dots
The app SHALL provide PIN dots that show how many digits are entered without showing the digits, and describe the count to assistive technology. The PIN keypad SHALL be usable with the dots shown separately from it.

#### Scenario: Count only
- **WHEN** three digits are entered
- **THEN** three dots are filled and the digits are not rendered as text anywhere

### Requirement: Disabled primary look
A disabled primary or accent button SHALL be drawn with the soft fill and muted text instead of fading, as on the sign-up boards.

#### Scenario: Disabled accent button
- **WHEN** an accent button is disabled
- **THEN** it uses the soft button fill and muted text colour
