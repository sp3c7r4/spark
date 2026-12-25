# Proposal

## Why

The Spark tab is a placeholder. Paying by chat is the app's headline feature: say or type who to pay and how much, check a card, approve with the PIN. It moves money and touches the AI, so it needs care about what the AI may see and do.

## What Changes

- Build the Spark tab from the boards: Chat start (greeting, three example prompts, text box, mic), Listening, Review card, the PIN sheet, Sent, Pending and Declined cards.
- Add a `chat` group to the API service and mock: `interpret` turns one message into a question or a draft payment, and `transcribe` stands in for speech to text.
- The AI only drafts. The draft goes through the normal quote call, the user approves with the PIN, and the normal pay call moves the money, with an idempotency key.
- Share the payment steps again: the flow hook can show a pending result inline instead of opening the transaction.
- Block messages that look like an account number or phone number before they leave the app.

## Capabilities

### New Capabilities
- `chat`: the Spark chat screen and its payment approval.

### Modified Capabilities
- `api-service`: the `chat` group.

## Impact

- Routes: the Spark tab keeps its path. No params, no deep link.
- Dependencies: none. Real microphone recording and photo capture would need `expo-audio` and `expo-image-picker`, so they are not built (the mic uses a stand-in, see design D6).
- Chat history, the photo button and Report issue style extras are not built.
- Security: the AI never sees a PIN, account number, BVN or token. The draft is a request the app turns into the same quote and pay calls as Send. Fresh-context review (three lanes) at Gate 4.
