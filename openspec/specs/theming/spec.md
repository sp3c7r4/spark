# theming Specification

## Purpose

Defines how the app chooses between light and dark appearance and which colour, type and shape tokens every screen uses, so all screens match the design canvas.

## Requirements

### Requirement: Theme mode choice
The app SHALL offer three theme modes: System, Light and Dark. System SHALL follow the device appearance and update live when the device appearance changes. Light and Dark SHALL override the device appearance. The default for a new install SHALL be System.

#### Scenario: Default follows the device
- **WHEN** the app starts for the first time and the device is in dark appearance
- **THEN** the app renders with the dark theme

#### Scenario: Explicit choice overrides the device
- **WHEN** the user chooses Light while the device is in dark appearance
- **THEN** every screen renders with the light theme

#### Scenario: System mode reacts to device changes
- **WHEN** the mode is System and the device switches from light to dark while the app is open
- **THEN** the app switches to the dark theme without a restart

#### Scenario: Choice is remembered
- **WHEN** the user chooses Dark and restarts the app
- **THEN** the app starts in the dark theme

### Requirement: Colour tokens
The app SHALL expose named colour tokens for both themes. Screens SHALL use tokens only and SHALL NOT use literal colour values. Light tokens SHALL be: ink `#0B0B0C`, surface `#FFFFFF`, subtle surface `#F1F1ED`, muted text `#63635F`, hairline `#B9B9B6`. Dark tokens SHALL be: background `#0B0B0C`, text `#F6F6F3`, muted text `#A3A3A0`, surfaces `#171719`, `#242427` and `#252528`. Both themes SHALL share the accent yellow `#FDCB05`, danger `#D92D3A`, success `#118A4E` and info `#3B82F6`.

#### Scenario: Token resolves per theme
- **WHEN** a component asks for the muted text token
- **THEN** it receives `#63635F` in the light theme and `#A3A3A0` in the dark theme

#### Scenario: Accent is theme independent
- **WHEN** a component asks for the accent token in either theme
- **THEN** it receives `#FDCB05`

### Requirement: Typography
The app SHALL use the Satoshi typeface (static weights 400, 500, 700 and 900, with 600 shown as 700 and 800 as 900), with a system sans-serif fallback. Text sizes SHALL come from a fixed scale of 12, 14, 16, 18, 20, 22, 24, 26, 28 and 34. Text SHALL respect the device font scale up to a limit that keeps screens usable.

#### Scenario: Font is ready before first screen
- **WHEN** the app starts
- **THEN** fonts are loaded before the first themed screen is shown, and the splash screen is not interrupted

#### Scenario: Font fails to load
- **WHEN** the Satoshi font cannot be loaded
- **THEN** the app falls back to the system sans-serif and remains usable

### Requirement: Shape and spacing tokens
The app SHALL expose corner radius tokens of 6, 12, 22, 28, 32 and 36, and a spacing scale based on 4. Screens SHALL use these tokens.

#### Scenario: Card radius
- **WHEN** a card is rendered
- **THEN** it uses the card radius token from the shape scale

### Requirement: Status bar follows the theme
The status bar content SHALL be dark on light backgrounds and light on dark backgrounds. A screen with its own background, such as the splash, MAY override this.

#### Scenario: Dark theme status bar
- **WHEN** the dark theme is active on a themed screen
- **THEN** status bar icons are light

### Requirement: Contrast
Text and essential controls SHALL meet a contrast ratio of at least 4.5 to 1 against their background in both themes, except large text which SHALL meet 3 to 1.

#### Scenario: Muted text on surface
- **WHEN** muted text is shown on a surface in either theme
- **THEN** its contrast ratio is at least 4.5 to 1

### Requirement: Soft colour tokens
The app SHALL expose a soft page background token and a soft button fill token for both themes. The soft page background SHALL be `#F4F4F1` in light and `#0B0B0C` in dark. The soft button fill SHALL be `#E2E2DD` in light and `#2B2B2E` in dark. Text in the theme text colour SHALL keep a contrast of at least 4.5 to 1 on both.

#### Scenario: Soft fill per theme
- **WHEN** a component asks for the soft button fill token
- **THEN** it receives `#E2E2DD` in the light theme and `#2B2B2E` in the dark theme

#### Scenario: Soft page background per theme
- **WHEN** a screen asks for the soft page background token
- **THEN** it receives `#F4F4F1` in the light theme and `#0B0B0C` in the dark theme
