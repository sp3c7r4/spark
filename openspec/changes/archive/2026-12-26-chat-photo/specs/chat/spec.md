## ADDED Requirements

### Requirement: Photo button
The text box SHALL have a photo button on its left. Pressing it SHALL open a sheet with Take photo, Choose from library and Cancel and the line "Don’t photograph cards, your PIN or other banking details."

#### Scenario: Open the sheet
- **WHEN** the user presses the photo button
- **THEN** the sheet opens with the three choices and the warning line

### Requirement: Bill from a photo
A chosen photo SHALL be sent for reading and the result SHALL be an airtime or electricity draft, or a question. It SHALL NOT be a bank transfer. The draft SHALL be checked with the normal provider, meter or phone lookup and quoted with the normal quote call, and SHALL show on the Review card with the line "Read from your photo. Check the details." The user SHALL approve it with the PIN, and the normal pay call with an idempotency key SHALL move the money.

#### Scenario: Meter slip
- **WHEN** the user chooses a photo of an electricity slip
- **THEN** a Review card shows the provider, meter, amount, fee and total from the quote, with the "Read from your photo" line

#### Scenario: Cannot read it
- **WHEN** the reader cannot find the meter or amount
- **THEN** the chat asks a question and no Review card shows

#### Scenario: Lookup fails
- **WHEN** the meter on the photo fails the lookup or the quote
- **THEN** the chat shows the service's plain message as a line and no Review card shows

### Requirement: Photos are not kept
The photo SHALL be saved without location data, refused when over 4 MB, and deleted after it is sent, cancelled or the user leaves the tab. It SHALL NOT be saved to the gallery, logged, put in a URL or shown in share text.

#### Scenario: Cancel
- **WHEN** the user cancels the picker
- **THEN** nothing is sent and the start shows

#### Scenario: Too large
- **WHEN** the photo is over 4 MB
- **THEN** "That photo is too large. Try a smaller one." shows, nothing is sent and the file is deleted

### Requirement: Camera permission
A refused camera permission SHALL show "Spark needs the camera to read your bill. You can turn it on in Settings." with an Open Settings button, and SHALL NOT show an error screen. Choosing from the library needs no permission.

#### Scenario: Camera refused
- **WHEN** the user chooses Take photo and refuses permission
- **THEN** the Settings message shows

### Requirement: Edit after a photo
Edit on a photo draft SHALL return to the start with an empty text box.

#### Scenario: Edit
- **WHEN** the user presses Edit on a photo draft
- **THEN** the start shows with an empty box and nothing is paid
