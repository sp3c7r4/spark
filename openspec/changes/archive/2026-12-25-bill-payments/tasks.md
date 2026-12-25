# Tasks

## 1. Logic
- [x] 1.1 Export and resize the logos to `assets/images/bills/`
- [x] 1.2 `lib/bills.ts` formats, prefix detection, validation, tests (AC2)
- [x] 1.3 Bills types and mock (`catalog`, `lookupCustomer`, `quote`, `pay`), guard, tests (AC1)

## 2. Screens
- [x] 2.1 Shared pieces in `components/bills/` (sheet, review, PIN, pending, receipt text), tests (AC5)
- [x] 2.2 Airtime and data screen and `app/(app)/airtime.tsx`, tests (AC3, AC6)
- [x] 2.3 Electricity screen and `app/(app)/electricity.tsx`, tests (AC4, AC6)

## 3. Validate and review
- [x] 3.1 Gate 3 chain, emulator (AC7)
- [x] 3.2 Fresh-context review (spec, tests, commands)
- [x] 3.3 Archive, ROADMAP

## Validation

Provenance: same session built it. Logic tests were written next to the code, not shown red first.

- `npx biome ci .`: pass (160 files). Numbers above are from the run after the review fixes. `openspec validate --all --strict`: 15 of 15 pass.
- `npm run typecheck`: pass.
- `npm test`: 40 suites, 550 tests pass (after the review fixes).
- `npx expo export --platform android`: pass, `dist/` deleted. `npx expo-doctor`: 20/20.
- `openspec validate bill-payments --strict`: valid.
- Dash search over the change, components, app, lib, stores, services, theme, docs, CLAUDE.md: no hits.
- Dependencies: none added. Assets: nine PNG logos, about 190 KB.
- Mutations tried by hand and caught: new key on every Continue, no in-flight guard, timeout shown as a failure, pending reply ignored, no tries message, token in the receipt, Continue without a found customer, no prefix detection, review top total wrong.
- Emulator, light: Airtime form, Data tab with a chosen plan, Electricity form with a found customer, Review sheet, PIN sheet with a wrong PIN, airtime result, electricity result with token, share sheet text, and Home and Activity showing the new payments with the lowered balance. Dark: Airtime form, Review sheet, PIN sheet. Sheet corners and the dots pill were fixed after the first look. The emulator theme was set back to Light.
- Signed in on the emulator with a temporary dev-only patch in `restore()` (reverted, `git diff` clean).
- Not run on the emulator: the pending and timeout views, the over-balance refusal, the locked state, Electricity in dark, the Postpaid tab, Android Back on the sheets (all unit tested).
- Report issue and the contacts button are not built, on purpose.

## Review

Round 1, fresh context (three subagents, read-only): spec conformance CHANGES REQUESTED (no blockers, 1 major), test honesty CHANGES REQUESTED (no blockers, 2 majors, all coverage), commands PASS. The PIN trace, money rules, navigation and the no new dependency check all held. Fixed: the amount field text now goes through `lib/money` (`formatKobo`), the flow hook marks itself alive again after a dev refresh, the key is cleared after a successful payment (a later identical purchase is a new one), the mock refuses a key that comes back with a different request and checks the PIN before replaying, and a note says a payment already sent when the screen closes is not lost (Activity shows it). New tests: the screens follow the catalog (minimum, quick amounts, prefixes, plan prices, providers), the PIN sheet shows the quote's total, Electricity covers Decline, quote failure, Android Back, lockout, key reuse, refusal, pending reply and View activity, the hook clears the key after success, the mock refuses a changed request and a wrong PIN on a replay, and the weak count assertions are exact. Also fixed (found by the command lane): five main specs had a placeholder Purpose, so `openspec validate --all --strict` now passes. Left in the Backlog: the jest "worker failed to exit gracefully" note, the contacts button, and an emulator pass for the pending, locked and refusal views.
