# Tasks

## 0. Before building
- [ ] 0.1 User approves the `expo-audio` dependency and the microphone permission in app config
- [ ] 0.2 User confirms the new states (permission refused, transcribing, couldn’t hear that)

## 1. Logic
- [ ] 1.1 `chat.transcribe({ audio })` type, mock and tests (AC4)
- [ ] 1.2 Recording hook: permission, timer, 60 second stop, delete the file, interruptions, tests (AC1, AC2, AC3, AC5)

## 2. Screen
- [ ] 2.1 Wire Listening to the hook, show permission and error states, tests

## 3. Validate and review
- [ ] 3.1 Gate 3 chain, emulator light and dark, phone check (AC6)
- [ ] 3.2 Fresh-context review (spec, tests, commands)
- [ ] 3.3 Archive, ROADMAP
