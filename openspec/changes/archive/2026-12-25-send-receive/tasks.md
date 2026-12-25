# Tasks

## 1. Logic
- [x] 1.1 Transfers types and mock (banks, recents, lookup, quote, send, used today, frozen), guard, tests (AC1)
- [x] 1.2 `usePaymentFlow` generic hook, `useBillFlow` wrapper, tests (AC2)

## 2. Screens
- [x] 2.1 `components/send/*` and `app/(app)/send.tsx`, tests (AC3, AC4)
- [x] 2.2 `components/receive/*` and `app/(app)/receive.tsx`, tests (AC5)
- [x] 2.3 Frozen hint on Send, Airtime and Electricity forms, tests (AC6)

## 3. Validate and review
- [x] 3.1 Gate 3 chain, emulator (AC7)
- [x] 3.2 Fresh-context review (spec, tests, commands)
- [ ] 3.3 Archive, ROADMAP

## Validation
Run on the finished tree (a fresh run after the review fixes is listed under Review).
- `npx biome ci .`: pass (185 files).
- `npm run typecheck`: pass.
- `npm test`: 50 suites, 713 tests pass before the review; 719 after the review fixes (full chain re-run: biome ci, typecheck, tests, export, doctor, openspec 19/19, dash search all pass).
- `npx expo export --platform android`: pass, `dist/` deleted afterwards.
- `npx expo-doctor`: 20/20 checks pass.
- `npx openspec validate --all --strict`: 19 passed, 0 failed (three placeholder Purpose lines in the archived bill specs were written).
- Dash search over the specs, components, services and app: no hits.
- Emulator (Pixel_8, light and dark): Send form, confirm, PIN, Sent; Receive card; recents reorder after a send; used today moved from ₦16,060 to ₦21,060 after a ₦5,000 send; dark Send form.
- Mutation checks (change the code, expect a test to fail): frozen still sends, loose limit hint, stale name lookup wins, lookup too early, no guard in quote, replay skips the PIN, freeze ignored by the guard: all caught. One survivor: the "failed payments do not count as used" filter in `usedToday`. It is defensive; the mock never records a failed item for today (the one failed seed item is 3 days old), so no test can reach it yet.
- Not verified: device and performance checks (see `docs/DEFERRED.md`), a real backend.

## Review
Three fresh-context reviewers (spec, tests, commands), no blockers. Fixed in round one:
- The limit screen worked out "left" and the bar from the typed figure; it now shows what the service says for the saved limit (`remainingTodayKobo` added to `limits.get` and `limits.set`). The Send hint reads the same field.
- A limit refused by the service showed generic text; the field message ("Choose a limit up to ₦5,000,000.") now shows.
- Settings showed a stale limit after changing it; it now reads again each time the tab is shown.
- The money maths on the limit screen moved into `lib/bills` helpers.
- The mock refuses an empty idempotency key.
- New tests: limit boundary (total equal to what is left passes, one kobo more fails), key kept after a timeout, lookup network error is not "not found", amount cap and leading zeros, one save on a double press. Mutations on each were caught.
Left alone, with reasons:
- `payments.transfer` in the mock still moves money with no guard. Removing it is a breaking API change (needs approval); nothing in the app calls it.
- The fee and stamp duty are added on the confirm screen from two service values; no combined field exists.
- Settings shows no placeholder while the limit loads (the row is simply without a subtitle).
- The Send hint does not include the fee; a total over the limit is refused by the quote and the message shows under Continue.
- Not tested: own account number as a recipient (spec question), the 900 s lock lifting, a freeze landing between quote and send.
