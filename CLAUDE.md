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
- Tests use `jest-expo` with React Native Testing Library.
- Inactivity lock is 5 minutes. It locks the app (token and first name stay in secure storage, user data is cleared) and the PIN unlocks it. Only the user's Log out forgets the device. 3 wrong PINs lock log in for 15 minutes.
- Sign-up is one route per step: `/phone`, `/otp`, `/identity`, `/pin` (create and confirm are two stages of one screen,
  so `/pin-confirm` is gone) and `/ready` (inside the signed-in group). `expo-clipboard` is approved for Copy.
- OTP: 6 digits, resend after 60 seconds, the first send plus 3 resends, 5 wrong codes lock for 15 minutes.
  BVN: 3 failed checks lock for 15 minutes. A BVN or code failure shows a plain message and never raw server text.
- Icons are the SVGs from the design canvas, not an icon library.
- The font is Satoshi (files are git-ignored because of its licence, see `docs/FONTS.md`).
- This repo (`github.com/sp3c7r4/spark`) is the mobile app only. Backend and infra live elsewhere.

## Open questions (not decisions)

- App display name, Android package id and iOS bundle id (name is currently "Spark").
- Dark splash variant: the canvas has one, the app ships the yellow one only.
- Missing from the canvas: Details screen, Biometrics screen, global loading, error and offline states.
