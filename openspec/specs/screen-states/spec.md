# screen-states Specification

## Purpose

Defines the loading, error, offline, empty and frozen-account presentations that every screen must provide, so users always know what is happening and what to do next.

## Requirements

### Requirement: Loading state
A screen that waits for data SHALL show a loading state shaped like the content, not a blank screen, and SHALL stay responsive to back navigation. Loading SHALL be announced to assistive technology.

#### Scenario: List loading
- **WHEN** the activity list is loading
- **THEN** placeholder rows are shown in place of the list

### Requirement: Error state with safe retry
A screen whose request fails SHALL show a message that says what happened and a Retry action. Retrying SHALL repeat the same request and, for money operations, SHALL reuse its idempotency key.

#### Scenario: Retry
- **WHEN** a request fails with a network error and the user taps Retry
- **THEN** the request is sent again and the loading state is shown

#### Scenario: No raw errors
- **WHEN** the server returns an internal error
- **THEN** the user sees a plain message and no server text

### Requirement: Offline state
When the device has no connection, the app SHALL show a visible offline banner on signed-in screens, SHALL disable actions that need the network, and SHALL remove the banner and re-enable them when the connection returns.

#### Scenario: Going offline
- **WHEN** the connection drops while the user is on Home
- **THEN** an offline banner appears and Send is disabled with an explanation

#### Scenario: Coming back online
- **WHEN** the connection returns
- **THEN** the banner disappears and the screen refreshes

### Requirement: Empty state
Lists SHALL show an empty state with a short explanation, and a suggested action where one exists.

#### Scenario: No transactions
- **WHEN** the user has no transactions
- **THEN** the activity list shows an empty message instead of a blank area

### Requirement: Frozen account banner
When the account is frozen, every signed-in screen SHALL show a banner saying outgoing payments are stopped, and actions that send money SHALL be disabled with the reason.

#### Scenario: Frozen account on Home
- **WHEN** the account is frozen and the user opens Home
- **THEN** the banner is visible and Send, Airtime and Electricity cannot start a payment

### Requirement: Pending is not failed
Where a result is pending, the screen SHALL show Pending with the instruction not to send again, and SHALL NOT show a failure.

#### Scenario: Pending result
- **WHEN** a payment result is pending
- **THEN** the screen reads Pending and tells the user not to send again
