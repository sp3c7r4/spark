# sign-up Specification

## Purpose
Defines how a new user creates a Spark account: phone number, code, identity check, PIN, and the ready screen.

## Requirements

### Requirement: Five steps in order
Sign-up SHALL have five steps: phone number, code, identity check, set PIN, and ready. Each step SHALL show "n of 5", and every step except the last SHALL have a back button that goes to the step before it. Back from the first step SHALL return to Welcome.

#### Scenario: Step labels
- **WHEN** the user is on the code step
- **THEN** the header shows "2 of 5" and a back button

#### Scenario: Back keeps what is safe to keep
- **WHEN** the user goes back from the code step to the phone step
- **THEN** the phone number they entered is still filled in

### Requirement: Phone number
The phone step SHALL ask "What’s your phone number?" with a field prefixed "+234" and a checkbox "I agree to the Terms and Privacy Notice". The field SHALL accept a Nigerian mobile number with or without a leading 0, show it grouped as 3, 3 and 4 digits, and accept no more than 10 digits after the prefix. "Send code" SHALL be disabled until the number is valid and the checkbox is ticked. Sending SHALL request a code from the API and then open the code step.

#### Scenario: Leading zero
- **WHEN** the user types 08035550142
- **THEN** the field shows 803 555 0142

#### Scenario: Incomplete number
- **WHEN** the number has fewer than 10 digits or does not start with 7, 8 or 9
- **THEN** Send code is disabled

#### Scenario: No consent
- **WHEN** the number is valid and the checkbox is not ticked
- **THEN** Send code is disabled

#### Scenario: Code requested
- **WHEN** the user taps Send code with a valid number and consent
- **THEN** the button shows a loading state, one request is made, and the code step opens

#### Scenario: Request fails
- **WHEN** the request fails
- **THEN** the user stays on the phone step and sees the plain message for that failure above the button

### Requirement: Verification code
The code step SHALL show "Enter the code" and "Sent to 0803 555 0142" (the number as entered), six cells filled from one hidden numeric input that offers the one-time-code autofill, and a Continue button that is enabled only with six digits. A wrong code SHALL show "That code isn’t right. Check it and try again." and clear the cells.

#### Scenario: Cells follow the input
- **WHEN** the user types 482
- **THEN** three cells show the digits and the fourth is the active one

#### Scenario: Non-digits
- **WHEN** the user pastes "48 2a-91"
- **THEN** only the digits 48291 are kept

#### Scenario: Correct code
- **WHEN** the user submits six digits the API accepts
- **THEN** the identity step opens

#### Scenario: Wrong code
- **WHEN** the API rejects the code
- **THEN** the cells clear, the message is shown, and the user can type again

### Requirement: Resend and lockout
The code step SHALL show "Resend code in 0:42" counting down from 60 seconds, and then a "Resend code" action. A phone number SHALL be allowed at most 3 resends, after which the step says no more codes can be sent and to try again later. A locked reply SHALL show how long to wait and disable Continue.

#### Scenario: Resend countdown
- **WHEN** the step opens
- **THEN** Resend is not available and the label counts down each second from 1:00

#### Scenario: Resend
- **WHEN** the countdown reaches zero and the user taps Resend code
- **THEN** a new code is requested, the cells clear and the countdown restarts at 60 seconds

#### Scenario: Resend limit
- **WHEN** the API refuses a resend as locked
- **THEN** the step says no more codes can be sent and to try again later

#### Scenario: Locked
- **WHEN** the API reports too many wrong attempts
- **THEN** the step says to try again in the number of minutes given, and Continue stays disabled

### Requirement: Identity check
The identity step SHALL show "Confirm it’s you", the line "We’ll get your name from your BVN. It doesn’t let us see or touch your other bank accounts.", a BVN field of 11 digits with the hint "Don’t know it? Dial *565*0# from the number linked to your BVN.", a date of birth field shown as DD / MM / YYYY, and a checkbox "I agree to Spark using my BVN to get my details". The BVN SHALL be sent once and SHALL NOT be kept by the app after the request.

#### Scenario: Date mask
- **WHEN** the user types 12041995
- **THEN** the field shows 12 / 04 / 1995

#### Scenario: Details matched
- **WHEN** the API accepts the BVN and date
- **THEN** the PIN step opens and the user's first name is kept for the ready step

#### Scenario: BVN not kept
- **WHEN** the check finishes, whether it succeeds or not, or the screen closes
- **THEN** the BVN is no longer held in any state

### Requirement: Identity rules
"Check my details" SHALL be disabled until the BVN has 11 digits, the date is a real past date for someone aged 18 or over, and the checkbox is ticked. A failed check SHALL be explained in plain words, and too many failed checks SHALL lock the step.

#### Scenario: Under 18
- **WHEN** the date is less than 18 years ago
- **THEN** the field shows "You must be 18 or older to open an account." and the button is disabled

#### Scenario: Not a real date
- **WHEN** the user enters 31 / 02 / 1995
- **THEN** the field shows "Enter a real date." and the button is disabled

#### Scenario: No match
- **WHEN** the API cannot match the details
- **THEN** the BVN field shows "We could not match these details. Check your BVN and date of birth." and the user can try again

#### Scenario: Locked
- **WHEN** the API reports too many failed checks
- **THEN** the step says to try again later and the button is disabled

### Requirement: Set PIN
The PIN step SHALL show "Set your PIN" and "You’ll use these 4 digits to log in and approve payments." with four dots and a keypad. After four digits it SHALL pause for 280 milliseconds so the last dot is seen, then move to "Enter it once more".

#### Scenario: Pause and confirm
- **WHEN** the user enters a fourth digit of an acceptable PIN
- **THEN** after 280 milliseconds the heading changes to "Enter it once more" and the dots are empty

### Requirement: PIN rules
A PIN of four equal digits or four digits in a straight run up or down (such as 1234 or 9876) SHALL be refused with "That’s too easy to guess. Try another." and the dots cleared. If the second entry differs, the step SHALL return to "Set your PIN" with "Those didn’t match. Set your PIN again."

#### Scenario: Weak PIN
- **WHEN** the user enters 1111, 1234 or 4321
- **THEN** the message is shown, the dots clear and the step stays on "Set your PIN"

#### Scenario: Mismatch
- **WHEN** the first entry is 2705 and the second is 2706
- **THEN** the step returns to "Set your PIN" with the mismatch message and nothing is sent to the API

### Requirement: Account creation
When both PIN entries match, the account SHALL be created with the PIN and the verified-phone token, and the user SHALL be signed in and taken to the ready step. The request SHALL carry one idempotency key for the screen.

#### Scenario: Match
- **WHEN** both entries are 2705
- **THEN** one create account request is sent with the PIN and the verified-phone token

### Requirement: PIN lifetime
Once the account request has finished, accepted or refused, neither PIN entry SHALL be held. If it ends in a timeout, a network failure, or the service being unavailable or failing in an unknown way, the confirmed PIN SHALL be kept in the memory of that screen only, so Try again can send the same request, and SHALL be dropped when the request succeeds, is refused, or the screen closes.

#### Scenario: Request times out
- **WHEN** the create account request times out
- **THEN** the step says the account may already be created, offers Try again, and Try again sends the same idempotency key and PIN so a second account is not made

#### Scenario: Request refused
- **WHEN** the API refuses the request
- **THEN** the PIN is dropped and the step shows the plain message, with Start again if the sign-up has expired

#### Scenario: PIN not kept
- **WHEN** the request succeeds or is refused, or the screen closes
- **THEN** neither entry is held in any state, route parameter, log or storage, and at no time is a PIN written to storage, put in a route or logged

### Requirement: Ready
The ready step SHALL show "You’re in, {first name}", "This is your Spark account. Share it to get paid.", and a yellow card with the account number grouped 3, 3 and 4, the bank and the account name, loaded from the API. "Go to Home" SHALL open Home. The ready step SHALL have no back button, because the account already exists.

#### Scenario: Details shown
- **WHEN** the ready step opens
- **THEN** a loading state shows until the details arrive, then the card shows number, bank and name

#### Scenario: Details fail
- **WHEN** loading the details fails
- **THEN** an error state with Try again is shown and Go to Home still works

### Requirement: Copy and share the account
Copy SHALL put the plain account number on the clipboard and the label SHALL read "Copied" afterwards. Share SHALL open the system share sheet with the account name, bank and number.

#### Scenario: Copy
- **WHEN** the user taps Copy
- **THEN** the number without spaces is on the clipboard and the label reads Copied

#### Scenario: Share
- **WHEN** the user taps Share
- **THEN** the share sheet opens with the account name, bank and number as text

### Requirement: Steps need their earlier steps
Opening the code, identity or PIN step, for example from a deep link, without finishing the steps before it SHALL send the user to the phone step. Returning to Welcome SHALL clear the sign-up progress.

#### Scenario: Deep link to PIN
- **WHEN** the app opens at the PIN step with no verified phone
- **THEN** the phone step opens

### Requirement: Sensitive data
A code, BVN or PIN SHALL NOT be logged, written to storage, put in a route or URL, sent anywhere except the one request that needs it, or sent to the AI chat. Each SHALL be held only in the memory of the screen that collects it, and cleared once the request has finished, with the one exception of the PIN kept for a retry after a timeout, network failure, or an unavailable or unknown failure. The sign-up progress SHALL NOT be persisted.

#### Scenario: Restart
- **WHEN** the app is closed mid sign-up and opened again
- **THEN** sign-up starts again at Welcome

### Requirement: Appearance and access
Sign-up screens SHALL use theme tokens in both themes, with the soft page background. Every field SHALL have a visible label and an accessible label, errors SHALL be announced when they appear, buttons and the back button SHALL be at least 44 points, and the focused field and its button SHALL stay above the keyboard.

#### Scenario: Error announced
- **WHEN** an inline error appears
- **THEN** assistive technology announces it without moving focus

#### Scenario: Keyboard
- **WHEN** the keyboard opens on the identity step on a small screen
- **THEN** the focused field and Check my details are both visible or reachable by scrolling

### Requirement: Ready celebration
When the account details have loaded, the Ready screen SHALL throw one burst of confetti that falls over the screen in front of the account card, ignores touches, is hidden from screen readers, and removes itself when it ends. It SHALL NOT play while reduce motion is on or not yet known, and not when the details failed to load. This addition is not on the Ready board.

#### Scenario: Burst after the details load
- **WHEN** the account details have loaded
- **THEN** confetti falls over the card and then disappears

#### Scenario: Reduce motion
- **WHEN** the device has reduce motion on
- **THEN** no confetti is shown
