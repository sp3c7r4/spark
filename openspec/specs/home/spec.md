# home Specification

## Purpose
The Home screen: greeting, balance card, quick actions and recent activity.

## Requirements

### Requirement: Header
Home SHALL greet the user by time of day ("Good morning" before 12:00, "Good afternoon" before 17:00, otherwise "Good evening", by the device clock), show the user's full name and their initials in a round avatar, and show a bell. The bell SHALL carry the unread count when it is above zero and its label SHALL include the count. Pressing it SHALL open Notifications.

#### Scenario: Greeting
- **WHEN** it is 18:30 and the profile is Satar Sarafa
- **THEN** the header shows "Good evening", "Satar Sarafa" and the initials "SS"

#### Scenario: Unread count
- **WHEN** 3 notifications are unread
- **THEN** the bell shows 3 and is labelled "Notifications, 3 unread"

#### Scenario: No unread
- **WHEN** nothing is unread
- **THEN** the bell has no count and is labelled "Notifications"

### Requirement: Balance card
Home SHALL show the available balance on the card artwork, formatted in one place from whole kobo, with the naira sign, the whole number and the pence on one baseline. A button SHALL hide and show the balance, kept in memory only and starting as shown. The card SHALL show the account number as digit chips and a Copy button. The artwork has its own rounded corners and SHALL NOT be clipped by another radius.

#### Scenario: Shown balance
- **WHEN** the balance is 24835075 kobo
- **THEN** the card shows ₦248,350.75 on one baseline

#### Scenario: Hide and show
- **WHEN** the user presses the eye
- **THEN** the card shows the naira sign and "••••••", the running balances are hidden, the eye label says "Show balance", and pressing again restores them

#### Scenario: Digits
- **WHEN** a screen reader reads the account number
- **THEN** it reads the digits one by one

#### Scenario: Copy
- **WHEN** the user presses Copy
- **THEN** the account number is placed on the clipboard, the button reads "Copied" for about two seconds, and the number is not logged

### Requirement: Quick actions
Home SHALL show Send, Receive, Airtime and Electricity as round 60 point buttons with a label. Each SHALL open its route.

#### Scenario: Send
- **WHEN** the user presses Send
- **THEN** `/send` opens

### Requirement: Recent activity
Home SHALL show up to the 5 latest items from the API under Today, Yesterday or the date, with the counterparty or service, a note, a signed amount and the balance after it. Money in SHALL be shown with a plus, money out with a minus, and a pending item SHALL carry a Pending label next to its note. A failed item SHALL carry a Failed label. Each row SHALL open `/transaction/<id>`. "View all" SHALL open `/activity`. A payment screen never decides an amount: every figure is what the API returned.

#### Scenario: Rows
- **WHEN** the API returns a received ₦25,000 item and a pending sent ₦15,060 item
- **THEN** the rows show "+₦25,000" and "-₦15,060" and the second carries the Pending label

#### Scenario: Hidden balance
- **WHEN** the balance is hidden
- **THEN** each row shows "••••" in place of its amount and running balance

#### Scenario: Failed row
- **WHEN** an item is failed
- **THEN** its row carries the Failed label and still shows the balance the API returned

#### Scenario: View all
- **WHEN** the user presses View all
- **THEN** `/activity` opens

### Requirement: Home states
Home SHALL show skeletons while loading, never a stale or invented number. If loading fails it SHALL show what happened in plain words with a Try again button (a timeout is not described as a failed payment). With no activity it SHALL show "No activity yet" under Recent activity. When the device is offline the offline banner SHALL show as it does elsewhere.

#### Scenario: Loading
- **WHEN** the balance and activity are still loading
- **THEN** skeletons are shown and no amount is shown

#### Scenario: Failure
- **WHEN** loading the balance fails with a network error
- **THEN** a message and Try again are shown, and pressing Try again loads again

#### Scenario: Empty
- **WHEN** the API returns no activity
- **THEN** Recent activity shows "No activity yet"
