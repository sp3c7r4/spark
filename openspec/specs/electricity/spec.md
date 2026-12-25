# electricity Specification

## Purpose

Paying an electricity bill in Spark: choosing the distribution company and meter type, checking the meter, reviewing the cost, approving with a PIN and showing the token.

## Requirements

### Requirement: Electricity form
The screen SHALL show a Back button, the title "Electricity", the providers from the API as round logos or initials that scroll sideways, a Prepaid and Postpaid tab, a meter number field (11 digits) or account number field (10 digits), an amount field and three quick amounts. The minimum, balance and Continue rules are the same as airtime.

#### Scenario: Postpaid fields
- **WHEN** the user switches to Postpaid
- **THEN** the field is labelled "Account number" and expects 10 digits

### Requirement: Customer check
When the number is complete the screen SHALL ask the API for the customer and show their name and area, otherwise "We’ll show the customer’s name to confirm." Continue SHALL stay disabled until the customer is found.

#### Scenario: Customer found
- **WHEN** a complete number is typed and the lookup succeeds
- **THEN** the customer name and area are shown

#### Scenario: Customer not found
- **WHEN** the lookup says it does not know the number
- **THEN** "We couldn’t find that meter." is shown and Continue is disabled

### Requirement: Electricity result
A successful prepaid payment SHALL show a check, "Payment successful", a sentence with the amount, provider and meter, "Enter this token on your meter.", a card with the token in two lines, the units and the meter, then Done and Share receipt. A successful postpaid payment SHALL show the same screen without the token card.

#### Scenario: Token shown
- **WHEN** a prepaid payment succeeds
- **THEN** the token, units and meter are shown

#### Scenario: Postpaid
- **WHEN** a postpaid payment succeeds
- **THEN** there is no token card

### Requirement: Copy token
Copy token SHALL put the token without spaces on the clipboard and show it was copied only if the clipboard accepted it. The token SHALL NOT be logged or put in the shared receipt.

#### Scenario: Copy
- **WHEN** the user presses Copy token
- **THEN** 20 digits are on the clipboard and the button says "Copied"
