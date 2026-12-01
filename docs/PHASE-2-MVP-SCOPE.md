# Phase 2 Step 1: MVP Scope and Pilot Measures

**Status:** Scope draft  
**Last updated:** 2026-12-01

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

- The manifest declares VS Code `^1.90.0`, the repository has an Extension Development Host launch configuration, and GitHub Actions packages a VSIX. Installation and activation have not been confirmed in a running editor.
- The question, context confirmation, hint progression, follow-up, provider notice, and error/retry paths are present in the source. Their end-to-end behavior has not been exercised in a live host.
- A static source scan found no workspace write/delete, command execution, or telemetry calls. Workspace reads are initiated by a coaching request, and selected context is shown for confirmation before it is sent.
- The read-through found that related excerpts were limited by line count but not character count. The ranker now caps each related excerpt at 4,000 characters and each shared-term explanation at 12 entries; both new questions and attempt reviews use this ranker.
- Representative pilot tasks and a short post-task form are drafted in [Phase 2 pilot kit](PHASE-2-PILOT-KIT.md); they have not been tried with participants.

## Decisions to revisit after the pilot

- Whether this audience and workflow are worth prioritizing.
- Which retrieved-example failures most affect trust and usefulness.
- Whether hint depth should remain fully user-controlled or gain an optional recommendation.
- Which host adapter should come next, based on compatibility effort and observed demand.
