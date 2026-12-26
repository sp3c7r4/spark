# Tasks

## 0. Before building
- [x] 0.1 User approves the `expo-image-picker` dependency and the camera and photo permissions in app config
- [x] 0.2 User confirms the photo sheet and the "Read from your photo" line (no board for them yet)
- [x] 0.3 User confirms bills only from a photo (D2)

## 1. Logic
- [x] 1.1 `chat.readBill` type, mock and tests (AC1, AC4)
- [x] 1.2 Prepare helper: resize, strip location, delete, tests (AC3, AC6)

## 2. Screen
- [x] 2.1 Photo button, sheet, reading state, permission message, tests (AC5)
- [x] 2.2 Review card note and shared pay path, tests (AC2)

## 3. Validate and review
- [x] 3.1 Gate 3 chain (phone check AC7 deferred)
- [x] 3.2 Fresh-context review (spec, tests, commands)
- [x] 3.3 Archive, ROADMAP

## Validation
- biome ci, typecheck, jest and `openspec validate --all --strict` pass with all three built together.
- Tests: camera and library paths, permission refused, cancelled picker, too large, unreadable, failed reading, Edit, pending guard, file deleted, bill pay through `bills.pay` with the PIN.
- NOT verified: a real camera or a real bill photo, AC7 phone check, the card or lookup check on a live reader. Resize to 1280 px was left out (needs `expo-image-manipulator`).
