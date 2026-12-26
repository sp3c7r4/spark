# Design

## Decisions

- **D1 Server side.** `chat.history` is an API group. The mock keeps it in memory. The device keeps no copy, so log out and a lost phone leak nothing. Rejected: device storage (needs a clear on log out, a size limit and a plan for sync). To confirm with the user.
- **D2 What is stored per turn.** `said` (the sentence), `voice` (true or false), `source` (text, voice or photo), the reply kind (`ask` or `draft`), the question text, and the outcome (`asked`, `declined`, `sent`, `pending`, `failed`, `abandoned`) with `amountKobo`, recipient or biller name, and the transaction id when there is one. Never: audio, images, PIN, full account number or meter number.
- **D3 Sensitive text is never stored.** A message the app refuses (10 or more digits) is not sent and not stored. The service also refuses to store a sentence with 10 or more digits. If a stored sentence is ever found with them, it is shown as "Message hidden".
- **D4 A conversation.** A conversation starts with the first message after New chat (or after the tab is opened fresh) and gets an id. `interpret({ text, conversationId? })` appends to it. The title is the first sentence cut to 40 characters. Idle for 30 minutes starts a new one.
- **D5 Outcomes are written by the service.** The app never reports "sent". The pay call already returns the status, and the service links it to the turn when the draft is paid, so a conversation cannot claim a payment that did not happen. A turn whose pay call timed out shows Pending with a link to the transaction.
- **D6 Read only.** Opening a conversation shows its messages and small outcome cards (Sent, Pending, Declined, Failed) with the amount and name. Nothing on it can pay. "Ask again" copies the sentence to the box on the chat tab. Rejected: a Pay again button on an old card (stale price, stale limits).
- **D7 Delete.** Delete one conversation (swipe or button, with a confirm) and Clear all (confirm). Deleting history never touches Activity or any payment record.
- **D8 List.** 20 per page, newest first, "Load more". Empty state: "No chats yet. Your conversations will show here." Loading shows Skeleton rows.

## Routes
- New: `/chat-history` (list) and the list opens a conversation on the same screen as a second step, or as `/chat-history/[id]`. To decide with the board. The `id` param is checked like the transaction id (`isSafeId`).
- Android Back: conversation to list to chat.

## State
Screen state plus the fetched pages. Nothing persisted on the device.

## API
`chat.history.list({ cursor? })` returns `{ items: [{ id, title, startedAt, outcome }], next? }`. `chat.history.get({ id })` returns the turns. `chat.history.remove({ id })` and `chat.history.clear()`. `interpret` gets an optional `conversationId` and returns it. Errors: `rejected` (unknown id), `network`, `unavailable`, `unauthorized`.

## UI
Missing boards: History list (light and dark), conversation view, delete confirm, empty and error states. The header history button already exists in the boards.

## Order of work
1. Decisions D1 and the route shape. 2. API types, mock, tests. 3. History list screen. 4. Conversation view and Ask again. 5. Delete and clear. 6. Header button and `conversationId` wiring. 7. Validate.

## Acceptance checks
- AC1 Mock: a chat creates a conversation, turns append, the outcome comes from the pay result, and a sensitive sentence is not stored.
- AC2 List shows newest first, loads more, shows empty and error states.
- AC3 A conversation shows turns and outcomes and has no pay action.
- AC4 Ask again fills the box and starts no payment.
- AC5 Delete one and Clear all each need a confirm and leave Activity unchanged.
- AC6 A timed out payment shows Pending, never Failed.
- AC7 Emulator check, light and dark.
