# Proposal

## Why

Log in is a placeholder that signs in with no check. A returning user must prove who they are with their PIN, and today the app forgets them the moment a session ends, so there is nobody to greet and nothing to check a PIN against. This change is where the PIN becomes a gate, so it touches auth, secure storage and the session rules.

## What Changes

- Build the "Wrong PIN" board as the Log in screen: "Welcome back, <first name>", Not you? Log out, four dots, tries left, Forgot PIN, and the pad. The PIN is checked on the fourth digit.
- Add `auth.unlock` to the API service and mock: a stored token and a PIN return a profile and a new session token. Three wrong PINs lock for 15 minutes.
- Remember the user on the device: the first name is kept in secure storage next to the token.
- Change how a session ends. Inactivity and an unauthorized reply now lock the app (token kept, user data cleared) so the PIN unlocks it. Only Log out forgets the user.
- Splash opens Log in when a remembered user exists. Welcome's Log in button opens `/phone` when nobody is remembered.

## Capabilities

### New Capabilities
- `log-in`: the PIN screen, its errors, lockout and navigation.

### Modified Capabilities
- `api-service`: the unlock call.
- `app-state`: remembered user, and what each way of ending a session does.

## Impact

- Routes: `/login` keeps its path. It redirects to `/welcome` when nobody is remembered. Splash and Welcome change where they go.
- Behaviour change you approved: inactivity logout now locks instead of deleting the token.
- Dependencies: none.
- Security: PIN checking and session storage. Fresh-context review at Gate 4.
