# Phase 2 Step 1: MVP Scope and Pilot Measures

**Status:** Scope draft  
**Last updated:** 2026-12-05

## Goal

Turn the existing read-only VS Code prototype into a focused, pilot-ready coding coach. The MVP should help a learner make and understand their own change, while keeping the context sent to the model visible and controlled.

This scope does not claim that the extension improves learning. The first pilot will identify usability and quality problems and collect product-specific evidence.

## First audience and workflow

- **Audience:** Self-taught beginners building a JavaScript or TypeScript project in a VS Code API-compatible editor. This remains provisional; desk research did not establish that this group has the strongest need.
- **Workflow:** The user asks about a task, error, or selected code; reviews proposed project context; receives a first hint; tries an approach; then requests a more specific hint or explanation if needed.
- **Host:** VS Code Extension API. Other agent IDEs are not in the MVP support promise until each host is checked and documented.

## MVP scope

### Include

- One VS Code extension package and a focused coaching panel.
- User-initiated questions from the editor, including selected code and bounded active-file context.
- A context confirmation screen showing the excerpts and provider destination before content is sent.
- A graduated hint flow, attempt-aware follow-up, and optional self-explanation feedback.
- Local project search that suggests relevant examples with source locations and a brief reason for each match; cap each related excerpt at 4,000 characters and each shared-term list at 12 entries.
- One configurable OpenAI-compatible provider path, with credentials kept in editor secret storage.
- Clear loading, cancellation, retry, missing-context, and provider-error states.
- No automatic file edits, terminal commands, silent workspace indexing, or default telemetry.

### Exclude

- A standalone IDE or support for every agent IDE.
- Multiple provider integrations, cloud accounts, or a managed model service.
- Long-term learner profiles, progress scoring, or persistent session history.
- Automatic implementation, code patches, command execution, or background monitoring.
- Classroom dashboards, grading, and team administration.

## Pilot measures

Use a small, opt-in, task-based pilot. A short post-task form can collect feedback; interviews are not required. Do not enable telemetry by default. Do not retain workspace content or code excerpts as evaluation data unless a participant explicitly approves that specific use.

| Question | Measure | Collection method |
| --- | --- | --- |
| Could the learner move forward while authoring their own change? | Whether they made an attempt before revealing more help; whether they completed the task without an automatic edit. | Task observation or a minimal participant-completed task log. |
| Did help support understanding beyond task completion? | Whether the learner can briefly explain the concept or apply it to a small related variation after help. | Short, non-graded post-task explanation and transfer prompt. |
| Were project examples useful and accurate? | Learner rating of relevance; whether they opened, ignored, or rejected a suggested source and why. | Per-example feedback in the task form; avoid saving source text. |
| Was context review understandable and trusted? | Whether the learner can identify what was sent and to which provider; which excerpts they removed or approved. | Task checklist and optional confidence rating. |
| Was the workflow usable? | Time to first useful hint, completion, abandonment, repeated requests, and blocking errors. | Facilitator notes or opt-in event counts that contain no source code or prompt text. |
| Would the learner return? | Stated likelihood to use it on another task and, if an opt-in follow-up is feasible, whether they did. | One post-task item and optional follow-up. |

## How to interpret the pilot

- Treat the first pilot as formative: use it to find confusing steps, poor retrieval, and cases where hints reveal too much or too little.
- Report task progress, perceived usefulness, and comprehension as separate outcomes.
- Do not infer a causal learning benefit from task completion, satisfaction, or a small uncontrolled pilot. A comparative study would be needed for a stronger efficacy claim.
- Set numerical success thresholds after defining the pilot tasks and baseline. Do not choose arbitrary targets before those details are known.
- If participants or product testing are unavailable, keep the product-specific questions marked unvalidated rather than treating published research as a substitute.

## Phase 2 release gates

Before inviting pilot users:

1. Confirm the extension installs and activates in its declared VS Code engine version.
2. Verify the normal help flow from question through context approval, hint, and follow-up.
3. Confirm context, provider destination, and failure states are visible and recoverable.
4. Confirm the extension does not write files, run commands, or collect telemetry by default.
5. Use the draft tasks and form in [Phase 2 pilot kit](PHASE-2-PILOT-KIT.md); revise them after a dry run.

## Initial implementation read-through (2026-12-01)

- The manifest declares VS Code `^1.90.0`, the repository has an Extension Development Host launch configuration, and GitHub Actions packages a VSIX. The source-loaded extension was exercised in a live Extension Development Host, and the packaged VSIX was installed in VS Code `1.146.0`. VS Code `1.90.0` activation was later verified locally and in GitHub Actions; this confirms activation at the declared minimum, not interactive provider behavior.
- Local mock smoke tests exercised the question, context confirmation, first hint, retry, later-hint, attempt-review, and self-explanation paths. All model responses were canned, so response quality remains unvalidated.
- A static source scan found no workspace write/delete, command execution, or telemetry calls. Workspace reads are initiated by a coaching request, and selected context is shown for confirmation before it is sent.
- The read-through found that related excerpts were limited by line count but not character count. The ranker now caps each related excerpt at 4,000 characters and each shared-term explanation at 12 entries; both new questions and attempt reviews use this ranker.
- Representative pilot tasks and a short post-task form are in [Phase 2 pilot kit](PHASE-2-PILOT-KIT.md). A participant-free dry run against the synthetic fixture is complete; participant usability remains unknown.

### Live local-mock smoke (2026-12-01)

- In the Extension Development Host, `Learning Coach: Ask for a Hint` opened the context preview. After the user confirmed, the request included the selected `src/taskCounts.js:4` excerpt. A temporary provider bound to `127.0.0.1` received the request; its metadata log confirmed project context and fixture code were present. It did not log request bodies or credentials, and no external provider was contacted.
- The extension displayed the mock's first hint. The first retry failed while the mock was unavailable; the extension's retry control succeeded once the local server was reachable.
- A later-hint request reached the mock and rendered in the session. The mock initially repeated its first answer because its temporary follow-up detector did not match the extension's request format. After adjusting that test-only detector, a subsequent later-hint request displayed a distinct response. This checks basic follow-up transport and rendering, not hint quality or whether hint progression improves learning.
- The attempt-review prompt accepted a synthetic attempt. Before sending, the context preview showed the attempt and the previously approved excerpt; the mock's metadata confirmed the request included both attempt text and fixture context. The extension rendered the mock's follow-up as Hint 2.
- The self-explanation prompt accepted a synthetic explanation and rendered a separate, ungraded Coach feedback response. The reflection request contained the task, earlier hints, and explanation without a project-context block. The mock logged only request metadata, including that this was a reflection request.
- The temporary endpoint and model settings were reset afterward. The mock server was stopped and its temporary script was removed.

These smoke tests do not validate compatibility with every VS Code-compatible editor, real-provider behavior, response quality beyond canned fixtures, pilot usability, or learning impact.

### Pilot-kit dry run (2026-12-01)

- Ran Task A's sample against the untouched fixture: the buggy function returned `2`, changed both statuses to `"open"`, and caused `countClosedTasks` to return `0` afterward. This confirmed the stated failure and motivated a concrete written transfer prompt.
- Walked through Task B against the existing `normalizeEmail` and `findAccountById` examples. The requested function is intentionally left for the learner; its normalization and missing-match examples are now explicit, and the transfer prompt checks empty-list behavior.
- The form asked for a transfer answer while the task-specific transfer prompts appeared only in private facilitator notes. Moved those prompts into the written post-task form so it can be completed without an interview or verbal follow-up.
- Updated facilitator setup to use the ready-to-open fixture as-is instead of copying duplicate code, and aligned the minimal outcome log with timing, abandonment, repeated requests, and blocking errors.

This dry run checked prompt-to-fixture consistency and form flow only. It provides no evidence about participant usability, hint quality, task completion, or learning outcomes.

### Packaged VSIX install check (2026-12-01)

- The first package included a generated `.brud/history/cleanup.json` file. Added `**/.brud/**` to `.vscodeignore` and rebuilt; the resulting VSIX contained the manifest, README, and extension source files, with no generated history or fixture files.
- Installed `local-development.code-learning-coach@0.1.0` into the VS Code profile. The installed editor is `1.146.0`, which satisfies the declared `^1.90.0` engine range. The minimum `1.90.0` version was not tested.
- Invoked `Learning Coach: Check Model Connection` from the regular VS Code window. The packaged extension activated and displayed its expected missing-endpoint/model settings message before making a provider request.
- Then configured the installed package temporarily to use a mock bound to `127.0.0.1` and asked a fixture question. The confirmation screen showed the local destination; only `pilot-fixture/src/taskCounts.js:4` was approved. The mock logged exactly one request with project context and fixture code, and the installed extension displayed Hint 1 and the sent source location. No external provider was contacted.
- Checked failure recovery in the installed package with the same fixture. The local mock deliberately returned HTTP 503; the extension showed the status and error detail in the notification and session, with a `Retry first hint` action. Retrying sent a second request to the mock and rendered Hint 1. Both requests contained the approved fixture context, and no external provider was contacted.
- Reset the temporary endpoint and model settings to their defaults, stopped the mock server, and removed its temporary script.
- `vsce package` warned that no LICENSE file is present. The manifest says `UNLICENSED`; decide the distribution license before publishing.

### Packaged VSIX cancellation check (2026-12-02)

- From the installed package, sent a fixture request to a localhost-only mock that held its first response. While the request was pending, `Stop request` cancelled it; the session showed `The coaching request was cancelled.` and offered `Retry first hint`.
- The mock confirmed the client closed the first response connection before completion. Retrying sent a second request with the approved fixture context and displayed Hint 1. No external provider was contacted.
- Restored the endpoint and model settings, stopped the mock, removed its temporary script, and cleared the test session.

### Packaged VSIX no-context check (2026-12-02)

- Asked an unrelated question with no active source file and no matching project example. The installed extension displayed its no-code-context warning with the localhost provider destination.
- The mock logged one question request with no active-code excerpt and no related example; the request explicitly noted that no active code was included. The installed extension returned a hint. No external provider was contacted.
- Restored the endpoint and model defaults, stopped the mock, removed its temporary script, and cleared the session.

### Minimum VS Code version check (2026-12-03)

- The extension manifest and packaged VSIX declare `engines.vscode: ^1.90.0`; the installed editor used in prior checks is VS Code `1.146.0`.
- Attempted to obtain Microsoft's official VS Code `1.90.0` Windows x64 ZIP archive for an isolated portable-profile check. The shell download did not produce an archive, and the in-app browser blocked the download URL, so VS Code `1.90.0` could not be installed or run in this environment.
- Microsoft's portable mode supports a separate data directory beside the extracted application ([portable mode documentation](https://code.visualstudio.com/docs/setup/portable)). The `@vscode/test-electron` check uses separate temporary user-data and extension directories instead.

### Minimum VS Code activation follow-up (2026-12-04)

- Ran the extension activation check using the official VS Code `1.90.0` Windows x64 archive. The extension loaded and registered `codeLearningCoach.ask` successfully. The check does not exercise an interactive coaching request.
- Fixed the runner to quote workspace paths containing spaces and keep VS Code test data in a temporary profile. The local test passed with exit code `0`.
- The pushed Ubuntu CI run failed at the compatibility step with exit code `1`; detailed logs were not accessible from the unauthenticated run view. The compatibility check now runs on `windows-latest`, matching the verified local platform, while the package build remains on Ubuntu. GitHub Actions run `43` passed both jobs on 2026-12-05 (`4564b94`).

## Decisions to revisit after the pilot

- Whether this audience and workflow are worth prioritizing.
- Which retrieved-example failures most affect trust and usefulness.
- Whether hint depth should remain fully user-controlled or gain an optional recommendation.
- Which host adapter should come next, based on compatibility effort and observed demand.
