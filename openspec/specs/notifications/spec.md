# notifications Specification

## Purpose
The Notifications screen: a list grouped by day, unread dots, Mark all read, and the empty state.

## Requirements

### Requirement: Notifications list
The Notifications screen SHALL show a Back button, the title, and the notifications grouped under Today, Yesterday and the full date, newest first. Each row SHALL show an icon or initials with a status badge, a title, a line of detail and the time. An unread row SHALL show its title in medium weight and a yellow dot labelled "Unread". Pressing a row SHALL mark it read and open its target route. "Mark all read" SHALL be shown only while something is unread and SHALL mark every row read.

#### Scenario: Grouping
- **WHEN** it is 26 December and the API returns items from that day, the day before and the 22nd
- **THEN** the groups are "Today", "Yesterday" and "Tuesday, 22 December"

#### Scenario: Mark one read
- **WHEN** the user presses an unread row
- **THEN** its dot goes, the bell count on Home drops by one, and its target opens

#### Scenario: Mark all read
- **WHEN** the user presses "Mark all read"
- **THEN** no dots remain and the button disappears

### Requirement: Notifications states
The screen SHALL show a loading state, an error with Try again, and the empty state "Nothing yet" with "When money comes in or your account needs you, you'll see it here." and no Mark all read.

#### Scenario: Empty
- **WHEN** the API returns no notifications
- **THEN** "Nothing yet" is shown

#### Scenario: Failure
- **WHEN** loading fails
- **THEN** a plain message and Try again are shown
