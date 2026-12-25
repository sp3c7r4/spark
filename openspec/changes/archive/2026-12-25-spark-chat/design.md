# Design

## Decisions

- **D1 The AI only drafts.** `chat.interpret({ text })` returns either `ask` (a question) or `draft` (a payment request: a transfer to a recent person, or airtime, or electricity on the saved meter). It never moves money and never returns a price.
- **D2 Same path as Send.** A draft is turned into the existing `transfers.quote` / `bills.quote` call, shown on the Review card with the service's fee, stamp duty and total, approved with the PIN, and paid with `transfers.send` / `bills.pay` with an idempotency key. Rejected: a chat-only pay call.
- **D3 One flow hook.** `usePaymentFlow` gets an option so a pending result stays inline (a Pending card) instead of opening the transaction. A timeout is Pending too, never Failed.
- **D4 What may be sent to the AI.** Only the typed or transcribed sentence. The app refuses to send a message with 10 or more digits (account and phone numbers) and says why. The mock refuses it too. The PIN is typed only on the pad. Receipts and share text never contain the PIN.
- **D5 Recipients come from the user's own recents.** The mock matches a first or full name against the recents. An unknown name gets a question, not a guess.
- **D6 Voice is a stand-in.** `chat.transcribe()` returns a sample sentence in the mock. Real recording needs `expo-audio` (a new dependency, needs approval), so the Listening screen is real UI over a simulated recording. This is stated in the roadmap.
- **D7 One exchange at a time.** The screen shows the latest message, the reply and the card, as in the boards. Nothing is stored. No chat history.
- **D8 Not built.** Photo of a bill, chat history, real audio.

## Routes
The Spark tab. Android Back follows the payment steps (PIN to Review to start), the same as Send.

## State
Screen state only: the text, the stage, the draft, the flow. The PIN lives in the pad. Nothing persisted.

## API
`chat.interpret({ text })` returns `{ kind: "ask", message }` or `{ kind: "draft", draft }`. A draft is `{ kind: "transfer", to: { name, bank, number }, amountKobo, note? }` or `{ kind: "bill", title, where, request }`. `chat.transcribe()` returns `{ text }`. Errors: `validation` (message looks like an account number or is too long), `network`, `unavailable`, `unauthorized`.

## UI
Boards: Start, Listening, Review, PIN, Sent, Pending, Declined (light and dark). States: sending, a question from the AI, a draft that cannot be quoted (frozen, over the limit), wrong PIN, locked, timeout, pending.

## Order of work
1. API types, mock, tests. 2. Flow hook option. 3. Chat screen and cards. 4. Validate.

## Acceptance checks
- AC1 Mock: three sentences become drafts, unknown names and missing amounts become questions, account-like text is refused.
- AC2 Flow: pending stays inline when asked, other screens unchanged.
- AC3 Start, Listening and Ask states.
- AC4 Review card numbers from the quote, Edit and Decline.
- AC5 PIN rules and one payment per key, Sent, Pending and Declined.
- AC6 Frozen or over-limit draft shows the reason.
- AC7 Gate 3 chain and emulator.
