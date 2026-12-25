@AGENTS.md

## Decisions made by the user

- Expo Router for navigation, TypeScript, Biome for lint and format.
- Android first, but the code stays cross-platform.
- Styling uses the plain React Native `StyleSheet` API. Uniwind and NativeWind were rejected.
- Theme has three modes: System, Light and Dark. The user can toggle between them, and System follows the device.
- State is Zustand. Data comes from an API service that has mock functions behind it until the backend exists.
- Specs and plans are written with OpenSpec, one change per feature, each carrying all of that feature's screens.
- Develop in Expo Go for now. A development build comes later, when a native module needs it.
- Commit and push with the `commit` skill (`.claude/skills/commit/SKILL.md`). Never add Claude attribution or
  `Co-Authored-By` lines, and commit with the GitHub noreply identity.
- This repo (`github.com/sp3c7r4/spark`) is the mobile app only. Backend and infra live elsewhere.

## Open questions (not decisions)

- Test runner (suggested: jest-expo with React Native Testing Library). Needed before the Foundation build starts.
- Inactivity logout timeout (suggested: 5 minutes).
- App display name, Android package id and iOS bundle id (name is currently "Spark").
- Dark splash variant: the canvas has one, the app ships the yellow one only.
- Missing from the canvas: Details screen, Biometrics screen, BVN partial and failed states, OTP resend and lockout,
  global loading, error and offline states.
- Font licensing: the canvas lists Satoshi first and Geologica second. Only Geologica is freely available.
