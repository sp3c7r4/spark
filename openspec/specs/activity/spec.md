# activity Specification

## Purpose

TBD - created by archiving change activity. Update Purpose after archive.

## Requirements

### Requirement: Activity list
The Activity screen SHALL show a Back button, the title "Activity", a filter and the transactions newest first, grouped under Today, Yesterday and the full date, using the same row as Home. Pressing a row SHALL open `/transaction/<id>`. The running balance SHALL show on every row that is not hidden, including a failed one.

#### Scenario: Grouping
- **WHEN** the API returns items from today, yesterday and earlier days
- **THEN** the groups are "Today", "Yesterday" and the dates, in that order

#### Scenario: Open a row
- **WHEN** the user presses a row
- **THEN** `/transaction/<id>` opens

### Requirement: Filter
The screen SHALL offer All, Money in and Money out. The selected one SHALL have the accent fill and report itself as selected. All SHALL start selected. Money in SHALL show only items with a positive amount and Money out only a negative one.

#### Scenario: Money in
- **WHEN** the user presses Money in
- **THEN** only received items are listed and Money in is selected

#### Scenario: Empty filter
- **WHEN** a filter has no items
- **THEN** a short plain message says so ("No activity yet", "No money in yet", "No money out yet")

### Requirement: Activity states
The screen SHALL show placeholders while loading and an error with Try again when loading fails, in plain words and never as a failed payment.

#### Scenario: Failure
- **WHEN** loading fails with a network error
- **THEN** a message and Try again are shown, and Try again loads again
