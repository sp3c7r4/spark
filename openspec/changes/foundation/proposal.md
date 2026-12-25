# Proposal

## Why

Every Spark screen in the design canvas (about 80 boards, light and dark) depends on the same theme, components, money formatting, state and API access. Building these once, first, keeps the ten feature changes that follow consistent and lets each of them focus on its own screens.

## What Changes

- Add a theme system with three user choices (System, Light, Dark), tokens taken from the canvas, and the Satoshi typeface.
- Add shared UI primitives used across features: screen scaffold, button, text field, PIN pad, bottom sheet, list row, status chip.
- Add money handling in whole kobo with one display format.
- Add Zustand stores for session and settings, with persistence and inactivity logout.
- Add an API service layer with a mock adapter, so screens never call mock functions or fetch directly.
- Add shared loading, error, offline and frozen-account states.
- Rename the splash placeholder route wiring where needed so the existing splash keeps working under the new providers.

## Capabilities

### New Capabilities
- `theming`: theme mode choice, colour and type tokens, status bar behaviour.
- `ui-primitives`: reusable building blocks every feature screen composes.
- `money-format`: integer kobo amounts and their display.
- `app-state`: session and settings state, persistence, inactivity logout.
- `api-service`: the single gateway to the backend, with a mock adapter and a typed error model.
- `screen-states`: loading, error, offline and frozen-account presentation.

### Modified Capabilities

None. The existing splash screen is unchanged in behaviour.

## Impact

- New code under `components/ui`, `theme`, `lib/money`, `stores`, `services/api`.
- New dependencies: Zustand, AsyncStorage, expo-secure-store, the Satoshi font files (git-ignored, ITF Free Font License), NetInfo.
- Every later feature change imports from these modules; none re-implements them.
- Out of scope: any feature screen, real backend calls, push notifications, biometrics hardware.
