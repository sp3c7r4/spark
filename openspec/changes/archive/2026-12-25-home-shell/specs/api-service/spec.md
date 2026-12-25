## ADDED Requirements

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
