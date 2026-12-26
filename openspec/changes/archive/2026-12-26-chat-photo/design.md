# Design

## Decisions

- **D1 Photo, not text.** The photo is a separate call, `chat.readBill({ image })`. It is never mixed into the typed message and never passes the `looksSensitive` text check, because a meter number on a bill is expected.
- **D2 Bills only.** The result is a bill draft (airtime on a phone number, or electricity on a meter) or a question. A photo can never produce a bank transfer. This closes the "fake invoice with someone else's account number" trap.
- **D3 Nothing is trusted.** The reader's output is untrusted. The app checks the provider against the catalog, the meter or phone against the same lookup the Electricity and Airtime screens use, and the amount as whole kobo within the limits. A draft that fails a check becomes a question ("I couldn’t read the meter number. Can you type the amount and provider?").
- **D4 The user checks.** The Review card shows the amount, provider, meter or phone, with a line "Read from your photo. Check the details." Edit returns to the start with an empty box, because there is no sentence to put back.
- **D5 Small, no location, deleted.** The picker saves JPEG at quality 0.6 with no EXIF (no location). Photos over 4 MB are refused with "That photo is too large. Try a smaller one." Resizing to 1280 px would need `expo-image-manipulator`, so it is left for later (`shortcut`). The file is deleted after upload, cancel or leaving the tab. The photo is not saved to the gallery and not shown again in history (see `chat-history`).
- **D6 Warn about cards.** The sheet says "Don’t photograph cards, your PIN or other banking details." The service must reject a card-like image with a question, not a draft. Live behaviour of that check is a backend matter and is listed as not verified until a live adapter exists.
- **D7 Permissions.** Camera is asked when the user chooses Take photo. The library uses the system photo picker, which needs no permission. A refusal of the camera shows a Settings message like voice, not an error.
- **D8 Mock.** The mock returns a fixed electricity draft for any image, and a question when the "unreadable" control is set.

## Routes
None. Android Back closes the photo sheet first.

## State
Screen state: sheet open, image path (ref, deleted), reading. Nothing persisted.

## API
`chat.readBill({ image: { uri, width, height } })` returns the same `ChatReply` as `interpret` (`ask` or `draft`), where a draft is always `kind: "bill"`. Errors: `validation` (too large, not an image), `network`, `unavailable`, `unauthorized`. The image goes in the request body, never the URL.

## UI
Boards exist for Chat start with the photo button (the board shows it). New states to draw or confirm: the photo sheet (Take photo, Choose from library, Cancel), reading the photo, "couldn’t read it", permission refused, the "Read from your photo" line on the Review card.

## Order of work
1. Approval for `expo-image-picker`. 2. API type, mock, tests. 3. Image prepare helper (resize, strip EXIF, delete) with tests. 4. Photo sheet and reading state. 5. Review card note. 6. Validate.

## Acceptance checks
- AC1 Mock: an image becomes an electricity draft, "unreadable" becomes a question, and a transfer draft is impossible from `readBill` (type and test).
- AC2 The same quote, PIN and pay calls run as for text, with an idempotency key.
- AC3 The file is deleted after use and on cancel.
- AC4 A provider or meter that fails lookup becomes a question, never a Review card.
- AC5 Refused permission shows the Settings message.
- AC6 The photo and its path never appear in logs, URLs or share text.
- AC7 A phone check with a real bill photo, light and dark.
