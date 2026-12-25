# Tasks

## 1. Shared pieces

- [x] 1.1 Add `backgroundSoft` and `fillSoft` to the tokens, with value and contrast tests (AC1)
- [x] 1.2 Button: soft variant, pressed scale 0.96 only when enabled, label weight 500, with tests (AC2)
- [x] 1.3 Add `hash` and `chat` icons from the canvas, and the `tint` prop on `Icon`, with tests (AC3)

## 2. Floating motion

- [x] 2.1 Write failing tests for the float plan, then implement `lib/float.ts` (AC4)
- [x] 2.2 Add the `Float` component with reduce motion support, with a test (AC5)

## 3. Welcome screen

- [x] 3.1 Copy the hero and the two pattern images to `assets/welcome/`
- [x] 3.2 Add the static `SparkLogo` and the artwork stage in `components/welcome/`
- [x] 3.3 Replace `app/(auth)/welcome.tsx`, with screen tests for content, navigation and accessibility (AC6, AC7)

## 4. Validate

- [x] 4.1 Run Gate 3 and record the results below, with light and dark screenshots compared to the boards (AC8)
- [x] 4.2 Update `docs/ROADMAP.md`

## Validation

Provenance: same session (self-review, no fresh-context review needed: no auth, PIN, money, storage, API or new dependency).

| Step | Result | Time |
| ---- | ------ | ---- |
| `npx biome ci .` | pass, 87 files | 1s |
| `npm run typecheck` | pass | 6s |
| `npm test` | 11 suites, 95 tests, all pass (was 73 before this change) | 7s |
| `npx expo export --platform android` | pass, `dist/` deleted | 17s |
| `npx expo-doctor` | 20/20 | 14s |
| Dev processes | Metro stopped by pid, port 8081 and `expo start` count 0 | |
| Dash search | no hits in touched files | |

Tests were written first and failed for the right reasons (missing module, missing tokens and variant), then passed.

Emulator (Pixel_8, Expo Go, light and dark via device night mode, theme set to System), compared with boards `WelcomeLight` and `Welcome`:

- Matches: wordmark, headline and promise copy and wrapping, button colours and shapes, hero position and size, the six floating icons at their positions and colours, pattern in both themes.
- Differences: icons sit at slightly different heights from a still board because they are mid-float. The yellow gear at the top right is Expo Go's dev button, not the app.
- Fix found on device: the hero image was given an absolute position twice, so it drew offset to the right. Fixed and re-checked.
- Failure or empty state: Welcome has none by design. The missing-image case is covered by a unit test only, not on the device.

Not verified: reduce motion on the device (unit tested only), frame rate on a low-end phone, the 5 minute logout and offline banner from foundation.

Self-review: AC1 to AC7 are met by tests and AC8 by the screenshots above. No doc claims something false. One test is weaker than it looks: the "image fails to load" test only proves the buttons render after an error event, since the layout never depended on the images.
