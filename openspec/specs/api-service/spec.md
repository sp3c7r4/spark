# api-service Specification

## Purpose

Defines the single gateway through which the app talks to the backend, with a mock mode for development, so screens stay independent of how data is fetched and every error looks the same.

## Requirements

### Requirement: Single gateway
All backend access SHALL go through one API service. Screens SHALL NOT call the network or mock data directly. The service SHALL expose typed operations grouped by area (auth, identity, account, transactions, payments, bills, chat, settings), and each feature change SHALL add its operations to it.

#### Scenario: Screen needs data
- **WHEN** a screen needs the transaction list
- **THEN** it calls an API service operation and receives typed data or a typed error

### Requirement: Mock and live modes
The service SHALL run in mock mode or live mode, selected by configuration. Mock mode SHALL return realistic data and errors after a short delay, SHALL work offline, and SHALL be the default until a backend exists. A production build SHALL NOT be able to run in mock mode.

#### Scenario: Mock mode
- **WHEN** the mode is mock and the app asks for the account balance
- **THEN** it receives a balance in kobo from the mock after a short delay

#### Scenario: Production guard
- **WHEN** the app is a production build and the mode is mock
- **THEN** the app refuses to start the service and reports a configuration error

### Requirement: Typed errors
Every failure SHALL be one of: network, timeout, unauthorized, validation (with field messages), rejected (with a reason and user-facing text), unavailable (provider down), and unknown. Raw server text and stack traces SHALL NOT reach the UI.

#### Scenario: Validation error
- **WHEN** the backend rejects an account number as invalid
- **THEN** the caller receives a validation error with a message for that field

#### Scenario: Unknown failure
- **WHEN** the server returns an unexpected response
- **THEN** the caller receives an unknown error with a generic user-facing message

### Requirement: Timeouts on money operations
A request that moves money and times out or loses the connection SHALL be reported as pending, not failed, and the UI SHALL tell the user not to send again. The service SHALL provide a way to check the final status of that request.

#### Scenario: Transfer times out
- **WHEN** a transfer request times out
- **THEN** the result is pending with the transaction reference and the transfer is not reported as failed

### Requirement: Idempotent money requests
Every request that moves money SHALL carry an idempotency key generated once per user attempt. Retrying the same attempt SHALL reuse the key. A new attempt SHALL use a new key.

#### Scenario: Retry after a network drop
- **WHEN** a transfer request fails with a network error and the user taps Retry
- **THEN** the retry uses the same idempotency key as the first request

### Requirement: Authentication handling
The service SHALL attach the session token to requests, SHALL NOT log tokens, PINs, OTPs or BVNs, and SHALL report an unauthorized response to the session state so the session ends.

#### Scenario: Token attached
- **WHEN** a signed-in request is sent
- **THEN** it carries the session token and no sensitive value appears in logs

### Requirement: No third-party secrets in the app
The app SHALL contain no keys for Paga, Monnify, the SMS provider or the AI model. Public configuration values SHALL be the only values read from build-time environment variables.

#### Scenario: Provider call
- **WHEN** the app needs a bank transfer
- **THEN** it calls the Spark backend, never the provider

### Requirement: Sign-up calls
The API service SHALL provide calls to request a code for a phone number, verify a code, check a BVN and date of birth, create the account, and read the account details. Verifying a code SHALL return a short-lived token that proves the phone number. Creating the account SHALL take that token, the PIN and an idempotency key, and SHALL return the signed-in profile and a session token. These calls SHALL go through the same gateway, mock and live modes and error handling as every other call.

#### Scenario: Verify then create
- **WHEN** a code is verified and an account is then created with the returned token
- **THEN** the call returns a profile and a session token

#### Scenario: Create twice with one key
- **WHEN** create account is sent twice with the same idempotency key
- **THEN** one account exists and both calls return the same profile

#### Scenario: Wrong code
- **WHEN** a wrong code is verified
- **THEN** the call fails with a validation error carrying a message for the code field

#### Scenario: Token required
- **WHEN** create account is sent with a token that was not issued for a verified phone
- **THEN** the call is rejected

### Requirement: Lockout errors
The API service SHALL have an error kind for being locked out after too many attempts. It SHALL carry how many seconds to wait and a plain message that does not repeat server text.

#### Scenario: Locked after wrong codes
- **WHEN** five wrong codes are sent for one phone number
- **THEN** the next call fails with the locked kind and a wait of 900 seconds

#### Scenario: Resend limit
- **WHEN** a fourth resend is requested for one phone number
- **THEN** the call fails with the locked kind

### Requirement: Sign-up data stays out of logs
No sign-up call SHALL log or include in an error a code, BVN, PIN or token.

#### Scenario: Error content
- **WHEN** a sign-up call fails
- **THEN** the error message and fields contain none of the values that were sent

### Requirement: Unlock call
The API service SHALL provide a call that takes the stored token and a PIN and returns the profile and a new session token. A wrong PIN SHALL fail with the validation kind and carry how many tries are left, without repeating server text. The third wrong PIN for a token SHALL fail with the locked kind and a wait of 900 seconds. The call SHALL NOT log or include the PIN or token in an error, and SHALL NOT report unauthorized to the session.

#### Scenario: Right PIN
- **WHEN** the stored token and the right PIN are sent
- **THEN** a profile and a new session token come back

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is sent for the first time
- **THEN** the call fails with the validation kind and 2 tries left

#### Scenario: Locked
- **WHEN** a third wrong PIN is sent for one token
- **THEN** the call fails with the locked kind and a wait of 900 seconds

### Requirement: Activity call
The API service SHALL provide `account.getActivity` returning the latest items newest first, each with an id, a kind (`received`, `sent`, `airtime`, `data`, `electricity`), a counterparty or service name, an optional note, a signed `amountKobo` (positive in, negative out), `balanceAfterKobo`, a status of successful, pending or failed, and an ISO time. It SHALL accept a limit. All amounts SHALL be whole kobo.

#### Scenario: Latest five
- **WHEN** `getActivity` is called with a limit of 5
- **THEN** at most 5 items come back, newest first, each amount an integer

### Requirement: Notification calls
The API service SHALL provide `notifications.list`, `notifications.markRead(id)` and `notifications.markAllRead`. Each notification SHALL have an id, a kind, a title, a body, an ISO time, a read flag and a target route chosen from a fixed set. Marking SHALL be idempotent.

#### Scenario: Mark read twice
- **WHEN** `markRead` is called twice for one id
- **THEN** both succeed and the item is read

### Requirement: Session errors on the new calls
The new calls SHALL go through the same guard as other session calls, so an unauthorized reply ends the session once.

#### Scenario: Unauthorized
- **WHEN** `getActivity` is answered as unauthorized
- **THEN** the session is locked through the one handler

### Requirement: Transaction call
The API service SHALL provide `account.getTransaction(id)` returning the activity item plus labelled people rows, money rows and ID rows. Money rows SHALL carry an amount in whole kobo or a short text value. An unknown id SHALL fail with the rejected kind. The call SHALL go through the session guard.

#### Scenario: Known id
- **WHEN** `getTransaction("tx-2")` is called
- **THEN** the pending transfer comes back with its fee rows, and every kobo value is an integer

#### Scenario: Unknown id
- **WHEN** `getTransaction("nope")` is called
- **THEN** it fails with the rejected kind

### Requirement: Bills calls
The API service SHALL provide `bills.catalog` (networks with phone prefixes and data plans with prices in kobo, airtime and electricity minimums and quick amounts, electricity providers), `bills.lookupCustomer`, `bills.quote` (amount, fee and total in kobo) and `bills.pay` (idempotency key and PIN in the request; result Successful or Pending with a transaction id, and for prepaid electricity a token and units). All money SHALL be whole kobo. All calls SHALL go through the session guard.

#### Scenario: Quote
- **WHEN** a ₦1,000 airtime quote is requested
- **THEN** the amount, fee and total come back as integers, and the total is the amount plus the fee

### Requirement: Paying a bill
`bills.pay` SHALL charge once per idempotency key and return the same result for a repeat. A successful or pending payment SHALL lower the balance and add an Activity item that `getTransaction` can return, with the token for prepaid electricity.

#### Scenario: Right PIN
- **WHEN** a payment is made with the right PIN
- **THEN** the balance drops by the total and a new Activity item exists

#### Scenario: Repeat key
- **WHEN** the same key is sent twice
- **THEN** the balance drops once and both replies match

### Requirement: Refusing a payment
`bills.pay` SHALL refuse a wrong PIN with the validation kind and tries left, and lock payments for 900 seconds after three wrong PINs. It SHALL refuse a total above the balance with the rejected kind and "That’s more than your balance." The PIN SHALL never appear in an error or a result.

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is sent
- **THEN** it fails with the validation kind and 2 tries left and nothing is charged

#### Scenario: Over the balance
- **WHEN** the total is more than the balance
- **THEN** it fails with the rejected kind and nothing is charged

### Requirement: Transfer calls
The API service SHALL provide `transfers.banks`, `transfers.recipients` (up to four, newest first), `transfers.lookupAccount` (name for a bank and a 10 digit number), `transfers.quote` (amount, fee, stamp duty, total and what is left today, all whole kobo) and `transfers.send` (idempotency key and PIN in the request, a Successful or Pending result with a transaction id and reference). All calls SHALL go through the session guard.

#### Scenario: Quote adds up
- **WHEN** a ₦15,000 transfer is quoted
- **THEN** the total is the amount plus the fee plus the stamp duty

### Requirement: Sending a transfer
`transfers.send` SHALL charge once per idempotency key, refuse a key that returns with a different request, check the PIN before replaying, count wrong PINs and lock for 900 seconds after three, refuse a total above the balance, and add an Activity item with the people, money and ID rows. The PIN SHALL never appear in an error or a result.

#### Scenario: Charged once
- **WHEN** the same key is sent twice
- **THEN** the balance drops once

#### Scenario: Wrong PIN
- **WHEN** a wrong PIN is sent
- **THEN** it fails with the validation kind and the tries left

### Requirement: Daily limit and frozen account
`transfers.quote`, `transfers.send` and `bills.pay` SHALL refuse a total above what is left of the daily limit with "That’s over your limit. You have ₦X left today." and SHALL refuse everything while the account is frozen with "Your account is frozen. Unfreeze it in Settings to send money." What is used today SHALL be worked out from Activity items of today that moved money out and did not fail.

#### Scenario: Over the limit
- **WHEN** the total is more than what is left today
- **THEN** the call fails with the rejected kind and nothing is charged

#### Scenario: Frozen
- **WHEN** the account is frozen
- **THEN** a quote or a payment is refused

### Requirement: Limit calls
The API service SHALL provide `limits.get` (daily limit, used today, what is left today and the preset options, whole kobo) and `limits.set` (new daily limit and the PIN). `set` SHALL check the PIN with the payment wrong-PIN count and lock, refuse zero, a fraction of a kobo, or more than ₦5,000,000, and return the new limit. Used today SHALL be the same figure the payment calls use.

#### Scenario: Get
- **WHEN** `limits.get` is called with ₦16,060 spent today
- **THEN** it returns a ₦200,000 limit and ₦16,060 used

#### Scenario: Set
- **WHEN** `limits.set` is called with the right PIN and ₦100,000
- **THEN** the next `limits.get` returns ₦100,000

### Requirement: Freeze and profile calls
The API service SHALL provide `account.freeze` and `account.unfreeze` (each with the PIN, same PIN rules, returning the profile) and `account.updateProfile` (nickname and email, validated, returning the profile). Freezing SHALL make every money-out call fail with the rejected kind.

#### Scenario: Freeze then pay
- **WHEN** the account is frozen and a payment is made
- **THEN** it fails with the rejected kind and nothing is charged

#### Scenario: Update profile
- **WHEN** a valid nickname and email are saved
- **THEN** the returned profile carries them

### Requirement: Chat calls
The API service SHALL provide `chat.interpret` (one typed message in, either a question or a draft payment out) and `chat.sendVoice` (a voice note in, a question or a draft out). A draft SHALL carry no price: the app quotes it through the normal quote calls. `interpret` SHALL refuse a message with 10 or more digits and a message over 200 characters, with the validation kind. All calls SHALL go through the session guard.

#### Scenario: Draft
- **WHEN** "Send 20k to Bukola for the generator repair" is interpreted
- **THEN** a transfer draft for ₦20,000 to Bukola Salami with the note "the generator repair" is returned

#### Scenario: Question
- **WHEN** "Pay Bukola" is interpreted
- **THEN** a question asking how much is returned

#### Scenario: Account number
- **WHEN** a message holds a 10 digit number
- **THEN** it is refused with the validation kind

### Requirement: Read a bill from a photo
`chat.readBill` SHALL take an image (a file, width and height) and return a question or a bill draft. It SHALL never return a transfer draft. It SHALL fail with `validation` for a file that is too large or not an image, and with `network`, `unavailable` or `unauthorized` like other calls. The live adapter SHALL send the image in the request body and never in the URL. The mock SHALL return a fixed electricity draft, or a question when the unreadable control is set.

#### Scenario: Mock bill
- **WHEN** the mock is given any image
- **THEN** it returns an electricity draft with a provider, meter and amount

#### Scenario: Never a transfer
- **WHEN** any image is read
- **THEN** the reply is a question or a bill draft, never a transfer

### Requirement: Chat history calls
The `chat` group SHALL have `history.list`, `history.get`, `history.remove` and `history.clear`. `history.list` SHALL return newest first with a cursor for the next page. `history.get` SHALL fail with `rejected` for an unknown id. `interpret` SHALL accept an optional conversation id and return the id used. The service SHALL write the outcome of a turn from the pay result, and the app SHALL NOT report outcomes itself. The service SHALL NOT store a sentence with 10 or more digits.

#### Scenario: Outcome from the pay call
- **WHEN** a drafted payment is paid and the pay call returns pending
- **THEN** history shows that turn as Pending with the transaction id

#### Scenario: Unknown id
- **WHEN** `history.get` is called with an id that does not exist
- **THEN** it fails with `rejected`

#### Scenario: Page
- **WHEN** `history.list` is called with the cursor from the previous page
- **THEN** it returns the next older conversations

### Requirement: Send voice takes a recording
`chat.sendVoice` SHALL take the recording (a file and its length in milliseconds) and an optional conversation id, and return a question or a draft. It SHALL fail with `validation` for an empty or too long recording, and with `network`, `unavailable` or `unauthorized` like other calls. The mock SHALL ignore the recording and return a sample draft, or a question when the unreadable control is set.

#### Scenario: Mock
- **WHEN** the mock is sent any recording
- **THEN** it returns the sample draft and stores a voice turn labelled "Voice note"

#### Scenario: Too long
- **WHEN** a recording longer than 60 seconds is sent
- **THEN** the call fails with a validation error

### Requirement: Voice notes are uploaded, not read by the app
The live adapter SHALL upload the file in the request body, like a voice note, and never in the URL. The server SHALL refuse to act on a spoken PIN or account number, SHALL NOT keep the audio, and SHALL store only the label "Voice note" in history.

#### Scenario: Audio not kept
- **WHEN** a voice note has been handled
- **THEN** history holds only the label "Voice note" and no audio
