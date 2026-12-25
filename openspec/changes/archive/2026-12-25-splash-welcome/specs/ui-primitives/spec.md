# ui-primitives Specification

## MODIFIED Requirements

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
