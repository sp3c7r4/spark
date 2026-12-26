## MODIFIED Requirements

### Requirement: Listening
Pressing the mic SHALL ask for microphone permission if it has not been given, then record the user's voice and show the Listening screen: a "Listening" label, a moving bar, a real timer, Cancel and a stop button. Stop SHALL send the recording for reading and show the sentence heard. Send SHALL then send the sentence as a voice message. Cancel SHALL stop the recording, delete it and return to the start. The recording SHALL stop by itself at 60 seconds. With Reduce Motion the bar SHALL not move.

#### Scenario: Voice message
- **WHEN** the user presses the mic, speaks and presses Send
- **THEN** the sentence is shown in a bubble with a "Voice note" label and the reply follows

#### Scenario: Timer
- **WHEN** the user has been recording for 5 seconds
- **THEN** the timer reads 0:05

#### Scenario: Long recording
- **WHEN** the recording reaches 60 seconds
- **THEN** it stops and the sentence is transcribed

## ADDED Requirements

### Requirement: Microphone permission
If the user refuses the microphone, the screen SHALL stay on the start and say "Spark needs the microphone to hear you. You can turn it on in Settings." with an Open Settings button. It SHALL NOT show Listening.

#### Scenario: Refused
- **WHEN** the user presses the mic and refuses permission
- **THEN** the Settings message shows and Listening does not open

### Requirement: Recordings are not kept
The recording SHALL be deleted when the user sends it, cancels, leaves the tab or the app goes to the background. A phone call or the app going to the background SHALL cancel the recording. The recording SHALL NOT be logged, shown in a URL or kept on the device.

#### Scenario: Cancel
- **WHEN** the user presses Cancel while recording
- **THEN** the file is deleted and the start shows

#### Scenario: Background
- **WHEN** the app goes to the background while recording
- **THEN** the recording is cancelled and deleted

### Requirement: Spoken text is checked like typed text
A transcript with 10 or more digits, spaces and dashes ignored, SHALL NOT be sent to the AI. The screen SHALL show the same message as for typed text.

#### Scenario: Spoken account number
- **WHEN** the user says an account number and presses Send
- **THEN** nothing is sent and "Don’t type account numbers or your PIN here. Use a name from your recents." shows

### Requirement: Could not hear
If transcription fails or returns no words, the screen SHALL say "I couldn’t hear that. Try again." with a Try again button and SHALL NOT start a payment.

#### Scenario: Empty transcript
- **WHEN** the service returns an empty sentence
- **THEN** the "couldn’t hear" line shows and nothing else happens
