## MODIFIED Requirements

### Requirement: Listening
Pressing the mic SHALL ask for microphone permission if it has not been given, then record the user's voice and show the Listening screen: a "Listening" label, "Say who to pay and how much.", a line saying the recording is sent as a voice note and not to say a PIN or card numbers, a moving bar, a real timer, Cancel and a Send button. Send SHALL stop the recording, upload it as a voice note and show it in a bubble with a mic icon and its length, then the reply follows. The app SHALL NOT turn the recording into text. Cancel SHALL stop the recording, delete it and return to the start. The recording SHALL stop and send by itself at 60 seconds. With Reduce Motion the bar SHALL not move.

#### Scenario: Voice message
- **WHEN** the user presses the mic, speaks and presses Send
- **THEN** the audio is uploaded, a "Voice note, 0:07" bubble shows and the reply follows

#### Scenario: Timer
- **WHEN** the user has been recording for 5 seconds
- **THEN** the timer reads 0:05

#### Scenario: Long recording
- **WHEN** the recording reaches 60 seconds
- **THEN** it stops and is sent as a voice note

### Requirement: Recordings are not kept
The recording SHALL be deleted when the reply to it arrives, the upload fails, the user cancels, leaves the tab or the app goes to the background. A phone call or the app going to the background SHALL cancel a recording that is still running. The recording SHALL NOT be logged, shown in a URL or kept on the device. If the upload fails the screen SHALL show the error with a Try again button that returns to the start.

#### Scenario: Cancel
- **WHEN** the user presses Cancel while recording
- **THEN** the file is deleted and the start shows

#### Scenario: Background
- **WHEN** the app goes to the background while recording
- **THEN** the recording is cancelled and deleted

#### Scenario: Upload fails
- **WHEN** the upload fails
- **THEN** the file is deleted and the error shows with Try again

## REMOVED Requirements

### Requirement: Spoken text is checked like typed text
**Reason**: The app no longer holds the spoken text. The server must refuse to act on spoken PINs and account numbers.

### Requirement: Could not hear
**Reason**: There is no transcript step. A note the server cannot understand comes back as a question from the AI.
