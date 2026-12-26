## ADDED Requirements

### Requirement: Read a bill from a photo
`chat.readBill` SHALL take an image (a file, width and height) and return a question or a bill draft. It SHALL never return a transfer draft. It SHALL fail with `validation` for a file that is too large or not an image, and with `network`, `unavailable` or `unauthorized` like other calls. The live adapter SHALL send the image in the request body and never in the URL. The mock SHALL return a fixed electricity draft, or a question when the unreadable control is set.

#### Scenario: Mock bill
- **WHEN** the mock is given any image
- **THEN** it returns an electricity draft with a provider, meter and amount

#### Scenario: Never a transfer
- **WHEN** any image is read
- **THEN** the reply is a question or a bill draft, never a transfer
