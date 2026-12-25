# ui-primitives Specification

## Purpose

Defines the shared building blocks that feature screens compose, so layout, touch behaviour and accessibility are identical everywhere.

## Requirements

### Requirement: Screen scaffold
Every screen SHALL be built on a shared scaffold that applies the theme background, respects safe areas, keeps content clear of the keyboard, and supports an optional header with a back action and a title.

#### Scenario: Safe areas
- **WHEN** a screen is shown on a device with a camera cut-out and a gesture bar
- **THEN** content does not overlap either

#### Scenario: Keyboard
- **WHEN** a text field near the bottom is focused
- **THEN** it and its primary action stay visible above the keyboard

### Requirement: Button
The app SHALL provide a button with primary, accent, soft, secondary and destructive variants and loading and disabled states. A button SHALL ignore presses while loading or disabled, and SHALL expose its label and busy state to assistive technology. Touch targets SHALL be at least 44 by 44 points. While pressed, a button SHALL shrink slightly to 96 percent of its size, and SHALL NOT do so while disabled or loading.

#### Scenario: Repeated taps while loading
- **WHEN** the user taps a primary button twice while it is loading
- **THEN** the action runs once

#### Scenario: Disabled button
- **WHEN** a button is disabled
- **THEN** pressing it does nothing and it is announced as disabled

#### Scenario: Pressed feedback
- **WHEN** the user presses and holds an enabled button
- **THEN** it is drawn at 96 percent of its size until released

### Requirement: Text field
The app SHALL provide a labelled text field with helper text, an error message, an optional prefix and keyboard type options. The label SHALL stay visible when the field has a value.

#### Scenario: Error shown
- **WHEN** a field is given an error message
- **THEN** the message appears under the field and is announced by assistive technology

### Requirement: PIN pad
The app SHALL provide a numeric PIN pad with a configurable length, dot indicators, a delete key and an optional biometric key. Entered digits SHALL never be shown, logged or stored in component state beyond the entry itself. The pad SHALL report completion once, when the last digit is entered.

#### Scenario: Complete entry
- **WHEN** the user enters the fourth digit on a four digit pad
- **THEN** the completion callback receives the PIN once and the dots show four filled

#### Scenario: Delete
- **WHEN** the user presses delete with two digits entered
- **THEN** one digit is removed and two dots remain filled

#### Scenario: Reset after error
- **WHEN** the screen reports a wrong PIN
- **THEN** the pad clears and shakes unless reduce motion is on

### Requirement: Bottom sheet
The app SHALL provide a bottom sheet that can be dismissed by its close control, by dragging down, and by the Android back action, unless the sheet is marked as blocking.

#### Scenario: Back action
- **WHEN** a dismissible sheet is open and the user presses the Android back button
- **THEN** the sheet closes and the screen below stays

### Requirement: List row and status chip
The app SHALL provide a list row with leading icon or avatar, title, subtitle and trailing value, and a status chip for Successful, Pending, Failed and Reversed. Status SHALL be conveyed by text as well as colour.

#### Scenario: Pending transaction row
- **WHEN** a pending transaction is rendered as a row
- **THEN** it shows the word Pending, not only a colour

### Requirement: Motion
Animations SHALL be skipped or reduced to a simple fade when the device reduce-motion setting is on.

#### Scenario: Reduce motion
- **WHEN** reduce motion is on and a sheet opens
- **THEN** it appears without a sliding animation

### Requirement: Accessibility basics
Interactive elements SHALL have accessible roles and labels, and icon-only controls SHALL have text labels for assistive technology.

#### Scenario: Icon-only button
- **WHEN** a close icon button is rendered
- **THEN** screen readers announce it as Close, button

### Requirement: Icons
The app SHALL draw icons from one shared set taken from the design canvas, rendered by a single icon component that takes a name, size and colour. Icons SHALL take their colour from the theme by default, and a caller MAY give an exact colour for decorative artwork. Decorative icons SHALL be hidden from assistive technology.

#### Scenario: Icon follows the theme
- **WHEN** an icon is rendered with no colour given in the dark theme
- **THEN** it uses the theme text colour

#### Scenario: Exact colour
- **WHEN** an icon is given an exact colour
- **THEN** it is drawn in that colour in both themes

#### Scenario: Unknown icon name
- **WHEN** a screen asks for an icon that is not in the set
- **THEN** the build fails type checking instead of showing a blank space
