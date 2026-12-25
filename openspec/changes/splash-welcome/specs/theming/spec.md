# theming Specification

## ADDED Requirements

### Requirement: Soft colour tokens
The app SHALL expose a soft page background token and a soft button fill token for both themes. The soft page background SHALL be `#F4F4F1` in light and `#0B0B0C` in dark. The soft button fill SHALL be `#E2E2DD` in light and `#2B2B2E` in dark. Text in the theme text colour SHALL keep a contrast of at least 4.5 to 1 on both.

#### Scenario: Soft fill per theme
- **WHEN** a component asks for the soft button fill token
- **THEN** it receives `#E2E2DD` in the light theme and `#2B2B2E` in the dark theme

#### Scenario: Soft page background per theme
- **WHEN** a screen asks for the soft page background token
- **THEN** it receives `#F4F4F1` in the light theme and `#0B0B0C` in the dark theme
