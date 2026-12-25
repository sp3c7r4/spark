## ADDED Requirements

### Requirement: Notifications store
A `notifications` store SHALL hold the loaded list, its status (idle, loading, ready, error) and a derived unread count. It SHALL be cleared whenever a session ends for any reason, so another person never sees the previous user's notifications. It SHALL NOT be written to storage.

#### Scenario: Cleared on lock
- **WHEN** the session is locked by inactivity
- **THEN** the store is empty and its unread count is 0

#### Scenario: Read updates the count
- **WHEN** an unread item is marked read
- **THEN** the unread count drops by one
