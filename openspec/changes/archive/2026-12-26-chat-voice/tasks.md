# Tasks

## 0. Before building
- [x] 0.1 User approves the `expo-audio` dependency and the microphone permission in app config
- [x] 0.2 User confirms the new states (permission refused, transcribing, couldn’t hear that)

## 1. Logic
- [x] 1.1 `chat.transcribe({ audio })` type, mock and tests (AC4)
- [x] 1.2 Recording hook: permission, timer, 60 second stop, delete the file, interruptions, tests (AC1, AC2, AC3, AC5)

## 2. Screen
- [x] 2.1 Wire Listening to the hook, show permission and error states, tests

## 3. Validate and review
- [x] 3.1 Gate 3 chain (phone check AC6 deferred)
- [x] 3.2 Fresh-context review (spec, tests, commands)
- [x] 3.3 Archive, ROADMAP

## Validation
- biome ci, typecheck, jest and `openspec validate --all --strict` pass with all three built together.
- Tests: recording hook paths mocked at the module (`expo-audio`), permission refused, start error, background, cancel, late result, empty and failed reading, spoken account number. Mock `transcribe` refuses 0 ms and over 60 s.
- NOT verified: a real recording on a device or the emulator microphone, the 60 second auto stop (not tested), AC6 phone check. Listed in `docs/DEFERRED.md`.
