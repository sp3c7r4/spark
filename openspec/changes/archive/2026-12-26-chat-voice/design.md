# Design

## Decisions

- **D1 Hold nothing.** The recording lives in the app cache folder only while Listening. It is deleted when the user sends, cancels, leaves the tab, or the app goes to the background. Rejected: keeping voice notes for history (see `chat-history`, which keeps the sentence only).
- **D2 Limits.** 60 seconds, one recording at a time, AAC in a small file (about 1 MB at most). At 60 seconds the recording stops by itself and goes to transcribing.
- **D3 Transcribe, then check.** `chat.transcribe({ audio })` returns `{ text }`. The sentence is shown first. The user presses Send to use it. Sending voice text runs the same `looksSensitive` check as typed text. A transcript with 10 or more digits is refused with the same message and nothing reaches `interpret`.
- **D4 Permission.** First press of the mic asks. If refused, the screen stays on the start and says "Spark needs the microphone to hear you. You can turn it on in Settings." with an Open Settings button. A refusal is not an error screen.
- **D5 Interruptions.** A phone call or the app going to the background cancels the recording. Returning shows the start, not a half recording.
- **D6 Mock.** The mock keeps the stand-in sentence so tests and the emulator work without a microphone. The service ignores the audio in mock mode.
- **D7 Timeout is not a payment.** A transcription timeout shows "I couldn’t hear that. Try again." and a Try again button. No payment state is touched.

## Routes
None. Android Back on Listening cancels (already built).

## State
Screen state: recording, transcript, timer. The audio file path is held in a ref and deleted. Nothing persisted.

## API
`chat.transcribe({ audio: { uri, durationMs } })` returns `{ text }`. Errors: `validation` (too long or empty), `network`, `unavailable`, `unauthorized`. The live adapter uploads the file as the request body, never in the URL.

## UI
Boards exist for Listening (light and dark). New states to confirm with the user: permission refused, transcribing (waveform becomes a spinner line), "couldn’t hear that".

## Order of work
1. Approval for `expo-audio`. 2. Recording hook with tests (mock the module). 3. API type change and mock. 4. Listening wiring, permission and error states. 5. Validate on a device.

## Acceptance checks
- AC1 Pressing the mic asks for permission once and starts a real timer.
- AC2 Refused permission shows the Settings message and never shows Listening.
- AC3 The file is deleted after Send, Cancel, background and unmount (test with the module mocked).
- AC4 A transcript with 10 or more digits is refused and not sent to `interpret`.
- AC5 60 seconds stops the recording by itself.
- AC6 A phone check of a real recording, in light and dark.
