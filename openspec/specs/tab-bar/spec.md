# tab-bar Specification

## Purpose
TBD - created by archiving change home-shell. Update Purpose after archive.

## Requirements

### Requirement: Floating tab bar
The app SHALL show a floating pill with three round 56 point buttons (Home, Spark, Settings) centred above the bottom edge on the tab screens. The active button SHALL have the accent fill and report itself as selected to screen readers. Every button SHALL have a label and a touch target of at least 44 points. The bar SHALL follow the theme: a dark pill in light mode and a raised dark pill in dark mode.

#### Scenario: Active tab
- **WHEN** Home is open
- **THEN** the Home button has the accent fill and is selected, and Spark and Settings are not

#### Scenario: Switching tabs
- **WHEN** the user presses Settings
- **THEN** the Settings tab opens and its button becomes selected

#### Scenario: Not over other screens
- **WHEN** a screen outside the tabs is open, such as Notifications
- **THEN** the bar is not shown
