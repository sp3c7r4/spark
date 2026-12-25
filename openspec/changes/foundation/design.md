# Design

## Context

The app today has Expo Router, a stub in-memory session (`lib/session.tsx`), a placeholder component with inline styles, and the animated splash. There is no theme, store, API layer or test runner. Canvas tokens were measured from HomeLight, HomeDark, Pin and TabBar: ink `#0B0B0C`, yellow `#FDCB05`, danger `#D92D3A`, success `#118A4E`, info `#3B82F6`, dark surfaces `#171719`, `#242427`, `#252528`, radii 6/12/22/28/32/36, text sizes 12 to 34, Geologica 400 to 800. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- One import path for every token, component, money helper, store and API call that features need.
- Light and dark identical to the canvas, with System following the device.
- A mock API that is realistic enough that feature screens need no later rewrite when the live adapter arrives.

**Non-Goals:**
- Any feature screen. Placeholders stay until their own change.
- The live backend adapter. Only its interface and the mock exist.
- Biometrics hardware integration beyond a flag in settings.

## Decisions

- **D1. Folder layout.** `theme/` (tokens, provider, hook), `components/ui/` (primitives), `lib/money.ts`, `stores/` (one file per store), `services/api/` (client, errors, types, `mock/`, `live/`). Routes stay thin and import from these. Rejected: a feature-first layout for shared code, because every feature would reach across folders.
- **D2. Theme via a provider and a `useTheme()` hook** that returns `{ mode, scheme, colors, radius, space, type }`. `StyleSheet.create` is built per scheme with a small `makeStyles(theme)` helper memoised by scheme. Rejected: a styling library (user decision), and reading the colour scheme in every component, which scatters the System-mode logic.
- **D3. Theme mode lives in the settings store and is read synchronously at start.** The root layout waits for settings hydration and fonts before rendering, while the native splash stays up, so there is no light flash in dark mode.
- **D4. Money is a JS integer in kobo**, checked with `Number.isSafeInteger`, not `bigint`. It is JSON friendly and safe up to about 90 trillion naira. The backend uses bigint, and the API layer parses and serialises as numbers. Parsing is by string, never by float. Default taken unless the user objects.
- **D5. Zustand, one store per concern:** `useSessionStore` (status, profile, account state), `useSettingsStore` (themeMode, balanceHidden, biometricsEnabled). Settings use `persist` with AsyncStorage. The session token is not in the store at all: it lives in secure storage behind `services/auth-storage.ts`, and the store holds only status and profile. Rejected: persisting the token through Zustand, which would put it in plain storage.
- **D6. API service is an interface plus two adapters.** `ApiClient` exposes grouped operations returning `Promise<T>` or throwing `ApiError`. `mock/` implements it from in-memory fixtures with a 300 to 800 ms delay, a failure switch and a timeout switch for tests. Mode comes from `EXPO_PUBLIC_API_MODE` (`mock` default). A production build with `mock` throws at startup.
- **D7. Errors are a discriminated union** (`network`, `timeout`, `unauthorized`, `validation`, `rejected`, `unavailable`, `unknown`) with a `userMessage`. Money operations convert `timeout` and `network` into a `pending` result with the reference, because the outcome is unknown.
- **D8. Idempotency keys** come from `expo-crypto` `randomUUID()` and are created by the screen flow once per attempt, then passed to the API. The service never creates a key on a retry.
- **D9. Unauthorized handling has one choke point:** the API client calls `onUnauthorized` once (guarded by a flag), which ends the session. Screens never handle it.
- **D10. Inactivity timer** is a hook at the signed-in layout that listens to touches through a root `onTouchStart` capture, using a configured value (default 5 minutes, open question). App backgrounding does not extend the period.
- **D11. Offline detection** uses NetInfo through one `useOnline()` hook feeding the offline banner. Screens use `useOnline()` to disable network actions.
- **D12. Primitives are minimal and controlled**: Screen, Button, TextField, PinPad, Sheet, Row, StatusChip, Banner, Skeleton. Each is built from tokens only. Icons are the exact SVGs drawn in the canvas (Phosphor-style, 256 unit grid, `currentColor`), extracted into `components/ui/icons.ts` and drawn by one `Icon` component on `react-native-svg`. No icon library. Rejected: `@expo/vector-icons` or `phosphor-react-native`, because they add a dependency and may not match the canvas shapes.
- **D13. A dev-only gallery route** `app/(dev)/gallery.tsx`, available only when `__DEV__`, renders every primitive in both themes so Gate 3 can screenshot them.

**Rejected alternatives:** TanStack Query for server state (extra dependency, not requested, and the mock layer is simple); Redux (heavier than Zustand); `react-native-mmkv` for storage (needs a development build, not Expo Go).

## Routes

No product routes. `app/_layout.tsx` gains providers in this order: fonts and settings hydration gate, theme, session, then the existing `Stack.Protected` guards. `app/(dev)/gallery` exists only in development. The existing `/splash` to `/welcome` flow is unchanged.

## State

| Store | Fields | Persisted | Where |
|---|---|---|---|
| settings | `themeMode`, `balanceHidden`, `biometricsEnabled` | yes | AsyncStorage |
| session | `status`, `profile`, `accountState` | no | memory, rebuilt from the API after unlock |
| (token) | session token | yes | expo-secure-store, outside Zustand |

Never persisted or stored: PIN, OTP, BVN. Logout resets the session store, deletes the token and keeps `themeMode`.

## API

Interface skeleton, to be extended by feature changes: `auth.sendOtp`, `auth.verifyOtp`, `account.getProfile`, `account.getBalance`, `transactions.list`, `payments.*`. Foundation implements only `account.getProfile` and `account.getBalance` in the mock, to exercise loading, error and offline states in the gallery. Timeouts on `payments.*` return `{ status: "pending", reference }`.

## UI

Canvas boards used to derive tokens and components: HomeLight, HomeDark (colours, rows, balance split), Pin (PIN pad, step label), TabBar (tab states), SettingsLight (rows), SendLight (fields and buttons), LoginWrong (error state). Every primitive must render in light and dark and meet contrast 4.5 to 1.

## Acceptance checks

- **AC1.** With mode System and the emulator in dark appearance, the gallery renders dark. Changing the emulator to light switches it live. Choosing Light or Dark overrides, and the choice survives a restart.
- **AC2.** Token values in both themes match the spec; a unit test asserts them.
- **AC3.** `formatKobo(24835075)` is `₦248,350.75`; `splitKobo(24835075)` is `248,350` and `.75`; `parseNairaToKobo("20,000.10")` is `2000010`; invalid input returns an invalid result and never throws.
- **AC4.** Settings persist across restart. A token is found in secure storage and in no AsyncStorage key. No store contains a PIN, OTP or BVN field.
- **AC5.** After the configured idle time the session ends and Log in shows the inactivity message. A touch before then resets it.
- **AC6.** In mock mode, `account.getBalance` resolves with kobo after a delay. With the failure switch, the gallery shows the error state and Retry repeats the call.
- **AC7.** A mock timeout on a payment returns pending with a reference, not failed. A retry reuses the idempotency key.
- **AC8.** Two simultaneous unauthorized responses end the session once.
- **AC9.** Turning the emulator offline shows the banner and disables network actions. Turning it on removes the banner.
- **AC10.** Every gallery primitive has an accessible role and label, touch targets of at least 44 points, and honours reduce motion.
- **AC11.** A production build with mock mode throws a configuration error at start.

## Order of work

1. Test runner decision (open question), then `money` with tests.
2. Theme, fonts and settings store, with the gate in the root layout.
3. API errors, client and mock, then the session store, secure token storage, unauthorized and inactivity handling.
4. Primitives and screen-state components, then the gallery.
5. Wire providers, delete the placeholder component, run Gate 3 on the emulator.

## Dependencies (each named here as required)

`zustand` (state, tiny, pure JS), `@react-native-async-storage/async-storage` (settings storage, in Expo Go), `expo-secure-store` (token), `expo-crypto` (UUIDs), `expo-font` and `@expo-google-fonts/geologica` (type), `@react-native-community/netinfo` (offline). All are bundled in Expo Go or pure JS. The test runner is `jest-expo` with React Native Testing Library, approved by the user, and installed as dev dependencies.

## Risks / Trade-offs

- A number for kobo loses exactness above 2^53, far beyond any real balance; guarded by `isSafeInteger`.
- Waiting for fonts and hydration delays first render slightly; the native splash covers it.
- A mock that is too forgiving hides problems; the failure and timeout switches exist to avoid that.
- The canvas icons look like Phosphor (MIT licence). Confirm the licence and keep its notice before shipping, and expect to add icons as later features need new ones.

## Open Questions

None. The test runner (`jest-expo` with React Native Testing Library) and the 5 minute inactivity timeout were approved by the user. Icons come from the canvas.
