# Proposal

## Why

The chat shows one exchange at a time and forgets it. The boards have a history button in the header, and people want to see what they asked, what was paid and what is still pending.

## What Changes

- Add a history button to the chat header that opens a History screen: a list of past conversations, newest first.
- Open one to read its messages and outcomes (read only). Pending items link to the transaction.
- Add "New chat" to start fresh, and Delete (one conversation, or all) with a confirm.
- Past payments are never run again from history. "Ask again" puts the sentence in the box and goes through the full Review, PIN and pay path.
- Store only the sentence, the kind of reply and a short outcome. Never a PIN, a full account number, audio or a photo.

## Capabilities

### Modified Capabilities
- `chat`: history button, History screen, delete.
- `api-service`: a `chat.history` group and an optional conversation id on `interpret`.

## Impact

- New route: `/chat-history` in the signed-in stack. A new route, not a change to an existing one.
- Dependencies: none.
- **Decision for the user (Gate 0): where history lives.** The spec assumes the server, so it follows the account and survives a reinstall, and the device keeps nothing. The alternative is device storage (private storage, wiped on log out). See design D1.
- No board exists for the History screen yet. It needs drawing or a go-ahead to build from the Activity list style.
- Depends on neither `chat-voice` nor `chat-photo`, but a voice message shows a "Voice note" label and a photo bill shows "From a photo" with no image.
