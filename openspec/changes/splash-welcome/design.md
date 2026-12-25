# Design

## Context

The canvas boards are `WelcomeLight` and `Welcome` (dark), both 390 by 844. They differ only in colours and in the background pattern image. The foundation already provides the theme, `Button`, `Icon`, `Text` and the animated wordmark paths. The splash screen already replaces itself with `/welcome`.

## Decisions

- **D1. Draw the artwork in a fixed 390 by 844 stage.** The hero and the six icons sit at absolute positions measured from the board (hero 208 by 342 at 91, 136; icons listed below). The stage is centred horizontally, so narrower phones lose a few points at each edge and nothing important clips. On shorter screens the stage scales down by `min(1, height / 844)` from its top so the artwork stays above the headline. Rejected: percentage positions, because the icons are placed around the hero and drift apart on other shapes of screen.
- **D2. Text and buttons use normal flex layout, anchored to the bottom.** Padding is 58 top, 20 sides and 36 bottom, the headline block has `margin-top: auto`, buttons are 8 apart. The art never takes part in layout.
- **D3. The floating motion is a pure plan plus a thin hook.** A pure function turns a start offset in seconds into a first partial leg and then the repeating legs (down to -6, up to +6, 5 seconds each, ease in out). It is unit tested. A small `Float` component runs it with `Animated` and the native driver, and renders still when reduce motion is on. Rejected: one shared clock with interpolation, because a cycle that reverses cannot wrap with a plain interpolation.
- **D4. Icon colours are artwork, not theme tokens.** The six floating icon colours are a fixed palette for each theme kept next to the artwork. `Icon` gains an exact `tint`. Page and button colours are real tokens (see D5).
- **D5. Two new tokens.** `backgroundSoft` (light `#F4F4F1`, dark `#0B0B0C`) and `fillSoft` (light `#E2E2DD`, dark `#2B2B2E`). Button gets a `soft` variant that uses `fillSoft`.
- **D6. Button changes for the whole app.** Pressed state is a scale to 0.96, as the canvas does on every button, replacing the opacity dip. Label weight is 500 as on the board.
- **D7. Wordmark is static here.** A small `SparkLogo` reuses the path data of the animated wordmark and draws letters in the text colour and the bolt in the accent. The animated one stays for the splash.
- **D8. Images are local assets, not downloaded.** Hero bolt, light pattern and dark pattern are webp files copied from the canvas into `assets/welcome/`. React Native decodes webp on Android and iOS, so no dependency is added. If an image fails the screen still renders (`onError` is ignored, the text layer does not depend on it).
- **D9. Welcome stays inside the signed-out group.** No guard change. After the splash, `router.replace("/welcome")` is already in place, so back from Log in lands on Welcome.

Floating icons, in stage points (left, top, size, rotation, start offset in seconds). Light and dark colours:

| Icon | Left | Top | Size | Rotate | Offset | Light | Dark |
| ---- | ---- | --- | ---- | ------ | ------ | ----- | ---- |
| hash | 316 | 168 | 30 | 14 | 1.0 | `#118A4E` | `#2BC26B` |
| phone | 74 | 196 | 32 | -14 | 2.4 | `#1F7AE0` | `#3B9DFF` |
| mic | 26 | 300 | 30 | -10 | 3.6 | `#D92D3A` | `#FF4D55` |
| camera | 330 | 356 | 30 | 12 | 0.4 | `#E8691B` | `#FF8A3D` |
| chat | 62 | 430 | 30 | -12 | 4.4 | `#7C55E0` | `#B08CFF` |
| arrow-up-right | 292 | 466 | 26 | 10 | 1.8 | `#0E9A9A` | `#22C7C7` |

The hero floats with offset 0.

## Routes

| Path | Params | Session | Where | Deep link |
| ---- | ------ | ------- | ----- | --------- |
| `/welcome` | none | signed out only (auth group) | Stack, after the splash | `spark://welcome` |

Buttons go to `/phone` and `/login`. No route is added or changed.

## State

None. Theme comes from the settings store through `useTheme()`. Nothing is persisted.

## API

None. No request, no error to show, nothing money related.

## UI

- Boards cloned: `WelcomeLight`, `Welcome` (dark).
- States: there is no loading, error, offline or frozen state. The screen needs no network. A missing image degrades to text and buttons only.
- Accessibility: wordmark has role image and label Spark, all art is hidden, buttons are 56 tall with labels, reduce motion stops the floating.

## Order of work

1. Tokens, button, icons (shared pieces, with tests).
2. Float plan (pure, with tests).
3. Components and screen, with screen tests.
4. Gate 3 on the emulator.

## Acceptance checks

- AC1. Both new tokens resolve per theme, and the soft fill label meets 4.5 to 1 contrast in both themes. (unit)
- AC2. `Button` soft variant uses `fillSoft`, a pressed enabled button is drawn at scale 0.96, a disabled or loading one is not. (component)
- AC3. `Icon` with `tint` draws that colour in both themes, and `hash` and `chat` exist in the set. (component, type check)
- AC4. The float plan: offset 0 starts at -6 and goes to +6 in 5 s, offset 1 starts a fifth of the way in with 4 s left, offset 7.5 starts at 0 going down, offsets wrap every 10 s. (unit)
- AC5. With reduce motion on nothing animates. (component)
- AC6. Welcome shows the wordmark label, headline, promise line and two buttons, and Create account opens `/phone`, Log in opens `/login`. (component)
- AC7. The art is hidden from assistive technology and the two buttons are announced as buttons. (component)
- AC8. Light and dark on the emulator match the boards, with the differences listed. (Gate 3)

## Risks

- The hero is a bitmap, so the stage scaling may soften it on large phones. Mitigation: never scale above 1.
- Many animated views at once on low-end phones. Mitigation: 7 native-driver loops only, and none under reduce motion. Check frame time on the emulator.
- Satoshi is not available to the tests and CI, so line breaks in the headline are checked on the emulator only.

## Open questions

None for this change. The canvas has no separate board for Welcome in a small-screen size, so D1 is my own rule.
