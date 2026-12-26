## Why
The user wants voice to work like a WhatsApp voice note: the recording is uploaded and the AI answers from the audio. The app no longer turns speech into text first.

## What Changes
- Replace `chat.transcribe` with `chat.sendVoice`, which takes the recording and returns a question or a draft, like `interpret`.
- The Listening screen records, then Send uploads the note. There is no transcript step and no "I couldn’t hear that" state.
- The note shows in the chat as a "Voice note" bubble with its length.
- Because the app cannot read the audio, the server must refuse to act on a spoken PIN or account number. The screen tells the user not to say them.

## Impact
Specs `chat` and `api-service`. The live server must implement `sendVoice`.
