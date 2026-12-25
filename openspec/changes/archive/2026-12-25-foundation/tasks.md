# Tasks

## 1. Money

- [x] 1.1 Install `jest-expo` and React Native Testing Library as dev dependencies and add a `test` script (approved)
- [x] 1.2 Write failing tests for kobo parse, format, split and signed display (AC3)
- [x] 1.3 Implement `lib/money.ts` until the tests pass

## 2. Theme and fonts

- [x] 2.1 Add `theme/tokens.ts` with light and dark colours, radii, spacing and type scale, and a test for token values (AC2)
- [x] 2.2 Add the settings store with persisted `themeMode`, `balanceHidden` and `biometricsEnabled` (AC1, AC4)
- [x] 2.3 Add `ThemeProvider` and `useTheme()` with System, Light and Dark and live device changes (AC1)
- [x] 2.4 Load Satoshi weights 400, 500, 700 and 900 (600 uses Bold, 800 uses Black) from git-ignored files, with a system fallback
- [x] 2.5 Gate the root layout on fonts and settings hydration while the native splash stays up

## 3. API service

- [x] 3.1 Add typed `ApiError` and the result types, including `pending` for money operations (AC7)
- [x] 3.2 Add the `ApiClient` interface and the mock adapter with delay, failure and timeout switches (AC6, AC7)
- [x] 3.3 Add mode selection from `EXPO_PUBLIC_API_MODE` with the production guard (AC11)
- [x] 3.4 Add idempotency key creation and reuse on retry (AC7)
- [x] 3.5 Add the single unauthorized handler that ends the session once (AC8)

## 4. Session and storage

- [x] 4.1 Add secure token storage in `services/auth-storage.ts`, with a test that nothing sensitive reaches AsyncStorage (AC4)
- [x] 4.2 Move `lib/session.tsx` to a Zustand session store and update the route guards
- [x] 4.3 Add logout that clears user data and keeps the theme mode
- [x] 4.4 Add the inactivity timer hook and the log in message (AC5)

## 5. Shared components

- [x] 5.1 Add Screen, Button and TextField (AC10)
- [x] 5.2 Add PinPad with a once-only completion callback and no retained digits (AC10)
- [x] 5.3 Inventory every distinct icon across the canvas boards, extract them to `components/ui/icons.ts` with their viewBox, and add the `Icon` component with a size and colour prop (AC10)
- [x] 5.4 Add Sheet, Row and StatusChip
- [x] 5.5 Add Banner (offline, frozen), Skeleton, loading, error and empty views, and `useOnline()` (AC9)
- [x] 5.6 Add the development-only gallery route showing every primitive and every icon in both themes

## 6. Wrap up

- [ ] 6.1 Remove `components/placeholder.tsx`. Not done on purpose: each feature change deletes the placeholders for its own screens, and the file goes with the last one
- [x] 6.2 Run Gate 3 on the emulator, light and dark, and record the screenshots
- [x] 6.3 Update `docs/ROADMAP.md` and commit with the commit skill

## Validation

Run 2026-12-25 on Node 22, Android emulator `Pixel_8` through Expo Go. Gate 3 steps, with the real results:

| Step | Result |
| ---- | ------ |
| `npx biome ci .` | pass, 1s |
| `npm run typecheck` | pass, 12s |
| `npm test` | 8 suites, 63 tests passed, 10s (73 tests in 9 suites after the later Sheet, Row and state view tests) |
| `npx expo export --platform android` | pass, 62s, 1326 modules, Hermes bundle 2.8 MB, `dist/` deleted |
| `npx expo-doctor` | 20 of 20 checks passed |
| Dev processes | the Metro servers started here were stopped by pid, none survive |

On the emulator, in the dev gallery (`/gallery`), light and dark: Satoshi text, all 29 icons (filled and stroked), every
button state, text field with error, status chips, banners, PIN pad, Row, Skeleton, empty and error views, and the
Sheet. The sign in and log out round trip also works: Log in, mock API profile, Home, Settings, Log out, back on Log in.

Found and fixed by running on the device, not by tests: `Appearance.setColorScheme(null)` crashed Android (now
`"unspecified"`), `expo-asset` was missing for `expo-font`, a duplicate React key in the PIN pad, and logging out landed
on the gallery instead of Log in.

Not verified, so do not read this as covered:

- No screenshot is stored in the repo, and the canvas comparison is by eye for the gallery only. Real screens are
  compared in their own changes.
- The inactivity logout (5 minutes) is covered by timer unit tests, not waited out on the device.
- The offline banner is covered by unit tests only. Airplane mode was not toggled on the emulator.
- The Sheet test once failed with a timeout. Cause found: under machine load it is the first test to load `Modal` and
  exceeded Jest's 5 second default (2 of 4 concurrent cold runs failed). Fixed with `testTimeout` of 20000 in the Jest
  config, then 6 of 6 concurrent cold runs passed. No assertion was changed.
- Dark and light were checked in the gallery, the native yellow splash is still unverified (needs a build).
