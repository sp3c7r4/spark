# money-format Specification

## Purpose

Defines how money is represented and displayed so amounts are exact and look the same on every screen.

## Requirements

### Requirement: Amounts are whole kobo
All money amounts inside the app SHALL be whole numbers of kobo and SHALL NOT be stored or calculated as decimal numbers. Conversion from the user's typed naira amount to kobo SHALL be exact.

#### Scenario: Exact conversion
- **WHEN** the user types 20,000.10 naira
- **THEN** the amount is 2000010 kobo with no rounding error

#### Scenario: Too many decimals
- **WHEN** the user types a third decimal digit
- **THEN** the extra digit is ignored

### Requirement: Display format
Amounts SHALL display with the naira sign, thousands separators and two decimal places, for example `₦248,350.75`. A zero fractional part SHALL still show two decimals.

#### Scenario: Format a balance
- **WHEN** 24835075 kobo is formatted
- **THEN** the result is `₦248,350.75`

#### Scenario: Whole naira
- **WHEN** 500000 kobo is formatted
- **THEN** the result is `₦5,000.00`

### Requirement: Split display for large balances
The app SHALL be able to return the whole part and the fractional part of an amount separately so a screen can style them differently, as on the Home balance.

#### Scenario: Balance parts
- **WHEN** 24835075 kobo is split for display
- **THEN** the whole part is `248,350` and the fractional part is `.75`

### Requirement: Signed amounts
The app SHALL display money received with a plus sign and money sent with a minus sign in activity lists, and SHALL NOT use colour alone to show direction.

#### Scenario: Money in
- **WHEN** a credit of 2500000 kobo is shown in a list
- **THEN** it reads `+₦25,000.00`

### Requirement: Invalid input
Parsing SHALL reject empty, negative, non-numeric and out-of-range input with a clear result and SHALL NOT throw.

#### Scenario: Empty input
- **WHEN** an empty string is parsed as an amount
- **THEN** the result is invalid and no amount is produced
