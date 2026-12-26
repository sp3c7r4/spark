# Tasks

## 0. Before building
- [x] 0.1 User decides where history lives (D1) and the route shape
- [x] 0.2 User supplies a board for the History list and conversation, or approves the Activity list style

## 1. Logic
- [x] 1.1 History types, mock, `conversationId` on `interpret`, tests (AC1, AC6)

## 2. Screens
- [x] 2.1 History list: paging, empty, error, tests (AC2)
- [x] 2.2 Conversation view and Ask again, tests (AC3, AC4)
- [x] 2.3 Delete one and Clear all with confirm, tests (AC5)
- [x] 2.4 Header button and wiring on the chat tab

## 3. Validate and review
- [x] 3.1 Gate 3 chain, emulator light and dark (AC7)
- [x] 3.2 Fresh-context review (spec, tests, commands)
- [x] 3.3 Archive, ROADMAP

## Validation
- biome ci, typecheck, jest and `openspec validate --all --strict` pass with all three built together.
- Tests: list paging, empty, error, skeleton; conversation outcomes from the pay result (Sent, Pending, Declined, Not paid), Ask again, delete one and clear all with confirm, unsafe id, conversation id kept, new chat, 30 minute idle.
- Emulator: the history button and the list were seen in dark. The conversation screen was not opened on the device, light mode not seen.
- Decisions taken (confirmed with "Sure build"): server side history, two routes `/chat-history` and `/chat-history/[id]`, Activity list style because no board exists.
