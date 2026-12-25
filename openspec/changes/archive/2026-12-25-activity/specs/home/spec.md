## MODIFIED Requirements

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
