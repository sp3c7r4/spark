# Proposal

## Why

The splash screen hands over to a Welcome screen that is still a placeholder. Welcome is the first screen every new user sees and the entry to both Create account and Log in, so it sets the tone for the app. It is also the first real screen built on the foundation, which proves the theme, button and icon pieces against the canvas.

## What Changes

- Replace the placeholder Welcome screen with the canvas design (boards `WelcomeLight` and `Welcome`): wordmark, a floating hero bolt, six floating feature icons over a patterned background, the headline, a short promise line and two buttons.
- Add two theme colours the board needs (a soft page background and a soft button fill), and a soft button variant.
- Add two icons the board draws (a hash sign and a chat bubble) to the shared icon set.
- Add a pressed-state scale to buttons, as the canvas does on every button.
- The splash already exists. This change only keeps its hand-over to Welcome working.

## Capabilities

### New Capabilities
- `welcome-screen`: what the Welcome screen shows, how it moves, and where its two buttons lead.

### Modified Capabilities
- `theming`: two more colour tokens.
- `ui-primitives`: soft button variant, pressed scale, and the icon set gains two icons.

## Impact

- Code: `app/(auth)/welcome.tsx`, a new `components/welcome/` folder, `theme/tokens.ts`, `components/ui/button.tsx`, `components/ui/icons.ts`, `components/ui/icon.tsx`.
- Assets: three images from the canvas in `assets/welcome/`: the hero bolt and one background pattern per theme (about 100 KB in total).
- Dependencies: none new.
- Routes: no change. Create account goes to `/phone`, Log in goes to `/login`.
- Known gap carried over: the foundation `Screen` has no header or keyboard handling yet. Welcome does not need them, so `sign-up` adds them.
