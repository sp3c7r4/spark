# airtime-data Specification

## Purpose

Buying airtime and data for a Nigerian phone number from Spark: the form, the provider and plan choices, review, PIN approval and the receipt.

## Requirements

### Requirement: Airtime and data form
The screen SHALL show a Back button, the title "Airtime and data", the four networks as round logos (the chosen one ringed with a check), an Airtime and Data tab, a phone number field and the tab's own fields. Typing the first four digits of a number SHALL choose the network from the prefixes the API returned, and picking a network by hand SHALL be kept until the prefix points elsewhere. Continue SHALL be disabled until the number has 11 digits and the amount or plan is valid.

#### Scenario: Network from prefix
- **WHEN** the user types 0803
- **THEN** MTN is chosen, and typing 0802 changes it to Airtel

#### Scenario: Continue disabled
- **WHEN** the number has 10 digits
- **THEN** Continue is disabled

### Requirement: Airtime amount
The Airtime tab SHALL show an amount field in naira and six quick amounts from the API. The least amount and the balance SHALL be checked as hints: below the minimum shows "The least you can buy is ₦50.", above the balance shows "That’s more than your balance.", otherwise "Balance ₦248,350.75". The amount SHALL be sent to the API in whole kobo.

#### Scenario: Below the minimum
- **WHEN** the amount is ₦20
- **THEN** the hint says "The least you can buy is ₦50." and Continue is disabled

#### Scenario: Quick amount
- **WHEN** the user presses ₦500
- **THEN** the amount field shows ₦500 and that quick amount is highlighted

### Requirement: Data plans
The Data tab SHALL show Daily, Weekly and Monthly and the plans of the chosen network and period, each with size, validity and price from the API. One plan SHALL be chosen at a time, and no plan SHALL be chosen when the network or period changes.

#### Scenario: Pick a plan
- **WHEN** the user presses Weekly and then the 3GB plan
- **THEN** that plan is highlighted and Continue is enabled with a valid number

### Requirement: Airtime and data result
A successful airtime payment SHALL show a yellow result: "Airtime sent", "It’s on 0803 555 0142 now.", a receipt card with the amount and network, and the phone number, network and amount paid. Data SHALL show "Data sent" with the plan size and "Valid for N days". Back to Home and Share receipt SHALL be offered.

#### Scenario: Airtime sent
- **WHEN** a ₦1,000 MTN airtime payment succeeds
- **THEN** "Airtime sent" and the receipt with Phone number, Network and You paid are shown

#### Scenario: Data sent
- **WHEN** a 7GB monthly data payment succeeds
- **THEN** "Data sent" and "Valid for 30 days" are shown
