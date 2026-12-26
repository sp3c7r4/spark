# Proposal

## Why

The mic in the Spark chat is a stand-in: it shows a fixed sentence. Saying a payment is a headline part of the chat, so the mic needs to record the user's voice and turn it into text they can check before sending.

## What Changes

- Record real audio from the Listening screen, with a 60 second limit and a real timer.
- Ask for microphone permission the first time, with clear copy when it is refused.
- Send the recording to `chat.transcribe` and show the sentence heard. The user can still Cancel, or Send.
- The sentence goes through the same checks as typed text (10 or more digits are refused) and the same draft, quote, PIN and pay path.
- Delete the recording as soon as it is uploaded or cancelled.

## Capabilities

### Modified Capabilities
- `chat`: Listening records real audio.
- `api-service`: `chat.transcribe` takes the recording.

## Impact

- **New dependency: `expo-audio`. Needs approval before it is installed.** It also adds the RECORD_AUDIO permission and an iOS microphone usage string in app config, which needs approval too.
- Routes: none. Spark tab only.
- Security: the recording is private. It is never logged, never stored on the device after use, never put in a URL, and the live backend must not keep it. A spoken account number or PIN is caught by the same digit check once it is transcribed.
- Needs a real device or emulator microphone to verify. The Windows emulator microphone may not work, so a phone check is deferred in `docs/DEFERRED.md` if so.
