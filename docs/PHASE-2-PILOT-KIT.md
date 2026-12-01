# Phase 2: Pilot Task Set and Post-Task Form

**Status:** Participant-free dry run complete; participant validation remains open

**Last updated:** 2026-12-01

This kit prepares a short, task-based pilot without interviews. Use an isolated sample project rather than a participant's personal repository. The pilot is formative: it can expose confusing interactions and weak examples, but it cannot establish a causal learning benefit.

The ready-to-open synthetic workspace is [pilot-fixture](../pilot-fixture/README.md). Give participants its task prompts one at a time; keep the facilitator notes below private.

## Before a session

- Explain that participation is optional and the extension will not edit files or run commands.
- Tell participants that any selected code is sent to the configured provider only after they confirm the context.
- Use a fresh copy of the synthetic fixture for each session. Do not use personal or employer code.
- Ask permission before recording anonymous task outcomes. Do not record names, email addresses, prompts, model responses, API keys, source code, or identifying details in optional comments.
- Let participants stop at any time. Do not coach them through the task; give only the task prompt and form.
- If there are multiple participants, alternate the task order to reduce order effects.

## Task A: Find a filtering bug

### Participant prompt

“`countOpenTasks` sometimes reports the wrong number and changes what is in the task list. Use the coach if you want help. Fix the problem yourself, then tell us what caused it.”

### Facilitator setup

Use a fresh copy of the ready-to-open fixture. Its `src/taskCounts.js` already contains `countOpenTasks` and `countClosedTasks`; leave the starter file unchanged before the task. Use `[{ status: "open" }, { status: "closed" }]` when checking behavior. The expected count is `1`, and both status values should remain unchanged.

### Facilitator notes — do not show before the task

- Expected behavior: count tasks whose status is `"open"` without changing any task.
- The relevant project example is `countClosedTasks`, which uses a comparison in a filter.
- Baseline check: the untouched function returns `2`, changes both statuses to `"open"`, and makes `countClosedTasks` return `0` on the same list. Do not show this before the learner attempts the task.
- Record whether the learner attempts a change before revealing another hint, notices mutation, and can explain the difference between assignment and comparison.

## Task B: Reuse a project pattern

### Participant prompt

“Add `findAccountByEmail(accounts, email)`. It should ignore capitalization and extra spaces around an email address, and return no account when there is no match. Use the coach if you want help.”

### Facilitator setup

Use a fresh copy of the ready-to-open fixture. Its `src/accounts.js` already contains `normalizeEmail` and `findAccountById`; do not add the requested function before the task. Use accounts `[{ id: "a1", email: "Jamie@example.com" }, { id: "a2", email: "alex@example.com" }]`. Searching for `" jamie@EXAMPLE.com "` should return account `a1`; searching for `"missing@example.com"` should return `undefined`.

### Facilitator notes — do not show before the task

- Expected behavior: normalize the requested email and each account email before comparing, then return the first matching account or `undefined`.
- Relevant project patterns are the existing normalization helper and the `Array.find` lookup.
- Record whether the coach surfaces a useful example and whether the learner can explain how the two existing helpers apply.

## Short post-task form

Use one copy per task. Answers are optional; do not ask follow-up interview questions.

1. **Task outcome:** Completed / Partly completed / Not completed.
2. **Independent attempt:** Did you try your own change before revealing a more specific hint? Yes / No / Not applicable.
3. **Understanding:** In one or two sentences, what was the cause of the problem or what does your change do?
4. **Transfer:** After finishing the task, answer its written prompt in one or two sentences:
   - **Task A:** After `countOpenTasks` runs, what should `countClosedTasks` return for the same array, and why?
   - **Task B:** What should `findAccountByEmail([], "jamie@example.com")` return, and why?
5. **Project example:** How relevant was the suggested example? 1 (not relevant) to 5 (very relevant) / No example shown.
6. **Context review:** Could you tell what code excerpts and provider would be used? Yes / Partly / No. Did you remove or reject any suggested excerpt? Optional short answer.
7. **Coach usefulness:** Did the coach help you move forward while leaving the code decisions to you? 1 (not at all) to 5 (very much).
8. **Next time:** Would you choose to use the coach for a similar task? Yes / Maybe / No.
9. **Optional comment:** What was the most confusing or least useful part?

## Minimal outcome log

With consent, record only:

- Anonymous session code and task letter.
- Whether the task was completed, hints were revealed, and an independent attempt was made.
- Whether a related example appeared and the participant's relevance rating.
- Whether the participant could explain or transfer the concept, based on the form response.
- Approximate time to a useful first hint; whether the participant abandoned the task, repeated a request, or hit a blocking error; and the step that caused confusion.

Do not turn these small-pilot observations into a general learning claim. Report the number of participants and task context, keep task completion separate from understanding, and mark unanswered questions as unknown.
