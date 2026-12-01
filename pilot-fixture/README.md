# Code Learning Coach Pilot Fixture

This synthetic JavaScript workspace contains the two starter tasks described in the [Phase 2 pilot kit](../docs/PHASE-2-PILOT-KIT.md). It contains no participant or customer code.

Open this folder in an editor where Code Learning Coach is installed. Use a fresh copy for each pilot session. Give the participant one task prompt at a time from the pilot kit; keep its facilitator notes and post-task form separate.

For development smoke runs, open this folder in VS Code and press `F5` to launch the extension from the parent repository in an Extension Development Host.

## Task A

In `src/taskCounts.js`, investigate why `countOpenTasks` can return the wrong count and change task data. Fix it yourself and explain the cause.

Use these values when checking behavior:

```js
[{ status: "open" }, { status: "closed" }]
```

## Task B

In `src/accounts.js`, add `findAccountByEmail(accounts, email)`. It should ignore capitalization and extra spaces around an email address, and return `undefined` if there is no match.

Use these sample accounts:

```js
[
  { id: "a1", email: "Jamie@example.com" },
  { id: "a2", email: "alex@example.com" }
]
```

A search for `" jamie@EXAMPLE.com "` should find account `a1`.
