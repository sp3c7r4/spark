# Proposal

## Why

The chat start says "send a photo of a bill" in the boards, and Nigerians often pay from a photo of a prepaid meter slip or an airtime receipt. Today the chat takes text and voice only.

## What Changes

- Add a photo button left of the text box. It offers Take photo and Choose from library.
- The photo goes to `chat.readBill`, which returns a bill draft (airtime or electricity) or a question, never a payment of any other kind.
- The draft goes through the same lookup, quote, Review card, PIN and pay path as a typed message.
- The Review card tells the user the details were read from a photo, so they check them.
- The photo is saved without location data, limited to 4 MB, and deleted right after the upload.

## Capabilities

### Modified Capabilities
- `chat`: photo button, bill from a photo.
- `api-service`: `chat.readBill`.

## Impact

- **New dependency: `expo-image-picker`. Needs approval before it is installed.** It adds camera and photo library permissions in app config, which also needs approval.
- Routes: none. Spark tab only.
- Security: a bill photo can show names, addresses and meter or phone numbers, and the AI reading it is untrusted. See design D2 to D5. A photo can never create a bank transfer.
- Needs a real device camera to verify. Deferred in `docs/DEFERRED.md` if the emulator camera is not enough.
