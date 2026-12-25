# Tasks

## 1. Money

- [ ] 1.1 Install `jest-expo` and React Native Testing Library as dev dependencies and add a `test` script (approved)
- [ ] 1.2 Write failing tests for kobo parse, format, split and signed display (AC3)
- [ ] 1.3 Implement `lib/money.ts` until the tests pass

## 2. Theme and fonts

- [ ] 2.1 Add `theme/tokens.ts` with light and dark colours, radii, spacing and type scale, and a test for token values (AC2)
- [ ] 2.2 Add the settings store with persisted `themeMode`, `balanceHidden` and `biometricsEnabled` (AC1, AC4)
- [ ] 2.3 Add `ThemeProvider` and `useTheme()` with System, Light and Dark and live device changes (AC1)
- [ ] 2.4 Load Satoshi weights 400, 500, 700 and 900 (600 uses Bold, 800 uses Black) from git-ignored files, with a system fallback
- [ ] 2.5 Gate the root layout on fonts and settings hydration while the native splash stays up

## 3. API service

- [ ] 3.1 Add typed `ApiError` and the result types, including `pending` for money operations (AC7)
- [ ] 3.2 Add the `ApiClient` interface and the mock adapter with delay, failure and timeout switches (AC6, AC7)
- [ ] 3.3 Add mode selection from `EXPO_PUBLIC_API_MODE` with the production guard (AC11)
- [ ] 3.4 Add idempotency key creation and reuse on retry (AC7)
- [ ] 3.5 Add the single unauthorized handler that ends the session once (AC8)

## 4. Session and storage

- [ ] 4.1 Add secure token storage in `services/auth-storage.ts`, with a test that nothing sensitive reaches AsyncStorage (AC4)
- [ ] 4.2 Move `lib/session.tsx` to a Zustand session store and update the route guards
- [ ] 4.3 Add logout that clears user data and keeps the theme mode
- [ ] 4.4 Add the inactivity timer hook and the log in message (AC5)

## 5. Shared components

- [ ] 5.1 Add Screen, Button and TextField (AC10)
- [ ] 5.2 Add PinPad with a once-only completion callback and no retained digits (AC10)
- [ ] 5.3 Inventory every distinct icon across the canvas boards, extract them to `components/ui/icons.ts` with their viewBox, and add the `Icon` component with a size and colour prop (AC10)
- [ ] 5.4 Add Sheet, Row and StatusChip
- [ ] 5.5 Add Banner (offline, frozen), Skeleton, loading, error and empty views, and `useOnline()` (AC9)
- [ ] 5.6 Add the development-only gallery route showing every primitive and every icon in both themes

## 6. Wrap up

- [ ] 6.1 Replace the placeholder component usage and remove `components/placeholder.tsx`
- [ ] 6.2 Run Gate 3 on the emulator, light and dark, and record the screenshots
- [ ] 6.3 Update `docs/ROADMAP.md` and commit with the commit skill

## Validation

Not run yet. Filled in at Gate 3.
