# Deferred checks

Device checks the user chose to skip until the app is feature complete. Each row is not done, not failed. Do them together in a final pass, and move a row to "Done" with the command or evidence.

## Waiting

| Added      | Check                                                                                     | From change      | How                                                                          |
| ---------- | ----------------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------- |
| 2026-12-25 | Reduce motion on a real device (Welcome floats, splash, button press)                     | `splash-welcome` | Turn on "Remove animations" in Android settings, open each                   |
| 2026-12-25 | Frame rate and startup time on a low-end Android phone                                    | `splash-welcome` | Perfetto or the Argent profiler, Welcome with 7 loops                        |
| 2026-12-25 | Welcome with a failed image load, on the device                                           | `splash-welcome` | Rename an asset in a throwaway build                                         |
| 2026-12-25 | The 5 minute inactivity logout on the device                                              | `foundation`     | Sign in, wait, check the Log in notice                                       |
| 2026-12-25 | The offline banner on the device                                                          | `foundation`     | Airplane mode while signed in                                                |
| 2026-12-25 | The native yellow splash                                                                  | `foundation`     | Needs a development build                                                    |
| 2026-12-25 | `eas build --local` with the Satoshi files                                                | `foundation`     | Needs an EAS login, ask first                                                |
| 2026-12-25 | SMS code autofill (one-time-code) on a real phone                                         | `sign-up`        | Not testable in Expo Go on the emulator                                      |
| 2026-12-25 | Keyboard with the pinned footer on a small real phone                                     | `sign-up`        | Checked on the emulator only                                                 |
| 2026-12-26 | A voice note on a phone: 60 second auto send, background cancel, upload on a slow network | `chat-voice`     | Permission and recording worked in Expo Go on the emulator, check on a phone |
| 2026-12-26 | Camera and photo library on a real phone with a real bill                                 | `chat-photo`     | Not exercised on the emulator, check on a phone                              |
| 2026-12-26 | Haptic tap on the PIN pad on iPhone                                                       | `chat-voice`     | Android only for now, iOS needs `expo-haptics` (approval)                    |

Unit tests for the reduce motion and failed image cases already exist and pass. Only the device runs are deferred.

## Done

None yet.
