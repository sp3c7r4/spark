# Working on Spark (mobile)

How to work in this repo. Decisions and open questions live in `CLAUDE.md`. The design is the "Spark mobile UI" canvas
(https://claude.ai/artifact/8ud8mHPPWW8qeviH6844ek) and the project brief the user supplied.

This repo is the mobile app only: Expo (SDK 58), Expo Router, TypeScript, Biome. The backend and infra live in other
repos. Node 22 is the default. Android is the first target, but keep code cross-platform.

## Expo has changed: do not trust your training data

Expo ships breaking changes every SDK release. Before writing code that touches an Expo, EAS or React Native API:

1. Read the major version of `expo` in `package.json`.
2. Fetch the matching docs: `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For anything else, fetch https://docs.expo.dev/llms.txt and follow its links. Never answer from memory.

Rules:

- Install packages with `npx expo install <package>` so versions match the SDK.
- Routes live in `app/` (not `src/app/`). Every file there is a screen, `_layout.tsx` files define navigators. Keep
  non-route code outside `app/`. Route files need a default export.
- No `ios/` or `android/` folders: native config goes in `app.json` and config plugins.
- Expo Go is the target for now. After adding a library with native code, check it is bundled in Expo Go. If it is not,
  stop and ask, because it forces a development build.
- Prefer Expo modules over third-party libraries.
- EAS cloud builds cost credits: ask before running one. Local builds are fine.

## Source of truth

In order of authority:

1. **The user's decisions** in `CLAUDE.md`, under "Decisions made by the user".
2. **The code and its tests**, once they exist. Read a field name, never guess it.
3. **The design canvas** for how a screen looks and flows, and **the project brief** for behaviour and rules.

- `openspec/changes/<change-name>/`: the only home for specs and plans. Read the changes near your area first.
  Finished ones are in `openspec/changes/archive/`.
- `docs/ROADMAP.md`: the only status board (Done, In Progress, Backlog).

"Open questions" in `CLAUDE.md` are not decisions. If a task depends on one, ask. When I answer, move it to "Decisions
made by the user" in the same task. If two sources conflict in a way this order does not settle, STOP and ask. A gap
between the canvas and the brief goes in the spec as an open decision, not a guess.

## The pipeline: Spec -> Build -> Validate -> Review -> Done

One task at a time, every gate in order, evidence at each. A task's name is its OpenSpec change name in kebab-case:
`foundation`, `sign-up`.

### Gate 0: Grill (architectural or ambiguous work only)

For navigation structure, auth and PIN, anything that moves money, the API service, the state shape or storage, read
the code first. Then send me the findings that change the plan, a design skeleton, the defaults you will take unless I
object, and the question you cannot answer from the code. Find the single choke point that enforces a rule and put the
guard there.

### Gate 1: Spec

Start with `openspec new change <change-name>`. Specs and plans go in OpenSpec only, so skip other spec, plan and ticket
skills. `openspec instructions <artifact> --change <change-name>` gives the shape of each artifact:

- `proposal.md`: why, what changes, capabilities touched, impact.
- `specs/<capability>/spec.md`: behaviour only, as `### Requirement:` with WHEN/THEN scenarios.
- `design.md`: decisions (D1, D2...), rejected alternatives, order of work, acceptance checks (AC1, AC2...), plus each
  of these the change touches:
  - **Routes:** path, params, whether it needs a session, where it appears in the stack or tabs, deep link if any.
  - **State:** the store, its fields, which are persisted and where (never PINs, OTPs or BVN), reset on logout.
  - **API:** the service method, request and response types, every error, how a timeout is shown, idempotency key.
  - **UI:** the canvas boards it clones (light and dark), the loading, error, offline and frozen states, accessibility.
- `tasks.md`: one testable step per ticket, naming the screens or modules it touches.

Done when `openspec validate <change-name> --strict` passes and you have pasted the result. Then check "Stops me"
below for whether it needs my approval.

### Gate 2: Build (tests first)

- Follow `tasks.md` in order: foundations and logic first, then screens.
- Write tests from the acceptance checks. Show them red for the right reason, then green, then refactor. Fix the code to
  get green: every existing test stays at full strength.
- Pure logic (money, stores, the API mock, validators) gets unit tests with `jest-expo`. Components get React Native
  Testing Library tests where behaviour matters.
- Screens are cloned from the canvas boards listed in the spec. Use theme tokens and shared components, never literal
  colours or one-off copies of a component.
- Tests need no internet, emulator or backend. Checks against a real device are a separate step in Gate 3.
- While iterating, run only the checks covering the files you touched.

### Gate 3: Validate

Run from the repo root, chained with `&&`, printing each step's name and duration. If a step passes 3 minutes, stop and
say which. Paste results into a "## Validation" section at the end of `tasks.md`.

1. Lint and format: `npx biome ci .`.
2. Type check: `npm run typecheck`.
3. Tests: `npm test` once. Report real counts, including failures that existed before.
4. Bundle: `npx expo export --platform android`, then delete `dist/`. Also run `npx expo-doctor` and report warnings.
5. Run it on the Android emulator (see "This machine") and screenshot each changed screen with `agent-device`, light and
   dark. Compare against the canvas board and list every visible difference. Include one failure or empty state.
6. If the change starts dev processes, stop them by pid and confirm none survive.
7. Confirm every new dependency is named in the spec.

If a step fails, fix it and rerun all steps. A docs-only change skips this gate except `openspec validate`.

### Gate 4: Review

**Fresh-context review** is required for auth, PIN and OTP handling, anything that moves money, secure storage, the API
service, navigation guards and any new dependency. Everything else gets a self-review in the same session. If unsure,
use fresh context and say why.

Fresh context:

- The session that built the task cannot review it. Dispatch fresh subagents (this file is my standing request for
  them), or tell me to open a new session. If neither is possible, say so and stop.
- Two lanes: spec conformance, and test honesty. Add a third lane that runs commands and the emulator when the task
  touches auth, PIN, payments or storage.
- Brief each reviewer with the 5 things that matter, the files to read, a read-only boundary, and the output: PASS or
  CHANGES REQUESTED, then findings with severity, file and line, why it matters and a suggested fix.
- Leave the tree untouched while reviewers read it.
- Two rounds at most. A third only if round 2 found a real code defect.
- Thinking level `high`. Use `max` only when I ask.

Self-review (thinking level `low`), in one paragraph: each acceptance check met or not with evidence, any doc or comment
that now claims something false, and any test that would still pass if the behaviour broke.

Every report starts with its provenance: fresh context or same session. Blockers go back to Gate 2. Minor findings go to
the Backlog.

### Gate 5: Done

Every gate has evidence, no blocker is open, and `docs/ROADMAP.md` has the row (date, feature, "Verified by"). Commit and
push with the `commit` skill (`.claude/skills/commit/SKILL.md`). That is a standing instruction from me: push to
`main` of this repo after each finished task, never force-push without asking, then check that CI passes on the pushed
commit. Then STOP until I give the next task.

## Hard rules

- **Secrets.** Never read or print `.env*`, API keys or tokens (including `EXPO_TOKEN`). Check configuration with a
  command that prints a name or yes/no. If one is printed by mistake, say so in your next message, name the file, tell me
  to rotate it, and do not repeat the value. The app holds no third-party secrets: anything named `EXPO_PUBLIC_` is
  public. Examples and tests use obvious fakes.
- **Sensitive data.** A PIN, OTP, BVN, full account number or token is never logged, never put in a URL, never sent to
  the AI chat, never kept in a store longer than the screen needs it, and never written to plain storage. Tokens go in
  secure storage. The BVN is sent once and not kept on the device.
- **Money.** Amounts are whole kobo, never floats or decimals. Format them in one place. A payment screen never decides
  a fee or a balance: it shows what the API returns.
- **Payments go one way.** The AI chat only drafts a payment. The same payment path as the Send button executes it,
  after the user approves with PIN or biometrics. A timeout is shown as Pending, never as Failed, and the user is told
  not to send again.
- **Network.** Screens never call `fetch` or a mock directly: everything goes through the API service, which has a mock
  adapter and a live adapter. A request that changes money carries an idempotency key and is safe to retry.
- **Logs and errors.** Log metadata only. User-facing errors say what happened and what to do, and never show raw server
  text, stack traces or another person's data.
- **Untrusted input.** Server responses, deep link params and chat or voice or image output are validated or bounded
  before use.
- **Dev processes.** Stop only processes you started (Metro, the emulator, the Windows adb server on 5038), by pid or
  task id.
- **This machine.** Ask before downloading system images or large SDK packages, installing system packages, running a
  paid EAS build or calling a paid API.
- **WSL.** Work from the WSL filesystem. The emulator runs on Windows and is reached through `adb-win`, with
  `ADB_SERVER_SOCKET` set in `~/.bashrc`.
- **Scope.** Unrelated problems go to the Backlog.
- The same step fails twice: STOP and report.
- Claim something works only with the command and its result.

## Conventions

- TypeScript strict. `any` needs a written reason, and a check beats `!`.
- Styling is the React Native `StyleSheet` API with theme tokens. No styling library.
- State is Zustand, one store per concern. Server data is not copied into a store unless a screen needs it offline.
- Comments use `/* @info - ... */` and explain why.
- Public types for API data live next to the API service, and screens import them from there.
- Accessibility is part of done: roles, labels, 44 point touch targets, contrast, reduce motion.
- Named exports, except Expo Router route files which need a default export. Follow the nearest existing module for
  structure and naming.
- Tabs for indentation, double quotes: Biome decides, run `npx biome check --write` on touched files.
- Spark targets low-end Android phones and weak networks: keep bundles small, avoid heavy dependencies, and state the
  size or startup cost of a new dependency in its spec.

## Stops me (always needs my approval)

- A breaking change to a route path, a deep link, or the API contract.
- Auth, PIN, OTP, limits, freezing, secure storage, or anything that moves money.
- A new dependency, external service or paid API. Say why in the spec and name each package when it is first added.
- Settling anything `CLAUDE.md` lists as open.
- Publishing: EAS submit, a store listing, tagging a release, or editing CI release steps.
- A second session or branch touching the same file.

## Autopilot mode (when I say "autopilot")

- Do not stop between tasks. Take the recommended default on a new question and list it in the final report.
- Commit after each task on its feature branch. Local merges between my local branches are allowed.
- Run touched checks while building and the full validation once at the end of a plan.
- Stop only for: secrets, a new dependency not already approved, a paid API or EAS build, a push to a branch other than
  the working one, a release or store step, a breaking route or API change, or a step that fails twice.
- Send one report per plan: what works with evidence, choices made, risks, branches ready to merge.
- This section overrides every other STOP or approval rule here except the stops it lists.

## No em dashes in user-facing text

This covers app copy, error messages, the README, docs and specs. Reword with a period, comma, colon or brackets. An en
dash or " - " is not a substitute. For an empty value, show "none" or "not set".

Before reporting done, search the files you touched and paste the result:
`rg -n "[\u2014\u2013]" <touched files>`. Fix any hit in text you added. Leave user data as it is.
